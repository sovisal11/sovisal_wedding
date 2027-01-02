from typing import Annotated
from uuid import UUID

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.config import Settings, get_settings
from app.core.rate_limit import enforce_rate_limit
from app.core.security import create_admin_jwt, require_admin, verify_admin_password
from app.db.pool import get_db_conn
from app.repositories.admin_repos import (
    GiftRepository,
    ScheduleRepository,
    SettingsRepository,
)
from app.repositories.guest_repo import GuestRepository
from app.repositories.wish_repo import WishRepository
from app.schemas.models import (
    EventSettingsUpdate,
    GiftCreate,
    GiftUpdate,
    GuestCreate,
    GuestImportRequest,
    GuestUpdate,
    LoginRequest,
    LoginResponse,
    ScheduleItemCreate,
    ScheduleItemUpdate,
)
from app.services.guest_service import GuestService

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.post("/login", response_model=LoginResponse)
async def admin_login(
    request: Request,
    payload: LoginRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> LoginResponse:
    if not settings.admin_password or not settings.pgrst_jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Dashboard authentication is not configured.",
        )
    await enforce_rate_limit(
        conn,
        request,
        action="admin-login",
        maximum=8,
        window_ms=15 * 60 * 1000,
        error_message="Too many sign-in attempts. Please wait 15 minutes.",
    )
    if not verify_admin_password(payload.password, settings.admin_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password.",
        )
    return LoginResponse(token=create_admin_jwt(settings))


@router.get("/dashboard", dependencies=[Depends(require_admin)])
async def get_dashboard(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    stats = await SettingsRepository.get_dashboard_stats(conn)
    return {
        "totalGuests": stats["total_guests"],
        "invitedGuests": stats["invited_guests"],
        "totalWishes": stats["total_wishes"],
        "totalPhotos": stats["total_photos"],
        "totalGiftKhr": stats["total_gift_khr"],
        "totalGiftUsd": stats["total_gift_usd"],
        "giftedGuestCount": stats["gifted_guest_count"],
        "totalGiftEntries": stats["total_gift_entries"],
        "cashGiftCount": stats["cash_gift_count"],
        "khqrGiftCount": stats["khqr_gift_count"],
    }


@router.get("/guests", dependencies=[Depends(require_admin)])
async def list_guests(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    return {"guests": await GuestRepository.list_all(conn)}


@router.post("/guests", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
async def create_guest(
    payload: GuestCreate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    guest = await GuestService.create_guest(conn, payload)
    return {"guest": guest}


@router.post(
    "/guests/import",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
async def import_guests(
    payload: GuestImportRequest,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    return await GuestService.import_guests(conn, payload.guests)


@router.put("/guests/{guest_id}", dependencies=[Depends(require_admin)])
async def update_guest(
    guest_id: UUID,
    payload: GuestUpdate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    fields = payload.model_dump(exclude_none=True)
    updated = await GuestRepository.update(conn, guest_id, fields)
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Guest not found.")
    return {"success": True, "guest": updated}


@router.delete("/guests/{guest_id}", dependencies=[Depends(require_admin)])
async def delete_guest(
    guest_id: UUID,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    if not await GuestRepository.delete(conn, guest_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Guest not found.")
    return {"success": True}


@router.get("/wishes", dependencies=[Depends(require_admin)])
async def list_wishes(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    return {"wishes": await WishRepository.list_admin(conn)}


@router.get("/gifts", dependencies=[Depends(require_admin)])
async def list_gifts(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    return {"gifts": await GiftRepository.list_all(conn)}


@router.post("/gifts", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
async def create_gift(
    payload: GiftCreate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    gift = await GiftRepository.insert(conn, payload.model_dump())
    return {"gift": gift}


@router.put("/gifts/{gift_id}", dependencies=[Depends(require_admin)])
async def update_gift(
    gift_id: UUID,
    payload: GiftUpdate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    updated = await GiftRepository.update(conn, gift_id, payload.model_dump(exclude_none=True))
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gift record not found.")
    return {"gift": updated}


@router.delete("/gifts/{gift_id}", dependencies=[Depends(require_admin)])
async def delete_gift(
    gift_id: UUID,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    if not await GiftRepository.delete(conn, gift_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gift record not found.")
    return {"success": True}


@router.get("/schedule", dependencies=[Depends(require_admin)])
async def list_schedule(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    return {"items": await ScheduleRepository.list_all(conn)}


@router.post("/schedule", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
async def create_schedule_item(
    payload: ScheduleItemCreate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    item = await ScheduleRepository.insert(conn, payload.model_dump())
    return {"item": item}


@router.put("/schedule/{item_id}", dependencies=[Depends(require_admin)])
async def update_schedule_item(
    item_id: UUID,
    payload: ScheduleItemUpdate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    updated = await ScheduleRepository.update(conn, item_id, payload.model_dump(exclude_none=True))
    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Schedule item not found.")
    return {"item": updated}


@router.delete("/schedule/{item_id}", dependencies=[Depends(require_admin)])
async def delete_schedule_item(
    item_id: UUID,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    if not await ScheduleRepository.delete(conn, item_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Schedule item not found.")
    return {"success": True}


@router.get("/settings", dependencies=[Depends(require_admin)])
async def get_event_settings(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    return {"settings": await SettingsRepository.get_settings(conn)}


@router.put("/settings", dependencies=[Depends(require_admin)])
async def update_event_settings(
    payload: EventSettingsUpdate,
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    updated = await SettingsRepository.update_settings(
        conn, payload.model_dump(exclude_none=True)
    )
    return {"settings": updated}


@router.get("/photos", dependencies=[Depends(require_admin)])
async def list_photos(
    conn: Annotated[asyncpg.Connection, Depends(get_db_conn)],
) -> dict:
    rows = await conn.fetch(
        """
        SELECT photo_id, captured_at, style, orientation, telegram_status, telegram_message_id
        FROM photos
        ORDER BY captured_at DESC
        """
    )
    return {"photos": [dict(row) for row in rows]}
