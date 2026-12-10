import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, relationship


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class Base(DeclarativeBase):
    pass


class UserAccount(Base):
    __tablename__ = "profiles"

    id = Column(String(64), primary_key=True, default=new_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(String(32), nullable=False, default="student")  # student | teacher | admin
    daily_goal_minutes = Column(Integer, nullable=False, default=30)
    preferred_level = Column(String(32), nullable=False, default="intermediate")
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class UserStats(Base):
    __tablename__ = "user_stats"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    xp = Column(Integer, nullable=False, default=0)
    streak = Column(Integer, nullable=False, default=0)
    level = Column(String(32), nullable=False, default="Beginner")
    last_study_date = Column(String(32), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class StudyLog(Base):
    __tablename__ = "study_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    minutes = Column(Integer, nullable=False, default=0)
    activity_type = Column(String(128), nullable=True)
    date = Column(String(32), nullable=False, index=True)
    topic_id = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(String(64), primary_key=True, default=new_uuid)
    slug = Column(String(64), unique=True, nullable=False)
    name = Column(String(128), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Topic(Base):
    __tablename__ = "topics"
    __table_args__ = (UniqueConstraint("subject_id", "slug", name="uq_subject_topic_slug"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    subject_id = Column(String(64), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True)
    slug = Column(String(64), nullable=False)
    name = Column(String(128), nullable=False)
    description = Column(Text, nullable=True)
    difficulty_tier = Column(Integer, nullable=False, default=1)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    subject = relationship("Subject")


class TopicPrerequisite(Base):
    __tablename__ = "topic_prerequisites"

    topic_id = Column(String(64), ForeignKey("topics.id", ondelete="CASCADE"), primary_key=True)
    prerequisite_topic_id = Column(String(64), ForeignKey("topics.id", ondelete="CASCADE"), primary_key=True)
    strength = Column(Float, nullable=False, default=1.0)


class StudentKnowledgeProfile(Base):
    __tablename__ = "student_knowledge_profiles"

    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True)
    diagnostic_completed = Column(Boolean, nullable=False, default=False)
    overall_mastery = Column(Float, nullable=False, default=0.0)
    learning_style = Column(String(64), nullable=False, default="balanced")
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class TopicMastery(Base):
    __tablename__ = "topic_mastery"
    __table_args__ = (UniqueConstraint("user_id", "topic_id", name="uq_user_topic_mastery"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    topic_id = Column(String(64), ForeignKey("topics.id", ondelete="CASCADE"), nullable=False, index=True)
    mastery_score = Column(Float, nullable=False, default=0.0)
    confidence_rating = Column(Float, nullable=False, default=50.0)
    attempts_count = Column(Integer, nullable=False, default=0)
    correct_count = Column(Integer, nullable=False, default=0)
    repeated_mistakes_json = Column(Text, nullable=False, default="[]")
    last_practiced_at = Column(DateTime(timezone=True), nullable=True)
    next_review_at = Column(DateTime(timezone=True), nullable=True)
    easiness_factor = Column(Float, nullable=False, default=2.5)
    interval_days = Column(Integer, nullable=False, default=1)


class LearningSession(Base):
    __tablename__ = "learning_sessions"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    mode = Column(String(64), nullable=False)
    topic_name = Column(String(255), nullable=True)
    duration_seconds = Column(Integer, nullable=False, default=0)
    completed = Column(Boolean, nullable=False, default=False)
    started_at = Column(DateTime(timezone=True), default=utcnow)
    ended_at = Column(DateTime(timezone=True), nullable=True)


class UploadedDocument(Base):
    __tablename__ = "uploaded_documents"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    mime_type = Column(String(128), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    storage_path = Column(String(512), nullable=True)
    page_count = Column(Integer, nullable=False, default=0)
    status = Column(String(32), nullable=False, default="pending")
    injection_flagged = Column(Boolean, nullable=False, default=False)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(64), primary_key=True, default=new_uuid)
    document_id = Column(String(64), ForeignKey("uploaded_documents.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    page_number = Column(Integer, nullable=False, default=1)
    section_title = Column(String(255), nullable=True)
    content = Column(Text, nullable=False)
    token_count = Column(Integer, nullable=False, default=0)
    embedding_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    topic = Column(String(255), nullable=False)
    difficulty = Column(String(32), nullable=False, default="intermediate")
    source_document_id = Column(String(64), ForeignKey("uploaded_documents.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(String(64), primary_key=True, default=new_uuid)
    quiz_id = Column(String(64), ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    question_type = Column(String(32), nullable=False, default="mcq")
    prompt = Column(Text, nullable=False)
    options_json = Column(Text, nullable=True)
    correct_answer = Column(Text, nullable=True)
    rubric_json = Column(Text, nullable=True)
    max_marks = Column(Integer, nullable=False, default=1)


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    quiz_id = Column(String(64), ForeignKey("quizzes.id", ondelete="CASCADE"), nullable=False, index=True)
    answers_json = Column(Text, nullable=False)
    score = Column(Float, nullable=False)
    max_score = Column(Float, nullable=False)
    feedback_json = Column(Text, nullable=True)
    needs_human_review = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Flashcard(Base):
    __tablename__ = "flashcards"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    topic = Column(String(255), nullable=False)
    front = Column(Text, nullable=False)
    back = Column(Text, nullable=False)
    source_document_id = Column(String(64), ForeignKey("uploaded_documents.id", ondelete="SET NULL"), nullable=True)
    next_review_at = Column(DateTime(timezone=True), default=utcnow)
    interval_days = Column(Integer, nullable=False, default=1)
    easiness_factor = Column(Float, nullable=False, default=2.5)
    repetitions = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class FlashcardReview(Base):
    __tablename__ = "flashcard_reviews"

    id = Column(String(64), primary_key=True, default=new_uuid)
    flashcard_id = Column(String(64), ForeignKey("flashcards.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    quality = Column(Integer, nullable=False)
    reviewed_at = Column(DateTime(timezone=True), default=utcnow)


class StudyRoadmap(Base):
    __tablename__ = "study_roadmaps"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    topic = Column(String(255), nullable=False)
    duration_days = Column(Integer, nullable=False)
    plan_json = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Achievement(Base):
    __tablename__ = "achievements"
    __table_args__ = (UniqueConstraint("user_id", "badge_code", name="uq_user_badge"),)

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    badge_code = Column(String(64), nullable=False)
    badge_name = Column(String(128), nullable=False)
    unlocked_at = Column(DateTime(timezone=True), default=utcnow)


class XpTransaction(Base):
    __tablename__ = "xp_transactions"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    idempotency_key = Column(String(128), unique=True, nullable=False, index=True)
    amount = Column(Integer, nullable=False)
    activity_type = Column(String(128), nullable=False)
    metadata_json = Column(Text, nullable=False, default="{}")
    created_at = Column(DateTime(timezone=True), default=utcnow)


class SafetyEvent(Base):
    __tablename__ = "safety_events"

    id = Column(String(64), primary_key=True, default=new_uuid)
    user_id = Column(String(64), ForeignKey("profiles.id", ondelete="SET NULL"), nullable=True, index=True)
    direction = Column(String(32), nullable=False)  # input | output | document
    category = Column(String(64), nullable=False)
    severity = Column(String(32), nullable=False)  # low | medium | high | critical
    action_taken = Column(String(32), nullable=False)  # allowed | redacted | blocked | fallback
    provider = Column(String(64), nullable=False, default="local_guard")
    details_summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class Classroom(Base):
    __tablename__ = "classes"

    id = Column(String(64), primary_key=True, default=new_uuid)
    teacher_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    subject = Column(String(128), nullable=False)
    join_code = Column(String(32), unique=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)


class ClassMember(Base):
    __tablename__ = "class_members"

    class_id = Column(String(64), ForeignKey("classes.id", ondelete="CASCADE"), primary_key=True)
    student_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True)
    joined_at = Column(DateTime(timezone=True), default=utcnow)


class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(String(64), primary_key=True, default=new_uuid)
    class_id = Column(String(64), ForeignKey("classes.id", ondelete="CASCADE"), nullable=False, index=True)
    teacher_id = Column(String(64), ForeignKey("profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    topic = Column(String(255), nullable=False)
    difficulty = Column(String(32), nullable=False, default="intermediate")
    due_date = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

