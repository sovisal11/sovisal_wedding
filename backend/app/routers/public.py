import re
from typing import Annotated

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.core.rate_limit import enforce_rate_limit
from app.db.pool import get_db_conn
from app.repositories.admin_repos import ScheduleRepository, SettingsRepository
from app.repositories.wish_repo import WishRepository
from app.schemas.models import INVITE_CODE_PATTERN, WishSubmitRequest

router = APIRouter(tags=["public"])
_CODE_RE = re.compile(INVITE_CODE_PATTERN)


@router.get("/")
async def health_check() -> dict:
    return {"status": "ok"}


@router.get("/api/public/invitation")
async def get_public_invitation_config(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    """Public event settings and schedule for the wedding invitation page."""
    settings = await SettingsRepository.get_settings(conn)
    if settings and settings.get("visibility") == "private":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This invitation is currently private.",
        )
    schedule = await ScheduleRepository.list_all(conn)
    return {"settings": settings, "schedule": schedule}


@router.get("/api/wishes")
async def get_wish(
    request: Request,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
    code: str = Query(default=""),
) -> dict:
    await enforce_rate_limit(
        conn,
        request,
        action="public-wishes",
        maximum=120,
        window_ms=10 * 60 * 1000,
        error_message="Too many wish requests. Please wait and try again.",
    )
    if not _CODE_RE.match(code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A valid invitation code is required.",
        )
    result = await WishRepository.get_by_invite_code(conn, code)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This invitation link is not valid.",
        )
    return result


@router.post("/api/wishes")
async def submit_wish(
    request: Request,
    payload: WishSubmitRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    await enforce_rate_limit(
        conn,
        request,
        action="public-wishes",
        maximum=120,
        window_ms=10 * 60 * 1000,
        error_message="Too many wish requests. Please wait and try again.",
    )
    result = await WishRepository.upsert_by_invite_code(conn, payload.code, payload.message)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This invitation link is not valid.",
        )
    return result
