from typing import Dict, List, Optional
import numpy as np
from scipy.signal import butter, filtfilt, iirnotch


def preprocess_signal(
    samples: List[List[float]],
    sample_rate: int = 1000,
    baseline_correction: bool = True,
    bandpass: bool = True,
    lowcut_hz: float = 20.0,
    highcut_hz: float = 450.0,
    notch_50hz: bool = True,
    normalize: bool = True,
    smooth_window: int = 0,
) -> Dict[str, object]:
    """
    Apply configurable sEMG signal conditioning:
    1. Baseline (DC offset) correction
    2. Band-pass Butterworth filter (default 20-450 Hz)
    3. 50 Hz notch filter for powerline interference
    4. Z-score / peak-safe normalization
    5. Optional moving-average smoothing
    """
    arr = np.asarray(samples, dtype=np.float64)
    if arr.ndim == 1:
        arr = arr[np.newaxis, :]

    n_channels, n_samples = arr.shape
    processed = arr.copy()
    nyquist = 0.5 * sample_rate
    applied_steps: List[str] = []

    if baseline_correction:
        processed = processed - np.mean(processed, axis=1, keepdims=True)
        applied_steps.append("baseline_correction")

    # Bandpass requires enough samples for filtfilt padding
    if bandpass and n_samples > 18:
        low = max(1.0, min(lowcut_hz, nyquist - 5.0))
        high = min(highcut_hz, nyquist - 1.0)
        if high > low + 1.0:
            b, a = butter(4, [low / nyquist, high / nyquist], btype="band")
            processed = filtfilt(b, a, processed, axis=1)
            applied_steps.append(f"bandpass_{low:.0f}_{high:.0f}hz")

    if notch_50hz and nyquist > 52.0 and n_samples > 12:
        b_n, a_n = iirnotch(50.0 / nyquist, Q=30.0)
        processed = filtfilt(b_n, a_n, processed, axis=1)
        applied_steps.append("notch_50hz")

    if normalize:
        std = np.std(processed, axis=1, keepdims=True)
        std = np.where(std < 1e-8, 1.0, std)
        processed = processed / std
        applied_steps.append("zscore_normalize")

    if smooth_window and smooth_window > 1:
        k = min(int(smooth_window), n_samples)
        kernel = np.ones(k, dtype=np.float64) / k
        for i in range(n_channels):
            processed[i] = np.convolve(processed[i], kernel, mode="same")
        applied_steps.append(f"moving_avg_{k}")

    return {
        "processed_samples": np.round(processed, 6).tolist(),
        "applied_steps": applied_steps,
        "sample_rate": sample_rate,
        "assumptions": (
            "Defaults (20-450 Hz Butterworth bandpass, 50 Hz notch, 1000 Hz sample rate) "
            "are standard research starting points and not universal physiological constants."
        ),
    }
