import json
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.db.models import StudentKnowledgeProfile, Subject, Topic, TopicMastery
from app.services.knowledge_graph import knowledge_graph_service


class AdaptiveLearningEngine:
    """Explainable rule-based adaptive learning, SM-2 spaced repetition, and gap detection."""

    def get_or_create_profile(self, db: Session, user_id: str) -> StudentKnowledgeProfile:
        profile = db.query(StudentKnowledgeProfile).filter(StudentKnowledgeProfile.user_id == user_id).first()
        if not profile:
            profile = StudentKnowledgeProfile(user_id=user_id)
            db.add(profile)
            db.commit()
            db.refresh(profile)
        return profile

    def record_performance(
        self,
        db: Session,
        user_id: str,
        topic_id: str,
        accuracy_pct: float,
        confidence_rating: Optional[float] = None,
        mistake_note: Optional[str] = None,
    ) -> TopicMastery:
        now = datetime.now(timezone.utc)
        accuracy = max(0.0, min(100.0, float(accuracy_pct)))

        mastery = (
            db.query(TopicMastery)
            .filter(TopicMastery.user_id == user_id, TopicMastery.topic_id == topic_id)
            .first()
        )
        if not mastery:
            mastery = TopicMastery(
                user_id=user_id,
                topic_id=topic_id,
                mastery_score=accuracy,
                confidence_rating=confidence_rating if confidence_rating is not None else 50.0,
                attempts_count=1,
                correct_count=1 if accuracy >= 60.0 else 0,
                easiness_factor=2.5,
                interval_days=1,
            )
            db.add(mastery)
        else:
            # Explainable exponential moving average (60% history, 40% latest performance)
            mastery.mastery_score = round(0.6 * mastery.mastery_score + 0.4 * accuracy, 2)
            mastery.attempts_count += 1
            if accuracy >= 60.0:
                mastery.correct_count += 1
            if confidence_rating is not None:
                mastery.confidence_rating = max(0.0, min(100.0, float(confidence_rating)))

        if mistake_note:
            mistakes = json.loads(mastery.repeated_mistakes_json or "[]")
            mistakes.append({"note": mistake_note[:200], "at": now.isoformat()})
            mastery.repeated_mistakes_json = json.dumps(mistakes[-10:])

        # SM-2 inspired spaced repetition schedule
        quality = min(5, max(0, int(round(accuracy / 20.0))))
        if quality < 3:
            mastery.interval_days = 1
        elif mastery.attempts_count == 1:
            mastery.interval_days = 1
        elif mastery.attempts_count == 2:
            mastery.interval_days = 3
        else:
            mastery.interval_days = max(1, int(round(mastery.interval_days * mastery.easiness_factor)))

        ef = mastery.easiness_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
        mastery.easiness_factor = round(max(1.3, ef), 2)
        mastery.last_practiced_at = now
        mastery.next_review_at = now + timedelta(days=mastery.interval_days)

        db.flush()
        self._refresh_overall_mastery(db, user_id)
        db.commit()
        db.refresh(mastery)
        return mastery

    def _refresh_overall_mastery(self, db: Session, user_id: str) -> None:
        profile = self.get_or_create_profile(db, user_id)
        rows = db.query(TopicMastery).filter(TopicMastery.user_id == user_id).all()
        if rows:
            profile.overall_mastery = round(sum(r.mastery_score for r in rows) / len(rows), 2)

    def recommended_difficulty(self, mastery_score: float) -> str:
        if mastery_score < 45.0:
            return "beginner"
        if mastery_score < 75.0:
            return "intermediate"
        return "advanced"

    def confidence_calibration(self, mastery_score: float, confidence_rating: float) -> str:
        gap = confidence_rating - mastery_score
        if gap >= 20.0:
            return "overconfident"
        if gap <= -20.0:
            return "underconfident"
        return "calibrated"

    def get_recommendations(self, db: Session, user_id: str) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        profile = self.get_or_create_profile(db, user_id)
        topics = {t.id: t for t in db.query(Topic).all()}
        subjects = {s.id: s for s in db.query(Subject).all()}
        masteries = db.query(TopicMastery).filter(TopicMastery.user_id == user_id).all()
        mastery_by_topic = {m.topic_id: m for m in masteries}

        recommendations: List[Dict[str, Any]] = []
        due_revisions: List[Dict[str, Any]] = []
        calibration_alerts: List[Dict[str, Any]] = []

        for m in masteries:
            t = topics.get(m.topic_id)
            if not t:
                continue
            subj = subjects.get(t.subject_id)
            cal = self.confidence_calibration(m.mastery_score, m.confidence_rating)
            if cal != "calibrated":
                calibration_alerts.append(
                    {
                        "topic_id": t.id,
                        "topic_name": t.name,
                        "mastery_score": m.mastery_score,
                        "confidence_rating": m.confidence_rating,
                        "status": cal,
                    }
                )

            next_rev = m.next_review_at
            if next_rev and next_rev.tzinfo is None:
                next_rev = next_rev.replace(tzinfo=timezone.utc)
            if next_rev and next_rev <= now:
                due_revisions.append(
                    {
                        "topic_id": t.id,
                        "topic_name": t.name,
                        "subject": subj.name if subj else "General",
                        "mastery_score": m.mastery_score,
                        "due_since": next_rev.isoformat(),
                    }
                )

            if m.mastery_score < 70.0:
                prereq_gaps = knowledge_graph_service.get_prerequisite_gaps(db, user_id, t.id)
                if prereq_gaps:
                    top_gap = prereq_gaps[0]
                    recommendations.append(
                        {
                            "priority": 1,
                            "action": "revise_prerequisite",
                            "topic_id": top_gap["topic_id"],
                            "topic_name": top_gap["topic_name"],
                            "recommended_difficulty": self.recommended_difficulty(top_gap["current_mastery"]),
                            "reason": f"Struggling with '{t.name}' ({m.mastery_score:.0f}%). Strengthening prerequisite '{top_gap['topic_name']}' ({top_gap['current_mastery']:.0f}%) will unblock progress.",
                        }
                    )
                else:
                    recommendations.append(
                        {
                            "priority": 2,
                            "action": "practice_weak_topic",
                            "topic_id": t.id,
                            "topic_name": t.name,
                            "recommended_difficulty": self.recommended_difficulty(m.mastery_score),
                            "reason": f"Mastery for '{t.name}' is {m.mastery_score:.0f}%. Practice at {self.recommended_difficulty(m.mastery_score)} difficulty.",
                        }
                    )

        # If user has no practiced topics yet, recommend foundational tier-1 topics
        if not recommendations:
            tier1 = [t for t in topics.values() if t.difficulty_tier == 1 and t.id not in mastery_by_topic]
            for t in tier1[:3]:
                recommendations.append(
                    {
                        "priority": 3,
                        "action": "start_foundation",
                        "topic_id": t.id,
                        "topic_name": t.name,
                        "recommended_difficulty": "beginner",
                        "reason": f"Great starting point: '{t.name}' is a foundational topic with no prerequisites.",
                    }
                )

        recommendations.sort(key=lambda r: r["priority"])
        return {
            "diagnostic_completed": profile.diagnostic_completed,
            "overall_mastery": profile.overall_mastery,
            "recommendations": recommendations[:6],
            "due_revisions": due_revisions,
            "calibration_alerts": calibration_alerts,
        }


adaptive_engine = AdaptiveLearningEngine()
