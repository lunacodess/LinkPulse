import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401  # Register all ORM models on Base.metadata
from app.core.config import CORS_ORIGINS
from app.database.connection import Base, engine, install_sqlite_triggers
from app.routes.auth_routes import router as auth_router
from app.routes.campaign_routes import router as campaign_router
from app.routes.url_routes import router as url_router


def _should_auto_create_tables() -> bool:
    """Never run create_all() automatically against PostgreSQL/production.

    Schema creation and migrations on PostgreSQL must run explicitly via
    reviewed SQL (schema.sql) or Alembic using the owner role, never via the
    least-privilege linkpulse_app runtime role.
    """
    explicit = os.getenv("AUTO_CREATE_TABLES")
    if explicit is not None:
        return explicit.strip().lower() in {"1", "true", "yes"}
    return engine.dialect.name == "sqlite"


@asynccontextmanager
async def lifespan(app: FastAPI):
    if _should_auto_create_tables():
        Base.metadata.create_all(bind=engine)
        install_sqlite_triggers(engine)
    yield


app = FastAPI(
    title="LinkPulse API",
    description="URL Shortener and Campaign Analytics Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(campaign_router)
app.include_router(url_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to LinkPulse API!",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}
