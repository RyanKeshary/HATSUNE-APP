from typing import Optional
from app.hardware.signal_interface import SignalPacket, SignalSource


class EEGSource(SignalSource):
    """
    Experimental placeholder for future EEG integration.

    Strictly scoped to predefined imagined-speech or communication-intent
    research paradigms. Does not claim or perform unrestricted thought decoding.
    """

    source_type = "eeg_experimental"
    is_simulated = False

    def is_available(self) -> bool:
        return False

    def acquire(
        self,
        duration_sec: float = 1.0,
        session_id: Optional[str] = None,
        **kwargs,
    ) -> SignalPacket:
        raise RuntimeError(
            "EEG experimental source is not active. Valid EEG acquisition hardware "
            "and predefined task calibration are required."
        )
