from collections.abc import AsyncIterator

import asyncpg
from fastapi import HTTPException, Request, status

from app.core.config import get_settings


async def create_db_pool(database_url: str) -> asyncpg.Pool:
    return await asyncpg.create_pool(dsn=database_url, min_size=1, max_size=5)


async def get_db_conn(request: Request) -> AsyncIterator[asyncpg.Connection]:
    pool: asyncpg.Pool | None = getattr(request.app.state, "db_pool", None)
    if pool is None:
        settings = get_settings()
        try:
            pool = await create_db_pool(settings.database_url)
            request.app.state.db_pool = pool
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The guest database is not configured.",
            ) from exc
    async with pool.acquire() as conn:
        yield conn
