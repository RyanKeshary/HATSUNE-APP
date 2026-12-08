import numpy as np
import pytest
from app.hardware.eeg_source import EEGSource
from app.hardware.serial_reader import SerialEMGSource
from app.ml.feature_extraction import extract_features
from app.ml.preprocessing import preprocess_signal
from app.ml.signal_generator import SyntheticSignalSource, generate_synthetic_emg


def test_synthetic_signal_determinism():
    _, sig1 = generate_synthetic_emg(word="HELLO", seed=123)
    _, sig2 = generate_synthetic_emg(word="HELLO", seed=123)
    assert sig1.shape == (4, 1000)
    assert np.allclose(sig1, sig2)

    source = SyntheticSignalSource()
    pkt = source.acquire(word="WATER", seed=99)
    assert pkt.is_simulated is True
    assert pkt.source_type == "synthetic_emg"
    assert len(pkt.samples) == 4


def test_preprocessing_modifies_signal():
    _, raw = generate_synthetic_emg(word="HELP", noise_level=0.1, seed=7)
    result = preprocess_signal(
        raw.tolist(),
        sample_rate=1000,
        baseline_correction=True,
        bandpass=True,
        notch_50hz=True,
        normalize=True,
    )
    processed = np.asarray(result["processed_samples"])
    assert processed.shape == raw.shape
    assert not np.allclose(processed, raw)
    # Z-score normalized channels should have near-zero mean and near-unit std
    assert np.all(np.abs(np.mean(processed, axis=1)) < 0.05)


def test_feature_extraction_numerical_output():
    _, raw = generate_synthetic_emg(word="YES", seed=11)
    feats = extract_features(raw.tolist())
    summary = feats["summary"]
    assert summary["mav"] > 0
    assert summary["rms"] > 0
    assert summary["variance"] > 0
    assert summary["waveform_length"] > 0
    assert summary["zero_crossings"] >= 0
    assert len(feats["feature_vector"]) == 4 * 5 + 4 * 2
    assert 0.0 <= feats["quality"]["quality_score"] <= 1.0


def test_unavailable_hardware_sources():
    serial_src = SerialEMGSource()
    eeg_src = EEGSource()
    assert serial_src.is_available() is False
    assert eeg_src.is_available() is False
    with pytest.raises(RuntimeError):
        serial_src.acquire()
    with pytest.raises(RuntimeError):
        eeg_src.acquire()
