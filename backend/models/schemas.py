from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime

# Saved Keyword Schemas
class KeywordBase(BaseModel):
    keyword: str
    alert_threshold: Optional[float] = None
    alert_email: Optional[str] = None

class KeywordCreate(KeywordBase):
    pass

class KeywordUpdate(BaseModel):
    alert_threshold: Optional[float] = None
    alert_email: Optional[str] = None

class SentimentSnapshotSchema(BaseModel):
    id: int
    timestamp: datetime
    score: float
    positive_score: float
    neutral_score: float
    negative_score: float
    post_count: int

    class Config:
        from_attributes = True

class AlertLogSchema(BaseModel):
    id: int
    keyword_id: int
    keyword_text: Optional[str] = None # Added for easier UI display
    timestamp: datetime
    score: float
    threshold: float
    message: str
    resolved: bool

    class Config:
        from_attributes = True

class Keyword(KeywordBase):
    id: int
    created_at: datetime
    snapshots: List[SentimentSnapshotSchema] = []
    alerts: List[AlertLogSchema] = []

    class Config:
        from_attributes = True

# Individual Post Schema
class PostModel(BaseModel):
    title: str
    content: Optional[str] = None
    author: str
    url: Optional[str] = None
    timestamp: datetime
    source: str # HackerNews, Reddit, NewsAPI
    score: int # original upvotes/score from API
    sentiment_score: float # compound VADER score
    sentiment_type: str # positive, neutral, negative

# Word Cloud Item
class WordCloudItem(BaseModel):
    text: str
    value: int # frequency
    sentiment: float # average sentiment of posts containing this word

# Search Response Schema
class SearchResponse(BaseModel):
    keyword: str
    aggregate_score: float # compound average (-1 to +1)
    positive_ratio: float # percent positive
    neutral_ratio: float # percent neutral
    negative_ratio: float # percent negative
    post_count: int
    source_distribution: Dict[str, int]
    word_cloud: List[WordCloudItem]
    posts: List[PostModel]

# Compare Response Schema
class CompareResponse(BaseModel):
    keyword_a: SearchResponse
    keyword_b: SearchResponse
