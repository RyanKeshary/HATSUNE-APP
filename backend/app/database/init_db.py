from sqlalchemy.orm import Session
from app.database.session import Base, engine, SessionLocal
from app.models.db_models import ApplicationSetting, User, VocabularyItem


DEFAULT_VOCABULARY = [
    {
        "word": "HELLO",
        "category": "Basic communication",
        "preferred_phrase": "Hello, I would like to communicate.",
        "hindi_text": "नमस्ते, मैं बात करना चाहता हूँ।",
        "marathi_text": "नमस्कार, मला संवाद साधायचा आहे.",
        "is_default": True,
    },
    {
        "word": "HELP",
        "category": "Emergency",
        "preferred_phrase": "I need help right now.",
        "hindi_text": "मुझे अभी मदद चाहिए।",
        "marathi_text": "मला आत्ता मदतीची गरज आहे.",
        "is_default": True,
    },
    {
        "word": "WATER",
        "category": "Needs",
        "preferred_phrase": "I need some water, please.",
        "hindi_text": "कृपया मुझे थोड़ा पानी चाहिए।",
        "marathi_text": "कृपया मला थोडे पाणी हवे आहे.",
        "is_default": True,
    },
    {
        "word": "YES",
        "category": "Basic communication",
        "preferred_phrase": "Yes, that is correct.",
        "hindi_text": "हाँ, यह सही है।",
        "marathi_text": "होय, ते बरोबर आहे.",
        "is_default": True,
    },
    {
        "word": "NO",
        "category": "Basic communication",
        "preferred_phrase": "No, thank you.",
        "hindi_text": "नहीं, धन्यवाद।",
        "marathi_text": "नाही, धन्यवाद.",
        "is_default": True,
    },
]

DEFAULT_SETTINGS = {
    "preferred_language": "en",
    "reduced_motion": False,
    "performance_mode": "standard",
    "signal_source": "synthetic_emg",
    "theme": "midnight_neuro",
}


def seed_initial_data(db: Session) -> None:
    """Seed default user, initial 5 vocabulary classes, and application settings."""
    if db.query(User).count() == 0:
        db.add(User(id=1, name="Researcher", preferred_language="en"))

    for item in DEFAULT_VOCABULARY:
        exists = (
            db.query(VocabularyItem)
            .filter(VocabularyItem.word == item["word"])
            .first()
        )
        if not exists:
            db.add(VocabularyItem(**item))

    for key, value in DEFAULT_SETTINGS.items():
        exists = (
            db.query(ApplicationSetting)
            .filter(ApplicationSetting.key == key)
            .first()
        )
        if not exists:
            db.add(ApplicationSetting(key=key, value_json=value))

    db.commit()


def init_db() -> None:
    """Create database tables and seed initial data if absent."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()
