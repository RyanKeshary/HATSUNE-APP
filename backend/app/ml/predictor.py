from typing import Dict, List, Optional
import numpy as np
from sqlalchemy.orm import Session
from app.ml.feature_extraction import extract_features
from app.ml.model_manager import load_model_bundle
from app.ml.preprocessing import preprocess_signal
from app.models.db_models import ModelVersion


def get_active_model_record(db: Session) -> Optional[ModelVersion]:
    return (
        db.query(ModelVersion)
        .filter(ModelVersion.is_active.is_(True))
        .order_by(ModelVersion.id.desc())
        .first()
    )


def predict_from_samples(
    db: Session,
    samples: List[List[float]],
    sample_rate: int = 1000,
    is_simulated: bool = True,
) -> Dict[str, object]:
    """
    Preprocess raw/incoming samples, extract features, run active Joblib model,
    and return prediction with a transparent ML inference trace.
    """
    model_row = get_active_model_record(db)
    if not model_row:
        raise ValueError(
            "No trained model is currently active. Please train a model in Model Training first."
        )

    bundle = load_model_bundle(model_row.artifact_path)
    if not bundle:
        raise ValueError(
            f"Saved model artifact not found at {model_row.artifact_path}. Please retrain."
        )

    prep = preprocess_signal(
        samples,
        sample_rate=sample_rate,
        baseline_correction=True,
        bandpass=True,
        notch_50hz=True,
        normalize=True,
    )
    feats = extract_features(prep["processed_samples"])
    raw_feats = extract_features(samples)
    vector = np.asarray([feats["feature_vector"]], dtype=np.float64)

    pipeline = bundle["pipeline"]
    classes: List[str] = list(pipeline.classes_)
    probs = pipeline.predict_proba(vector)[0]

    ranked = sorted(
        zip(classes, probs.tolist()),
        key=lambda item: item[1],
        reverse=True,
    )
    top_word, top_conf = ranked[0]
    second_word, second_conf = ranked[1] if len(ranked) > 1 else ("N/A", 0.0)
    margin = round(float(top_conf - second_conf), 4)

    alternatives = [
        {"word": word, "confidence": round(float(prob), 4)}
        for word, prob in ranked[1:4]
    ]

    # Compute per-channel relative activation share from raw (un-normalized) RMS
    raw_per_ch = raw_feats["per_channel"]
    total_rms = sum(ch["rms"] for ch in raw_per_ch.values()) or 1e-6
    channel_contributions = []
    for ch_name, ch_vals in raw_per_ch.items():
        share = ch_vals["rms"] / total_rms
        channel_contributions.append(
            {
                "channel": ch_name,
                "rms": ch_vals["rms"],
                "mav": ch_vals["mav"],
                "waveform_length": ch_vals["waveform_length"],
                "zero_crossings": ch_vals["zero_crossings"],
                "activation_share": round(float(share), 4),
            }
        )
    channel_contributions.sort(key=lambda c: c["activation_share"], reverse=True)

    lead_ch = channel_contributions[0] if channel_contributions else None
    second_ch = channel_contributions[1] if len(channel_contributions) > 1 else None
    lead_desc = (
        f"{lead_ch['channel']} ({lead_ch['activation_share'] * 100:.0f}% RMS share)"
        if lead_ch
        else "facial channels"
    )
    second_desc = (
        f" and {second_ch['channel']} ({second_ch['activation_share'] * 100:.0f}%)"
        if second_ch
        else ""
    )

    decision_summary = (
        f"Conditioned {len(samples)} sEMG channels ({', '.join(prep['applied_steps'])}). "
        f"Dominant muscle activation in {lead_desc}{second_desc}. "
        f"{model_row.algorithm.replace('_', ' ').upper()} scored {top_word} at "
        f"{top_conf * 100:.1f}% vs {second_word} at {second_conf * 100:.1f}% "
        f"(decision margin +{margin * 100:.1f}%)."
    )

    return {
        "predicted_word": str(top_word),
        "confidence": round(float(top_conf), 4),
        "alternatives": alternatives,
        "model_name": model_row.name,
        "algorithm": model_row.algorithm,
        "is_simulated": is_simulated,
        "signal_quality": feats["quality"],
        "features_summary": feats["summary"],
        "inference_trace": {
            "preprocessing_steps": prep["applied_steps"],
            "channel_contributions": channel_contributions,
            "class_probabilities": [
                {"word": str(w), "probability": round(float(p), 4)}
                for w, p in ranked
            ],
            "decision_margin": margin,
            "confidence_tier": (
                "High" if top_conf >= 0.75 else "Moderate" if top_conf >= 0.5 else "Low"
            ),
            "decision_summary": decision_summary,
        },
    }
