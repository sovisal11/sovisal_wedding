from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.security import create_admin_jwt, decode_admin_jwt, verify_admin_password
from app.db.pool import get_db_conn
from app.main import create_app
from app.services.guest_service import INVITE_ALPHABET, generate_invite_code


def test_health_check():
    app = create_app()
    with TestClient(app) as client:
        response = client.get("/")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


def test_invite_code_generation():
    for _ in range(50):
        code = generate_invite_code()
        assert len(code) == 8
        assert all(ch in INVITE_ALPHABET for ch in code)


def test_jwt_mint_and_verify():
    settings = Settings(
        pgrst_jwt_secret="test-secret-key-at-least-32-characters-long",
        admin_password="secret",
    )
    assert verify_admin_password("secret", settings.admin_password) is True
    assert verify_admin_password("wrong", settings.admin_password) is False

    token = create_admin_jwt(settings)
    claims = decode_admin_jwt(token, settings)
    assert claims["role"] == "wedding_admin"


def test_admin_routes_require_auth():
    app = create_app()
    mock_conn = AsyncMock()
    app.dependency_overrides[get_db_conn] = lambda: mock_conn

    with TestClient(app) as client:
        res = client.get("/api/admin/guests")
        assert res.status_code == 401


def test_admin_login_and_guests_list():
    app = create_app()
    mock_conn = AsyncMock()
    mock_conn.fetchval.return_value = 1
    app.dependency_overrides[get_db_conn] = lambda: mock_conn

    with TestClient(app) as client:
        login_res = client.post(
            "/api/admin/login",
            json={"password": "changeme-admin-password"},
        )
        assert login_res.status_code == 200
        token = login_res.json()["token"]

        with patch(
            "app.routers.admin.GuestRepository.list_all",
            new=AsyncMock(return_value=[]),
        ):
            guests_res = client.get(
                "/api/admin/guests",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert guests_res.status_code == 200
            assert guests_res.json() == {"guests": []}
