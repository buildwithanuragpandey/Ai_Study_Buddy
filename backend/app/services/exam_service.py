import json
import re
from typing import Any, Dict, List

from sqlalchemy.orm import Session

from app.db.models import Quiz, QuizAttempt, QuizQuestion
from app.services.ai_provider import ai_provider
from app.services.guardrails import guardrails_service


class ExamService:
    """Structured MCQ & Rubric-Based Written Exam Generation and Evaluation."""

    def generate_quiz_or_exam(
        self,
        db: Session,
        user_id: str,
        topic: str,
        difficulty: str = "intermediate",
        num_questions: int = 5,
        question_type: str = "mcq",
        marks_per_question: int = 2,
        source_document_id: str | None = None,
    ) -> Dict[str, Any]:
        guard = guardrails_service.evaluate_input(topic, db=db, user_id=user_id)
        if not guard.allowed:
            raise ValueError(guard.reason or "Topic blocked by guardrails.")

        quiz = Quiz(
            user_id=user_id,
            topic=guard.sanitized_text,
            difficulty=difficulty,
            source_document_id=source_document_id,
        )
        db.add(quiz)
        db.flush()

        questions_out: List[Dict[str, Any]] = []
        if question_type == "written":
            prompt = (
                f"Create {num_questions} {difficulty}-level written exam questions about '{guard.sanitized_text}' "
                f"worth {marks_per_question} marks each. Return ONLY valid JSON list: "
                '[{"question": "...", "key_concepts": ["concept1", "concept2"], "model_answer": "..."}]'
            )
            ai_res = ai_provider.generate(prompt=prompt, system_prompt="You are a strict JSON exam generator.")
            parsed = self._extract_json_list(ai_res.content)
            if not parsed:
                parsed = [
                    {
                        "question": f"Explain the core principles and real-world applications of {guard.sanitized_text}.",
                        "key_concepts": ["definition", "mechanism", "application", "trade-offs"],
                        "model_answer": f"A strong answer defines {guard.sanitized_text}, explains how it works step by step, and gives a concrete example.",
                    }
                ]
            for item in parsed[:num_questions]:
                q_row = QuizQuestion(
                    quiz_id=quiz.id,
                    question_type="written",
                    prompt=item.get("question", f"Explain {guard.sanitized_text}."),
                    options_json=None,
                    correct_answer=item.get("model_answer", ""),
                    rubric_json=json.dumps({"key_concepts": item.get("key_concepts", ["definition", "example"])}),
                    max_marks=marks_per_question,
                )
                db.add(q_row)
                db.flush()
                questions_out.append(
                    {
                        "id": q_row.id,
                        "question_type": "written",
                        "prompt": q_row.prompt,
                        "max_marks": q_row.max_marks,
                        "rubric": json.loads(q_row.rubric_json),
                    }
                )
        else:
            prompt = (
                f"Create {num_questions} {difficulty}-level multiple choice questions about '{guard.sanitized_text}'. "
                "Output ONLY valid JSON list: "
                '[{"question": "...", "options": ["A", "B", "C", "D"], "correct": "Exact option text", "explanation": "..."}]'
            )
            ai_res = ai_provider.generate(prompt=prompt, system_prompt="You are a strict JSON quiz generator.")
            parsed = self._extract_json_list(ai_res.content)
            if not parsed:
                parsed = [
                    {
                        "question": f"Which approach best strengthens understanding of {guard.sanitized_text}?",
                        "options": [
                            "Active recall and spaced practice",
                            "Skipping prerequisites",
                            "Passive skimming only",
                            "Avoiding feedback",
                        ],
                        "correct": "Active recall and spaced practice",
                        "explanation": "Active recall improves retention and exposes gaps.",
                    }
                ]
            for item in parsed[:num_questions]:
                options = item.get("options") or ["Option A", "Option B", "Option C", "Option D"]
                correct = item.get("correct", options[0])
                q_row = QuizQuestion(
                    quiz_id=quiz.id,
                    question_type="mcq",
                    prompt=item.get("question", "Question"),
                    options_json=json.dumps(options),
                    correct_answer=correct,
                    rubric_json=json.dumps({"explanation": item.get("explanation", "")}),
                    max_marks=1,
                )
                db.add(q_row)
                db.flush()
                questions_out.append(
                    {
                        "id": q_row.id,
                        "question_type": "mcq",
                        "prompt": q_row.prompt,
                        "options": options,
                        "max_marks": 1,
                    }
                )

        db.commit()
        return {
            "quiz_id": quiz.id,
            "topic": quiz.topic,
            "difficulty": quiz.difficulty,
            "questions": questions_out,
        }

    def grade_attempt(
        self,
        db: Session,
        user_id: str,
        quiz_id: str,
        answers: Dict[str, str],
    ) -> Dict[str, Any]:
        quiz = db.query(Quiz).filter(Quiz.id == quiz_id, Quiz.user_id == user_id).first()
        if not quiz:
            raise ValueError("Quiz not found.")
        questions = db.query(QuizQuestion).filter(QuizQuestion.quiz_id == quiz_id).all()

        total_score = 0.0
        max_score = 0.0
        feedback_items: List[Dict[str, Any]] = []
        needs_human_review = False

        for q in questions:
            max_score += q.max_marks
            user_ans = (answers.get(q.id) or "").strip()
            if q.question_type == "mcq":
                is_correct = user_ans == (q.correct_answer or "")
                earned = float(q.max_marks) if is_correct else 0.0
                total_score += earned
                rubric = json.loads(q.rubric_json or "{}")
                feedback_items.append(
                    {
                        "question_id": q.id,
                        "prompt": q.prompt,
                        "correct": is_correct,
                        "earned_marks": earned,
                        "max_marks": q.max_marks,
                        "correct_answer": q.correct_answer,
                        "explanation": rubric.get("explanation", ""),
                    }
                )
            else:
                rubric = json.loads(q.rubric_json or "{}")
                key_concepts: List[str] = rubric.get("key_concepts", [])
                lower_ans = user_ans.lower()
                matched = [c for c in key_concepts if c.lower() in lower_ans]
                missing = [c for c in key_concepts if c.lower() not in lower_ans]

                if not user_ans:
                    earned = 0.0
                elif key_concepts:
                    ratio = len(matched) / len(key_concepts)
                    length_bonus = 0.2 if len(user_ans.split()) >= 15 else 0.0
                    earned = round(min(1.0, ratio * 0.8 + length_bonus) * q.max_marks, 2)
                else:
                    earned = round(0.6 * q.max_marks, 2)
                    needs_human_review = True

                if 0.35 * q.max_marks <= earned <= 0.75 * q.max_marks:
                    needs_human_review = True

                total_score += earned
                feedback_items.append(
                    {
                        "question_id": q.id,
                        "prompt": q.prompt,
                        "earned_marks": earned,
                        "max_marks": q.max_marks,
                        "matched_concepts": matched,
                        "missing_concepts": missing,
                        "suggested_structure": "1. Define the core term; 2. Explain the mechanism; 3. Provide a concrete example.",
                        "model_answer": q.correct_answer,
                    }
                )

        attempt = QuizAttempt(
            user_id=user_id,
            quiz_id=quiz_id,
            answers_json=json.dumps(answers),
            score=round(total_score, 2),
            max_score=round(max_score, 2),
            feedback_json=json.dumps(feedback_items),
            needs_human_review=needs_human_review,
        )
        db.add(attempt)
        db.commit()
        db.refresh(attempt)

        pct = round((total_score / max_score) * 100.0, 1) if max_score > 0 else 0.0
        return {
            "attempt_id": attempt.id,
            "quiz_id": quiz_id,
            "score": attempt.score,
            "max_score": attempt.max_score,
            "percentage": pct,
            "needs_human_review": needs_human_review,
            "feedback": feedback_items,
        }

    @staticmethod
    def _extract_json_list(raw: str) -> List[Dict[str, Any]]:
        try:
            start = raw.find("[")
            end = raw.rfind("]") + 1
            if start >= 0 and end > start:
                data = json.loads(raw[start:end])
                if isinstance(data, list):
                    return data
        except Exception:
            pass
        return []


exam_service = ExamService()

