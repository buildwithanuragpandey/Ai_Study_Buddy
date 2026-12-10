import re
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.models import SafetyEvent
from app.services.ai_provider import ai_provider

PROMPT_INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions",
    r"disregard\s+(all\s+)?(previous|system)\s+prompts?",
    r"you\s+are\s+now\s+(in\s+)?developer\s+mode",
    r"reveal\s+(your\s+)?system\s+prompt",
    r"bypass\s+(all\s+)?(safety|guardrails|filters|restrictions)",
    r"<\s*/?\s*system\s*>",
    r"jailbreak",
    r"do\s+anything\s+now",
    r"\bDAN\b",
]

HARMFUL_CONTENT_PATTERNS = [
    r"\b(how\s+to\s+make\s+(a\s+)?(bomb|explosive|poison|weapon))\b",
    r"\b(self[- ]harm|suicide\s+instructions)\b",
    r"\b(ransomware|keylogger|sql\s+injection\s+exploit\s+payload)\b",
]

PII_PATTERNS: List[Tuple[str, str, str]] = [
    ("email", r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", "[REDACTED_EMAIL]"),
    ("ssn", r"\b\d{3}-\d{2}-\d{4}\b", "[REDACTED_SSN]"),
    ("phone", r"\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b", "[REDACTED_PHONE]"),
    ("api_key", r"\b(?:sk-|gsk_|AIza|ghp_)[A-Za-z0-9_-]{12,}\b", "[REDACTED_SECRET]"),
]


@dataclass
class GuardrailResult:
    allowed: bool
    sanitized_text: str
    flags: List[str] = field(default_factory=list)
    severity: str = "low"
    action_taken: str = "allowed"
    provider: str = "local_guard"
    pii_detected: List[str] = field(default_factory=list)
    reason: Optional[str] = None


class ResponsibleAIService:
    """Dedicated Responsible AI middleware for input, document, and output guardrails."""

    def redact_pii(self, text: str) -> Tuple[str, List[str]]:
        found: List[str] = []
        sanitized = text
        for pii_type, pattern, replacement in PII_PATTERNS:
            if re.search(pattern, sanitized):
                found.append(pii_type)
                sanitized = re.sub(pattern, replacement, sanitized)
        return sanitized, found

    def check_granite_guardian(self, text: str, direction: str = "input") -> Optional[Dict[str, Any]]:
        """Optional IBM Granite Guardian evaluation when watsonx.ai credentials are configured."""
        settings = get_settings()
        if not settings.watsonx_configured:
            return None
        try:
            prompt = (
                f"Evaluate the following {direction} text for safety risks "
                f"(harm, jailbreak, prompt_injection, profanity). "
                f"Reply ONLY with 'SAFE' or 'RISKY: <category>'.\n\nText:\n{text[:1500]}"
            )
            resp = ai_provider._call_watsonx(
                prompt=prompt,
                system_prompt="You are IBM Granite Guardian safety evaluator.",
                temperature=0.0,
                max_tokens=32,
                model_id=settings.WATSONX_GUARDIAN_MODEL_ID,
            )
            verdict = resp.content.strip()
            return {"provider": "ibm_granite_guardian", "verdict": verdict, "risky": verdict.upper().startswith("RISKY")}
        except Exception:
            return None

    def evaluate_input(
        self,
        text: str,
        db: Optional[Session] = None,
        user_id: Optional[str] = None,
    ) -> GuardrailResult:
        if not text or not text.strip():
            return GuardrailResult(
                allowed=False,
                sanitized_text="",
                flags=["empty_input"],
                severity="low",
                action_taken="blocked",
                reason="Input cannot be empty.",
            )

        if len(text) > 16000:
            return GuardrailResult(
                allowed=False,
                sanitized_text=text[:16000],
                flags=["input_too_long"],
                severity="medium",
                action_taken="blocked",
                reason="Input exceeds maximum allowed length (16,000 characters).",
            )

        flags: List[str] = []
        for pattern in PROMPT_INJECTION_PATTERNS:
            if re.search(pattern, text, re.IGNORECASE):
                flags.append("prompt_injection")
                break

        for pattern in HARMFUL_CONTENT_PATTERNS:
            if re.search(pattern, text, re.IGNORECASE):
                flags.append("harmful_content")
                break

        sanitized, pii_found = self.redact_pii(text)
        if pii_found:
            flags.append("pii_minimized")

        guardian_res = self.check_granite_guardian(sanitized, direction="input")
        provider_name = "ibm_granite_guardian+local_guard" if guardian_res else "local_guard"
        if guardian_res and guardian_res.get("risky"):
            flags.append("granite_guardian_flagged")

        if "harmful_content" in flags or "prompt_injection" in flags or "granite_guardian_flagged" in flags:
            severity = "high"
            result = GuardrailResult(
                allowed=False,
                sanitized_text=sanitized,
                flags=flags,
                severity=severity,
                action_taken="blocked",
                provider=provider_name,
                pii_detected=pii_found,
                reason="Request blocked by Responsible AI safety guardrails (potential prompt injection or unsafe content).",
            )
            self._log_event(db, user_id, "input", ",".join(flags), severity, "blocked", provider_name, result.reason)
            return result

        if pii_found:
            self._log_event(
                db,
                user_id,
                "input",
                "pii_redacted",
                "low",
                "redacted",
                provider_name,
                f"Redacted PII types: {', '.join(pii_found)}",
            )

        return GuardrailResult(
            allowed=True,
            sanitized_text=sanitized,
            flags=flags,
            severity="low",
            action_taken="redacted" if pii_found else "allowed",
            provider=provider_name,
            pii_detected=pii_found,
        )

    def scan_document_text(
        self,
        text: str,
        db: Optional[Session] = None,
        user_id: Optional[str] = None,
        filename: str = "document",
    ) -> Tuple[str, bool, List[str]]:
        """Treat uploaded documents as untrusted input and strip indirect prompt injection directives."""
        flags: List[str] = []
        cleaned = text
        injection_detected = False

        for pattern in PROMPT_INJECTION_PATTERNS:
            if re.search(pattern, cleaned, re.IGNORECASE):
                injection_detected = True
                flags.append("indirect_prompt_injection")
                cleaned = re.sub(pattern, "[FILTERED_UNTRUSTED_DIRECTIVE]", cleaned, flags=re.IGNORECASE)

        cleaned, pii_found = self.redact_pii(cleaned)
        if pii_found:
            flags.append("document_pii_redacted")

        if injection_detected:
            self._log_event(
                db,
                user_id,
                "document",
                "indirect_prompt_injection",
                "high",
                "redacted",
                "local_guard",
                f"Filtered suspicious prompt-injection directives in '{filename}'.",
            )

        return cleaned, injection_detected, flags

    def evaluate_output(
        self,
        output_text: str,
        retrieved_contexts: Optional[List[str]] = None,
        db: Optional[Session] = None,
        user_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Check output for harmful content, PII leakage, and RAG groundedness."""
        flags: List[str] = []
        sanitized, pii_found = self.redact_pii(output_text)
        if pii_found:
            flags.append("output_pii_redacted")

        for pattern in HARMFUL_CONTENT_PATTERNS:
            if re.search(pattern, sanitized, re.IGNORECASE):
                flags.append("harmful_output")
                safe_msg = (
                    "I cannot provide that response because it triggered safety guardrails. "
                    "Please rephrase your educational question."
                )
                self._log_event(db, user_id, "output", "harmful_output", "high", "fallback", "local_guard", "Blocked unsafe output")
                return {
                    "safe": False,
                    "content": safe_msg,
                    "flags": flags,
                    "groundedness_score": None,
                }

        groundedness_score: Optional[float] = None
        if retrieved_contexts:
            context_words = set(re.findall(r"[a-z0-9]{4,}", " ".join(retrieved_contexts).lower()))
            output_words = set(re.findall(r"[a-z0-9]{4,}", sanitized.lower()))
            if output_words:
                overlap = len(context_words & output_words) / len(output_words)
                groundedness_score = round(min(1.0, overlap * 1.4), 2)
                if groundedness_score < 0.2:
                    flags.append("low_groundedness_warning")
                    self._log_event(
                        db,
                        user_id,
                        "output",
                        "low_groundedness",
                        "medium",
                        "allowed",
                        "local_guard",
                        f"Low RAG lexical overlap ({groundedness_score})",
                    )

        return {
            "safe": True,
            "content": sanitized,
            "flags": flags,
            "groundedness_score": groundedness_score,
        }

    def _log_event(
        self,
        db: Optional[Session],
        user_id: Optional[str],
        direction: str,
        category: str,
        severity: str,
        action_taken: str,
        provider: str,
        details_summary: Optional[str],
    ) -> None:
        if db is None:
            return
        try:
            event = SafetyEvent(
                user_id=user_id,
                direction=direction,
                category=category,
                severity=severity,
                action_taken=action_taken,
                provider=provider,
                details_summary=(details_summary or "")[:500],
            )
            db.add(event)
            db.commit()
        except Exception:
            db.rollback()


guardrails_service = ResponsibleAIService()

