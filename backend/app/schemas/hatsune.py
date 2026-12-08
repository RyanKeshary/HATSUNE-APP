from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class SimulationGenerateRequest(BaseModel):
    word: str = Field(default="HELLO", min_length=1, max_length=64)
    duration_sec: float = Field(default=1.0, ge=0.25, le=5.0)
    sample_rate: int = Field(default=1000, ge=250, le=4000)
    amplitude: float = Field(default=1.0, ge=0.1, le=5.0)
    noise_level: float = Field(default=0.08, ge=0.0, le=1.0)
    seed: Optional[int] = None
    include_mains_hum: bool = True


class SimulationRecordRequest(SimulationGenerateRequest):
    vocabulary_item_id: Optional[int] = None


class DatasetGenerateRequest(BaseModel):
    words: Optional[List[str]] = None
    samples_per_class: int = Field(default=20, ge=5, le=100)
    noise_level: float = Field(default=0.08, ge=0.01, le=0.5)
    seed: int = 42


class PreprocessRequest(BaseModel):
    samples: List[List[float]]
    sample_rate: int = Field(default=1000, ge=250, le=4000)
    baseline_correction: bool = True
    bandpass: bool = True
    lowcut_hz: float = Field(default=20.0, ge=1.0, le=200.0)
    highcut_hz: float = Field(default=450.0, ge=50.0, le=1500.0)
    notch_50hz: bool = True
    normalize: bool = True
    smooth_window: int = Field(default=0, ge=0, le=51)


class FeaturesRequest(BaseModel):
    samples: List[List[float]]
    channel_names: Optional[List[str]] = None


class TrainModelRequest(BaseModel):
    algorithms: List[str] = Field(default=["random_forest", "svm"])
    samples_per_class: int = Field(default=24, ge=8, le=100)
    test_size: float = Field(default=0.25, ge=0.15, le=0.4)
    noise_level: float = Field(default=0.08, ge=0.01, le=0.5)
    seed: int = 42
    include_calibration: bool = True
    preferred_algorithm: Optional[str] = None


class ActivateModelRequest(BaseModel):
    model_id: int


class PredictRequest(BaseModel):
    samples: List[List[float]]
    sample_rate: int = Field(default=1000, ge=250, le=4000)
    source_type: str = "synthetic_emg"
    is_simulated: bool = True
    communication_session_id: Optional[int] = None


class PredictionFeedbackRequest(BaseModel):
    prediction_id: int
    status: str = Field(pattern="^(confirmed|rejected)$")
    communication_session_id: Optional[int] = None


class CommunicationSessionCreate(BaseModel):
    source_type: str = "synthetic_emg"
    language: str = "en"
    constructed_sentence: Optional[str] = ""


class PhraseBuildRequest(BaseModel):
    words: List[str]
    language: str = Field(default="en", pattern="^(en|hi|mr)$")


class CalibrationAddRequest(BaseModel):
    word: str = Field(min_length=1, max_length=64)
    samples: Optional[List[List[float]]] = None
    sample_rate: int = Field(default=1000, ge=250, le=4000)
    source_type: str = "synthetic_emg"
    is_simulated: bool = True
    amplitude: float = Field(default=1.0, ge=0.1, le=5.0)
    noise_level: float = Field(default=0.08, ge=0.0, le=1.0)
    seed: Optional[int] = None


class VocabularyCreateRequest(BaseModel):
    word: str = Field(min_length=1, max_length=64)
    category: str = Field(default="Basic communication", max_length=64)
    preferred_phrase: Optional[str] = Field(default=None, max_length=256)
    hindi_text: Optional[str] = Field(default=None, max_length=256)
    marathi_text: Optional[str] = Field(default=None, max_length=256)


class VocabularyUpdateRequest(BaseModel):
    word: Optional[str] = Field(default=None, min_length=1, max_length=64)
    category: Optional[str] = Field(default=None, max_length=64)
    preferred_phrase: Optional[str] = Field(default=None, max_length=256)
    hindi_text: Optional[str] = Field(default=None, max_length=256)
    marathi_text: Optional[str] = Field(default=None, max_length=256)


class SettingsUpdateRequest(BaseModel):
    settings: Dict[str, Any]
