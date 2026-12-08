from fastapi.testclient import TestClient
from app.main import app


def test_health_endpoint():
    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "HATSUNE"
    assert data["database_connected"] is True
    assert data["signal_sources"]["synthetic_emg"]["available"] is True
    assert data["signal_sources"]["synthetic_emg"]["is_simulated"] is True
    assert data["signal_sources"]["serial_emg"]["available"] is False
    assert data["signal_sources"]["eeg_experimental"]["available"] is False
