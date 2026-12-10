import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Quiz, QuizAttempt, UserAccount
from app.db.session import get_db
from app.schemas.schemas import QuizGenerateRequest, QuizSubmitRequest
from app.services.adaptive_engine import adaptive_engine
from app.services.exam_service import exam_service
from app.services.gamification import gamification_service

router = APIRouter(prefix="/quizzes", tags=["Quizzes & Exam Engine"])


@router.post("/generate")
def generate_quiz(
    payload: QuizGenerateRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return exam_service.generate_quiz_or_exam(
            db=db,
            user_id=user.id,
            topic=payload.topic,
            difficulty=payload.difficulty,
            num_questions=payload.num_questions,
            question_type=payload.question_type,
            marks_per_question=payload.marks_per_question,
            source_document_id=payload.source_document_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/submit")
def submit_quiz(
    payload: QuizSubmitRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        result = exam_service.grade_attempt(
            db=db,
            user_id=user.id,
            quiz_id=payload.quiz_id,
            answers=payload.answers,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    if payload.topic_id:
        adaptive_engine.record_performance(
            db=db,
            user_id=user.id,
            topic_id=payload.topic_id,
            accuracy_pct=result["percentage"],
            confidence_rating=payload.confidence_rating,
        )

    xp_amount = max(10, int(round(result["percentage"] / 2.0)))
    xp_res = gamification_service.award_xp(
        db=db,
        user_id=user.id,
        amount=xp_amount,
        activity_type="Quiz / Exam Completed",
        idempotency_key=f"quiz_attempt:{result['attempt_id']}",
        minutes=10,
    )
    result["xp_awarded"] = xp_res
    return result


@router.get("/history")
def quiz_history(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(QuizAttempt, Quiz.topic, Quiz.difficulty)
        .join(Quiz, QuizAttempt.quiz_id == Quiz.id)
        .filter(QuizAttempt.user_id == user.id)
        .order_by(QuizAttempt.created_at.desc())
        .limit(25)
        .all()
    )
    return [
        {
            "attempt_id": a.id,
            "quiz_id": a.quiz_id,
            "topic": topic,
            "difficulty": difficulty,
            "score": a.score,
            "max_score": a.max_score,
            "percentage": round((a.score / a.max_score) * 100.0, 1) if a.max_score else 0.0,
            "needs_human_review": a.needs_human_review,
            "feedback": json.loads(a.feedback_json or "[]"),
            "created_at": a.created_at.isoformat() if a.created_at else None,
        }
        for a, topic, difficulty in rows
    ]

