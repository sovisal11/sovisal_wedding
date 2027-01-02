from uuid import UUID

import asyncpg


class GuestRepository:
    """Data access layer for `guests` table."""

    @staticmethod
    async def list_all(conn: asyncpg.Connection) -> list[dict]:
        rows = await conn.fetch(
            """
            SELECT id, name, invite_code, invite_status, guest_group,
                   phone, occupation, address, notes, created_at
            FROM guests
            ORDER BY lower(name) ASC
            """
        )
        return [dict(row) for row in rows]

    @staticmethod
    async def exists_by_name(conn: asyncpg.Connection, name: str) -> bool:
        return bool(
            await conn.fetchval(
                "SELECT EXISTS(SELECT 1 FROM guests WHERE lower(btrim(name)) = lower(btrim($1)))",
                name,
            )
        )

    @staticmethod
    async def exists_by_source_key(conn: asyncpg.Connection, source_key: str) -> bool:
        return bool(
            await conn.fetchval(
                "SELECT EXISTS(SELECT 1 FROM guests WHERE source_key = $1)",
                source_key,
            )
        )

    @staticmethod
    async def insert(
        conn: asyncpg.Connection,
        *,
        name: str,
        invite_code: str,
        guest_group: str = "general",
        phone: str = "",
        occupation: str = "",
        address: str = "",
        notes: str = "",
        source_key: str | None = None,
    ) -> dict:
        row = await conn.fetchrow(
            """
            INSERT INTO guests (name, invite_code, guest_group, phone, occupation, address, notes, source_key)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id, name, invite_code, invite_status, guest_group,
                      phone, occupation, address, notes, created_at
            """,
            name,
            invite_code,
            guest_group,
            phone,
            occupation,
            address,
            notes,
            source_key,
        )
        return dict(row)

    @staticmethod
    async def update(conn: asyncpg.Connection, guest_id: UUID, fields: dict) -> dict | None:
        if not fields:
            row = await conn.fetchrow(
                """
                SELECT id, name, invite_code, invite_status, guest_group,
                       phone, occupation, address, notes, created_at
                FROM guests WHERE id = $1
                """,
                guest_id,
            )
            return dict(row) if row else None

        set_clauses = []
        values: list = []
        for idx, (col, val) in enumerate(fields.items(), start=1):
            set_clauses.append(f"{col} = ${idx}")
            values.append(val)
        values.append(guest_id)
        query = f"""
            UPDATE guests
            SET {", ".join(set_clauses)}
            WHERE id = ${len(values)}
            RETURNING id, name, invite_code, invite_status, guest_group,
                      phone, occupation, address, notes, created_at
        """
        row = await conn.fetchrow(query, *values)
        return dict(row) if row else None

    @staticmethod
    async def delete(conn: asyncpg.Connection, guest_id: UUID) -> bool:
        result = await conn.execute("DELETE FROM guests WHERE id = $1", guest_id)
        return result.endswith("1")
