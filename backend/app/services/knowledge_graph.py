from typing import Any, Dict, List

from sqlalchemy.orm import Session

from app.db.models import Subject, Topic, TopicMastery, TopicPrerequisite


class KnowledgeGraphService:
    """Subject-Topic-Prerequisite graph with mastery overlay and gap detection."""

    def get_graph(self, db: Session, user_id: str) -> Dict[str, Any]:
        subjects = {s.id: s for s in db.query(Subject).all()}
        topics = db.query(Topic).all()
        edges = db.query(TopicPrerequisite).all()
        mastery_rows = {
            m.topic_id: m for m in db.query(TopicMastery).filter(TopicMastery.user_id == user_id).all()
        }

        nodes: List[Dict[str, Any]] = []
        for t in topics:
            m = mastery_rows.get(t.id)
            subj = subjects.get(t.subject_id)
            score = round(m.mastery_score, 1) if m else 0.0
            status = "mastered" if score >= 75 else "in_progress" if score >= 40 else "needs_focus"
            nodes.append(
                {
                    "id": t.id,
                    "slug": t.slug,
                    "name": t.name,
                    "description": t.description,
                    "subject_id": t.subject_id,
                    "subject_name": subj.name if subj else "General",
                    "difficulty_tier": t.difficulty_tier,
                    "mastery_score": score,
                    "confidence_rating": round(m.confidence_rating, 1) if m else 50.0,
                    "status": status,
                }
            )

        links = [
            {
                "source": e.prerequisite_topic_id,
                "target": e.topic_id,
                "strength": e.strength,
            }
            for e in edges
        ]
        return {"nodes": nodes, "edges": links}

    def get_prerequisite_gaps(
        self,
        db: Session,
        user_id: str,
        topic_id: str,
        threshold: float = 65.0,
    ) -> List[Dict[str, Any]]:
        prereq_edges = db.query(TopicPrerequisite).filter(TopicPrerequisite.topic_id == topic_id).all()
        if not prereq_edges:
            return []

        prereq_ids = [e.prerequisite_topic_id for e in prereq_edges]
        topics = {t.id: t for t in db.query(Topic).filter(Topic.id.in_(prereq_ids)).all()}
        masteries = {
            m.topic_id: m
            for m in db.query(TopicMastery)
            .filter(TopicMastery.user_id == user_id, TopicMastery.topic_id.in_(prereq_ids))
            .all()
        }

        gaps: List[Dict[str, Any]] = []
        for edge in prereq_edges:
            t = topics.get(edge.prerequisite_topic_id)
            if not t:
                continue
            m = masteries.get(t.id)
            score = round(m.mastery_score, 1) if m else 0.0
            if score < threshold:
                gaps.append(
                    {
                        "topic_id": t.id,
                        "topic_name": t.name,
                        "current_mastery": score,
                        "required_threshold": threshold,
                        "dependency_strength": edge.strength,
                        "reason": f"'{t.name}' is a prerequisite (mastery {score}% < {threshold}%).",
                    }
                )
        gaps.sort(key=lambda g: g["current_mastery"])
        return gaps


knowledge_graph_service = KnowledgeGraphService()

