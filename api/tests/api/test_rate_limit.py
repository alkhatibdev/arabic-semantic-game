"""
Rate limiting against a real Redis.

The rest of the suite runs with rate limiting off, so nothing else would notice
it breaking. Needs RUN_INTEGRATION_TESTS=1 and RATE_LIMIT_STORAGE_URI.
"""

import asyncio
import os
import random

import httpx
import pytest
from fastapi import APIRouter, Depends, FastAPI

from app.core import rate_limiter
from app.core.config import settings

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_INTEGRATION_TESTS") != "1",
    reason="set RUN_INTEGRATION_TESTS=1 to run",
)


@pytest.fixture
async def client_from(monkeypatch):
    """Makes clients of a small app whose routers are nested like the real one."""
    monkeypatch.setattr(settings, "RATE_LIMIT_ENABLED", True)
    monkeypatch.setattr(rate_limiter, "rate_limit_store", rate_limiter.RateLimitStore())
    await rate_limiter.rate_limit_store.connect(settings.RATE_LIMIT_STORAGE_URI)

    inner = APIRouter()

    @inner.get("/{day}/strict", dependencies=[Depends(rate_limiter.RateLimiter(3, 60))])
    async def strict(day: str):
        return day

    @inner.get("/{day}/loose", dependencies=[Depends(rate_limiter.RateLimiter(50, 60))])
    async def loose(day: str):
        return day

    @inner.get("/brief", dependencies=[Depends(rate_limiter.RateLimiter(1, 1))])
    async def brief():
        return "ok"

    outer = APIRouter()
    outer.include_router(inner, prefix="/game")
    app = FastAPI()
    app.include_router(outer, prefix="/api/v1")

    def make(ip: str):
        transport = httpx.ASGITransport(app=app, client=(ip, 1234))
        return httpx.AsyncClient(transport=transport, base_url="http://test/api/v1/game")

    yield make
    await rate_limiter.rate_limit_store.close()


@pytest.fixture
def ip():
    """An address no earlier test has used, so counters start at zero."""
    return "10." + ".".join(str(random.randrange(256)) for _ in range(3))


async def test_requests_over_the_limit_get_429(client_from, ip):
    async with client_from(ip) as c:
        # Changing the date must not reset the count.
        codes = [(await c.get(f"/2026-01-0{i}/strict")).status_code for i in range(1, 6)]
        assert codes == [200, 200, 200, 429, 429]
        assert 1 <= int((await c.get("/x/strict")).headers["retry-after"]) <= 60


async def test_a_burst_cannot_slip_past_the_limit(client_from, ip):
    async with client_from(ip) as c:
        responses = await asyncio.gather(*(c.get("/x/strict") for _ in range(30)))
    assert sorted(r.status_code for r in responses) == [200] * 3 + [429] * 27


async def test_each_endpoint_and_each_client_has_its_own_count(client_from, ip):
    async with client_from(ip) as c:
        assert {(await c.get("/x/loose")).status_code for _ in range(10)} == {200}
        assert (await c.get("/x/strict")).status_code == 200
        for _ in range(3):
            last = await c.get("/x/strict")
        assert last.status_code == 429
    async with client_from("192.0.2.77" if ip != "192.0.2.77" else "192.0.2.78") as other:
        assert (await other.get("/x/loose")).status_code == 200


async def test_the_window_ends(client_from, ip):
    async with client_from(ip) as c:
        assert [(await c.get("/brief")).status_code for _ in range(2)] == [200, 429]
        await asyncio.sleep(1.1)
        assert (await c.get("/brief")).status_code == 200
