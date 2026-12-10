from typing import Optional

from app.core.config import get_settings
from app.core.logging import logger

try:
    from supabase import Client, create_client
except ImportError:
    Client = None  # type: ignore
    create_client = None  # type: ignore


_supabase_client: Optional[object] = None


def get_supabase_client() -> Optional[object]:
    global _supabase_client
    settings = get_settings()
    if not settings.supabase_configured or create_client is None:
        return None
    if _supabase_client is None:
        try:
            key = settings.SUPABASE_SERVICE_ROLE_KEY or settings.SUPABASE_ANON_KEY
            _supabase_client = create_client(settings.SUPABASE_URL, key)
        except Exception as exc:
            logger.warning("Failed to initialize Supabase client", extra={"extra_data": {"error": str(exc)}})
            return None
    return _supabase_client

