from typing import Dict, List
import numpy as np
from app.ml.signal_generator import FACIAL_CHANNELS


def extract_channel_features(channel: np.ndarray, zc_threshold: float = 0.02) -> Dict[str, float]:
    """Compute standard time-domain EMG features for one channel."""
    if channel.size == 0:
        return {"mav": 0.0, "rms": 0.0, "variance": 0.0, "waveform_length": 0.0, "zero_crossings": 0.0}

    mav = float(np.mean(np.abs(channel)))
    rms = float(np.sqrt(np.mean(np.square(channel))))
    variance = float(np.var(channel))
    wl = float(np.sum(np.abs(np.diff(channel)))) if channel.size > 1 else 0.0

    # Zero crossings with dead-zone threshold to ignore micro-noise
    if channel.size > 1:
        c1 = channel[:-1]
        c2 = channel[1:]
        sign_change = (c1 * c2) < 0
        amp_diff = np.abs(c1 - c2) >= zc_threshold
        zc = float(np.sum(sign_change & amp_diff))
    else:
        zc = 0.0

    return {
        "mav": round(mav, 6),
        "rms": round(rms, 6),
        "variance": round(variance, 6),
        "waveform_length": round(wl, 6),
        "zero_crossings": round(zc, 2),
    }


def compute_signal_quality(arr: np.ndarray) -> Dict[str, object]:
    """Estimate signal quality (0-1) from dynamic range, flatline check, and SNR proxy."""
    if arr.size == 0:
        return {"quality_score": 0.0, "label": "Poor", "warnings": ["Empty signal"]}

    warnings: List[str] = []
    stds = np.std(arr, axis=1)
    peaks = np.max(np.abs(arr), axis=1)

    if np.any(stds < 1e-4):
        warnings.append("Near-flatline channel detected")
    if np.any(peaks > 12.0):
        warnings.append("High peak amplitude / potential clipping")

    # Heuristic SNR proxy: ratio of active 90th-percentile envelope to 20th-percentile floor
    abs_arr = np.abs(arr)
    p90 = float(np.percentile(abs_arr, 90))
    p20 = float(np.percentile(abs_arr, 20)) + 1e-5
    snr_proxy = p90 / p20
    score = float(np.clip((snr_proxy - 1.2) / 6.0, 0.15, 0.99))
    if warnings:
        score = min(score, 0.55)

    label = "Good" if score >= 0.72 else "Fair" if score >= 0.45 else "Poor"
    return {
        "quality_score": round(score, 3),
        "label": label,
        "snr_proxy": round(snr_proxy, 2),
        "warnings": warnings,
    }


def extract_features(
    samples: List[List[float]],
    channel_names: List[str] | None = None,
) -> Dict[str, object]:
    """
    Extract per-channel and aggregated time-domain features:
    MAV, RMS, Variance, Waveform Length, Zero Crossings.
    """
    arr = np.asarray(samples, dtype=np.float64)
    if arr.ndim == 1:
        arr = arr[np.newaxis, :]

    names = channel_names or FACIAL_CHANNELS[: arr.shape[0]]
    per_channel: Dict[str, Dict[str, float]] = {}
    feature_vector: List[float] = []

    for idx in range(arr.shape[0]):
        ch_name = names[idx] if idx < len(names) else f"channel_{idx}"
        feats = extract_channel_features(arr[idx])
        per_channel[ch_name] = feats
        feature_vector.extend([
            feats["mav"],
            feats["rms"],
            feats["variance"],
            feats["waveform_length"],
            feats["zero_crossings"],
        ])

    # Summary averages across channels
    summary = {
        metric: round(
            float(np.mean([ch[metric] for ch in per_channel.values()])), 6
        )
        for metric in ("mav", "rms", "variance", "waveform_length", "zero_crossings")
    }

    # Include temporal window split ratios (first half vs second half RMS) for richer ML discrimination
    half = arr.shape[1] // 2
    for idx in range(arr.shape[0]):
        first_rms = float(np.sqrt(np.mean(np.square(arr[idx, :half])))) if half > 0 else 0.0
        second_rms = float(np.sqrt(np.mean(np.square(arr[idx, half:])))) if half > 0 else 0.0
        feature_vector.extend([round(first_rms, 6), round(second_rms, 6)])

    quality = compute_signal_quality(arr)

    return {
        "per_channel": per_channel,
        "summary": summary,
        "feature_vector": feature_vector,
        "quality": quality,
    }
