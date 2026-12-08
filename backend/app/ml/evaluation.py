from typing import Dict, List
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)


def evaluate_predictions(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    labels: List[str],
) -> Dict[str, object]:
    """Compute comprehensive classification metrics (never accuracy alone)."""
    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, average="macro", zero_division=0))
    rec = float(recall_score(y_true, y_pred, average="macro", zero_division=0))
    f1 = float(f1_score(y_true, y_pred, average="macro", zero_division=0))
    cm = confusion_matrix(y_true, y_pred, labels=labels).tolist()

    report = classification_report(
        y_true, y_pred, labels=labels, output_dict=True, zero_division=0
    )
    per_class = []
    for label in labels:
        entry = report.get(label, {})
        per_class.append(
            {
                "label": label,
                "precision": round(float(entry.get("precision", 0.0)), 4),
                "recall": round(float(entry.get("recall", 0.0)), 4),
                "f1_score": round(float(entry.get("f1-score", 0.0)), 4),
                "support": int(entry.get("support", 0)),
            }
        )

    return {
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "labels": labels,
        "confusion_matrix": cm,
        "per_class": per_class,
    }
