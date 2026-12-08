from typing import Optional
from app.hardware.signal_interface import SignalPacket, SignalSource


SERIAL_PROTOCOL_SPEC = {
    "protocol_name": "HATSUNE_EMG_V1",
    "baud_rate": 115200,
    "default_sample_rate_hz": 1000,
    "channels": ["masseter", "orbicularis_oris", "zygomaticus", "temporalis"],
    "frame_format": "HATSUNE_EMG_V1,<timestamp_ms>,<ch0_mv>,<ch1_mv>,<ch2_mv>,<ch3_mv>\\n",
    "target_mcu": "ESP32 + 12-bit/16-bit ADC front-end with instrumentation amplifier",
}


class SerialEMGSource(SignalSource):
    """Future hardware-ready serial sEMG acquisition source (ESP32/ADC)."""

    source_type = "serial_emg"
    is_simulated = False

    def __init__(self, port: str = "COM3", baud_rate: int = 115200) -> None:
        self.port = port
        self.baud_rate = baud_rate
        self._connected = False

    def is_available(self) -> bool:
        return self._connected

    def acquire(
        self,
        duration_sec: float = 1.0,
        session_id: Optional[str] = None,
        **kwargs,
    ) -> SignalPacket:
        raise RuntimeError(
            f"Serial sEMG hardware is not connected on {self.port}. "
            "Use synthetic_emg for simulation or connect an ESP32 sEMG front-end."
        )
