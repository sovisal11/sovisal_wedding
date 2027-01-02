from uuid import UUID

import asyncpg


class GiftRepository:
    """Data access layer for `gifts` (Chong Dai ledger)."""

    @staticmethod
    async def list_all(conn: asyncpg.Connection) -> list[dict]:
        rows = await conn.fetch(
            """
            SELECT gf.id, gf.guest_id, g.name AS linked_guest_name, g.guest_group,
                   gf.contributor_name, gf.amount_khr, gf.amount_usd,
                   gf.payment_method, gf.notes, gf.recorded_at
            FROM gifts gf
            LEFT JOIN guests g ON g.id = gf.guest_id
            ORDER BY gf.recorded_at DESC
            """
        )
        return [dict(row) for row in rows]

    @staticmethod
    async def insert(conn: asyncpg.Connection, data: dict) -> dict:
        row = await conn.fetchrow(
            """
            INSERT INTO gifts (guest_id, contributor_name, amount_khr, amount_usd, payment_method, notes)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id, guest_id, contributor_name, amount_khr, amount_usd, payment_method, notes, recorded_at
            """,
            data.get("guest_id"),
            data["contributor_name"],
            data["amount_khr"],
            data["amount_usd"],
            data["payment_method"],
            data.get("notes", ""),
        )
        return dict(row)

    @staticmethod
    async def update(conn: asyncpg.Connection, gift_id: UUID, fields: dict) -> dict | None:
        if not fields:
            row = await conn.fetchrow("SELECT * FROM gifts WHERE id = $1", gift_id)
            return dict(row) if row else None
        set_clauses = [f"{col} = ${idx}" for idx, col in enumerate(fields.keys(), start=1)]
        values = [*fields.values(), gift_id]
        row = await conn.fetchrow(
            f"""
            UPDATE gifts SET {", ".join(set_clauses)}
            WHERE id = ${len(values)}
            RETURNING id, guest_id, contributor_name, amount_khr, amount_usd, payment_method, notes, recorded_at
            """,
            *values,
        )
        return dict(row) if row else None

    @staticmethod
    async def delete(conn: asyncpg.Connection, gift_id: UUID) -> bool:
        result = await conn.execute("DELETE FROM gifts WHERE id = $1", gift_id)
        return result.endswith("1")


class ScheduleRepository:
    """Data access layer for `schedule_items`."""

    @staticmethod
    async def list_all(conn: asyncpg.Connection) -> list[dict]:
        rows = await conn.fetch(
            """
            SELECT id, event_date, event_time, title_km, title_en,
                   description_km, description_en, sort_order
            FROM schedule_items
            ORDER BY event_date ASC, sort_order ASC
            """
        )
        return [dict(row) for row in rows]

    @staticmethod
    async def insert(conn: asyncpg.Connection, data: dict) -> dict:
        row = await conn.fetchrow(
            """
            INSERT INTO schedule_items
                (event_date, event_time, title_km, title_en, description_km, description_en, sort_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, event_date, event_time, title_km, title_en,
                      description_km, description_en, sort_order
            """,
            data["event_date"],
            data["event_time"],
            data["title_km"],
            data["title_en"],
            data.get("description_km", ""),
            data.get("description_en", ""),
            data.get("sort_order", 0),
        )
        return dict(row)

    @staticmethod
    async def update(conn: asyncpg.Connection, item_id: UUID, fields: dict) -> dict | None:
        if not fields:
            row = await conn.fetchrow("SELECT * FROM schedule_items WHERE id = $1", item_id)
            return dict(row) if row else None
        set_clauses = [f"{col} = ${idx}" for idx, col in enumerate(fields.keys(), start=1)]
        values = [*fields.values(), item_id]
        row = await conn.fetchrow(
            f"""
            UPDATE schedule_items SET {", ".join(set_clauses)}
            WHERE id = ${len(values)}
            RETURNING id, event_date, event_time, title_km, title_en,
                      description_km, description_en, sort_order
            """,
            *values,
        )
        return dict(row) if row else None

    @staticmethod
    async def delete(conn: asyncpg.Connection, item_id: UUID) -> bool:
        result = await conn.execute("DELETE FROM schedule_items WHERE id = $1", item_id)
        return result.endswith("1")


class SettingsRepository:
    """Data access layer for `event_settings` and dashboard stats."""

    @staticmethod
    async def get_settings(conn: asyncpg.Connection) -> dict | None:
        row = await conn.fetchrow("SELECT * FROM event_settings LIMIT 1")
        return dict(row) if row else None

    @staticmethod
    async def update_settings(conn: asyncpg.Connection, fields: dict) -> dict | None:
        if not fields:
            return await SettingsRepository.get_settings(conn)
        set_clauses = [f"{col} = ${idx}" for idx, col in enumerate(fields.keys(), start=1)]
        set_clauses.append("updated_at = now()")
        row = await conn.fetchrow(
            f"""
            UPDATE event_settings
            SET {", ".join(set_clauses)}
            WHERE id = (SELECT id FROM event_settings LIMIT 1)
            RETURNING *
            """,
            *fields.values(),
        )
        return dict(row) if row else None

    @staticmethod
    async def get_dashboard_stats(conn: asyncpg.Connection) -> dict:
        row = await conn.fetchrow(
            """
            SELECT
                (SELECT COUNT(*)::int FROM guests) AS total_guests,
                (SELECT COUNT(*)::int FROM guests WHERE invite_status = 'invited') AS invited_guests,
                (SELECT COUNT(*)::int FROM wishes) AS total_wishes,
                (SELECT COUNT(*)::int FROM photos WHERE telegram_status = 'sent') AS total_photos,
                (SELECT COALESCE(SUM(amount_khr), 0)::bigint FROM gifts) AS total_gift_khr,
                (SELECT COALESCE(SUM(amount_usd), 0)::float8 FROM gifts) AS total_gift_usd,
                (SELECT COUNT(DISTINCT guest_id)::int FROM gifts WHERE guest_id IS NOT NULL) AS gifted_guest_count,
                (SELECT COUNT(*)::int FROM gifts) AS total_gift_entries,
                (SELECT COUNT(*)::int FROM gifts WHERE payment_method = 'cash') AS cash_gift_count,
                (SELECT COUNT(*)::int FROM gifts WHERE payment_method = 'khqr') AS khqr_gift_count
            """
        )
        return dict(row)
