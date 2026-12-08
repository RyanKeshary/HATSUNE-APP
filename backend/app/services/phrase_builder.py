from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models.db_models import VocabularyItem


PHRASE_TEMPLATES: Dict[str, Dict[str, str]] = {
    "NEED+WATER": {
        "en": "I need some water, please.",
        "hi": "कृपया मुझे थोड़ा पानी चाहिए।",
        "mr": "कृपया मला थोडे पाणी हवे आहे.",
    },
    "NEED+HELP": {
        "en": "I need help right now.",
        "hi": "मुझे अभी मदद चाहिए।",
        "mr": "मला आत्ता मदतीची गरज आहे.",
    },
    "HELLO+HELP": {
        "en": "Hello, could you please help me?",
        "hi": "नमस्ते, क्या आप कृपया मेरी मदद कर सकते हैं?",
        "mr": "नमस्कार, तुम्ही कृपया मला मदत करू शकता का?",
    },
}


def build_context_phrase(
    db: Session,
    words: List[str],
    language: str = "en",
) -> Dict[str, object]:
    """
    Build a suggested context-aware phrase from confirmed words without
    silently altering user intent. Always returns both raw words and suggestion.
    """
    cleaned = [w.strip().upper() for w in words if w.strip()]
    if not cleaned:
        return {
            "raw_words": [],
            "suggested_phrase": "",
            "language": language,
            "is_template_match": False,
        }

    # Check multi-word combinations (last 2 words or full sequence)
    joined_key = "+".join(cleaned)
    pair_key = "+".join(cleaned[-2:]) if len(cleaned) >= 2 else joined_key

    for key in (joined_key, pair_key):
        if key in PHRASE_TEMPLATES:
            return {
                "raw_words": cleaned,
                "suggested_phrase": PHRASE_TEMPLATES[key].get(
                    language, PHRASE_TEMPLATES[key]["en"]
                ),
                "language": language,
                "is_template_match": True,
            }

    # Single word lookup from vocabulary table
    if len(cleaned) == 1:
        item: Optional[VocabularyItem] = (
            db.query(VocabularyItem).filter(VocabularyItem.word == cleaned[0]).first()
        )
        if item:
            if language == "hi" and item.hindi_text:
                return {
                    "raw_words": cleaned,
                    "suggested_phrase": item.hindi_text,
                    "language": language,
                    "is_template_match": True,
                }
            if language == "mr" and item.marathi_text:
                return {
                    "raw_words": cleaned,
                    "suggested_phrase": item.marathi_text,
                    "language": language,
                    "is_template_match": True,
                }
            if item.preferred_phrase:
                return {
                    "raw_words": cleaned,
                    "suggested_phrase": item.preferred_phrase,
                    "language": language,
                    "is_template_match": True,
                }

    # Fallback: preserve exact confirmed sequence cleanly
    fallback = " ".join(w.capitalize() for w in cleaned) + "."
    return {
        "raw_words": cleaned,
        "suggested_phrase": fallback,
        "language": language,
        "is_template_match": False,
    }
