import os
import requests
import datetime
import random
from typing import List, Dict, Any
from dotenv import load_dotenv

load_dotenv()

# API Keys & Auth configs
REDDIT_CLIENT_ID = os.getenv("REDDIT_CLIENT_ID", "")
REDDIT_CLIENT_SECRET = os.getenv("REDDIT_CLIENT_SECRET", "")
REDDIT_USER_AGENT = os.getenv("REDDIT_USER_AGENT", "sentiment-dashboard-bot")

NEWS_API_KEY = os.getenv("NEWS_API_KEY", "")

# Simple helper to get an OAuth token for Reddit if credentials are set
_reddit_token = None
_reddit_token_expires = 0

def get_reddit_token() -> str:
    global _reddit_token, _reddit_token_expires
    if not REDDIT_CLIENT_ID or not REDDIT_CLIENT_SECRET:
        return ""
    
    now = datetime.datetime.utcnow().timestamp()
    if _reddit_token and now < _reddit_token_expires:
        return _reddit_token
    
    try:
        auth = requests.auth.HTTPBasicAuth(REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET)
        data = {'grant_type': 'client_credentials'}
        headers = {'User-Agent': REDDIT_USER_AGENT}
        res = requests.post(
            'https://www.reddit.com/api/v1/access_token',
            auth=auth,
            data=data,
            headers=headers,
            timeout=5
        )
        if res.status_code == 200:
            res_data = res.json()
            _reddit_token = res_data.get('access_token', '')
            expires_in = res_data.get('expires_in', 3600)
            _reddit_token_expires = now + expires_in - 60
            return _reddit_token
    except Exception as e:
        print(f"Error fetching Reddit OAuth token: {e}")
    return ""

def fetch_hackernews(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Fetches stories matching the keyword from HackerNews using the public Algolia Search API.
    Does not require any credentials.
    """
    posts = []
    try:
        # tag=story filters out comments and only gets stories
        url = f"https://hn.algolia.com/api/v1/search?query={keyword}&tags=story&numericFilters=created_at_i>0"
        res = requests.get(url, timeout=10)
        if res.status_code == 200:
            hits = res.json().get("hits", [])
            for hit in hits[:limit]:
                # Parse timestamp
                created_at_i = hit.get("created_at_i")
                if created_at_i:
                    dt = datetime.datetime.utcfromtimestamp(created_at_i)
                else:
                    dt = datetime.datetime.utcnow()
                
                posts.append({
                    "title": hit.get("title", ""),
                    "content": hit.get("story_text", "") or f"Discussion about {keyword} on Hacker News.",
                    "author": hit.get("author", "anonymous"),
                    "url": hit.get("url") or f"https://news.ycombinator.com/item?id={hit.get('objectID')}",
                    "timestamp": dt,
                    "source": "HackerNews",
                    "score": hit.get("points", 0) or 0
                })
    except Exception as e:
        print(f"Error fetching HackerNews posts: {e}")
        
    return posts

def fetch_reddit(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Fetches posts matching the keyword from Reddit.
    If credentials are missing or rate-limited, falls back to simulated posts.
    """
    posts = []
    token = get_reddit_token()
    
    if token:
        try:
            headers = {
                'User-Agent': REDDIT_USER_AGENT,
                'Authorization': f'Bearer {token}'
            }
            url = f"https://oauth.reddit.com/r/all/search.json?q={keyword}&sort=relevance&limit={limit}"
            res = requests.get(url, headers=headers, timeout=10)
            if res.status_code == 200:
                data = res.json().get("data", {})
                children = data.get("children", [])
                for child in children:
                    data_item = child.get("data", {})
                    created_utc = data_item.get("created_utc")
                    dt = datetime.datetime.utcfromtimestamp(created_utc) if created_utc else datetime.datetime.utcnow()
                    
                    posts.append({
                        "title": data_item.get("title", ""),
                        "content": data_item.get("selftext", "") or f"Discussion about {keyword} in r/{data_item.get('subreddit')}.",
                        "author": f"u/{data_item.get('author', 'redditor')}",
                        "url": f"https://www.reddit.com{data_item.get('permalink')}",
                        "timestamp": dt,
                        "source": "Reddit",
                        "score": data_item.get("score", 0) or 0
                    })
                return posts
        except Exception as e:
            print(f"Error fetching Reddit posts, falling back to simulation: {e}")
            
    # Simulation fallback
    return generate_simulated_posts(keyword, "Reddit", limit)

def fetch_newsapi(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Fetches articles matching the keyword from NewsAPI.
    If key is missing, falls back to simulated posts.
    """
    if NEWS_API_KEY:
        try:
            url = f"https://newsapi.org/v2/everything?q={keyword}&sortBy=publishedAt&pageSize={limit}&apiKey={NEWS_API_KEY}"
            res = requests.get(url, timeout=10)
            if res.status_code == 200:
                articles = res.json().get("articles", [])
                posts = []
                for art in articles:
                    published_at = art.get("publishedAt")
                    if published_at:
                        # Strip standard timezone suffix Z
                        clean_time = published_at.replace("Z", "")
                        try:
                            dt = datetime.datetime.fromisoformat(clean_time)
                        except ValueError:
                            dt = datetime.datetime.utcnow()
                    else:
                        dt = datetime.datetime.utcnow()
                        
                    posts.append({
                        "title": art.get("title", ""),
                        "content": art.get("description", "") or art.get("content", "") or f"News summary about {keyword}.",
                        "author": art.get("author") or art.get("source", {}).get("name") or "News Desk",
                        "url": art.get("url"),
                        "timestamp": dt,
                        "source": "NewsAPI",
                        "score": random.randint(10, 150) # NewsAPI doesn't have score/upvotes, assign a random relevance score
                    })
                return posts
        except Exception as e:
            print(f"Error fetching NewsAPI posts, falling back to simulation: {e}")
            
    # Simulation fallback
    return generate_simulated_posts(keyword, "NewsAPI", limit)

# Fetchers for new data sources

def fetch_github(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Fetches issues matching the keyword from the public GitHub search API.
    Falls back to simulated posts if API is rate-limited or unavailable.
    """
    posts = []
    try:
        url = f"https://api.github.com/search/issues?q={keyword}&per_page={limit}"
        headers = {"Accept": "application/vnd.github.v3+json"}
        res = requests.get(url, headers=headers, timeout=10)
        if res.status_code == 200:
            items = res.json().get("items", [])
            for item in items:
                created_at = item.get("created_at")
                if created_at:
                    dt = datetime.datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                else:
                    dt = datetime.datetime.utcnow()
                
                posts.append({
                    "title": item.get("title", ""),
                    "content": item.get("body", "") or f"GitHub issue discussion about {keyword}.",
                    "author": item.get("user", {}).get("login", "octocat"),
                    "url": item.get("html_url") or "#",
                    "timestamp": dt.replace(tzinfo=None),
                    "source": "GitHub",
                    "score": item.get("reactions", {}).get("total_count", 0) or 0
                })
            return posts
        else:
            print(f"GitHub API returned {res.status_code}, falling back to simulation.")
    except Exception as e:
        print(f"GitHub API connection error, using simulation: {e}")

    return generate_simulated_posts(keyword, "GitHub", limit)

def fetch_stackoverflow(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Fetches questions matching the keyword from the public StackOverflow Search API.
    Falls back to simulated posts if API is rate-limited or unavailable.
    """
    posts = []
    try:
        url = f"https://api.stackexchange.com/2.3/search?order=desc&sort=activity&intitle={keyword}&site=stackoverflow&pagesize={limit}"
        res = requests.get(url, timeout=10)
        if res.status_code == 200:
            items = res.json().get("items", [])
            for item in items:
                creation_date = item.get("creation_date")
                dt = datetime.datetime.utcfromtimestamp(creation_date) if creation_date else datetime.datetime.utcnow()
                
                posts.append({
                    "title": item.get("title", ""),
                    "content": f"StackOverflow question regarding {keyword}. Tags: {', '.join(item.get('tags', []))}",
                    "author": item.get("owner", {}).get("display_name", "coder"),
                    "url": item.get("link") or "#",
                    "timestamp": dt,
                    "source": "StackOverflow",
                    "score": item.get("score", 0) or 0
                })
            return posts
        else:
            print(f"StackOverflow API returned {res.status_code}, falling back to simulation.")
    except Exception as e:
        print(f"StackOverflow API connection error, using simulation: {e}")

    return generate_simulated_posts(keyword, "StackOverflow", limit)

def fetch_youtube(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Simulated fetcher for YouTube video comments and reviews.
    """
    return generate_simulated_posts(keyword, "YouTube", limit)

def fetch_twitter(keyword: str, limit: int = 40) -> List[Dict[str, Any]]:
    """
    Simulated fetcher for Twitter / X microblog tweets.
    """
    return generate_simulated_posts(keyword, "Twitter", limit)

# Fallback Generator
def generate_simulated_posts(keyword: str, source: str, count: int) -> List[Dict[str, Any]]:
    """
    Generates realistic, natural sentiment-balanced posts for a keyword.
    """
    posts = []
    
    # Templates for simulated discussions
    if source == "Reddit":
        templates = [
            ("I absolutely love {keyword}! It has solved so many of my problems recently.", "Honestly, the developer experience and community around {keyword} is second to none. Strongly recommend checking it out if you haven't yet.", 0.85, "u/coding_ninja", 450),
            ("Is {keyword} actually worth learning in 2026?", "I see everyone talking about {keyword} lately. Is it just hype or does it offer real benefits over existing tools? Let's discuss in the comments.", 0.05, "u/curious_dev", 120),
            ("{keyword} is extremely frustrating to work with. Avoid it.", "I spent hours trying to configure {keyword} and kept hitting obscure errors. The docs are outdated and the API is convoluted. Extremely disappointed.", -0.78, "u/angry_compiler", 85),
            ("New project built with {keyword} - super clean and fast!", "Just open sourced my new side project utilizing {keyword}. The build is incredibly fast and setup took under 5 minutes. Links below!", 0.90, "u/web_wizard", 340),
            ("Honestly, {keyword} is just average. Nothing game-changing.", "It works fine for basic use cases, but when you scale, {keyword} shows its limits. It's not bad, just not as amazing as the influencers say.", -0.10, "u/pragmatic_eng", 55),
            ("Warning: Major security vulnerability discovered in {keyword}", "A CVE was just published for {keyword} allowing remote code execution under specific circumstances. Update your versions immediately!", -0.65, "u/infosec_guard", 720),
            ("How to handle state management in {keyword}?", "What is the recommended design pattern for storing complex global state when using {keyword}? Appreciate any links or boilerplate examples.", 0.20, "u/stack_overflow_fan", 42),
            ("Just migrated our entire enterprise stack to {keyword}.", "Our team completed the migration to {keyword} last week. Performance has improved by 40% and our server costs went down. Unbelievable tech.", 0.92, "u/tech_director", 890),
            ("{keyword} is down/broken after the latest update.", "Anyone else experiencing crashes on startup after updating to the latest patch? Seems like a major regression.", -0.45, "u/sysadmin_pro", 160)
        ]
    elif source == "GitHub":
        templates = [
            ("Bug: Crash when compiling {keyword} under strict mode", "Steps to reproduce: create a basic project config, run development builds using {keyword}, and notice the segmentation fault. Compiling directly resolves it.", -0.60, "bug_catcher", 15),
            ("Feature Request: Add dynamic plugins for {keyword}", "Currently, importing components dynamically into {keyword} requires custom loader patterns. It would be amazing to support a native plugins interface.", 0.50, "plugin_architect", 42),
            ("Docs: Typo in {keyword} setup instructions", "Page 3 of the onboarding guide has a syntax mismatch for initial setup command. Proposed change in PR #405.", -0.10, "doc_writer", 3),
            ("Release: {keyword} v2.5.0 is now available", "This release introduces substantial memory improvements, faster cold start boots, and fully deprecates old schema configurations.", 0.80, "main_maintainer", 180),
            ("Performance regression in {keyword} parser since v2.4", "Benchmarking shows parsing times have slowed by 15% after changes in parser.py. Need to profile memory allocations.", -0.40, "perf_analyst", 24)
        ]
    elif source == "StackOverflow":
        templates = [
            ("How to resolve circular dependency error in {keyword}?", "I am currently migrating my module exports to {keyword} but I get 'circular import' runtime errors. Here is my current folder structure and imports...", 0.0, "code_newbie", 12),
            ("Understanding memory management in {keyword} configurations", "What is the garbage collection strategy when running recurrent background loops inside {keyword}? I want to prevent memory leaks.", 0.15, "senior_dev", 35),
            ("{keyword} throwing TypeErrors after package upgrade", "Getting 'TypeError: undefined is not a function' after running standard update script. Changing configs back solves it.", -0.30, "debug_pro", 8),
            ("Best practices for organizing code structure in {keyword}", "What is the recommended file structure for scaling a large-scale project with {keyword}? Are there sample boilerplates?", 0.40, "clean_coder", 55)
        ]
    elif source == "YouTube":
        templates = [
            ("{keyword} Crash Course - Learn in 20 Minutes (Tutorial)", "In this tutorial video, we cover everything you need to know about {keyword} from scratch, starting with project creation up to public hosting deployment.", 0.85, "CodeWithMe Channel", 1500),
            ("Why I am switching away from {keyword} in 2026", "A balanced overview of why my engineering team decided to migrate off {keyword} for our core microservices. We compare it with other options.", -0.15, "TechThoughts", 850),
            ("10 {keyword} Tips and Tricks Every Developer Must Know", "Discover advanced concepts, secret utilities, and workflow optimizations that will double your productivity when building with {keyword}!", 0.90, "DevTips Weekly", 2400),
            ("Is {keyword} actually dead? Honest review", "Let's review the current state of {keyword}'s community, open issues, and roadmap to answer whether it remains relevant today.", 0.05, "TheTechBubble", 3100)
        ]
    elif source == "Twitter":
        templates = [
            ("Just spent 10 minutes refactoring my codebase to use #{keyword} and wow, it is so much faster! Best decision ever. 🚀", "Microblog post showing quick benchmark gains.", 0.92, "@web_designer", 140),
            ("Is anyone else getting constant API timeouts on #{keyword} today? Super annoying. 🙄 #developer #help", "Tweet complaining about service issues.", -0.55, "@coffee_coder", 45),
            ("Excited to share that I will be speaking about #{keyword} architectures at the upcoming dev conference! Let me know if you are attending!", "Speaking announcement.", 0.85, "@speaker_tech", 190),
            ("Honestly, #{keyword} is overrated. There are much cleaner alternatives that don't have this massive overhead. 🤷‍♂️", "Opinionated tweet criticizing query keyword.", -0.40, "@opinionated_eng", 85),
            ("New updates to #{keyword} look absolutely incredible. Kudos to the maintenance team for putting this out so fast! 🙌", "Appreciative community tweet.", 0.88, "@core_contributor", 210)
        ]
    else: # NewsAPI templates
        templates = [
            ("Tech Giants Announce Strategic Integration with {keyword}", "At the annual developer conference today, major industry players announced full support and core integrations with {keyword}, signaling massive enterprise adoption ahead.", 0.70, "Silicon Valley Reporter", 95),
            ("Industry Report: {keyword} Market Share Climbs to Record Highs", "A new analysis indicates that adoption of {keyword} has grown by 150% year-over-year. Developers cite speed, versatility, and an active open-source environment as key factors.", 0.80, "Global Tech Analytics", 140),
            ("Is {keyword} Losing Its Momentum? Competitors Rise", "While {keyword} remains a dominant force, new frameworks are emerging that address its performance drawbacks, forcing the core team to speed up their roadmap.", -0.25, "Software Insider", 75),
            ("Developer Alert: Critical Vulnerability Discovered in {keyword}", "Security researchers have identified a zero-day flaw in {keyword} libraries. Maintainers have released an emergency patch to prevent potential system exploits.", -0.70, "Cyber Security Weekly", 310),
            ("Tutorial: Getting Started with {keyword} in Less Than 10 Minutes", "In this comprehensive guide, we walk you through setting up a modern web app using {keyword}, covering configuration, routing, and deployment steps.", 0.45, "DevEd Network", 60),
            ("The Future of {keyword}: What to Expect in the Upcoming Release", "We interviewed the lead maintainers of {keyword} to discuss the upcoming v4.0 release. Highlights include breaking performance updates and simplified APIs.", 0.50, "OpenSource News", 110),
            ("{keyword} Founders Step Down, Raising Governance Concerns", "In a surprising move, the original creators of {keyword} announced they are stepping away from the project. Analysts wonder if community friction will slow down future releases.", -0.40, "TechCrunch Alternative", 210)
        ]
        
    random.shuffle(templates)
    
    now = datetime.datetime.utcnow()
    
    # Generate count items
    for i in range(count):
        # Rotate through templates
        tpl = templates[i % len(templates)]
        title_raw, content_raw, base_sentiment, author, base_score = tpl
        
        # Format title/content
        title = title_raw.format(keyword=keyword)
        content = content_raw.format(keyword=keyword)
        
        # Add a bit of random noise to score and time
        score = max(5, int(base_score * random.uniform(0.7, 1.3)))
        time_offset = random.uniform(0.1, 7.0) # hours/days ago
        timestamp = now - datetime.timedelta(hours=time_offset * 12)
        
        posts.append({
            "title": title,
            "content": content,
            "author": author,
            "url": "#",
            "timestamp": timestamp,
            "source": source,
            "score": score
        })
        
    return posts
