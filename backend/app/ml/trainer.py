from datetime import datetime, timezone
from typing import Dict, List, Optional
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sqlalchemy.orm import Session
from app.ml.dataset import build_synthetic_dataset, load_calibration_dataset, validate_dataset
from app.ml.evaluation import evaluate_predictions
from app.ml.model_manager import save_model_bundle
from app.models.db_models import ModelVersion, TrainingSession, VocabularyItem


def _build_estimator(algorithm: str, seed: int) -> Pipeline:
    if algorithm == "random_forest":
        clf = RandomForestClassifier(
            n_estimators=120,
            max_depth=12,
            random_state=seed,
        )
    elif algorithm == "svm":
        clf = SVC(
            kernel="rbf",
            C=1.5,
            gamma="scale",
            probability=True,
            random_state=seed,
        )
    else:
        raise ValueError(f"Unsupported algorithm: {algorithm}")

    return Pipeline([("scaler", StandardScaler()), ("classifier", clf)])


def train_and_evaluate_models(
    db: Session,
    algorithms: Optional[List[str]] = None,
    samples_per_class: int = 24,
    test_size: float = 0.25,
    noise_level: float = 0.08,
    seed: int = 42,
    include_calibration: bool = True,
    preferred_algorithm: Optional[str] = None,
) -> Dict[str, object]:
    """
    Train Random Forest and/or SVM classifiers on stratified train/test splits,
    evaluate without data leakage, persist via Joblib, and record in SQLite.
    """
    algos = algorithms or ["random_forest", "svm"]

    vocab_words = [v.word for v in db.query(VocabularyItem).order_by(VocabularyItem.id).all()]
    if len(vocab_words) < 2:
        vocab_words = ["HELLO", "HELP", "WATER", "YES", "NO"]

    X, y, ds_meta = build_synthetic_dataset(
        words=vocab_words,
        samples_per_class=samples_per_class,
        noise_level=noise_level,
        seed=seed,
    )

    calibration_added = 0
    if include_calibration:
        X_cal, y_cal, _ = load_calibration_dataset(db, include_simulated=True)
        if X_cal is not None and y_cal is not None and X_cal.shape[1] == X.shape[1]:
            X = np.vstack([X, X_cal])
            y = np.concatenate([y, y_cal])
            calibration_added = int(len(y_cal))

    validate_dataset(X, y)
    labels = sorted(list(set(y.tolist())))

    # Stratified split prevents data leakage between training and testing sets
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, stratify=y, random_state=seed
    )

    results = []
    timestamp_tag = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")

    # Deactivate existing active models before activating the new winner
    db.query(ModelVersion).update({ModelVersion.is_active: False})

    best_f1 = -1.0
    best_model_id: Optional[int] = None
    preferred_model_id: Optional[int] = None

    for algo in algos:
        pipeline = _build_estimator(algo, seed)
        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)
        metrics = evaluate_predictions(y_test, y_pred, labels)

        training_row = TrainingSession(
            algorithm=algo,
            dataset_source="synthetic_emg",
            is_simulated_data=True,
            sample_count=int(len(y)),
            class_count=len(labels),
            accuracy=metrics["accuracy"],
            precision=metrics["precision"],
            recall=metrics["recall"],
            f1_score=metrics["f1_score"],
            metrics_json={
                **metrics,
                "train_samples": int(len(y_train)),
                "test_samples": int(len(y_test)),
                "calibration_samples_included": calibration_added,
                "seed": seed,
            },
            status="completed",
        )
        db.add(training_row)
        db.flush()

        model_name = f"hatsune_{algo}_{timestamp_tag}"
        artifact_path = save_model_bundle(
            f"{model_name}.joblib",
            {
                "pipeline": pipeline,
                "classes": labels,
                "algorithm": algo,
                "model_name": model_name,
                "is_simulated_data": True,
                "trained_at": datetime.now(timezone.utc).isoformat(),
                "metrics": metrics,
            },
        )

        version_row = ModelVersion(
            training_session_id=training_row.id,
            name=model_name,
            algorithm=algo,
            artifact_path=artifact_path,
            is_active=False,
            is_simulated_data=True,
            classes_json=labels,
        )
        db.add(version_row)
        db.flush()

        if metrics["f1_score"] > best_f1:
            best_f1 = metrics["f1_score"]
            best_model_id = version_row.id
        if preferred_algorithm and algo == preferred_algorithm:
            preferred_model_id = version_row.id

        results.append(
            {
                "model_id": version_row.id,
                "model_name": model_name,
                "algorithm": algo,
                "is_simulated_data": True,
                "metrics": metrics,
            }
        )

    active_id = preferred_model_id or best_model_id
    if active_id is not None:
        active_row = db.query(ModelVersion).filter(ModelVersion.id == active_id).first()
        if active_row:
            active_row.is_active = True

    db.commit()

    return {
        "status": "completed",
        "is_simulated_data": True,
        "dataset": {
            **ds_meta,
            "total_samples": int(len(y)),
            "calibration_samples_included": calibration_added,
            "train_samples": int(len(y_train)),
            "test_samples": int(len(y_test)),
        },
        "models": results,
        "active_model_id": active_id,
        "disclaimer": (
            "Metrics reflect performance on synthetic sEMG data only and must not "
            "be interpreted as real-world physiological accuracy."
        ),
    }
