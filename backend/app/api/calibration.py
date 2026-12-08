from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.ml.feature_extraction import extract_features
from app.ml.preprocessing import preprocess_signal
from app.ml.signal_generator import SyntheticSignalSource
from app.models.db_models import CalibrationSession, SignalSample, VocabularyItem
from app.schemas.hatsune import CalibrationAddRequest

router = APIRouter(tags=["Personal Calibration"])
_synthetic_source = SyntheticSignalSource()


@router.post("/calibration/add")
def add_calibration_sample(
    payload: CalibrationAddRequest,
    db: Session = Depends(get_db),
):
    word = payload.word.strip().upper()
    vocab = db.query(VocabularyItem).filter(VocabularyItem.word == word).first()
    if not vocab:
        raise HTTPException(
            status_code=404,
            detail=f"Vocabulary word '{word}' does not exist. Create it in Vocabulary first.",
        )

    is_simulated = payload.source_type == "synthetic_emg" or payload.is_simulated
    session = (
        db.query(CalibrationSession)
        .filter(
            CalibrationSession.status == "active",
            CalibrationSession.is_simulated.is_(is_simulated),
        )
        .order_by(CalibrationSession.id.desc())
        .first()
    )
    if not session:
        session = CalibrationSession(
            user_id=1,
            source_type=payload.source_type,
            is_simulated=is_simulated,
            status="active",
        )
        db.add(session)
        db.flush()

    if payload.samples is not None:
        raw_samples = payload.samples
    else:
        packet = _synthetic_source.acquire(
            word=word,
            sample_rate=payload.sample_rate,
            amplitude=payload.amplitude,
            noise_level=payload.noise_level,
            seed=payload.seed,
        )
        raw_samples = packet.samples

    prep = preprocess_signal(raw_samples, sample_rate=payload.sample_rate)
    feats = extract_features(prep["processed_samples"])

    sample = SignalSample(
        vocabulary_item_id=vocab.id,
        calibration_session_id=session.id,
        source_type=payload.source_type,
        is_simulated=is_simulated,
        sample_rate=payload.sample_rate,
        duration_sec=round(len(raw_samples[0]) / max(payload.sample_rate, 1), 2),
        channel_count=len(raw_samples),
        quality_score=feats["quality"]["quality_score"],
        features_json={
            "summary": feats["summary"],
            "feature_vector": feats["feature_vector"],
        },
        raw_preview_json=[ch[:120] for ch in raw_samples],
    )
    db.add(sample)
    db.commit()
    db.refresh(sample)

    return {
        "sample_id": sample.id,
        "calibration_session_id": session.id,
        "word": vocab.word,
        "source_type": sample.source_type,
        "is_simulated": sample.is_simulated,
        "quality": feats["quality"],
        "created_at": sample.created_at.isoformat(),
    }


@router.get("/calibration/status")
def get_calibration_status(db: Session = Depends(get_db)):
    vocab_items = db.query(VocabularyItem).order_by(VocabularyItem.id).all()
    latest_session = (
        db.query(CalibrationSession)
        .order_by(CalibrationSession.id.desc())
        .first()
    )

    words_status = []
    for item in vocab_items:
        samples = (
            db.query(SignalSample)
            .filter(SignalSample.vocabulary_item_id == item.id)
            .order_by(SignalSample.id.desc())
            .all()
        )
        sim_count = sum(1 for s in samples if s.is_simulated)
        real_count = len(samples) - sim_count
        avg_quality = (
            round(sum(s.quality_score for s in samples) / len(samples), 3)
            if samples
            else 0.0
        )
        words_status.append(
            {
                "vocabulary_id": item.id,
                "word": item.word,
                "category": item.category,
                "total_samples": len(samples),
                "simulated_samples": sim_count,
                "real_samples": real_count,
                "average_quality": avg_quality,
                "calibrated": len(samples) >= 5,
                "samples": [
                    {
                        "id": s.id,
                        "source_type": s.source_type,
                        "is_simulated": s.is_simulated,
                        "quality_score": s.quality_score,
                        "created_at": s.created_at.isoformat(),
                    }
                    for s in samples[:10]
                ],
            }
        )

    return {
        "last_calibration_date": (
            latest_session.created_at.isoformat() if latest_session else None
        ),
        "recommended_min_samples_per_word": 5,
        "words": words_status,
    }


@router.delete("/calibration/sample/{sample_id}")
def delete_calibration_sample(sample_id: int, db: Session = Depends(get_db)):
    sample = db.query(SignalSample).filter(SignalSample.id == sample_id).first()
    if not sample:
        raise HTTPException(status_code=404, detail="Sample not found.")
    db.delete(sample)
    db.commit()
    return {"status": "deleted", "sample_id": sample_id}
