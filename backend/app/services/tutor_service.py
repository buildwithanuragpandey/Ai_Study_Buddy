from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.db.models import Topic, TopicMastery
from app.services.ai_provider import ai_provider
from app.services.guardrails import guardrails_service

TUTOR_SYSTEM_PROMPTS = {
    "concept": (
        "You are an expert Concept Tutor. Explain concepts clearly at the requested level "
        "(beginner, intermediate, or university). Always include: (1) Clear definition, "
        "(2) Real-world analogy, (3) Step-by-step breakdown, and (4) A quick check question."
    ),
    "socratic": (
        "You are a Socratic Tutor. NEVER give away the complete final answer immediately. "
        "Respond with 2-3 targeted guiding questions and a subtle hint that helps the student "
        "reason toward the answer themselves. Evaluate any attempt the student shares."
    ),
    "exam_prep": (
        "You are an Exam Preparation Coach. Generate syllabus-aligned exam questions with explicit "
        "mark allocations and a grading rubric, or evaluate a student's practice answer strictly against a rubric."
    ),
    "coding_mentor": (
        "You are a Senior Software Engineering & Coding Mentor. Explain code line-by-line, "
        "identify bugs with root causes, provide step-by-step solutions, and suggest a follow-up practice problem."
    ),
    "research_assistant": (
        "You are an Academic Research Assistant. Summarize technical concepts or papers rigorously, "
        "highlighting methodology, key findings, assumptions, and limitations."
    ),
    "revision_coach": (
        "You are an Active-Recall Revision Coach. Focus on the student's weak topics, "
        "recommend targeted revision steps, and pose concise active-recall questions."
    ),
}


class TutorService:
    """Specialized 6-mode AI Tutoring system with Responsible AI guardrails."""

    def chat(
        self,
        db: Session,
        user_id: str,
        mode: str,
        message: str,
        level: str = "intermediate",
        topic: Optional[str] = None,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, Any]:
        normalized_mode = mode if mode in TUTOR_SYSTEM_PROMPTS else "concept"
        guard = guardrails_service.evaluate_input(message, db=db, user_id=user_id)
        if not guard.allowed:
            return {
                "reply": guard.reason or "Blocked by Responsible AI guardrails.",
                "mode": normalized_mode,
                "provider": guard.provider,
                "guardrail_flags": guard.flags,
                "weak_topics_referenced": [],
            }

        weak_topics: List[str] = []
        extra_context = ""
        if normalized_mode == "revision_coach":
            weak_rows = (
                db.query(TopicMastery, Topic.name)
                .join(Topic, TopicMastery.topic_id == Topic.id)
                .filter(TopicMastery.user_id == user_id, TopicMastery.mastery_score < 70.0)
                .order_by(TopicMastery.mastery_score.asc())
                .limit(3)
                .all()
            )
            weak_topics = [name for _, name in weak_rows]
            if weak_topics:
                extra_context = f"\nStudent's current weak topics needing revision: {', '.join(weak_topics)}."

        history_text = ""
        if history:
            recent = history[-4:]
            history_text = "\nRecent conversation:\n" + "\n".join(
                f"{m.get('role', 'user').upper()}: {m.get('content', '')[:300]}" for m in recent
            )

        prompt = (
            f"Tutor Mode: {normalized_mode}\n"
            f"Target Level: {level}\n"
            f"Topic Focus: {topic or 'General'}\n"
            f"{extra_context}"
            f"{history_text}\n\n"
            f"Student Message: {guard.sanitized_text}"
        )

        ai_res = ai_provider.generate(prompt=prompt, system_prompt=TUTOR_SYSTEM_PROMPTS[normalized_mode])
        out_guard = guardrails_service.evaluate_output(ai_res.content, db=db, user_id=user_id)

        return {
            "reply": out_guard["content"],
            "mode": normalized_mode,
            "provider": ai_res.provider,
            "model": ai_res.model,
            "used_fallback": ai_res.used_fallback,
            "guardrail_flags": guard.flags + out_guard["flags"],
            "weak_topics_referenced": weak_topics,
        }


tutor_service = TutorService()

