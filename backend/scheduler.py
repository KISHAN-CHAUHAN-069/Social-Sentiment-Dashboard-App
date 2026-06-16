import datetime
from sqlalchemy.orm import Session
from apscheduler.schedulers.background import BackgroundScheduler

from backend.models.database import SessionLocal, SavedKeyword, SentimentSnapshot, AlertLog
from backend.services.fetcher import fetch_hackernews, fetch_reddit, fetch_newsapi
from backend.services.nlp import analyze_sentiment

scheduler = BackgroundScheduler()

def evaluate_keyword_sentiment(db: Session, keyword_obj: SavedKeyword):
    """
    Fetches raw posts for a keyword, runs sentiment analysis,
    saves a snapshot, and fires alerts if threshold is crossed.
    """
    keyword = keyword_obj.keyword
    print(f"SCHEDULER: Updating sentiment for watchlisted keyword '{keyword}'...")
    
    # 1. Fetch from all sources
    hn_posts = fetch_hackernews(keyword, limit=15)
    reddit_posts = fetch_reddit(keyword, limit=15)
    news_posts = fetch_newsapi(keyword, limit=15)
    
    all_raw_posts = hn_posts + reddit_posts + news_posts
    if not all_raw_posts:
        print(f"SCHEDULER: No posts found for keyword '{keyword}'. Skipping snapshot.")
        return
    
    # 2. Analyze sentiment
    total_score = 0.0
    pos_count = 0
    neu_count = 0
    neg_count = 0
    
    for post in all_raw_posts:
        compound, sent_type, _ = analyze_sentiment(post["title"] + " " + post["content"])
        total_score += compound
        if sent_type == "positive":
            pos_count += 1
        elif sent_type == "negative":
            neg_count += 1
        else:
            neu_count += 1
            
    post_count = len(all_raw_posts)
    avg_score = total_score / post_count
    
    # 3. Create snapshot
    snapshot = SentimentSnapshot(
        keyword_id=keyword_obj.id,
        timestamp=datetime.datetime.utcnow(),
        score=round(avg_score, 4),
        positive_score=round(pos_count / post_count, 4),
        neutral_score=round(neu_count / post_count, 4),
        negative_score=round(neg_count / post_count, 4),
        post_count=post_count
    )
    db.add(snapshot)
    
    # 4. Check Alert Threshold
    if keyword_obj.alert_threshold is not None:
        if avg_score < keyword_obj.alert_threshold:
            # Check if we logged a similar alert in the last 1 hour to prevent flooding
            one_hour_ago = datetime.datetime.utcnow() - datetime.timedelta(hours=1)
            recent_alert = db.query(AlertLog).filter(
                AlertLog.keyword_id == keyword_obj.id,
                AlertLog.timestamp > one_hour_ago
            ).first()
            
            if not recent_alert:
                message = f"Sentiment score for '{keyword}' has dropped to {round(avg_score, 2)}, which is below your threshold of {keyword_obj.alert_threshold}."
                alert = AlertLog(
                    keyword_id=keyword_obj.id,
                    timestamp=datetime.datetime.utcnow(),
                    score=round(avg_score, 4),
                    threshold=keyword_obj.alert_threshold,
                    message=message,
                    resolved=False
                )
                db.add(alert)
                print(f"!!! ALERT !!! Keyword '{keyword}' sentiment is {round(avg_score, 4)}! (Email: {keyword_obj.alert_email})")
                # In a real app, send_email_notification(keyword_obj.alert_email, message) would be invoked here
                
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"SCHEDULER ERROR: Failed to save updates to db: {e}")

def update_all_saved_keywords():
    """
    Main job loop run by APScheduler.
    """
    db = SessionLocal()
    try:
        keywords = db.query(SavedKeyword).all()
        if not keywords:
            print("SCHEDULER: Watchlist is empty. Nothing to update.")
            return
            
        for kw in keywords:
            evaluate_keyword_sentiment(db, kw)
    except Exception as e:
        print(f"SCHEDULER ERROR: General loop failure: {e}")
    finally:
        db.close()

def start_scheduler():
    if not scheduler.running:
        # Run every 10 minutes
        scheduler.add_job(update_all_saved_keywords, 'interval', minutes=10, id='watchlist_job')
        scheduler.start()
        print("INFO: APScheduler background services started successfully.")

def shutdown_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        print("INFO: APScheduler background services stopped.")
