import redis
import json
import logging
from .core.config import settings
from redis.retry import Retry
from redis.backoff import NoBackoff
from typing import Any, Callable

logger = logging.getLogger(__name__)

client = redis.from_url(settings.redis_url, decode_responses=True, socket_connect_timeout=0.2, socket_timeout=0.2, retry=Retry(NoBackoff(), 0),)

def get_or_fetch(key: str, ttl: int, fetch: Callable[[], Any]) -> Any:
    try:
        cached = client.get(key)
    except redis.RedisError as e:
        logger.warning("Cache read failed for %s: %s", key, e)
        return fetch()

    if cached is not None:
        return json.loads(cached)

    value = fetch()
    if not value:
        return value

    try:
        client.set(key, json.dumps(value), ex=ttl)
    except redis.RedisError as e:
        logger.warning("Cache write failed for %s: %s", key, e)
    return value
    

