from fastapi.testclient import TestClient
from app.main import app


def test_full_ml_and_communication_api_workflow():
    with TestClient(app) as client:
        # 1. Vocabulary list & add
        vocab_res = client.get("/api/vocabulary")
        assert vocab_res.status_code == 200
        words = [item["word"] for item in vocab_res.json()["items"]]
        assert "HELLO" in words

        # 2. Simulation generate
        sim_res = client.post(
            "/api/simulation/generate",
            json={"word": "WATER", "duration_sec": 1.0, "seed": 42},
        )
        assert sim_res.status_code == 200
        sim_data = sim_res.json()
        assert sim_data["is_simulated"] is True
        assert len(sim_data["samples"]) == 4

        # 3. Train Random Forest & SVM
        train_res = client.post(
            "/api/model/train",
            json={
                "algorithms": ["random_forest", "svm"],
                "samples_per_class": 12,
                "seed": 42,
            },
        )
        assert train_res.status_code == 200
        train_data = train_res.json()
        assert train_data["is_simulated_data"] is True
        assert len(train_data["models"]) == 2
        assert train_data["active_model_id"] is not None

        # 4. Predict using active model
        pred_res = client.post(
            "/api/predict",
            json={
                "samples": sim_data["samples"],
                "sample_rate": 1000,
                "source_type": "synthetic_emg",
                "is_simulated": True,
            },
        )
        assert pred_res.status_code == 200
        pred_data = pred_res.json()
        assert "predicted_word" in pred_data
        assert 0.0 <= pred_data["confidence"] <= 1.0
        assert pred_data["is_simulated"] is True
        assert "inference_trace" in pred_data
        assert len(pred_data["inference_trace"]["channel_contributions"]) == 4
        assert len(pred_data["inference_trace"]["class_probabilities"]) >= 2
        assert "decision_summary" in pred_data["inference_trace"]

        # 5. Communication session & feedback & phrase builder
        sess_res = client.post(
            "/api/communication/session",
            json={"source_type": "synthetic_emg", "language": "en"},
        )
        assert sess_res.status_code == 200
        sess_id = sess_res.json()["session_id"]

        fb_res = client.post(
            "/api/communication/feedback",
            json={
                "prediction_id": pred_data["prediction_id"],
                "status": "confirmed",
                "communication_session_id": sess_id,
            },
        )
        assert fb_res.status_code == 200
        assert fb_res.json()["status"] == "confirmed"

        phrase_res = client.post(
            "/api/communication/phrase",
            json={"words": ["NEED", "WATER"], "language": "en"},
        )
        assert phrase_res.status_code == 200
        assert "water" in phrase_res.json()["suggested_phrase"].lower()

        # 6. Calibration add & status & delete
        cal_res = client.post(
            "/api/calibration/add",
            json={"word": "HELLO", "seed": 5},
        )
        assert cal_res.status_code == 200
        sample_id = cal_res.json()["sample_id"]

        cal_status = client.get("/api/calibration/status")
        assert cal_status.status_code == 200

        del_res = client.delete(f"/api/calibration/sample/{sample_id}")
        assert del_res.status_code == 200

        # 7. Analytics & Settings
        ana_res = client.get("/api/analytics/summary")
        assert ana_res.status_code == 200
        assert ana_res.json()["total_predictions"] >= 1

        set_res = client.get("/api/settings")
        assert set_res.status_code == 200
        assert "settings" in set_res.json()
