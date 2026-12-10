from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Subject, Topic, TopicMastery, UserAccount
from app.db.session import get_db
from app.schemas.schemas import DiagnosticSubmitRequest, MasteryRecordRequest
from app.services.adaptive_engine import adaptive_engine
from app.services.knowledge_graph import knowledge_graph_service

router = APIRouter(prefix="/adaptive", tags=["Adaptive Learning & Knowledge Graph"])


@router.get("/subjects")
def list_subjects_and_topics(db: Session = Depends(get_db)):
    subjects = db.query(Subject).all()
    topics = db.query(Topic).all()
    return {
        "subjects": [{"id": s.id, "slug": s.slug, "name": s.name, "description": s.description} for s in subjects],
        "topics": [
            {
                "id": t.id,
                "subject_id": t.subject_id,
                "slug": t.slug,
                "name": t.name,
                "description": t.description,
                "difficulty_tier": t.difficulty_tier,
            }
            for t in topics
        ],
    }


@router.get("/knowledge-graph")
def get_knowledge_graph(
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return knowledge_graph_service.get_graph(db, user.id)


@router.get("/recommendations")
def get_recommendations(
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return adaptive_engine.get_recommendations(db, user.id)


@router.get("/profile")
def get_learning_profile(
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = adaptive_engine.get_or_create_profile(db, user.id)
    masteries = (
        db.query(TopicMastery, Topic.name, Subject.name)
        .join(Topic, TopicMastery.topic_id == Topic.id)
        .join(Subject, Topic.subject_id == Subject.id)
        .filter(TopicMastery.user_id == user.id)
        .all()
    )
    return {
        "diagnostic_completed": profile.diagnostic_completed,
        "overall_mastery": profile.overall_mastery,
        "learning_style": profile.learning_style,
        "topic_masteries": [
            {
                "topic_id": m.topic_id,
                "topic_name": t_name,
                "subject_name": s_name,
                "mastery_score": m.mastery_score,
                "confidence_rating": m.confidence_rating,
                "calibration": adaptive_engine.confidence_calibration(m.mastery_score, m.confidence_rating),
                "recommended_difficulty": adaptive_engine.recommended_difficulty(m.mastery_score),
                "attempts_count": m.attempts_count,
                "correct_count": m.correct_count,
                "interval_days": m.interval_days,
                "next_review_at": m.next_review_at.isoformat() if m.next_review_at else None,
            }
            for m, t_name, s_name in masteries
        ],
    }


@router.post("/mastery")
def record_topic_mastery(
    payload: MasteryRecordRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    m = adaptive_engine.record_performance(
        db=db,
        user_id=user.id,
        topic_id=payload.topic_id,
        accuracy_pct=payload.accuracy_pct,
        confidence_rating=payload.confidence_rating,
        mistake_note=payload.mistake_note,
    )
    return {
        "topic_id": m.topic_id,
        "mastery_score": m.mastery_score,
        "confidence_rating": m.confidence_rating,
        "calibration": adaptive_engine.confidence_calibration(m.mastery_score, m.confidence_rating),
        "interval_days": m.interval_days,
        "next_review_at": m.next_review_at.isoformat() if m.next_review_at else None,
    }


@router.post("/diagnostic")
def submit_diagnostic(
    payload: DiagnosticSubmitRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    for item in payload.items:
        adaptive_engine.record_performance(
            db=db,
            user_id=user.id,
            topic_id=item.topic_id,
            accuracy_pct=item.score_pct,
            confidence_rating=item.confidence_rating,
        )
    profile = adaptive_engine.get_or_create_profile(db, user.id)
    profile.diagnostic_completed = True
    db.commit()
    return adaptive_engine.get_recommendations(db, user.id)

