from typing import List
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from backend.models.database import get_db, SavedKeyword, AlertLog
from backend.models.schemas import Keyword, KeywordCreate, KeywordUpdate, AlertLogSchema
from backend.scheduler import evaluate_keyword_sentiment

router = APIRouter(prefix="/api/keywords", tags=["keywords"])

@router.get("", response_model=List[Keyword])
def get_keywords(db: Session = Depends(get_db)):
    """
    Get all watchlisted keywords with their historical snapshots and alert lists.
    """
    return db.query(SavedKeyword).all()

@router.post("", response_model=Keyword)
def add_keyword(kw_in: KeywordCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """
    Add a keyword to the watchlist. Evaluates initial sentiment snapshot right away.
    """
    keyword_clean = kw_in.keyword.strip().lower()
    
    if not keyword_clean:
        raise HTTPException(status_code=400, detail="Keyword cannot be empty.")
        
    existing = db.query(SavedKeyword).filter(SavedKeyword.keyword == keyword_clean).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Keyword '{keyword_clean}' is already in the watchlist.")
        
    # Save watchlist record
    db_kw = SavedKeyword(
        keyword=keyword_clean,
        alert_threshold=kw_in.alert_threshold,
        alert_email=kw_in.alert_email
    )
    db.add(db_kw)
    db.commit()
    db.refresh(db_kw)
    
    # Run initial analysis in background so endpoint returns quickly
    background_tasks.add_task(evaluate_keyword_sentiment, db, db_kw)
    
    return db_kw

@router.put("/{keyword_id}", response_model=Keyword)
def update_keyword(keyword_id: int, kw_update: KeywordUpdate, db: Session = Depends(get_db)):
    """
    Updates the alert threshold and email for a watched keyword.
    """
    db_kw = db.query(SavedKeyword).filter(SavedKeyword.id == keyword_id).first()
    if not db_kw:
        raise HTTPException(status_code=404, detail="Keyword not found.")
        
    if kw_update.alert_threshold is not None:
        db_kw.alert_threshold = kw_update.alert_threshold
    else:
        db_kw.alert_threshold = None
        
    if kw_update.alert_email is not None:
        db_kw.alert_email = kw_update.alert_email
    else:
        db_kw.alert_email = None
        
    db.commit()
    db.refresh(db_kw)
    return db_kw

@router.delete("/{keyword_id}")
def remove_keyword(keyword_id: int, db: Session = Depends(get_db)):
    """
    Removes a keyword from the watchlist (cascades snapshots & alerts).
    """
    db_kw = db.query(SavedKeyword).filter(SavedKeyword.id == keyword_id).first()
    if not db_kw:
        raise HTTPException(status_code=404, detail="Keyword not found.")
        
    db.delete(db_kw)
    db.commit()
    return {"detail": "Keyword successfully removed from watchlist."}

@router.get("/alerts", response_model=List[AlertLogSchema])
def get_alerts(db: Session = Depends(get_db)):
    """
    Fetch all active/unresolved sentiment alerts.
    """
    alerts = db.query(AlertLog).filter(AlertLog.resolved == False).order_by(AlertLog.timestamp.desc()).all()
    # Map the keyword text manually for client side convenience
    out = []
    for a in alerts:
        schema_dict = AlertLogSchema.model_validate(a)
        schema_dict.keyword_text = a.keyword.keyword if a.keyword else "deleted"
        out.append(schema_dict)
    return out

@router.post("/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: int, db: Session = Depends(get_db)):
    """
    Mark an alert as resolved/dismissed.
    """
    alert = db.query(AlertLog).filter(AlertLog.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert log not found.")
        
    alert.resolved = True
    db.commit()
    return {"detail": "Alert marked as resolved."}
