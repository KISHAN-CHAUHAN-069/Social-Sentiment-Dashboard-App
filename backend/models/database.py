import os
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./sentiment_dashboard.db")

connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class SavedKeyword(Base):
    __tablename__ = "saved_keywords"

    id = Column(Integer, primary_key=True, index=True)
    keyword = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    alert_threshold = Column(Float, nullable=True) # None means alerts disabled
    alert_email = Column(String, nullable=True)

    # Relationships
    snapshots = relationship("SentimentSnapshot", back_populates="keyword", cascade="all, delete-orphan")
    alerts = relationship("AlertLog", back_populates="keyword", cascade="all, delete-orphan")

class SentimentSnapshot(Base):
    __tablename__ = "sentiment_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    keyword_id = Column(Integer, ForeignKey("saved_keywords.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    score = Column(Float, nullable=False) # compound score
    positive_score = Column(Float, nullable=False)
    neutral_score = Column(Float, nullable=False)
    negative_score = Column(Float, nullable=False)
    post_count = Column(Integer, nullable=False)

    # Relationships
    keyword = relationship("SavedKeyword", back_populates="snapshots")

class AlertLog(Base):
    __tablename__ = "alert_logs"

    id = Column(Integer, primary_key=True, index=True)
    keyword_id = Column(Integer, ForeignKey("saved_keywords.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    score = Column(Float, nullable=False)
    threshold = Column(Float, nullable=False)
    message = Column(String, nullable=False)
    resolved = Column(Boolean, default=False)

    # Relationships
    keyword = relationship("SavedKeyword", back_populates="alerts")

# Dependency for FastAPI endpoints
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
