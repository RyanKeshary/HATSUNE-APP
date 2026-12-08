import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.ml.dataset import build_synthetic_dataset
from app.ml.feature_extraction import extract_features
from app.ml.preprocessing import preprocess_signal
from app.ml.signal_generator import SyntheticSignalSource
from app.models.db_models import SignalSample, VocabularyItem
from app.schemas.hatsune import (
    DatasetGenerateRequest,
    FeaturesRequest,
    PreprocessRequest,
    SimulationGenerateRequest,
    SimulationRecordRequest,
)

router = APIRouter(tags=["Simulation & Signal Processing"])
_synthetic_source = SyntheticSignalSource()


@router.post("/simulation/generate")
def generate_simulation(payload: SimulationGenerateRequest):
    packet = _synthetic_source.acquire(
        duration_sec=payload.duration_sec,
        word=payload.word,
        sample_rate=payload.sample_rate,
        amplitude=payload.amplitude,
        noise_level=payload.noise_level,
        seed=payload.seed,
    )
    feats = extract_features(packet.samples, packet.channel_names)
    return {
        "source_type": packet.source_type,
        "is_simulated": packet.is_simulated,
        "sample_rate": packet.sample_rate,
        "timestamp": packet.timestamp,
        "session_id": packet.session_id,
        "channel_names": packet.channel_names,
        "samples": packet.samples,
        "metadata": packet.metadata,
        "features": feats,
    }


@router.post("/simulation/record")
def record_simulation(
    payload: SimulationRecordRequest,
    db: Session = Depends(get_db),
):
    word = payload.word.strip().upper()
    vocab = None
    if payload.vocabulary_item_id:
        vocab = (
            db.query(VocabularyItem)
            .filter(VocabularyItem.id == payload.vocabulary_item_id)
            .first()
        )
    if not vocab:
        vocab = db.query(VocabularyItem).filter(VocabularyItem.word == word).first()
    if not vocab:
        raise HTTPException(
            status_code=404,
            detail=f"Vocabulary word '{word}' not found. Add it first.",
        )

    packet = _synthetic_source.acquire(
        duration_sec=payload.duration_sec,
        word=word,
        sample_rate=payload.sample_rate,
        amplitude=payload.amplitude,
        noise_level=payload.noise_level,
        seed=payload.seed,
    )
    prep = preprocess_signal(packet.samples, sample_rate=packet.sample_rate)
    feats = extract_features(prep["processed_samples"], packet.channel_names)

    sample = SignalSample(
        vocabulary_item_id=vocab.id,
        source_type="synthetic_emg",
        is_simulated=True,
        sample_rate=packet.sample_rate,
        duration_sec=payload.duration_sec,
        channel_count=len(packet.channel_names),
        quality_score=feats["quality"]["quality_score"],
        features_json={
            "summary": feats["summary"],
            "feature_vector": feats["feature_vector"],
        },
        raw_preview_json=[ch[:120] for ch in packet.samples],
    )
    db.add(sample)
    db.commit()
    db.refresh(sample)

    return {
        "id": sample.id,
        "word": vocab.word,
        "is_simulated": True,
        "quality": feats["quality"],
        "session_id": str(uuid.uuid4()),
    }


@router.post("/dataset/generate")
def generate_dataset(
    payload: DatasetGenerateRequest,
    db: Session = Depends(get_db),
):
    words = payload.words or [
        v.word for v in db.query(VocabularyItem).order_by(VocabularyItem.id).all()
    ]
    if len(words) < 2:
        words = ["HELLO", "HELP", "WATER", "YES", "NO"]
    _, _, meta = build_synthetic_dataset(
        words=words,
        samples_per_class=payload.samples_per_class,
        noise_level=payload.noise_level,
        seed=payload.seed,
    )
    return {
        **meta,
        "note": "Dataset generated from synthetic sEMG profiles for research validation.",
    }


@router.get("/dataset/summary")
def get_dataset_summary(db: Session = Depends(get_db)):
    vocab_items = db.query(VocabularyItem).order_by(VocabularyItem.id).all()
    total_recorded = db.query(SignalSample).count()
    simulated_recorded = (
        db.query(SignalSample).filter(SignalSample.is_simulated.is_(True)).count()
    )
    real_recorded = total_recorded - simulated_recorded
    per_word = []
    for item in vocab_items:
        count = (
            db.query(SignalSample)
            .filter(SignalSample.vocabulary_item_id == item.id)
            .count()
        )
        per_word.append({"word": item.word, "recorded_samples": count})

    return {
        "vocabulary_count": len(vocab_items),
        "total_recorded_samples": total_recorded,
        "simulated_samples": simulated_recorded,
        "real_samples": real_recorded,
        "per_word": per_word,
    }


@router.post("/signal/preprocess")
def run_preprocessing(payload: PreprocessRequest):
    if not payload.samples or not payload.samples[0]:
        raise HTTPException(status_code=400, detail="Signal samples cannot be empty.")
    return preprocess_signal(
        samples=payload.samples,
        sample_rate=payload.sample_rate,
        baseline_correction=payload.baseline_correction,
        bandpass=payload.bandpass,
        lowcut_hz=payload.lowcut_hz,
        highcut_hz=payload.highcut_hz,
        notch_50hz=payload.notch_50hz,
        normalize=payload.normalize,
        smooth_window=payload.smooth_window,
    )


@router.post("/signal/features")
def run_feature_extraction(payload: FeaturesRequest):
    if not payload.samples or not payload.samples[0]:
        raise HTTPException(status_code=400, detail="Signal samples cannot be empty.")
    return extract_features(payload.samples, payload.channel_names)
