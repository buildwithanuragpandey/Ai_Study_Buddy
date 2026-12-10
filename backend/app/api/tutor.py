import json
import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import StudyRoadmap, UserAccount
from app.db.session import get_db
from app.schemas.schemas import (
    ExplainRequest,
    MindMapRequest,
    MistakeRequest,
    RoadmapRequest,
    TutorChatRequest,
)
from app.services.ai_provider import ai_provider
from app.services.guardrails import guardrails_service
from app.services.tutor_service import tutor_service

router = APIRouter(prefix="/tutor", tags=["AI Tutor"])


@router.post("/chat")
def chat(
    payload: TutorChatRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return tutor_service.chat(
        db=db,
        user_id=user.id,
        mode=payload.mode,
        message=payload.message,
        level=payload.level,
        topic=payload.topic,
        history=payload.history,
    )


@router.post("/explain")
def explain_topic(
    payload: ExplainRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return tutor_service.chat(
        db=db,
        user_id=user.id,
        mode="concept",
        message=f"Explain '{payload.topic}' clearly at a {payload.level} level with examples and analogies.",
        level=payload.level,
        topic=payload.topic,
    )


@router.post("/roadmap")
def generate_roadmap(
    payload: RoadmapRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    guard = guardrails_service.evaluate_input(payload.topic, db=db, user_id=user.id)
    if not guard.allowed:
        raise HTTPException(status_code=400, detail=guard.reason)

    prompt = (
        f"Create a structured {payload.days}-day study roadmap for '{guard.sanitized_text}'. "
        "Include daily/weekly milestones, key topics, practical exercises, and resources."
    )
    res = ai_provider.generate(prompt=prompt, system_prompt="You are an expert curriculum designer.")
    out = guardrails_service.evaluate_output(res.content, db=db, user_id=user.id)

    roadmap = StudyRoadmap(
        user_id=user.id,
        topic=guard.sanitized_text,
        duration_days=payload.days,
        plan_json=json.dumps({"markdown": out["content"]}),
    )
    db.add(roadmap)
    db.commit()
    db.refresh(roadmap)
    return {
        "id": roadmap.id,
        "topic": roadmap.topic,
        "duration_days": roadmap.duration_days,
        "plan_markdown": out["content"],
        "provider": res.provider,
    }


@router.get("/roadmaps")
def list_roadmaps(user: UserAccount = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(StudyRoadmap).filter(StudyRoadmap.user_id == user.id).order_by(StudyRoadmap.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "topic": r.topic,
            "duration_days": r.duration_days,
            "plan_markdown": json.loads(r.plan_json).get("markdown", ""),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/mindmap")
def generate_mindmap(
    payload: MindMapRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    guard = guardrails_service.evaluate_input(payload.topic, db=db, user_id=user.id)
    if not guard.allowed:
        raise HTTPException(status_code=400, detail=guard.reason)

    prompt = (
        f"Create a mind map for '{guard.sanitized_text}' using simple Graphviz DOT syntax. "
        'Output ONLY lines of `"Parent" -> "Child";` inside `digraph G { ... }` (8 to 14 edges, no subgraphs).'
    )
    res = ai_provider.generate(prompt=prompt, system_prompt="You are a Graphviz DOT expert.")
    dot_code = res.content.strip()
    if "```" in dot_code:
        parts = dot_code.split("```")
        dot_code = parts[1] if len(parts) > 1 else dot_code
        if dot_code.startswith("dot"):
            dot_code = dot_code[3:]
        dot_code = dot_code.strip()

    # Parse node labels and edges (supports both quoted and unquoted DOT identifiers)
    labels = dict(re.findall(r'([a-zA-Z0-9_]+)\s*\[[^\]]*label="([^"]+)"', dot_code))
    raw_edges = re.findall(
        r'(?:"([^"]+)"|([a-zA-Z0-9_]+))\s*->\s*(?:"([^"]+)"|([a-zA-Z0-9_]+))',
        dot_code,
    )
    edges = []
    for a_q, a_u, b_q, b_u in raw_edges:
        src = labels.get(a_q or a_u, a_q or a_u)
        dst = labels.get(b_q or b_u, b_q or b_u)
        edges.append((src, dst))

    if not edges:
        t = guard.sanitized_text
        edges = [
            (t, "Core Concepts"),
            (t, "Prerequisites"),
            (t, "Applications"),
            (t, "Common Pitfalls"),
            ("Core Concepts", "Definitions"),
            ("Core Concepts", "Key Mechanisms"),
            ("Applications", "Practice Problems"),
        ]
        dot_code = "digraph G {\n  rankdir=LR;\n" + "\n".join(f'  "{a}" -> "{b}";' for a, b in edges) + "\n}"

    nodes = list(dict.fromkeys([n for pair in edges for n in pair]))
    return {
        "topic": guard.sanitized_text,
        "dot_code": dot_code,
        "nodes": nodes,
        "edges": [{"from": a, "to": b} for a, b in edges],
        "provider": res.provider,
    }


@router.post("/mistake-explainer")
def mistake_explainer(
    payload: MistakeRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return tutor_service.chat(
        db=db,
        user_id=user.id,
        mode="concept",
        message=f"Question: {payload.question}\nMy Wrong Answer: {payload.wrong_answer}\nExplain why this is wrong and how to solve it correctly.",
    )

