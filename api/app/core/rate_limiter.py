"""
Rate limiting: a fixed-window counter in Redis, per client and per endpoint.

This API has no authentication, so rate limiting is the main thing bounding
abuse. It is written here rather than taken from a library because it is small,
and because the library it replaced read FastAPI's internal route list: a
FastAPI upgrade turned every rate-limited request into a 500.
"""

import ipaddress
import math

import redis.asyncio as redis
from fastapi import HTTPException, Request

from app.core.config import settings

# Count the request, and start the window if it is the first. One script, so a
# counter can never be left behind without an expiry, blocking a client for good.
_COUNT = """
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return {count, redis.call('PTTL', KEYS[1])}
"""


async def get_identifier(request: Request) -> str:
    """
    Who a request counts against: the client's IP address.

    This deliberately does NOT read X-Forwarded-For itself. Any client can send
    that header, so trusting it here handed every caller the ability to pick its
    own bucket - a fresh value per request meant no limit at all, and rate
    limiting is the only thing bounding abuse of an API with no authentication.

    Behind a proxy, let uvicorn do it instead: it rewrites request.client from
    the forwarded headers only when the connecting peer is in its trusted list.
    Run with --proxy-headers (on by default) and set FORWARDED_ALLOW_IPS to your
    proxy's address - it defaults to 127.0.0.1, and must never be "*".

    IPv6 clients count by their /64 network. One home connection is given at
    least that many addresses, so counting single addresses would limit nobody.
    """
    host = request.client.host if request.client else "unknown"
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return host
    if address.version == 6 and address.ipv4_mapped is None:
        return str(ipaddress.ip_network((address.packed[:8] + bytes(8), 64)))
    return host


class RateLimitStore:
    """The Redis connection the counters live in, open for the app's lifetime."""

    client: redis.Redis | None = None

    async def connect(self, uri: str) -> None:
        """Connect, failing at startup rather than on the first request."""
        self.client = redis.from_url(uri)
        await self.client.ping()

    async def close(self) -> None:
        if self.client is not None:
            await self.client.aclose()
            self.client = None

    async def count(self, key: str, seconds: int) -> tuple[int, int]:
        """Count one request. Returns the total and the window's remaining ms."""
        if self.client is None:
            raise RuntimeError("rate limiting is enabled but not connected to Redis")
        count, remaining_ms = await self.client.eval(_COUNT, 1, key, seconds * 1000)
        return count, remaining_ms


# Global rate limit store instance
rate_limit_store = RateLimitStore()


class _RedisRateLimiter:
    """Dependency that allows `times` requests per `seconds`, then answers 429."""

    def __init__(self, times: int, seconds: int) -> None:
        self.times = times
        self.seconds = seconds

    async def __call__(self, request: Request) -> None:
        # The function handling the request names the endpoint. Unlike the URL,
        # it is the same for every date and player.
        endpoint = request.scope["endpoint"]
        client = await get_identifier(request)
        key = f"rate-limit:{endpoint.__module__}.{endpoint.__qualname__}:{client}"

        count, remaining_ms = await rate_limit_store.count(key, self.seconds)
        if count > self.times:
            raise HTTPException(
                status_code=429,
                detail="Too Many Requests",
                headers={"Retry-After": str(max(1, math.ceil(remaining_ms / 1000)))},
            )


class _NoOpRateLimiter:
    """Stand-in dependency used when rate limiting is disabled."""

    async def __call__(self) -> None:
        return None


def RateLimiter(times: int, seconds: int):  # noqa: N802 - reads as a class in Depends()
    """Build a rate-limit dependency, or a no-op when RATE_LIMIT_ENABLED is false."""
    if not settings.RATE_LIMIT_ENABLED:
        return _NoOpRateLimiter()
    return _RedisRateLimiter(times, seconds)


__all__ = ["RateLimiter", "get_identifier", "rate_limit_store"]
