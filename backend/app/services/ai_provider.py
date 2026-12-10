import hashlib
import json
import math
import re
import time
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import get_settings
from app.core.logging import logger

try:
    from groq import Groq
except ImportError:
    Groq = None  # type: ignore


@dataclass
class AIResponse:
    content: str
    provider: str
    model: str
    used_fallback: bool = False
    latency_ms: int = 0


class AIProviderManager:
    """Configurable multi-provider AI abstraction (IBM watsonx.ai, Groq, Local Fallback)."""

    def __init__(self) -> None:
        self._iam_token: Optional[str] = None
        self._iam_expires_at: float = 0.0

    def status(self) -> Dict[str, Any]:
        settings = get_settings()
        return {
            "primary_preference": settings.AI_PRIMARY_PROVIDER,
            "watsonx_configured": settings.watsonx_configured,
            "watsonx_model": settings.WATSONX_MODEL_ID,
            "watsonx_guardian_model": settings.WATSONX_GUARDIAN_MODEL_ID,
            "groq_configured": settings.groq_configured,
            "groq_model": settings.GROQ_MODEL_ID,
            "local_fallback_available": True,
        }

    def _get_ibm_iam_token(self, api_key: str) -> str:
        now = time.time()
        if self._iam_token and now < self._iam_expires_at - 60:
            return self._iam_token
        resp = httpx.post(
            "https://iam.cloud.ibm.com/identity/token",
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            data={
                "grant_type": "urn:ibm:params:oauth:grant-type:apikey",
                "apikey": api_key,
            },
            timeout=15.0,
        )
        resp.raise_for_status()
        data = resp.json()
        self._iam_token = data["access_token"]
        self._iam_expires_at = now + int(data.get("expires_in", 3600))
        return self._iam_token

    def _call_watsonx(
        self,
        prompt: str,
        system_prompt: str,
        temperature: float = 0.5,
        max_tokens: int = 1200,
        model_id: Optional[str] = None,
    ) -> AIResponse:
        settings = get_settings()
        start = time.time()
        token = self._get_ibm_iam_token(settings.WATSONX_API_KEY)
        chosen_model = model_id or settings.WATSONX_MODEL_ID
        url = f"{settings.WATSONX_URL.rstrip('/')}/ml/v1/text/chat?version=2023-05-29"
        payload = {
            "model_id": chosen_model,
            "project_id": settings.WATSONX_PROJECT_ID,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt},
            ],
            "temperature": temperature,
            "max_tokens": max_tokens,
        }
        resp = httpx.post(
            url,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            json=payload,
            timeout=30.0,
        )
        resp.raise_for_status()
        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        return AIResponse(
            content=content,
            provider="watsonx",
            model=chosen_model,
            used_fallback=False,
            latency_ms=int((time.time() - start) * 1000),
        )

    def _call_groq(
        self,
        prompt: str,
        system_prompt: str,
        temperature: float = 0.5,
        max_tokens: int = 1200,
    ) -> AIResponse:
        settings = get_settings()
        if Groq is None:
            raise RuntimeError("groq package not installed")
        start = time.time()
        client = Groq(api_key=settings.GROQ_API_KEY)
        completion = client.chat.completions.create(
            model=settings.GROQ_MODEL_ID,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        content = completion.choices[0].message.content or ""
        return AIResponse(
            content=content,
            provider="groq",
            model=settings.GROQ_MODEL_ID,
            used_fallback=False,
            latency_ms=int((time.time() - start) * 1000),
        )

    def generate(
        self,
        prompt: str,
        system_prompt: str = "You are AI Study Buddy, a helpful and responsible educational tutor.",
        temperature: float = 0.5,
        max_tokens: int = 1200,
        preferred_provider: Optional[str] = None,
    ) -> AIResponse:
        settings = get_settings()
        pref = (preferred_provider or settings.AI_PRIMARY_PROVIDER or "auto").lower()

        order: List[str] = []
        if pref == "watsonx":
            order = ["watsonx", "groq"]
        elif pref == "groq":
            order = ["groq", "watsonx"]
        else:
            order = ["watsonx", "groq"]

        for provider in order:
            if provider == "watsonx" and settings.watsonx_configured:
                try:
                    return self._call_watsonx(prompt, system_prompt, temperature, max_tokens)
                except Exception as exc:
                    logger.warning("watsonx call failed, falling back", extra={"extra_data": {"error": str(exc)}})
            if provider == "groq" and settings.groq_configured:
                try:
                    return self._call_groq(prompt, system_prompt, temperature, max_tokens)
                except Exception as exc:
                    logger.warning("groq call failed, falling back", extra={"extra_data": {"error": str(exc)}})

        return self._local_fallback(prompt, system_prompt)

    def _local_fallback(self, prompt: str, system_prompt: str) -> AIResponse:
        """Deterministic educational fallback when external LLM APIs are not configured."""
        lower_sys = system_prompt.lower()
        lower_prompt = prompt.lower()

        # JSON quiz generation fallback
        if "json" in lower_sys or "multiple choice" in lower_prompt:
            topic_match = re.search(r"about ['\"]?([^'\".\n]+)", prompt, re.IGNORECASE)
            topic = topic_match.group(1).strip() if topic_match else "the selected topic"
            items = [
                {
                    "question": f"Which statement best describes the core principle of {topic}?",
                    "options": [
                        f"It organizes key concepts and relationships in {topic}",
                        "It ignores foundational prerequisites",
                        "It relies solely on random guessing",
                        "It has no practical applications",
                    ],
                    "correct": f"It organizes key concepts and relationships in {topic}",
                    "explanation": f"Understanding {topic} begins with its core principles and prerequisite structure.",
                },
                {
                    "question": f"What is the most effective way to build mastery in {topic}?",
                    "options": [
                        "Passive re-reading without testing",
                        "Active recall, spaced repetition, and solving practice problems",
                        "Memorizing isolated definitions without context",
                        "Skipping foundational concepts",
                    ],
                    "correct": "Active recall, spaced repetition, and solving practice problems",
                    "explanation": "Active recall and spaced repetition strengthen long-term retention.",
                },
                {
                    "question": f"When encountering a difficult concept in {topic}, what should you review first?",
                    "options": [
                        "Unrelated advanced topics",
                        "Its prerequisite concepts and foundational definitions",
                        "Only the final exam answers",
                        "Nothing, move on immediately",
                    ],
                    "correct": "Its prerequisite concepts and foundational definitions",
                    "explanation": "Resolving prerequisite knowledge gaps unlocks deeper comprehension.",
                },
            ]
            return AIResponse(
                content=json.dumps(items),
                provider="local_fallback",
                model="deterministic-edu-v1",
                used_fallback=True,
            )

        # Socratic mode
        if "socratic" in lower_sys:
            return AIResponse(
                content=(
                    "Let's reason through this step by step rather than jumping straight to the answer.\n\n"
                    "1. **What do you already know** about the core terms in your question?\n"
                    "2. **Hint:** Break the problem into its smallest inputs and expected outputs.\n\n"
                    "Share your initial attempt or intuition, and we will refine it together!"
                ),
                provider="local_fallback",
                model="deterministic-edu-v1",
                used_fallback=True,
            )

        # Mind map DOT fallback
        if "graphviz" in lower_sys or "digraph" in lower_prompt:
            topic_match = re.search(r"for ['\"]?([^'\".\n]+)", prompt, re.IGNORECASE)
            topic = re.sub(r"[^a-zA-Z0-9 _-]", "", topic_match.group(1) if topic_match else "Study Topic").strip()
            dot = (
                f'digraph G {{\n'
                f'  rankdir=LR;\n'
                f'  node [shape=box, style="rounded,filled", fillcolor="#eef2ff", color="#4f46e5"];\n'
                f'  "{topic}" -> "Core Concepts";\n'
                f'  "{topic}" -> "Prerequisites";\n'
                f'  "{topic}" -> "Applications";\n'
                f'  "{topic}" -> "Common Pitfalls";\n'
                f'  "Core Concepts" -> "Definitions";\n'
                f'  "Core Concepts" -> "Key Mechanisms";\n'
                f'  "Applications" -> "Practice Problems";\n'
                f'}}'
            )
            return AIResponse(
                content=dot,
                provider="local_fallback",
                model="deterministic-edu-v1",
                used_fallback=True,
            )

        # RAG context response
        if "<retrieved_context>" in prompt:
            # Extract excerpts cleanly
            excerpts = re.findall(r"\[Source: ([^\]]+)\]\n(.*?)(?=\n\[Source:|\n</retrieved_context>)", prompt, re.DOTALL)
            if excerpts:
                bullets = "\n".join(
                    f"- **[{src}]** {txt.strip()[:280]}..." for src, txt in excerpts[:3]
                )
                return AIResponse(
                    content=(
                        "Based on the retrieved document excerpts (running in local mode without external LLM keys):\n\n"
                        f"{bullets}\n\n"
                        "*Configure `WATSONX_API_KEY` or `GROQ_API_KEY` in `.env` for full synthesized answers.*"
                    ),
                    provider="local_fallback",
                    model="deterministic-edu-v1",
                    used_fallback=True,
                )

        return AIResponse(
            content=(
                "### Guided Study Response (Local Mode)\n\n"
                "External AI provider keys (`WATSONX_API_KEY` or `GROQ_API_KEY`) are not currently configured, "
                "so AI Study Buddy is running in **deterministic local mode**.\n\n"
                f"**Your Request:** {prompt[:240]}\n\n"
                "**Structured Next Steps:**\n"
                "1. Identify the core definitions and prerequisite concepts.\n"
                "2. Work through a concrete example step by step.\n"
                "3. Test your understanding using **Practice & Quizzes** or **Flashcards**."
            ),
            provider="local_fallback",
            model="deterministic-edu-v1",
            used_fallback=True,
        )

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        """Generate 384-dimensional embeddings via watsonx.ai when configured, else deterministic hash-ngram vectors."""
        settings = get_settings()
        if settings.watsonx_configured and texts:
            try:
                token = self._get_ibm_iam_token(settings.WATSONX_API_KEY)
                url = f"{settings.WATSONX_URL.rstrip('/')}/ml/v1/text/embeddings?version=2024-05-02"
                resp = httpx.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model_id": settings.WATSONX_EMBEDDING_MODEL_ID,
                        "inputs": texts,
                        "project_id": settings.WATSONX_PROJECT_ID,
                    },
                    timeout=30.0,
                )
                resp.raise_for_status()
                data = resp.json()
                return [item["embedding"] for item in data["results"]]
            except Exception as exc:
                logger.warning("watsonx embeddings failed, using local deterministic embeddings", extra={"extra_data": {"error": str(exc)}})

        return [self._local_embedding(t, dim=384) for t in texts]

    @staticmethod
    def _local_embedding(text: str, dim: int = 384) -> List[float]:
        vec = [0.0] * dim
        tokens = re.findall(r"[a-z0-9]+", text.lower())
        if not tokens:
            return vec
        # Unigrams + bigrams for better semantic overlap
        features = list(tokens) + [f"{tokens[i]}_{tokens[i+1]}" for i in range(len(tokens) - 1)]
        for feat in features:
            digest = hashlib.sha256(feat.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:4], "big") % dim
            sign = 1.0 if (digest[4] % 2 == 0) else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec))
        if norm > 0:
            vec = [v / norm for v in vec]
        return vec


ai_provider = AIProviderManager()

