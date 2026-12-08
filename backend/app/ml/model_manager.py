from pathlib import Path
from typing import Any, Dict, Optional
import joblib
from app.core.config import settings


def get_model_dir() -> Path:
    path = Path(settings.MODEL_DIR)
    path.mkdir(parents=True, exist_ok=True)
    return path


def save_model_bundle(filename: str, bundle: Dict[str, Any]) -> str:
    """Persist a trained scikit-learn pipeline and metadata using Joblib."""
    target = get_model_dir() / filename
    joblib.dump(bundle, target)
    return str(target)


def load_model_bundle(artifact_path: str) -> Optional[Dict[str, Any]]:
    """Load a persisted Joblib model bundle from disk."""
    path = Path(artifact_path)
    if not path.exists():
        return None
    return joblib.load(path)
