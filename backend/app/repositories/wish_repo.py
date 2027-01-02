import asyncpg


class WishRepository:
    """Data access layer for `wishes` and guest code lookup."""

    @staticmethod
    async def get_by_invite_code(conn: asyncpg.Connection, code: str) -> dict | None:
        guest = await conn.fetchrow(
            "SELECT id, name, guest_group FROM guests WHERE invite_code = $1",
            code,
        )
        if guest is None:
            return None
        wish = await conn.fetchrow(
            "SELECT message, updated_at FROM wishes WHERE guest_id = $1",
            guest["id"],
        )
        return {
            "guest": {"name": guest["name"], "group": guest["guest_group"]},
            "wish": (
                {"message": wish["message"], "updated_at": wish["updated_at"].isoformat()}
                if wish
                else None
            ),
        }

    @staticmethod
    async def upsert_by_invite_code(
        conn: asyncpg.Connection, code: str, message: str
    ) -> dict | None:
        guest_id = await conn.fetchval(
            "SELECT id FROM guests WHERE invite_code = $1",
            code,
        )
        if guest_id is None:
            return None
        updated_at = await conn.fetchval(
            """
            INSERT INTO wishes (guest_id, message, updated_at)
            VALUES ($1, $2, now())
            ON CONFLICT (guest_id) DO UPDATE SET
                message = EXCLUDED.message,
                updated_at = now()
            RETURNING updated_at
            """,
            guest_id,
            message,
        )
        return {"success": True, "updatedAt": updated_at.isoformat()}

    @staticmethod
    async def list_admin(conn: asyncpg.Connection) -> list[dict]:
        rows = await conn.fetch(
            """
            SELECT w.guest_id, g.name AS guest_name, g.invite_code, w.message, w.updated_at
            FROM wishes w
            JOIN guests g ON g.id = w.guest_id
            ORDER BY w.updated_at DESC
            """
        )
        return [dict(row) for row in rows]
