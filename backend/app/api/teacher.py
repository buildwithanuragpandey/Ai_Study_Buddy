import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.models import Assignment, ClassMember, Classroom, Topic, TopicMastery, UserAccount
from app.db.session import get_db
from app.schemas.schemas import CreateAssignmentRequest, CreateClassRequest, JoinClassRequest

router = APIRouter(prefix="/teacher", tags=["Teacher & Institutional"])


@router.post("/classes")
def create_class(
    payload: CreateClassRequest,
    user: UserAccount = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    join_code = secrets.token_hex(3).upper()
    cls = Classroom(
        teacher_id=user.id,
        name=payload.name,
        subject=payload.subject,
        join_code=join_code,
    )
    db.add(cls)
    db.commit()
    db.refresh(cls)
    return {"id": cls.id, "name": cls.name, "subject": cls.subject, "join_code": cls.join_code}


@router.get("/classes")
def list_classes(
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.role in ("teacher", "admin"):
        classes = db.query(Classroom).filter(Classroom.teacher_id == user.id).all()
    else:
        member_ids = [m.class_id for m in db.query(ClassMember).filter(ClassMember.student_id == user.id).all()]
        classes = db.query(Classroom).filter(Classroom.id.in_(member_ids)).all() if member_ids else []

    out = []
    for c in classes:
        count = db.query(ClassMember).filter(ClassMember.class_id == c.id).count()
        out.append({"id": c.id, "name": c.name, "subject": c.subject, "join_code": c.join_code, "student_count": count})
    return out


@router.post("/classes/join")
def join_class(
    payload: JoinClassRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cls = db.query(Classroom).filter(Classroom.join_code == payload.join_code.strip().upper()).first()
    if not cls:
        raise HTTPException(status_code=404, detail="Invalid class join code.")
    existing = db.query(ClassMember).filter(ClassMember.class_id == cls.id, ClassMember.student_id == user.id).first()
    if not existing:
        db.add(ClassMember(class_id=cls.id, student_id=user.id))
        db.commit()
    return {"joined": True, "class_id": cls.id, "name": cls.name}


@router.get("/classes/{class_id}/analytics")
def class_analytics(
    class_id: str,
    user: UserAccount = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    cls = db.query(Classroom).filter(Classroom.id == class_id, Classroom.teacher_id == user.id).first()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found or unauthorized.")

    student_ids = [m.student_id for m in db.query(ClassMember).filter(ClassMember.class_id == class_id).all()]
    if not student_ids:
        return {"class_id": class_id, "student_count": 0, "topic_aggregates": []}

    rows = (
        db.query(TopicMastery, Topic.name)
        .join(Topic, TopicMastery.topic_id == Topic.id)
        .filter(TopicMastery.user_id.in_(student_ids))
        .all()
    )
    agg = {}
    for m, t_name in rows:
        entry = agg.setdefault(t_name, {"topic": t_name, "scores": []})
        entry["scores"].append(m.mastery_score)

    topic_aggregates = [
        {
            "topic": v["topic"],
            "avg_mastery": round(sum(v["scores"]) / len(v["scores"]), 1),
            "learners_count": len(v["scores"]),
        }
        for v in agg.values()
    ]
    topic_aggregates.sort(key=lambda x: x["avg_mastery"])
    return {
        "class_id": class_id,
        "class_name": cls.name,
        "student_count": len(student_ids),
        "topic_aggregates": topic_aggregates,
    }


@router.post("/assignments")
def create_assignment(
    payload: CreateAssignmentRequest,
    user: UserAccount = Depends(require_roles("teacher", "admin")),
    db: Session = Depends(get_db),
):
    cls = db.query(Classroom).filter(Classroom.id == payload.class_id, Classroom.teacher_id == user.id).first()
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found.")
    a = Assignment(
        class_id=cls.id,
        teacher_id=user.id,
        title=payload.title,
        topic=payload.topic,
        difficulty=payload.difficulty,
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return {"id": a.id, "title": a.title, "topic": a.topic, "difficulty": a.difficulty, "class_id": a.class_id}


@router.get("/assignments")
def list_assignments(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role in ("teacher", "admin"):
        rows = db.query(Assignment).filter(Assignment.teacher_id == user.id).all()
    else:
        member_ids = [m.class_id for m in db.query(ClassMember).filter(ClassMember.student_id == user.id).all()]
        rows = db.query(Assignment).filter(Assignment.class_id.in_(member_ids)).all() if member_ids else []
    return [
        {"id": a.id, "class_id": a.class_id, "title": a.title, "topic": a.topic, "difficulty": a.difficulty}
        for a in rows
    ]

