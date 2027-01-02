from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.db.pool import create_db_pool
from app.routers import admin, public


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    pool = None
    try:
        pool = await create_db_pool(settings.database_url)
    except Exception:
        # Allow app startup in unit-test or DB-less health check mode
        pool = None
    app.state.db_pool = pool
    try:
        yield
    finally:
        if pool is not None:
            await pool.close()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Sovisal & Chhun Y Wedding API",
        version="0.1.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )
    app.include_router(public.router)
    app.include_router(admin.router)
    return app


app = create_app()
