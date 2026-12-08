from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.db_models import CommunicationSession, Prediction
from app.schemas.hatsune import (
    CommunicationSessionCreate,
    PhraseBuildRequest,
    PredictionFeedbackRequest,
)
from app.services.phrase_builder import build_context_phrase

router = APIRouter(tags=["Communication & History"])


@router.post("/communication/session")
def create_communication_session(
    payload: CommunicationSessionCreate,
    db: Session = Depends(get_db),
):
    session = CommunicationSession(
        user_id=1,
        source_type=payload.source_type,
        is_simulated=(payload.source_type == "synthetic_emg"),
        language=payload.language,
        constructed_sentence=payload.constructed_sentence or "",
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return {
        "session_id": session.id,
        "source_type": session.source_type,
        "is_simulated": session.is_simulated,
        "language": session.language,
        "created_at": session.created_at.isoformat(),
    }


@router.post("/communication/feedback")
def record_prediction_feedback(
    payload: PredictionFeedbackRequest,
    db: Session = Depends(get_db),
):
    pred = (
        db.query(Prediction).filter(Prediction.id == payload.prediction_id).first()
    )
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction record not found.")

    pred.status = payload.status
    if payload.communication_session_id:
        pred.communication_session_id = payload.communication_session_id
        if payload.status == "confirmed":
            comm = (
                db.query(CommunicationSession)
                .filter(CommunicationSession.id == payload.communication_session_id)
                .first()
            )
            if comm:
                existing = (comm.constructed_sentence or "").strip()
                comm.constructed_sentence = (
                    f"{existing} {pred.predicted_word}".strip()
                )
    db.commit()
    return {
        "prediction_id": pred.id,
        "word": pred.predicted_word,
        "status": pred.status,
    }


@router.post("/communication/phrase")
def build_phrase(payload: PhraseBuildRequest, db: Session = Depends(get_db)):
    return build_context_phrase(db, payload.words, payload.language)


@router.post("/communication/session/{session_id}/end")
def end_communication_session(
    session_id: int,
    sentence: str = "",
    db: Session = Depends(get_db),
):
    comm = (
        db.query(CommunicationSession)
        .filter(CommunicationSession.id == session_id)
        .first()
    )
    if not comm:
        raise HTTPException(status_code=404, detail="Session not found.")
    if sentence:
        comm.constructed_sentence = sentence
    comm.ended_at = datetime.now(timezone.utc)
    db.commit()
    return {"session_id": comm.id, "ended_at": comm.ended_at.isoformat()}


@router.get("/history")
def get_history(limit: int = 50, db: Session = Depends(get_db)):
    predictions = (
        db.query(Prediction)
        .order_by(Prediction.id.desc())
        .limit(limit)
        .all()
    )
    sessions = (
        db.query(CommunicationSession)
        .order_by(CommunicationSession.id.desc())
        .limit(limit)
        .all()
    )
    return {
        "predictions": [
            {
                "id": p.id,
                "predicted_word": p.predicted_word,
                "confidence": p.confidence,
                "alternatives": p.alternatives_json or [],
                "status": p.status,
                "source_type": p.source_type,
                "is_simulated": p.is_simulated,
                "model_name": p.model_name,
                "created_at": p.created_at.isoformat(),
            }
            for p in predictions
        ],
        "sessions": [
            {
                "id": s.id,
                "source_type": s.source_type,
                "is_simulated": s.is_simulated,
                "constructed_sentence": s.constructed_sentence or "",
                "language": s.language,
                "created_at": s.created_at.isoformat(),
                "ended_at": s.ended_at.isoformat() if s.ended_at else None,
            }
            for s in sessions
        ],
    }
