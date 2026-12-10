from typing import Optional

from redis import Redis

from app.core.config import Settings

_redis_client: Optional[Redis] = None


def init_redis(settings: Settings) -> Redis:
    global _redis_client
    _redis_client = Redis.from_url(
        settings.redis_url,
        decode_responses=True,
        socket_connect_timeout=2,
        socket_timeout=2,
    )
    return _redis_client


def close_redis() -> None:
    global _redis_client
    if _redis_client is not None:
        _redis_client.close()
    _redis_client = None


def check_redis_health() -> tuple[bool, Optional[str]]:
    if _redis_client is None:
        return False, "Redis client not initialized"
    try:
        pong = _redis_client.ping()
        return bool(pong), None if pong else "Ping returned falsy"
    except Exception as exc:  # noqa: BLE001
        return False, type(exc).__name__
