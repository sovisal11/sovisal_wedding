import hmac
import time
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)


def verify_admin_password(candidate: str, expected: str) -> bool:
    """Constant-time password comparison to prevent timing side-channels."""
    if not expected or len(candidate) > 256:
        return False
    return hmac.compare_digest(candidate.encode("utf-8"), expected.encode("utf-8"))


def create_admin_jwt(settings: Settings) -> str:
    """Mint an HS256 JWT compatible with both FastAPI and PostgREST (`role: wedding_admin`)."""
    now = int(time.time())
    payload = {
        "role": "wedding_admin",
        "iat": now,
        "exp": now + settings.admin_token_ttl_seconds,
    }
    return jwt.encode(payload, settings.pgrst_jwt_secret, algorithm="HS256")


def decode_admin_jwt(token: str, settings: Settings) -> dict:
    """Verify and decode an admin JWT."""
    try:
        claims = jwt.decode(token, settings.pgrst_jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Dashboard session expired. Please log in again.",
        ) from exc
    if claims.get("role") != "wedding_admin":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid dashboard role.",
        )
    return claims


async def require_admin(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> dict:
    """FastAPI dependency protecting all admin routes."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Dashboard session expired. Please log in again.",
        )
    return decode_admin_jwt(credentials.credentials, settings)
