from typing import Any, Dict, List, Optional

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    full_name: Optional[str] = Field(default=None, max_length=120)
    role: str = Field(default="student", pattern="^(student|teacher|admin)$")


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=120)
    daily_goal_minutes: Optional[int] = Field(default=None, ge=5, le=480)
    preferred_level: Optional[str] = Field(default=None, pattern="^(beginner|intermediate|university)$")


class TutorChatRequest(BaseModel):
    mode: str = Field(default="concept")
    message: str = Field(min_length=1, max_length=8000)
    level: str = Field(default="intermediate")
    topic: Optional[str] = None
    history: List[Dict[str, str]] = Field(default_factory=list)


class ExplainRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=300)
    level: str = Field(default="intermediate")


class RoadmapRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=300)
    days: int = Field(default=14, ge=1, le=365)


class MindMapRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=200)


class MistakeRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    wrong_answer: str = Field(min_length=1, max_length=2000)


class DocumentChatRequest(BaseModel):
    query: str = Field(min_length=1, max_length=4000)
    document_ids: Optional[List[str]] = None
    page_number: Optional[int] = Field(default=None, ge=1)


class QuizGenerateRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=300)
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")
    num_questions: int = Field(default=5, ge=1, le=15)
    question_type: str = Field(default="mcq", pattern="^(mcq|written)$")
    marks_per_question: int = Field(default=2, ge=1, le=20)
    source_document_id: Optional[str] = None


class QuizSubmitRequest(BaseModel):
    quiz_id: str
    answers: Dict[str, str]
    topic_id: Optional[str] = None
    confidence_rating: Optional[float] = Field(default=None, ge=0.0, le=100.0)


class MasteryRecordRequest(BaseModel):
    topic_id: str
    accuracy_pct: float = Field(ge=0.0, le=100.0)
    confidence_rating: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    mistake_note: Optional[str] = Field(default=None, max_length=300)


class DiagnosticItem(BaseModel):
    topic_id: str
    confidence_rating: float = Field(ge=0.0, le=100.0)
    score_pct: float = Field(ge=0.0, le=100.0)


class DiagnosticSubmitRequest(BaseModel):
    items: List[DiagnosticItem]


class FlashcardGenerateRequest(BaseModel):
    topic: str = Field(min_length=1, max_length=300)
    count: int = Field(default=5, ge=1, le=20)
    source_document_id: Optional[str] = None


class FlashcardReviewRequest(BaseModel):
    quality: int = Field(ge=0, le=5)


class XpAwardRequest(BaseModel):
    amount: int = Field(ge=1, le=200)
    activity_type: str = Field(min_length=1, max_length=120)
    idempotency_key: str = Field(min_length=4, max_length=128)
    minutes: int = Field(default=5, ge=0, le=240)
    metadata: Dict[str, Any] = Field(default_factory=dict)


class CreateClassRequest(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    subject: str = Field(min_length=2, max_length=100)


class JoinClassRequest(BaseModel):
    join_code: str = Field(min_length=4, max_length=32)


class CreateAssignmentRequest(BaseModel):
    class_id: str
    title: str = Field(min_length=2, max_length=200)
    topic: str = Field(min_length=2, max_length=200)
    difficulty: str = Field(default="intermediate", pattern="^(beginner|intermediate|advanced)$")


class GuardrailEvaluateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)

