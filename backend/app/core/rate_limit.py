import hashlib
import time

import asyncpg
from fastapi import HTTPException, Request, status


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


async def enforce_rate_limit(
    conn: asyncpg.Connection,
    request: Request,
    action: str,
    maximum: int,
    window_ms: int,
    error_message: str,
) -> None:
    """Fixed-window per-IP rate limiter backed by PostgreSQL `api_rate_limits`."""
    raw_key = f"{action}:{_client_ip(request)}".encode()
    key_hash = hashlib.sha256(raw_key).hexdigest()
    now_ms = int(time.time() * 1000)
    window_started = (now_ms // window_ms) * window_ms

    count = await conn.fetchval(
        """
        INSERT INTO api_rate_limits (key_hash, window_started, request_count)
        VALUES ($1, $2, 1)
        ON CONFLICT (key_hash) DO UPDATE SET
            request_count = CASE
                WHEN api_rate_limits.window_started = EXCLUDED.window_started
                THEN api_rate_limits.request_count + 1
                ELSE 1
            END,
            window_started = EXCLUDED.window_started
        RETURNING request_count
        """,
        key_hash,
        window_started,
    )
    if count > maximum:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=error_message)
