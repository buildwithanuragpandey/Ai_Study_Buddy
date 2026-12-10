from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db.models import StudentKnowledgeProfile, UserAccount, UserStats
from app.db.session import get_db
from app.db.supabase_client import get_supabase_client
from app.schemas.schemas import LoginRequest, ProfileUpdateRequest, RegisterRequest

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(UserAccount).filter(UserAccount.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered.")

    # Optional Supabase Auth sync if configured
    sb = get_supabase_client()
    sb_user_id = None
    if sb is not None:
        try:
            res = sb.auth.sign_up({"email": payload.email.lower(), "password": payload.password})
            if res and res.user:
                sb_user_id = str(res.user.id)
        except Exception:
            pass

    user = UserAccount(
        id=sb_user_id if sb_user_id else None,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name or payload.email.split("@")[0],
        role=payload.role,
    )
    db.add(user)
    db.flush()

    db.add(UserStats(user_id=user.id, xp=0, streak=0, level="Beginner"))
    db.add(StudentKnowledgeProfile(user_id=user.id, diagnostic_completed=False, overall_mastery=0.0))
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, email=user.email, role=user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "daily_goal_minutes": user.daily_goal_minutes,
            "preferred_level": user.preferred_level,
        },
    }


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(UserAccount).filter(UserAccount.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = create_access_token(subject=user.id, email=user.email, role=user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "daily_goal_minutes": user.daily_goal_minutes,
            "preferred_level": user.preferred_level,
        },
    }


@router.get("/me")
def me(user: UserAccount = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "daily_goal_minutes": user.daily_goal_minutes,
        "preferred_level": user.preferred_level,
    }


@router.patch("/me")
def update_me(
    payload: ProfileUpdateRequest,
    user: UserAccount = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        user.full_name = payload.full_name
    if payload.daily_goal_minutes is not None:
        user.daily_goal_minutes = payload.daily_goal_minutes
    if payload.preferred_level is not None:
        user.preferred_level = payload.preferred_level
    db.commit()
    db.refresh(user)
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "daily_goal_minutes": user.daily_goal_minutes,
        "preferred_level": user.preferred_level,
    }

