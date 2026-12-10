import json
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import DocumentChunk, Flashcard, FlashcardReview, UserAccount
from app.db.session import get_db
from app.schemas.schemas import FlashcardGenerateRequest, FlashcardReviewRequest
from app.services.ai_provider import ai_provider
from app.services.guardrails import guardrails_service

router = APIRouter(prefix="/flashcards", tags=["Flashcards & Spaced Repetition"])


@router.get("")
def list_flashcards(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    cards = db.query(Flashcard).filter(Flashcard.user_id == user.id).order_by(Flashcard.next_review_at.asc()).all()
    now = datetime.now(timezone.utc)
    out = []
    for c in cards:
        nr = c.next_review_at
        if nr and nr.tzinfo is None:
            nr = nr.replace(tzinfo=timezone.utc)
        out.append(
            {
                "id": c.id,
                "topic": c.topic,
                "front": c.front,
                "back": c.back,
                "interval_days": c.interval_days,
                "repetitions": c.repetitions,
                "due_now": (nr <= now) if nr else True,
                "next_review_at": nr.isoformat() if nr else None,
            }
        )
    return out


@router.post("/generate")
def generate_flashcards(
    payload: FlashcardGenerateRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    guard = guardrails_service.evaluate_input(payload.topic, db=db, user_id=user.id)
    if not guard.allowed:
        raise HTTPException(status_code=400, detail=guard.reason)

    doc_context = ""
    if payload.source_document_id:
        chunks = (
            db.query(DocumentChunk)
            .filter(DocumentChunk.document_id == payload.source_document_id, DocumentChunk.user_id == user.id)
            .limit(5)
            .all()
        )
        if chunks:
            doc_context = "\nContext:\n" + "\n".join(c.content[:400] for c in chunks)

    prompt = (
        f"Create {payload.count} active-recall flashcards for '{guard.sanitized_text}'.{doc_context}\n"
        'Return ONLY valid JSON list: [{"front": "Question/Term", "back": "Concise answer/definition"}]'
    )
    res = ai_provider.generate(prompt=prompt, system_prompt="You are a strict JSON flashcard generator.")

    parsed = []
    try:
        s, e = res.content.find("["), res.content.rfind("]") + 1
        if s >= 0 and e > s:
            parsed = json.loads(res.content[s:e])
    except Exception:
        parsed = []

    if not parsed:
        parsed = [
            {
                "front": f"What is the core definition of {guard.sanitized_text} (Card {i+1})?",
                "back": f"Key concept #{i+1} for {guard.sanitized_text}: review definitions, mechanisms, and examples.",
            }
            for i in range(payload.count)
        ]

    created = []
    for item in parsed[: payload.count]:
        card = Flashcard(
            user_id=user.id,
            topic=guard.sanitized_text,
            front=str(item.get("front", "Question"))[:1000],
            back=str(item.get("back", "Answer"))[:2000],
            source_document_id=payload.source_document_id,
        )
        db.add(card)
        db.flush()
        created.append({"id": card.id, "topic": card.topic, "front": card.front, "back": card.back})

    db.commit()
    return {"created": created, "provider": res.provider}


@router.post("/{card_id}/review")
def review_flashcard(
    card_id: str,
    payload: FlashcardReviewRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    card = db.query(Flashcard).filter(Flashcard.id == card_id, Flashcard.user_id == user.id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Flashcard not found.")

    q = payload.quality
    if q < 3:
        card.repetitions = 0
        card.interval_days = 1
    else:
        card.repetitions += 1
        if card.repetitions == 1:
            card.interval_days = 1
        elif card.repetitions == 2:
            card.interval_days = 6
        else:
            card.interval_days = max(1, int(round(card.interval_days * card.easiness_factor)))

    ef = card.easiness_factor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    card.easiness_factor = round(max(1.3, ef), 2)
    card.next_review_at = datetime.now(timezone.utc) + timedelta(days=card.interval_days)

    db.add(FlashcardReview(flashcard_id=card.id, user_id=user.id, quality=q))
    db.commit()
    db.refresh(card)
    return {
        "id": card.id,
        "interval_days": card.interval_days,
        "easiness_factor": card.easiness_factor,
        "next_review_at": card.next_review_at.isoformat(),
    }

