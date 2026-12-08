from typing import Dict, List, Optional, Tuple
import numpy as np
from sqlalchemy.orm import Session
from app.ml.feature_extraction import extract_features
from app.ml.preprocessing import preprocess_signal
from app.ml.signal_generator import generate_synthetic_emg
from app.models.db_models import SignalSample, VocabularyItem


def build_synthetic_dataset(
    words: List[str],
    samples_per_class: int = 20,
    duration_sec: float = 1.0,
    sample_rate: int = 1000,
    noise_level: float = 0.08,
    seed: int = 42,
) -> Tuple[np.ndarray, np.ndarray, Dict[str, object]]:
    """
    Generate a labelled synthetic sEMG feature dataset for ML training/evaluation.
    All samples are strictly marked as simulated.
    """
    rng = np.random.default_rng(seed)
    X_rows: List[List[float]] = []
    y_rows: List[str] = []

    cleaned_words = [w.strip().upper() for w in words if w.strip()]
    for word in cleaned_words:
        for _ in range(samples_per_class):
            sample_seed = int(rng.integers(0, 2_000_000_000))
            amp = float(rng.uniform(0.75, 1.35))
            noise = float(max(0.02, noise_level * rng.uniform(0.7, 1.4)))
            _, raw = generate_synthetic_emg(
                word=word,
                duration_sec=duration_sec,
                sample_rate=sample_rate,
                amplitude=amp,
                noise_level=noise,
                seed=sample_seed,
            )
            prep = preprocess_signal(
                raw.tolist(),
                sample_rate=sample_rate,
                baseline_correction=True,
                bandpass=True,
                notch_50hz=True,
                normalize=True,
            )
            feats = extract_features(prep["processed_samples"])
            X_rows.append(feats["feature_vector"])
            y_rows.append(word)

    X = np.asarray(X_rows, dtype=np.float64)
    y = np.asarray(y_rows, dtype=object)

    validate_dataset(X, y)

    metadata = {
        "is_simulated": True,
        "source_type": "synthetic_emg",
        "total_samples": int(len(y)),
        "classes": sorted(list(set(cleaned_words))),
        "samples_per_class": samples_per_class,
        "feature_count": int(X.shape[1]) if X.ndim == 2 else 0,
        "seed": seed,
    }
    return X, y, metadata


def load_calibration_dataset(
    db: Session,
    include_simulated: bool = True,
) -> Tuple[Optional[np.ndarray], Optional[np.ndarray], Dict[str, object]]:
    """Load persisted calibration samples from SQLite if available."""
    query = db.query(SignalSample, VocabularyItem).join(
        VocabularyItem, SignalSample.vocabulary_item_id == VocabularyItem.id
    )
    if not include_simulated:
        query = query.filter(SignalSample.is_simulated.is_(False))

    rows = query.all()
    if not rows:
        return None, None, {"total_samples": 0, "classes": []}

    X_rows: List[List[float]] = []
    y_rows: List[str] = []
    has_simulated = False
    for sample, vocab in rows:
        if sample.features_json and "feature_vector" in sample.features_json:
            X_rows.append(sample.features_json["feature_vector"])
            y_rows.append(vocab.word)
            if sample.is_simulated:
                has_simulated = True

    if not X_rows:
        return None, None, {"total_samples": 0, "classes": []}

    X = np.asarray(X_rows, dtype=np.float64)
    y = np.asarray(y_rows, dtype=object)
    return X, y, {
        "total_samples": int(len(y)),
        "classes": sorted(list(set(y_rows))),
        "is_simulated": has_simulated,
    }


def validate_dataset(X: np.ndarray, y: np.ndarray) -> None:
    """Validate dataset shape, finite values, and minimum class diversity."""
    if X.size == 0 or y.size == 0:
        raise ValueError("Dataset is empty.")
    if not np.all(np.isfinite(X)):
        raise ValueError("Dataset contains NaN or infinite feature values.")
    unique_classes, counts = np.unique(y, return_counts=True)
    if len(unique_classes) < 2:
        raise ValueError("At least 2 vocabulary classes are required for classification.")
    if np.any(counts < 4):
        raise ValueError("Each vocabulary class requires at least 4 samples for stratified evaluation.")
