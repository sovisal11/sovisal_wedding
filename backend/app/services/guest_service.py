import secrets

import asyncpg
from fastapi import HTTPException, status

from app.repositories.admin_repos import SettingsRepository
from app.repositories.guest_repo import GuestRepository
from app.schemas.models import GuestCreate, GuestImportItem

INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def generate_invite_code() -> str:
    """Generate a cryptographically random 8-character invite code."""
    return "".join(secrets.choice(INVITE_ALPHABET) for _ in range(8))


class GuestService:
    """Business logic for guest creation, duplicate guard, and CSV bulk import."""

    @staticmethod
    async def create_guest(conn: asyncpg.Connection, payload: GuestCreate) -> dict:
        settings = await SettingsRepository.get_settings(conn)
        if settings and settings.get("disallow_duplicate_guest_names"):
            if await GuestRepository.exists_by_name(conn, payload.name):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="A guest with this name already exists.",
                )

        for _ in range(5):
            code = generate_invite_code()
            try:
                return await GuestRepository.insert(
                    conn,
                    name=payload.name,
                    invite_code=code,
                    guest_group=payload.guest_group,
                    phone=payload.phone,
                    occupation=payload.occupation,
                    address=payload.address,
                    notes=payload.notes,
                )
            except asyncpg.UniqueViolationError as exc:
                if "invite_code" in str(exc):
                    continue
                raise

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not generate a unique invitation code.",
        )

    @staticmethod
    async def import_guests(
        conn: asyncpg.Connection, items: list[GuestImportItem]
    ) -> dict:
        imported: list[dict] = []
        skipped = 0

        for item in items:
            source_key = f"legacy:{item.sourceId}"
            if await GuestRepository.exists_by_source_key(conn, source_key):
                skipped += 1
                continue

            created = None
            for _ in range(5):
                code = generate_invite_code()
                try:
                    created = await GuestRepository.insert(
                        conn,
                        name=item.name,
                        invite_code=code,
                        source_key=source_key,
                    )
                    break
                except asyncpg.UniqueViolationError as exc:
                    if "invite_code" in str(exc):
                        continue
                    skipped += 1
                    created = None
                    break

            if created is not None:
                imported.append(created)

        return {"imported": imported, "skipped": skipped}
