import hashlib
import uuid
from typing import Dict, List, Optional, Tuple
import numpy as np
from app.hardware.signal_interface import SignalPacket, SignalSource

FACIAL_CHANNELS: List[str] = [
    "masseter",
    "orbicularis_oris",
    "zygomaticus",
    "temporalis",
]

# Configurable synthetic class profiles:
# (channel_weights, burst_centers_sec_norm, burst_widths_norm, carrier_freqs_hz)
WORD_PROFILES: Dict[str, Tuple[List[float], List[float], List[float], List[float]]] = {
    "HELLO": ([0.65, 1.00, 0.85, 0.45], [0.28, 0.68], [0.10, 0.12], [68.0, 92.0, 115.0, 58.0]),
    "HELP": ([1.00, 0.78, 0.55, 0.90], [0.22, 0.52, 0.78], [0.08, 0.09, 0.08], [105.0, 128.0, 84.0, 118.0]),
    "WATER": ([0.55, 0.95, 0.60, 0.40], [0.32, 0.72], [0.14, 0.13], [54.0, 76.0, 62.0, 48.0]),
    "YES": ([0.45, 0.65, 1.00, 0.50], [0.45], [0.16], [82.0, 96.0, 132.0, 70.0]),
    "NO": ([0.85, 0.92, 0.35, 0.72], [0.35, 0.62], [0.09, 0.09], [112.0, 88.0, 52.0, 98.0]),
}


def _profile_for_word(word: str) -> Tuple[List[float], List[float], List[float], List[float]]:
    key = word.strip().upper()
    if key in WORD_PROFILES:
        return WORD_PROFILES[key]

    # Deterministic synthetic profile for user-added vocabulary words
    digest = hashlib.sha256(key.encode("utf-8")).digest()
    weights = [0.35 + (digest[i] / 255.0) * 0.65 for i in range(4)]
    n_bursts = 1 + (digest[4] % 3)
    centers = sorted([0.2 + (digest[5 + i] / 255.0) * 0.6 for i in range(n_bursts)])
    widths = [0.08 + (digest[8 + i] / 255.0) * 0.09 for i in range(n_bursts)]
    freqs = [50.0 + (digest[12 + i] / 255.0) * 90.0 for i in range(4)]
    return weights, centers, widths, freqs


def generate_synthetic_emg(
    word: str = "HELLO",
    duration_sec: float = 1.0,
    sample_rate: int = 1000,
    amplitude: float = 1.0,
    noise_level: float = 0.08,
    seed: Optional[int] = None,
    include_mains_hum: bool = True,
) -> Tuple[np.ndarray, np.ndarray]:
    """
    Generate a configurable 4-channel synthetic sEMG signal.

    Returns (time_axis_sec, signals[4, n_samples]).
    Note: Synthetic patterns are research approximations for software validation
    and do not reproduce the full complexity of real human facial EMG.
    """
    rng = np.random.default_rng(seed)
    n_samples = max(int(round(duration_sec * sample_rate)), 64)
    t = np.linspace(0.0, duration_sec, n_samples, endpoint=False)
    t_norm = t / max(duration_sec, 1e-6)

    weights, centers, widths, freqs = _profile_for_word(word)
    signals = np.zeros((len(FACIAL_CHANNELS), n_samples), dtype=np.float64)

    for ch_idx in range(len(FACIAL_CHANNELS)):
        envelope = np.zeros(n_samples, dtype=np.float64)
        for c, w in zip(centers, widths):
            shift = rng.normal(0.0, 0.018)
            envelope += np.exp(-0.5 * ((t_norm - (c + shift)) / w) ** 2)
        envelope = np.clip(envelope, 0.0, 1.35)

        # Simulated motor unit action potential (MUAP) train via multi-band carrier + stochastic burst
        f0 = freqs[ch_idx]
        phase1 = rng.uniform(0, 2 * np.pi)
        phase2 = rng.uniform(0, 2 * np.pi)
        carrier = (
            0.55 * np.sin(2 * np.pi * f0 * t + phase1)
            + 0.30 * np.sin(2 * np.pi * (f0 * 1.73) * t + phase2)
            + 0.25 * rng.normal(0.0, 1.0, size=n_samples)
        )

        # Subtle baseline wander + optional 50 Hz powerline interference for preprocessing demo
        baseline_drift = 0.04 * np.sin(2 * np.pi * 0.6 * t + ch_idx)
        mains_hum = (
            0.035 * np.sin(2 * np.pi * 50.0 * t + 0.4 * ch_idx)
            if include_mains_hum
            else 0.0
        )
        white_noise = rng.normal(0.0, noise_level, size=n_samples)

        ch_signal = (
            amplitude * weights[ch_idx] * envelope * carrier
            + baseline_drift
            + mains_hum
            + white_noise
        )
        signals[ch_idx] = ch_signal

    return t, signals


class SyntheticSignalSource(SignalSource):
    """Configurable synthetic sEMG signal source."""

    source_type = "synthetic_emg"
    is_simulated = True

    def is_available(self) -> bool:
        return True

    def acquire(
        self,
        duration_sec: float = 1.0,
        session_id: Optional[str] = None,
        word: str = "HELLO",
        sample_rate: int = 1000,
        amplitude: float = 1.0,
        noise_level: float = 0.08,
        seed: Optional[int] = None,
        **kwargs,
    ) -> SignalPacket:
        _, signals = generate_synthetic_emg(
            word=word,
            duration_sec=duration_sec,
            sample_rate=sample_rate,
            amplitude=amplitude,
            noise_level=noise_level,
            seed=seed,
        )
        return SignalPacket(
            source_type=self.source_type,
            sample_rate=sample_rate,
            timestamp=SignalPacket.utc_timestamp(),
            channel_names=list(FACIAL_CHANNELS),
            samples=np.round(signals, 6).tolist(),
            session_id=session_id or str(uuid.uuid4()),
            is_simulated=True,
            metadata={
                "target_word": word.strip().upper(),
                "amplitude": amplitude,
                "noise_level": noise_level,
                "seed": seed,
            },
        )
