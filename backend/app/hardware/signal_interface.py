from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Dict, List, Optional


@dataclass
class SignalPacket:
    """Common biosignal packet produced by all signal sources."""

    source_type: str
    sample_rate: int
    timestamp: str
    channel_names: List[str]
    samples: List[List[float]]  # shape: [n_channels][n_samples]
    session_id: str
    is_simulated: bool
    metadata: Dict[str, object] = field(default_factory=dict)

    @staticmethod
    def utc_timestamp() -> str:
        return datetime.now(timezone.utc).isoformat()


class SignalSource(ABC):
    """Abstract interface for biosignal acquisition sources."""

    source_type: str
    is_simulated: bool

    @abstractmethod
    def is_available(self) -> bool:
        """Return True if this signal source is currently operational."""

    @abstractmethod
    def acquire(
        self,
        duration_sec: float = 1.0,
        session_id: Optional[str] = None,
        **kwargs,
    ) -> SignalPacket:
        """Acquire a window of biosignal samples."""
