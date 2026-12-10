from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    adaptive,
    auth,
    documents,
    flashcards,
    gamification,
    quizzes,
    responsible_ai,
    teacher,
    tutor,
)
from app.core.config import get_settings
from app.core.logging import logger
from app.core.rate_limit import enforce_rate_limit
from app.db.session import init_db

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    logger.info("AI Study Buddy 2.0 backend initialized")
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0",
    description="Adaptive, Responsible, and Personalized AI Learning Ecosystem API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": settings.APP_NAME, "version": "2.0.0"}


api_deps = [Depends(enforce_rate_limit)]
prefix = settings.API_PREFIX

app.include_router(auth.router, prefix=prefix, dependencies=api_deps)
app.include_router(tutor.router, prefix=prefix, dependencies=api_deps)
app.include_router(documents.router, prefix=prefix, dependencies=api_deps)
app.include_router(adaptive.router, prefix=prefix, dependencies=api_deps)
app.include_router(quizzes.router, prefix=prefix, dependencies=api_deps)
app.include_router(flashcards.router, prefix=prefix, dependencies=api_deps)
app.include_router(gamification.router, prefix=prefix, dependencies=api_deps)
app.include_router(teacher.router, prefix=prefix, dependencies=api_deps)
app.include_router(responsible_ai.router, prefix=prefix, dependencies=api_deps)

