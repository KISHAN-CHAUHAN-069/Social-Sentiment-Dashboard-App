import sys
import os
# Add the parent directory of backend to sys.path so that absolute imports work when running this file directly
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from backend.models.database import Base, engine
from backend.routers import sentiment, keywords
from backend.scheduler import start_scheduler, shutdown_scheduler

# Create database tables if they do not exist
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    start_scheduler()
    yield
    # Shutdown actions
    shutdown_scheduler()

app = FastAPI(
    title="Social Sentiment Dashboard API",
    description="Backend service for social sentiment analysis, keyword watchlists, and alerts.",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(sentiment.router)
app.include_router(keywords.router)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "database": engine.name,
        "scheduler_active": True
    }

if __name__ == "__main__":
    import uvicorn
    import os
    from dotenv import load_dotenv
    load_dotenv()
    
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8000"))
    
    print(f"Starting FastAPI server on {host}:{port}...")
    uvicorn.run("backend.main:app", host=host, port=port, reload=True)
