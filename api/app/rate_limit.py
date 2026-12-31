"""Per-user limits on the endpoints that call OpenAI, counted in Redis."""
import logging

import redis
from fastapi import Depends, HTTPException, status

from . import cache, oauth2
from .core.config import settings
from .models import User

logger = logging.getLogger(__name__)

MINUTE = 60
DAY = 24 * 60 * 60


def _hit(key: str, window: int) -> tuple[int, int]:
    """Count one request. Returns the count so far and the seconds left in the window."""
    # One transaction, so a counter can never be left without an expiry
    pipe = cache.client.pipeline(transaction=True)
    pipe.set(key, 0, ex=window, nx=True)  # starts a window only if none is open
    pipe.incr(key)
    pipe.ttl(key)
    _, count, ttl = pipe.execute()
    return count, ttl


def limit_ai(feature: str):
    """A dependency that returns 429 once the user is over a limit for this feature."""

    def check(user: User = Depends(oauth2.get_current_user)) -> None:
        # Minute first: a request it rejects must not use up the daily allowance
        for name, window, limit in (
            ("minute", MINUTE, settings.ai_limit_per_minute),
            ("day", DAY, settings.ai_limit_per_day),
        ):
            try:
                count, ttl = _hit(f"rate:{feature}:{name}:{user.id}", window)
            except redis.RedisError as e:
                logger.warning("Rate limit check failed, request allowed: %s", e)
                return

            if count > limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"AI request limit reached ({limit} per {name}). Please try again later.",
                    headers={"Retry-After": str(max(ttl, 1))},
                )

    return check
