import time
from collections import defaultdict, deque
from threading import Lock
from typing import Deque, Dict

from fastapi import HTTPException, Request, status

from app.core.config import get_settings


class SlidingWindowRateLimiter:
    def __init__(self, max_requests_per_minute: int = 60) -> None:
        self.max_requests = max_requests_per_minute
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str) -> None:
        now = time.time()
        window_start = now - 60.0
        with self._lock:
            q = self._buckets[key]
            while q and q[0] < window_start:
                q.popleft()
            if len(q) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded. Please wait before sending more requests.",
                )
            q.append(now)


rate_limiter = SlidingWindowRateLimiter(get_settings().RATE_LIMIT_PER_MINUTE)


async def enforce_rate_limit(request: Request) -> None:
    client_host = request.client.host if request.client else "unknown"
    auth_header = request.headers.get("authorization", "")[:24]
    key = f"{client_host}:{auth_header}"
    rate_limiter.check(key)

