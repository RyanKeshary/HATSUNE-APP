from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.ml.predictor import get_active_model_record, predict_from_samples
from app.ml.trainer import train_and_evaluate_models
from app.models.db_models import ModelVersion, Prediction, TrainingSession
from app.schemas.hatsune import ActivateModelRequest, PredictRequest, TrainModelRequest

router = APIRouter(tags=["Machine Learning & Prediction"])


@router.post("/model/train")
def train_models(payload: TrainModelRequest, db: Session = Depends(get_db)):
    try:
        return train_and_evaluate_models(
            db=db,
            algorithms=payload.algorithms,
            samples_per_class=payload.samples_per_class,
            test_size=payload.test_size,
            noise_level=payload.noise_level,
            seed=payload.seed,
            include_calibration=payload.include_calibration,
            preferred_algorithm=payload.preferred_algorithm,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/model/status")
def get_model_status(db: Session = Depends(get_db)):
    active = get_active_model_record(db)
    versions = (
        db.query(ModelVersion).order_by(ModelVersion.id.desc()).limit(10).all()
    )
    return {
        "has_active_model": active is not None,
        "active_model": (
            {
                "id": active.id,
                "name": active.name,
                "algorithm": active.algorithm,
                "is_simulated_data": active.is_simulated_data,
                "classes": active.classes_json,
                "created_at": active.created_at.isoformat(),
            }
            if active
            else None
        ),
        "available_models": [
            {
                "id": v.id,
                "name": v.name,
                "algorithm": v.algorithm,
                "is_active": v.is_active,
                "is_simulated_data": v.is_simulated_data,
                "classes": v.classes_json,
                "created_at": v.created_at.isoformat(),
            }
            for v in versions
        ],
    }


@router.get("/model/metrics")
def get_model_metrics(db: Session = Depends(get_db)):
    sessions = (
        db.query(TrainingSession)
        .order_by(TrainingSession.id.desc())
        .limit(10)
        .all()
    )
    return {
        "sessions": [
            {
                "id": s.id,
                "algorithm": s.algorithm,
                "dataset_source": s.dataset_source,
                "is_simulated_data": s.is_simulated_data,
                "sample_count": s.sample_count,
                "class_count": s.class_count,
                "accuracy": s.accuracy,
                "precision": s.precision,
                "recall": s.recall,
                "f1_score": s.f1_score,
                "metrics": s.metrics_json,
                "created_at": s.created_at.isoformat(),
            }
            for s in sessions
        ]
    }


@router.post("/model/activate")
def activate_model(payload: ActivateModelRequest, db: Session = Depends(get_db)):
    target = (
        db.query(ModelVersion).filter(ModelVersion.id == payload.model_id).first()
    )
    if not target:
        raise HTTPException(status_code=404, detail="Model version not found.")
    db.query(ModelVersion).update({ModelVersion.is_active: False})
    target.is_active = True
    db.commit()
    return {"status": "activated", "model_id": target.id, "name": target.name}


@router.post("/predict")
def run_prediction(payload: PredictRequest, db: Session = Depends(get_db)):
    if not payload.samples or not payload.samples[0]:
        raise HTTPException(status_code=400, detail="Signal samples cannot be empty.")
    try:
        result = predict_from_samples(
            db=db,
            samples=payload.samples,
            sample_rate=payload.sample_rate,
            is_simulated=payload.is_simulated,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    pred_row = Prediction(
        communication_session_id=payload.communication_session_id,
        predicted_word=result["predicted_word"],
        confidence=result["confidence"],
        alternatives_json=result["alternatives"],
        status="pending",
        source_type=payload.source_type,
        is_simulated=payload.is_simulated,
        model_name=result["model_name"],
    )
    db.add(pred_row)
    db.commit()
    db.refresh(pred_row)

    return {
        "prediction_id": pred_row.id,
        **result,
    }
