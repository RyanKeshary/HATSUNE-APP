from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.db_models import SignalSample, VocabularyItem
from app.schemas.hatsune import VocabularyCreateRequest, VocabularyUpdateRequest

router = APIRouter(tags=["Vocabulary Management"])


def _serialize_vocab(item: VocabularyItem, sample_count: int) -> dict:
    return {
        "id": item.id,
        "word": item.word,
        "category": item.category,
        "preferred_phrase": item.preferred_phrase,
        "hindi_text": item.hindi_text,
        "marathi_text": item.marathi_text,
        "is_default": item.is_default,
        "sample_count": sample_count,
        "calibrated": sample_count >= 5,
        "created_at": item.created_at.isoformat(),
    }


@router.get("/vocabulary")
def list_vocabulary(db: Session = Depends(get_db)):
    items = db.query(VocabularyItem).order_by(VocabularyItem.id).all()
    results = []
    for item in items:
        count = (
            db.query(SignalSample)
            .filter(SignalSample.vocabulary_item_id == item.id)
            .count()
        )
        results.append(_serialize_vocab(item, count))
    return {"items": results}


@router.post("/vocabulary", status_code=201)
def create_vocabulary_item(
    payload: VocabularyCreateRequest,
    db: Session = Depends(get_db),
):
    word = payload.word.strip().upper()
    existing = db.query(VocabularyItem).filter(VocabularyItem.word == word).first()
    if existing:
        raise HTTPException(
            status_code=409, detail=f"Vocabulary word '{word}' already exists."
        )

    item = VocabularyItem(
        word=word,
        category=payload.category,
        preferred_phrase=payload.preferred_phrase,
        hindi_text=payload.hindi_text,
        marathi_text=payload.marathi_text,
        is_default=False,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _serialize_vocab(item, 0)


@router.put("/vocabulary/{vocab_id}")
def update_vocabulary_item(
    vocab_id: int,
    payload: VocabularyUpdateRequest,
    db: Session = Depends(get_db),
):
    item = db.query(VocabularyItem).filter(VocabularyItem.id == vocab_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Vocabulary item not found.")

    if payload.word is not None:
        new_word = payload.word.strip().upper()
        conflict = (
            db.query(VocabularyItem)
            .filter(VocabularyItem.word == new_word, VocabularyItem.id != vocab_id)
            .first()
        )
        if conflict:
            raise HTTPException(
                status_code=409, detail=f"Vocabulary word '{new_word}' already exists."
            )
        item.word = new_word
    if payload.category is not None:
        item.category = payload.category
    if payload.preferred_phrase is not None:
        item.preferred_phrase = payload.preferred_phrase
    if payload.hindi_text is not None:
        item.hindi_text = payload.hindi_text
    if payload.marathi_text is not None:
        item.marathi_text = payload.marathi_text

    db.commit()
    db.refresh(item)
    count = (
        db.query(SignalSample)
        .filter(SignalSample.vocabulary_item_id == item.id)
        .count()
    )
    return _serialize_vocab(item, count)


@router.delete("/vocabulary/{vocab_id}")
def delete_vocabulary_item(vocab_id: int, db: Session = Depends(get_db)):
    item = db.query(VocabularyItem).filter(VocabularyItem.id == vocab_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Vocabulary item not found.")
    db.delete(item)
    db.commit()
    return {"status": "deleted", "id": vocab_id}
