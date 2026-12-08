from fastapi import APIRouter
from app.core.config import settings
from app.database.session import check_db_connection
from app.schemas.health import HealthResponse, SignalSourceAvailability

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return backend health, database status, and signal source availability."""
    db_ok = check_db_connection()
    return HealthResponse(
        status="healthy" if db_ok else "degraded",
        service=settings.PROJECT_NAME,
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        database_connected=db_ok,
        signal_sources={
            "synthetic_emg": SignalSourceAvailability(
                available=True,
                is_simulated=True,
                status_label="Ready (Simulated)",
                notes="Configurable synthetic sEMG generator for research and testing.",
            ),
            "serial_emg": SignalSourceAvailability(
                available=False,
                is_simulated=False,
                status_label="Unavailable (Hardware Not Connected)",
                notes="Future ESP32/ADC serial sEMG acquisition interface.",
            ),
            "eeg_experimental": SignalSourceAvailability(
                available=False,
                is_simulated=False,
                status_label="Experimental / Future Extension",
                notes="Reserved for predefined imagined-speech task protocols only.",
            ),
        },
    )
