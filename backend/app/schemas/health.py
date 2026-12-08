from typing import Dict
from pydantic import BaseModel


class SignalSourceAvailability(BaseModel):
    available: bool
    is_simulated: bool
    status_label: str
    notes: str


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    database_connected: bool
    signal_sources: Dict[str, SignalSourceAvailability]
