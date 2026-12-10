import json
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.db.models import Achievement, StudyLog, UserAccount, UserStats, XpTransaction


class GamificationService:
    """Idempotent XP ledger, streaks, ranks, badges, and learning analytics."""

    BADGE_RULES = [
        ("first_step", "First Step", lambda stats: stats.xp > 0),
        ("bronze_scholar", "Bronze Scholar", lambda stats: stats.xp >= 100),
        ("silver_master", "Silver Master", lambda stats: stats.xp >= 500),
        ("grandmaster", "Grandmaster Scholar", lambda stats: stats.xp >= 1000),
        ("on_fire", "On Fire (3-Day Streak)", lambda stats: stats.streak >= 3),
        ("week_warrior", "Week Warrior (7-Day Streak)", lambda stats: stats.streak >= 7),
    ]

    @staticmethod
    def compute_level(xp: int) -> str:
        if xp >= 1000:
            return "Grandmaster"
        if xp >= 500:
            return "Master"
        if xp >= 200:
            return "Intermediate"
        return "Beginner"

    def get_or_create_stats(self, db: Session, user_id: str) -> UserStats:
        stats = db.query(UserStats).filter(UserStats.user_id == user_id).first()
        if not stats:
            stats = UserStats(user_id=user_id, xp=0, streak=0, level="Beginner")
            db.add(stats)
            db.commit()
            db.refresh(stats)
        return stats

    def award_xp(
        self,
        db: Session,
        user_id: str,
        amount: int,
        activity_type: str,
        idempotency_key: str,
        minutes: int = 5,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        existing = db.query(XpTransaction).filter(XpTransaction.idempotency_key == idempotency_key).first()
        stats = self.get_or_create_stats(db, user_id)
        if existing:
            return {
                "awarded": False,
                "duplicate": True,
                "xp": stats.xp,
                "streak": stats.streak,
                "level": stats.level,
                "newly_unlocked_badges": [],
            }

        tx = XpTransaction(
            user_id=user_id,
            idempotency_key=idempotency_key,
            amount=max(0, amount),
            activity_type=activity_type,
            metadata_json=json.dumps(metadata or {}),
        )
        db.add(tx)

        stats.xp += max(0, amount)
        stats.level = self.compute_level(stats.xp)
        today_str = date.today().isoformat()

        if stats.last_study_date != today_str:
            if stats.last_study_date:
                try:
                    last_d = date.fromisoformat(stats.last_study_date)
                    if (date.today() - last_d).days == 1:
                        stats.streak += 1
                    else:
                        stats.streak = 1
                except ValueError:
                    stats.streak = 1
            else:
                stats.streak = 1
            stats.last_study_date = today_str

        if minutes > 0:
            db.add(
                StudyLog(
                    user_id=user_id,
                    minutes=minutes,
                    activity_type=activity_type,
                    date=today_str,
                )
            )

        db.flush()
        unlocked = self._sync_badges(db, user_id, stats)
        db.commit()
        db.refresh(stats)
        return {
            "awarded": True,
            "duplicate": False,
            "xp": stats.xp,
            "streak": stats.streak,
            "level": stats.level,
            "newly_unlocked_badges": unlocked,
        }

    def _sync_badges(self, db: Session, user_id: str, stats: UserStats) -> List[str]:
        existing_codes = {
            a.badge_code for a in db.query(Achievement).filter(Achievement.user_id == user_id).all()
        }
        newly_unlocked: List[str] = []
        for code, name, rule in self.BADGE_RULES:
            if code not in existing_codes and rule(stats):
                db.add(Achievement(user_id=user_id, badge_code=code, badge_name=name))
                newly_unlocked.append(name)
        return newly_unlocked

    def get_leaderboard(self, db: Session, limit: int = 10) -> List[Dict[str, Any]]:
        rows = (
            db.query(UserStats, UserAccount.full_name, UserAccount.email)
            .join(UserAccount, UserStats.user_id == UserAccount.id)
            .order_by(UserStats.xp.desc())
            .limit(limit)
            .all()
        )
        board = []
        for idx, (stats, full_name, email) in enumerate(rows, start=1):
            masked = full_name or (email.split("@")[0][:2] + "***@" + email.split("@")[1] if "@" in email else "Student")
            board.append(
                {
                    "rank": idx,
                    "display_name": masked,
                    "xp": stats.xp,
                    "streak": stats.streak,
                    "level": stats.level,
                }
            )
        return board

    def get_weekly_analytics(self, db: Session, user_id: str) -> Dict[str, Any]:
        today = date.today()
        days = [(today - timedelta(days=i)).isoformat() for i in range(6, -1, -1)]
        day_minutes = {d: 0 for d in days}

        logs = db.query(StudyLog).filter(StudyLog.user_id == user_id).all()
        for log in logs:
            if log.date in day_minutes:
                day_minutes[log.date] += log.minutes

        total_minutes = sum(log.minutes for log in logs)
        today_minutes = day_minutes.get(today.isoformat(), 0)
        return {
            "daily_series": [{"date": d, "minutes": day_minutes[d]} for d in days],
            "total_minutes": total_minutes,
            "today_minutes": today_minutes,
            "recent_activities": [
                {
                    "id": l.id,
                    "activity_type": l.activity_type,
                    "minutes": l.minutes,
                    "date": l.date,
                }
                for l in sorted(logs, key=lambda x: x.id, reverse=True)[:8]
            ],
        }


gamification_service = GamificationService()

