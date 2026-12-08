from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.database.session import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, default="Researcher")
    preferred_language = Column(String(16), nullable=False, default="en")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    calibration_sessions = relationship(
        "CalibrationSession", back_populates="user", cascade="all, delete-orphan"
    )
    communication_sessions = relationship(
        "CommunicationSession", back_populates="user", cascade="all, delete-orphan"
    )


class VocabularyItem(Base):
    __tablename__ = "vocabulary_items"

    id = Column(Integer, primary_key=True, index=True)
    word = Column(String(64), unique=True, nullable=False, index=True)
    category = Column(String(64), nullable=False, default="Basic communication")
    preferred_phrase = Column(String(256), nullable=True)
    hindi_text = Column(String(256), nullable=True)
    marathi_text = Column(String(256), nullable=True)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    signal_samples = relationship(
        "SignalSample", back_populates="vocabulary_item", cascade="all, delete-orphan"
    )


class CalibrationSession(Base):
    __tablename__ = "calibration_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, default=1)
    source_type = Column(String(32), nullable=False, default="synthetic_emg")
    is_simulated = Column(Boolean, nullable=False, default=True)
    status = Column(String(32), nullable=False, default="active")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="calibration_sessions")
    samples = relationship(
        "SignalSample",
        back_populates="calibration_session",
        cascade="all, delete-orphan",
    )


class SignalSample(Base):
    __tablename__ = "signal_samples"

    id = Column(Integer, primary_key=True, index=True)
    vocabulary_item_id = Column(
        Integer, ForeignKey("vocabulary_items.id"), nullable=False, index=True
    )
    calibration_session_id = Column(
        Integer, ForeignKey("calibration_sessions.id"), nullable=True
    )
    source_type = Column(String(32), nullable=False, default="synthetic_emg")
    is_simulated = Column(Boolean, nullable=False, default=True)
    sample_rate = Column(Integer, nullable=False, default=1000)
    duration_sec = Column(Float, nullable=False, default=1.0)
    channel_count = Column(Integer, nullable=False, default=4)
    quality_score = Column(Float, nullable=False, default=1.0)
    features_json = Column(JSON, nullable=True)
    raw_preview_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    vocabulary_item = relationship("VocabularyItem", back_populates="signal_samples")
    calibration_session = relationship(
        "CalibrationSession", back_populates="samples"
    )


class TrainingSession(Base):
    __tablename__ = "training_sessions"

    id = Column(Integer, primary_key=True, index=True)
    algorithm = Column(String(64), nullable=False)
    dataset_source = Column(String(32), nullable=False, default="synthetic_emg")
    is_simulated_data = Column(Boolean, nullable=False, default=True)
    sample_count = Column(Integer, nullable=False, default=0)
    class_count = Column(Integer, nullable=False, default=0)
    accuracy = Column(Float, nullable=False, default=0.0)
    precision = Column(Float, nullable=False, default=0.0)
    recall = Column(Float, nullable=False, default=0.0)
    f1_score = Column(Float, nullable=False, default=0.0)
    metrics_json = Column(JSON, nullable=True)
    status = Column(String(32), nullable=False, default="completed")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    model_versions = relationship(
        "ModelVersion", back_populates="training_session", cascade="all, delete-orphan"
    )


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    training_session_id = Column(
        Integer, ForeignKey("training_sessions.id"), nullable=False
    )
    name = Column(String(128), nullable=False)
    algorithm = Column(String(64), nullable=False)
    artifact_path = Column(String(512), nullable=False)
    is_active = Column(Boolean, nullable=False, default=False)
    is_simulated_data = Column(Boolean, nullable=False, default=True)
    classes_json = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    training_session = relationship(
        "TrainingSession", back_populates="model_versions"
    )


class CommunicationSession(Base):
    __tablename__ = "communication_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, default=1)
    source_type = Column(String(32), nullable=False, default="synthetic_emg")
    is_simulated = Column(Boolean, nullable=False, default=True)
    constructed_sentence = Column(Text, nullable=True)
    language = Column(String(16), nullable=False, default="en")
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    ended_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="communication_sessions")
    predictions = relationship(
        "Prediction",
        back_populates="communication_session",
        cascade="all, delete-orphan",
    )


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    communication_session_id = Column(
        Integer, ForeignKey("communication_sessions.id"), nullable=True
    )
    predicted_word = Column(String(64), nullable=False)
    confidence = Column(Float, nullable=False)
    alternatives_json = Column(JSON, nullable=True)
    status = Column(String(32), nullable=False, default="pending")
    source_type = Column(String(32), nullable=False, default="synthetic_emg")
    is_simulated = Column(Boolean, nullable=False, default=True)
    model_name = Column(String(128), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    communication_session = relationship(
        "CommunicationSession", back_populates="predictions"
    )


class ApplicationSetting(Base):
    __tablename__ = "application_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(64), unique=True, nullable=False, index=True)
    value_json = Column(JSON, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )
