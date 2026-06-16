import re
from typing import List, Dict, Tuple
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

analyzer = SentimentIntensityAnalyzer()

# Basic set of English stopwords for word cloud extraction
STOPWORDS = {
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'arent', 'as', 'at',
    'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'cant', 'cannot', 'could',
    'couldnt', 'did', 'didnt', 'do', 'does', 'doesnt', 'doing', 'dont', 'down', 'during', 'each', 'few', 'for', 'from',
    'further', 'had', 'hadnt', 'has', 'hasnt', 'have', 'havent', 'having', 'he', 'hed', 'hell', 'hes', 'her', 'here',
    'heres', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'hows', 'i', 'id', 'ill', 'im', 'ive', 'if', 'in',
    'into', 'is', 'isnt', 'it', 'its', 'itself', 'lets', 'me', 'more', 'most', 'mustnt', 'my', 'myself', 'no', 'nor',
    'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
    'same', 'shant', 'she', 'shed', 'shell', 'shes', 'should', 'shouldnt', 'so', 'some', 'such', 'than', 'that',
    'thats', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'theres', 'these', 'they', 'theyd',
    'theyll', 'theyre', 'theyve', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was',
    'wasnt', 'we', 'wed', 'well', 'were', 'weve', 'werent', 'what', 'whats', 'when', 'whens', 'where', 'wheres',
    'which', 'while', 'who', 'whos', 'whom', 'why', 'whys', 'with', 'wont', 'would', 'wouldnt', 'you', 'youd',
    'youll', 'youre', 'youve', 'your', 'yours', 'yourself', 'yourselves', 'can', 'will', 'just', 'like', 'get', 'go',
    'make', 'one', 'use', 'good', 'new', 'well', 'also', 'really', 'would', 'amp', 'get', 'dont', 'think', 'people'
}

def analyze_sentiment(text: str) -> Tuple[float, str, Dict[str, float]]:
    """
    Analyzes text and returns:
    (compound_score, sentiment_type, raw_scores)
    where compound_score is -1 to +1,
    sentiment_type is 'positive', 'neutral', 'negative'
    """
    if not text:
        return 0.0, "neutral", {"pos": 0.0, "neu": 1.0, "neg": 0.0, "compound": 0.0}
    
    scores = analyzer.polarity_scores(text)
    compound = scores["compound"]
    
    if compound >= 0.05:
        sentiment_type = "positive"
    elif compound <= -0.05:
        sentiment_type = "negative"
    else:
        sentiment_type = "neutral"
        
    return compound, sentiment_type, scores

def generate_word_cloud_data(posts: List[Dict], max_words: int = 50) -> List[Dict]:
    """
    Tokenizes titles and contents, filters out stopwords, computes frequencies,
    and returns a list of dictionaries with {text, value, sentiment}.
    """
    word_stats = {} # word -> {"count": int, "sentiment_sum": float}
    
    for post in posts:
        # Combine title and content snippet for keyword scanning
        text = f"{post.get('title', '')} {post.get('content', '') or ''}".lower()
        # Clean symbols
        words = re.findall(r'\b[a-z]{3,15}\b', text)
        
        # Get unique words per post to count document frequency rather than absolute occurrence,
        # or standard occurrence. Let's do unique per post so a single spam post doesn't skew everything.
        unique_words = set(words) - STOPWORDS
        
        sentiment = post.get('sentiment_score', 0.0)
        for w in unique_words:
            if w not in word_stats:
                word_stats[w] = {"count": 0, "sentiment_sum": 0.0}
            word_stats[w]["count"] += 1
            word_stats[w]["sentiment_sum"] += sentiment
            
    # Format and sort by count desc
    formatted = []
    for word, stats in word_stats.items():
        avg_sentiment = stats["sentiment_sum"] / stats["count"]
        formatted.append({
            "text": word,
            "value": stats["count"],
            "sentiment": round(avg_sentiment, 3)
        })
        
    formatted.sort(key=lambda x: x["value"], reverse=True)
    return formatted[:max_words]
