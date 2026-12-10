from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import Achievement, UserAccount
from app.db.session import get_db
from app.schemas.schemas import XpAwardRequest
from app.services.gamification import gamification_service

router = APIRouter(prefix="/gamification", tags=["Gamification & Analytics"])


@router.get("/stats")
def get_stats(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    stats = gamification_service.get_or_create_stats(db, user.id)
    badges = db.query(Achievement).filter(Achievement.user_id == user.id).all()
    analytics = gamification_service.get_weekly_analytics(db, user.id)
    return {
        "xp": stats.xp,
        "streak": stats.streak,
        "level": stats.level,
        "last_study_date": stats.last_study_date,
        "daily_goal_minutes": user.daily_goal_minutes,
        "today_minutes": analytics["today_minutes"],
        "total_minutes": analytics["total_minutes"],
        "badges": [
            {"code": b.badge_code, "name": b.badge_name, "unlocked_at": b.unlocked_at.isoformat() if b.unlocked_at else None}
            for b in badges
        ],
    }


@router.post("/xp")
def award_xp(
    payload: XpAwardRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return gamification_service.award_xp(
        db=db,
        user_id=user.id,
        amount=payload.amount,
        activity_type=payload.activity_type,
        idempotency_key=payload.idempotency_key,
        minutes=payload.minutes,
        metadata=payload.metadata,
    )


@router.get("/leaderboard")
def leaderboard(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"entries": gamification_service.get_leaderboard(db, limit=15)}


@router.get("/analytics")
def analytics(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    return gamification_service.get_weekly_analytics(db, user.id)

