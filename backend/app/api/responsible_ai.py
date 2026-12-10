from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.models import SafetyEvent, UserAccount
from app.db.session import get_db
from app.schemas.schemas import GuardrailEvaluateRequest
from app.services.ai_provider import ai_provider
from app.services.guardrails import guardrails_service

router = APIRouter(prefix="/responsible-ai", tags=["Responsible AI & Guardrails"])


@router.get("/status")
def get_provider_and_guardrail_status(user: UserAccount = Depends(get_current_user)):
    return {
        "ai_providers": ai_provider.status(),
        "guardrails": {
            "prompt_injection_detection": True,
            "jailbreak_detection": True,
            "pii_redaction": True,
            "untrusted_document_isolation": True,
            "rag_groundedness_check": True,
            "ibm_granite_guardian_active": ai_provider.status()["watsonx_configured"],
        },
    }


@router.post("/evaluate")
def evaluate_text(
    payload: GuardrailEvaluateRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = guardrails_service.evaluate_input(payload.text, db=db, user_id=user.id)
    return {
        "allowed": res.allowed,
        "sanitized_text": res.sanitized_text,
        "flags": res.flags,
        "severity": res.severity,
        "action_taken": res.action_taken,
        "provider": res.provider,
        "pii_detected": res.pii_detected,
        "reason": res.reason,
    }


@router.get("/events")
def list_safety_events(
    user: UserAccount = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    events = db.query(SafetyEvent).order_by(SafetyEvent.created_at.desc()).limit(50).all()
    return [
        {
            "id": e.id,
            "direction": e.direction,
            "category": e.category,
            "severity": e.severity,
            "action_taken": e.action_taken,
            "provider": e.provider,
            "details_summary": e.details_summary,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in events
    ]

