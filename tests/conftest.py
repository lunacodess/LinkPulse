import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# Force an isolated in-memory SQLite database BEFORE importing main/connection
# so running pytest can never touch a real PostgreSQL/Supabase DATABASE_URL.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["AUTO_CREATE_TABLES"] = "false"

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

import app.models  # noqa: E402, F401
from app.database.connection import (  # noqa: E402
    Base,
    enable_sqlite_foreign_keys,
    engine,
    install_sqlite_triggers,
)
from app.database.dependencies import RLS_INFO_KEY, get_db  # noqa: E402
from main import app  # noqa: E402

assert engine.url.get_backend_name() == "sqlite", (
    "Tests must never bind the app engine to a non-SQLite database at import time."
)


@pytest.fixture
def test_db_bundle():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    event.listen(test_engine, "connect", enable_sqlite_foreign_keys)

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    Base.metadata.create_all(bind=test_engine)
    install_sqlite_triggers(test_engine)

    try:
        yield test_engine, TestingSessionLocal
    finally:
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


@pytest.fixture
def db_session(test_db_bundle):
    _, TestingSessionLocal = test_db_bundle
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.info.pop(RLS_INFO_KEY, None)
        db.close()


@pytest.fixture
def client(test_db_bundle):
    _, TestingSessionLocal = test_db_bundle

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.info.pop(RLS_INFO_KEY, None)
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
