from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.init_db import seed_initial_data
from app.database.session import get_db
from app.models.db_models import (
    ApplicationSetting,
    CalibrationSession,
    CommunicationSession,
    ModelVersion,
    Prediction,
    SignalSample,
    TrainingSession,
)
from app.schemas.hatsune import SettingsUpdateRequest

router = APIRouter(tags=["Analytics & Settings"])


@router.get("/analytics/summary")
def get_analytics_summary(db: Session = Depends(get_db)):
    predictions = db.query(Prediction).order_by(Prediction.id.asc()).all()
    sessions = db.query(CommunicationSession).all()
    training_sessions = (
        db.query(TrainingSession).order_by(TrainingSession.id.asc()).all()
    )
    samples = db.query(SignalSample).order_by(SignalSample.id.asc()).all()

    total_predictions = len(predictions)
    confirmed = sum(1 for p in predictions if p.status == "confirmed")
    rejected = sum(1 for p in predictions if p.status == "rejected")
    avg_confidence = (
        round(sum(p.confidence for p in predictions) / total_predictions, 4)
        if total_predictions > 0
        else 0.0
    )

    word_counts = Counter(p.predicted_word for p in predictions)
    vocabulary_usage = [
        {"word": word, "count": count} for word, count in word_counts.most_common(12)
    ]

    confidence_trend = [
        {
            "index": idx + 1,
            "word": p.predicted_word,
            "confidence": round(p.confidence * 100, 1),
            "status": p.status,
            "created_at": p.created_at.isoformat(),
        }
        for idx, p in enumerate(predictions[-30:])
    ]

    quality_trend = [
        {
            "index": idx + 1,
            "quality_score": round(s.quality_score * 100, 1),
            "is_simulated": s.is_simulated,
            "created_at": s.created_at.isoformat(),
        }
        for idx, s in enumerate(samples[-30:])
    ]

    model_history = [
        {
            "id": t.id,
            "algorithm": t.algorithm,
            "accuracy": round(t.accuracy * 100, 1),
            "f1_score": round(t.f1_score * 100, 1),
            "is_simulated_data": t.is_simulated_data,
            "created_at": t.created_at.isoformat(),
        }
        for t in training_sessions
    ]

    return {
        "total_sessions": len(sessions),
        "total_predictions": total_predictions,
        "confirmed_predictions": confirmed,
        "rejected_predictions": rejected,
        "average_confidence": avg_confidence,
        "vocabulary_usage": vocabulary_usage,
        "confidence_trend": confidence_trend,
        "quality_trend": quality_trend,
        "model_history": model_history,
        "total_calibration_samples": len(samples),
    }


@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    rows = db.query(ApplicationSetting).all()
    return {"settings": {row.key: row.value_json for row in rows}}


@router.put("/settings")
def update_settings(payload: SettingsUpdateRequest, db: Session = Depends(get_db)):
    for key, value in payload.settings.items():
        row = (
            db.query(ApplicationSetting)
            .filter(ApplicationSetting.key == key)
            .first()
        )
        if row:
            row.value_json = value
        else:
            db.add(ApplicationSetting(key=key, value_json=value))
    db.commit()
    rows = db.query(ApplicationSetting).all()
    return {"settings": {row.key: row.value_json for row in rows}}


@router.delete("/data/reset")
def reset_user_data(db: Session = Depends(get_db)):
    """Clear stored predictions, communication sessions, calibration samples, and training records."""
    db.query(Prediction).delete()
    db.query(CommunicationSession).delete()
    db.query(SignalSample).delete()
    db.query(CalibrationSession).delete()
    db.query(ModelVersion).delete()
    db.query(TrainingSession).delete()
    db.commit()
    seed_initial_data(db)
    return {"status": "reset_complete"}
