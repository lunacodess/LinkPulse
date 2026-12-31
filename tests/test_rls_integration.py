import os
import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, text
from sqlalchemy.exc import IntegrityError, ProgrammingError
from sqlalchemy.orm import sessionmaker

from app.database.connection import normalize_database_url
from app.database.dependencies import (
    RLS_INFO_KEY,
    _apply_rls_after_begin,
    clear_rls_context,
    get_current_user,
    get_db,
    is_unique_violation,
    set_rls_context,
)
from app.models import URL, Campaign, ClickEvent, User
from app.services.analytics_service import extract_click_metadata
from app.services.auth_service import create_access_token
from app.services.url_service import get_original_url


def _register_and_login(client, email: str, password: str = "TestPassword123!") -> str:
    reg = client.post("/auth/register", json={"email": email, "password": password})
    assert reg.status_code == 200, reg.text
    login = client.post("/auth/login", data={"username": email, "password": password})
    assert login.status_code == 200, login.text
    return login.json()["access_token"]


def _auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# Email normalization, registration/login RLS contexts & JWT authentication
# ---------------------------------------------------------------------------

def test_register_and_login_normalize_email(client):
    reg = client.post(
        "/auth/register",
        json={"email": "  Alice@Example.COM  ", "password": "TestPassword123!"},
    )
    assert reg.status_code == 200
    assert reg.json()["email"] == "alice@example.com"

    # Duplicate email with different case/spacing returns 409
    dup = client.post(
        "/auth/register",
        json={"email": "ALICE@example.com", "password": "OtherPassword123!"},
    )
    assert dup.status_code == 409

    # Login with uppercase/whitespace succeeds
    login = client.post(
        "/auth/login",
        data={"username": "  ALICE@EXAMPLE.COM  ", "password": "TestPassword123!"},
    )
    assert login.status_code == 200
    assert "access_token" in login.json()


def test_register_and_login_routes_bind_scoped_rls_context(client, db_session):
    recorded_contexts = []
    real_set_rls_context = set_rls_context

    def spy_set_rls_context(db, **kwargs):
        ctx = real_set_rls_context(db, **kwargs)
        recorded_contexts.append(dict(ctx))
        return ctx

    with patch("app.routes.auth_routes.set_rls_context", side_effect=spy_set_rls_context):
        reg = client.post(
            "/auth/register",
            json={"email": "  NewUser@Example.COM  ", "password": "TestPassword123!"},
        )
        assert reg.status_code == 200
        assert reg.json()["email"] == "newuser@example.com"

        # Duplicate registration still binds scoped register_email and returns 409
        dup = client.post(
            "/auth/register",
            json={"email": "newuser@example.com", "password": "OtherPassword123!"},
        )
        assert dup.status_code == 409

        login = client.post(
            "/auth/login",
            data={"username": "  NEWUSER@Example.COM ", "password": "TestPassword123!"},
        )
        assert login.status_code == 200

    assert recorded_contexts == [
        {
            "current_user_id": "",
            "auth_flow": "register",
            "login_email": "",
            "register_email": "newuser@example.com",
        },
        {
            "current_user_id": "",
            "auth_flow": "register",
            "login_email": "",
            "register_email": "newuser@example.com",
        },
        {
            "current_user_id": "",
            "auth_flow": "login",
            "login_email": "newuser@example.com",
            "register_email": "",
        },
    ]
    assert db_session.query(User).filter(User.email == "newuser@example.com").count() == 1


def test_proposed_users_rls_policy_contract():
    """Verify RLS_POLICIES.sql defines register_email scoping for INSERT ... RETURNING
    while preserving login and authenticated-user rules."""
    from pathlib import Path

    sql_path = (
        Path(__file__).resolve().parents[1]
        / "backend"
        / "docs"
        / "database"
        / "RLS_POLICIES.sql"
    )
    sql = sql_path.read_text(encoding="utf-8")

    # Documented GUC list includes app.register_email
    assert "app.register_email" in sql

    # Extract users_select_self_or_login block
    select_start = sql.index("CREATE POLICY users_select_self_or_login")
    select_end = sql.index(");", select_start) + 2
    select_policy = sql[select_start:select_end]

    # Preserves authenticated user check
    assert "pg_catalog.current_setting('app.current_user_id', true)" in select_policy
    # Preserves login flow check
    assert "pg_catalog.current_setting('app.auth_flow', true) = 'login'" in select_policy
    assert "app.login_email" in select_policy
    # Scopes register flow strictly to app.register_email
    assert "pg_catalog.current_setting('app.auth_flow', true) = 'register'" in select_policy
    assert "NULLIF(pg_catalog.current_setting('app.register_email', true), '') IS NOT NULL" in select_policy
    assert "email = pg_catalog.lower(pg_catalog.btrim(pg_catalog.current_setting('app.register_email', true)))" in select_policy

    # Extract users_insert_register block
    insert_start = sql.index("CREATE POLICY users_insert_register")
    insert_end = sql.index(");", insert_start) + 2
    insert_policy = sql[insert_start:insert_end]

    assert "pg_catalog.current_setting('app.auth_flow', true) = 'register'" in insert_policy
    assert "NULLIF(pg_catalog.current_setting('app.register_email', true), '') IS NOT NULL" in insert_policy
    assert "email = pg_catalog.lower(pg_catalog.btrim(pg_catalog.current_setting('app.register_email', true)))" in insert_policy


@pytest.mark.parametrize("bad_sub", [None, "", "0", "-5", "abc", "²", 123])
def test_get_current_user_rejects_invalid_sub(db_session, bad_sub):
    token = create_access_token({"sub": bad_sub})
    with pytest.raises(HTTPException) as exc:
        get_current_user(token=token, db=db_session)
    assert exc.value.status_code == 401
    assert RLS_INFO_KEY not in db_session.info


def test_get_current_user_sets_rls_context_before_querying_user(client, db_session):
    token = _register_and_login(client, "rlsuser@example.com")
    user = db_session.query(User).filter(User.email == "rlsuser@example.com").one()
    db_session.info.pop(RLS_INFO_KEY, None)

    resolved = get_current_user(token=token, db=db_session)
    assert resolved.id == user.id
    assert db_session.info[RLS_INFO_KEY] == {
        "current_user_id": str(user.id),
        "auth_flow": "",
        "login_email": "",
        "register_email": "",
    }


def test_get_current_user_clears_context_when_user_missing(db_session):
    token = create_access_token({"sub": "999999"})
    with pytest.raises(HTTPException) as exc:
        get_current_user(token=token, db=db_session)
    assert exc.value.status_code == 401
    assert RLS_INFO_KEY not in db_session.info


# ---------------------------------------------------------------------------
# Ownership isolation across endpoints (URLs, stats, analytics, QR, delete)
# ---------------------------------------------------------------------------

def test_user_isolation_and_endpoints(client):
    alice_token = _register_and_login(client, "alice@example.com")
    bob_token = _register_and_login(client, "bob@example.com")

    create_resp = client.post(
        "/urls/",
        json={"original_url": "https://example.com/alice", "custom_alias": "AliceLink"},
        headers=_auth_headers(alice_token),
    )
    assert create_resp.status_code == 200
    assert create_resp.json()["short_code"] == "AliceLink"

    # Case-sensitive Base62/alias coexistence
    bob_create = client.post(
        "/urls/",
        json={"original_url": "https://example.com/bob", "custom_alias": "alicelink"},
        headers=_auth_headers(bob_token),
    )
    assert bob_create.status_code == 200
    assert bob_create.json()["short_code"] == "alicelink"

    # Exact duplicate alias returns 409 even across different users
    conflict = client.post(
        "/urls/",
        json={"original_url": "https://example.com/steal", "custom_alias": "AliceLink"},
        headers=_auth_headers(bob_token),
    )
    assert conflict.status_code == 409

    # Bob only sees his own URLs in list
    bob_list = client.get("/urls/", headers=_auth_headers(bob_token))
    assert bob_list.status_code == 200
    assert [item["short_code"] for item in bob_list.json()] == ["alicelink"]

    # Bob cannot read stats, analytics, QR, or deactivate Alice's URL
    for method, path in [
        ("get", "/urls/AliceLink/stats"),
        ("get", "/urls/AliceLink/analytics"),
        ("get", "/urls/AliceLink/qr"),
        ("delete", "/urls/AliceLink"),
    ]:
        resp = getattr(client, method)(path, headers=_auth_headers(bob_token))
        assert resp.status_code == 404, f"Expected 404 for Bob {method} {path}, got {resp.status_code}"

    # Public redirect resolves case-sensitively and records click metadata
    r_alice = client.get(
        "/urls/AliceLink",
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0",
            "Referer": "https://news.example.com/article",
        },
        follow_redirects=False,
    )
    assert r_alice.status_code == 302
    assert r_alice.headers["location"] == "https://example.com/alice"

    r_bob = client.get("/urls/alicelink", follow_redirects=False)
    assert r_bob.status_code == 302
    assert r_bob.headers["location"] == "https://example.com/bob"

    # Alice's stats, analytics, and QR endpoints work
    stats = client.get("/urls/AliceLink/stats", headers=_auth_headers(alice_token))
    assert stats.status_code == 200
    assert stats.json() == {"short_code": "AliceLink", "click_count": 1}

    analytics = client.get("/urls/AliceLink/analytics", headers=_auth_headers(alice_token))
    assert analytics.status_code == 200
    data = analytics.json()
    assert data["short_code"] == "AliceLink"
    assert data["total_clicks"] == 1
    assert data["browsers"][0]["clicks"] == 1
    assert data["operating_systems"][0]["clicks"] == 1
    assert data["devices"][0]["clicks"] == 1

    qr = client.get("/urls/AliceLink/qr", headers=_auth_headers(alice_token))
    assert qr.status_code == 200
    assert qr.headers["content-type"] == "image/png"
    assert qr.content.startswith(b"\x89PNG\r\n\x1a\n")


# ---------------------------------------------------------------------------
# Public redirect lifecycle: missing, inactive, expired, max_clicks, click_events
# ---------------------------------------------------------------------------

def test_redirect_missing_inactive_expired_and_click_limits(client, db_session):
    token = _register_and_login(client, "limits@example.com")
    headers = _auth_headers(token)

    # Missing short code -> 404
    assert client.get("/urls/NoSuchCode", follow_redirects=False).status_code == 404

    # Expired URL -> 410 and deactivated
    past = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
    exp_resp = client.post(
        "/urls/",
        json={"original_url": "https://example.com/exp", "custom_alias": "ExpUrl1", "expires_at": past},
        headers=headers,
    )
    assert exp_resp.status_code == 200
    assert client.get("/urls/ExpUrl1", follow_redirects=False).status_code == 410
    exp_url = db_session.query(URL).filter(URL.short_code == "ExpUrl1").one()
    assert exp_url.is_active is False

    # max_clicks = 1 -> first click 302, second click 410 and deactivated
    lim_resp = client.post(
        "/urls/",
        json={"original_url": "https://example.com/lim", "custom_alias": "LimUrl1", "max_clicks": 1},
        headers=headers,
    )
    assert lim_resp.status_code == 200
    assert client.get("/urls/LimUrl1", follow_redirects=False).status_code == 302
    assert client.get("/urls/LimUrl1", follow_redirects=False).status_code == 410
    db_session.expire_all()
    lim_url = db_session.query(URL).filter(URL.short_code == "LimUrl1").one()
    assert lim_url.click_count == 1
    assert lim_url.is_active is False

    # Deactivation (soft delete) returns 410 and preserves click events
    active_resp = client.post(
        "/urls/",
        json={"original_url": "https://example.com/soft", "custom_alias": "SoftDel1"},
        headers=headers,
    )
    assert active_resp.status_code == 200
    assert client.get(
        "/urls/SoftDel1",
        headers={"Referer": "https://referrer.example.test/path"},
        follow_redirects=False,
    ).status_code == 302
    del_resp = client.delete("/urls/SoftDel1", headers=headers)
    assert del_resp.status_code == 200
    assert client.get("/urls/SoftDel1", follow_redirects=False).status_code == 410

    db_session.expire_all()
    soft_url = db_session.query(URL).filter(URL.short_code == "SoftDel1").one()
    assert soft_url.is_active is False
    events = db_session.query(ClickEvent).filter(ClickEvent.url_id == soft_url.id).all()
    assert len(events) == 1
    assert events[0].referrer == "https://referrer.example.test/path"


def test_metadata_truncates_values_to_100_chars():
    long_ua = "A" * 500
    req = SimpleNamespace(
        headers={"user-agent": long_ua, "referer": "  https://ref.example.com  "},
        client=SimpleNamespace(host="127.0.0.1"),
    )
    meta = extract_click_metadata(req)
    assert len(meta["browser"]) <= 100
    assert len(meta["operating_system"]) <= 100
    assert len(meta["device"]) <= 100
    assert meta["referrer"] == "https://ref.example.com"


# ---------------------------------------------------------------------------
# RLS context validation, transaction lifecycle, and zero-leakage unit tests
# ---------------------------------------------------------------------------

def test_set_rls_context_validation(db_session):
    with pytest.raises(ValueError):
        set_rls_context(db_session)
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id=0)
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id=-3)
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id=True)
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id="abc")
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id="²")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="admin")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="login")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="login", login_email="   ")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="login", login_email="a@example.com\n")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="register")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="register", register_email="   ")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="register", register_email="a@example.com\x00")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="register", login_email="a@example.com")
    with pytest.raises(ValueError):
        set_rls_context(db_session, auth_flow="login", register_email="a@example.com")
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id=1, auth_flow="register", register_email="a@example.com")
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id=1, register_email="a@example.com")

    reg_ctx = set_rls_context(db_session, auth_flow="register", register_email="  Alice@Example.COM ")
    assert reg_ctx == {
        "current_user_id": "",
        "auth_flow": "register",
        "login_email": "",
        "register_email": "alice@example.com",
    }

    login_ctx = set_rls_context(db_session, auth_flow="login", login_email="  Bob@Example.COM ")
    assert login_ctx == {
        "current_user_id": "",
        "auth_flow": "login",
        "login_email": "bob@example.com",
        "register_email": "",
    }

    clear_rls_context(db_session)
    assert RLS_INFO_KEY not in db_session.info


def test_after_begin_applies_local_context_on_postgresql_and_not_sqlite():
    pg_conn = MagicMock()
    pg_conn.dialect.name = "postgresql"
    pg_session = SimpleNamespace(
        info={
            RLS_INFO_KEY: {
                "current_user_id": "42",
                "auth_flow": "",
                "login_email": "",
                "register_email": "",
            }
        }
    )

    _apply_rls_after_begin(pg_session, MagicMock(), pg_conn)
    assert pg_conn.execute.call_count == 1
    sql_arg, params_arg = pg_conn.execute.call_args.args
    assert "pg_catalog.set_config('app.current_user_id', :current_user_id, true)" in str(sql_arg)
    assert "pg_catalog.set_config('app.auth_flow', :auth_flow, true)" in str(sql_arg)
    assert "pg_catalog.set_config('app.login_email', :login_email, true)" in str(sql_arg)
    assert "pg_catalog.set_config('app.register_email', :register_email, true)" in str(sql_arg)
    assert params_arg == {
        "current_user_id": "42",
        "auth_flow": "",
        "login_email": "",
        "register_email": "",
    }

    # Re-applying on a second transaction (e.g., after commit) re-sends context
    _apply_rls_after_begin(pg_session, MagicMock(), pg_conn)
    assert pg_conn.execute.call_count == 2

    # Register flow clears current_user_id/login_email and sets register_email
    reg_conn = MagicMock()
    reg_conn.dialect.name = "postgresql"
    reg_session = SimpleNamespace(
        info={
            RLS_INFO_KEY: {
                "current_user_id": "",
                "auth_flow": "register",
                "login_email": "",
                "register_email": "alice@example.com",
            }
        }
    )
    _apply_rls_after_begin(reg_session, MagicMock(), reg_conn)
    assert reg_conn.execute.call_args.args[1] == {
        "current_user_id": "",
        "auth_flow": "register",
        "login_email": "",
        "register_email": "alice@example.com",
    }

    # Session without RLS context sends nothing
    empty_conn = MagicMock()
    empty_conn.dialect.name = "postgresql"
    _apply_rls_after_begin(SimpleNamespace(info={}), MagicMock(), empty_conn)
    empty_conn.execute.assert_not_called()

    # SQLite connection is a no-op
    sqlite_conn = MagicMock()
    sqlite_conn.dialect.name = "sqlite"
    _apply_rls_after_begin(pg_session, MagicMock(), sqlite_conn)
    sqlite_conn.execute.assert_not_called()


def test_get_db_clears_rls_context_on_exit():
    fake_db = MagicMock()
    fake_db.info = {
        RLS_INFO_KEY: {
            "current_user_id": "7",
            "auth_flow": "",
            "login_email": "",
            "register_email": "",
        }
    }

    with patch("app.database.dependencies.SessionLocal", return_value=fake_db):
        gen = get_db()
        yielded = next(gen)
        assert yielded is fake_db
        with pytest.raises(StopIteration):
            next(gen)

    assert RLS_INFO_KEY not in fake_db.info
    fake_db.close.assert_called_once()


def test_normalize_database_url():
    assert (
        normalize_database_url("postgres://u:p@h:5432/postgres")
        == "postgresql+psycopg://u:p@h:5432/postgres"
    )
    assert (
        normalize_database_url("postgresql://u:p@h:5432/postgres?sslmode=require")
        == "postgresql+psycopg://u:p@h:5432/postgres?sslmode=require"
    )
    assert (
        normalize_database_url("postgresql+psycopg://u:p@h:5432/postgres")
        == "postgresql+psycopg://u:p@h:5432/postgres"
    )
    assert normalize_database_url("sqlite:///./linkpulse.db") == "sqlite:///./linkpulse.db"


def test_is_unique_violation_psycopg3_and_sqlite():
    pg_orig = SimpleNamespace(
        sqlstate="23505",
        diag=SimpleNamespace(constraint_name="uq_users_email"),
    )
    pg_err = IntegrityError("INSERT ...", {}, pg_orig)
    assert is_unique_violation(pg_err, constraint_name="uq_users_email") is True
    assert is_unique_violation(pg_err, constraint_name="uq_urls_short_code") is False

    sq_orig = Exception("UNIQUE constraint failed: urls.short_code")
    sq_err = IntegrityError("INSERT ...", {}, sq_orig)
    assert is_unique_violation(sq_err, sqlite_target="urls.short_code") is True
    assert is_unique_violation(sq_err, sqlite_target="users.email") is False


# ---------------------------------------------------------------------------
# Option 2B PostgreSQL redirect contract (mocked PG dialect)
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "fn_status,dest,expected_code,expect_commit",
    [
        ("ok", "https://example.com/target", None, True),
        ("not_found", None, 404, False),
        ("inactive", None, 410, False),
        ("expired", None, 410, True),
        ("limit_reached", None, 410, True),
    ],
)
def test_get_original_url_postgresql_option_2b_contract(
    fn_status, dest, expected_code, expect_commit
):
    call_order = []

    fake_db = MagicMock()
    fake_db.get_bind.return_value.dialect.name = "postgresql"

    def fake_execute(stmt, params):
        call_order.append("db_execute")
        assert "public.resolve_and_record_click" in str(stmt)
        assert params["short_code"] == "Promo2026"
        assert params["referrer"] == "https://ref.test"
        res = MagicMock()
        res.mappings.return_value.first.return_value = {
            "status": fn_status,
            "destination_url": dest,
        }
        return res

    fake_db.execute.side_effect = fake_execute

    def fake_extract(req):
        call_order.append("extract_metadata")
        return {
            "browser": "Chrome",
            "operating_system": "Linux",
            "device": "Other",
            "country": "Unknown",
            "city": "Unknown",
            "referrer": "https://ref.test",
        }

    req = SimpleNamespace(headers={}, client=None)

    with patch("app.services.url_service.extract_click_metadata", side_effect=fake_extract):
        if expected_code is None:
            result = get_original_url(fake_db, "Promo2026", req)
            assert result == dest
        else:
            with pytest.raises(HTTPException) as exc:
                get_original_url(fake_db, "Promo2026", req)
            assert exc.value.status_code == expected_code

    # Metadata extraction (including any geo-IP HTTP call) MUST happen before DB lock
    assert call_order == ["extract_metadata", "db_execute"]
    if expect_commit:
        fake_db.commit.assert_called_once()
    else:
        fake_db.commit.assert_not_called()


# ---------------------------------------------------------------------------
# Schema constraints, composite FK, and delete semantics (SQLite + FK pragma)
# ---------------------------------------------------------------------------

def test_schema_constraints_and_delete_rules(db_session):
    alice = User(email="alice.db@example.com", hashed_password="h1")
    bob = User(email="bob.db@example.com", hashed_password="h2")
    db_session.add_all([alice, bob])
    db_session.commit()

    # Email CHECK constraints
    with pytest.raises(IntegrityError):
        db_session.add(User(email="Upper@example.com", hashed_password="h"))
        db_session.commit()
    db_session.rollback()

    with pytest.raises(IntegrityError):
        db_session.add(User(email=" space@example.com ", hashed_password="h"))
        db_session.commit()
    db_session.rollback()

    # Blank campaign name rejected
    with pytest.raises(IntegrityError):
        db_session.add(Campaign(user_id=alice.id, name="   "))
        db_session.commit()
    db_session.rollback()

    # Same campaign name allowed for different users, rejected for same user
    alice_camp = Campaign(user_id=alice.id, name="Launch")
    bob_camp = Campaign(user_id=bob.id, name="Launch")
    db_session.add_all([alice_camp, bob_camp])
    db_session.commit()

    with pytest.raises(IntegrityError):
        db_session.add(Campaign(user_id=alice.id, name="Launch"))
        db_session.commit()
    db_session.rollback()

    # Cross-user campaign assignment blocked by composite FK
    with pytest.raises(IntegrityError):
        db_session.add(
            URL(
                user_id=alice.id,
                campaign_id=bob_camp.id,
                original_url="https://example.com/cross",
                short_code="Cross01",
            )
        )
        db_session.commit()
    db_session.rollback()

    # max_clicks <= 0 and click_count < 0 rejected
    with pytest.raises(IntegrityError):
        db_session.add(
            URL(user_id=alice.id, original_url="https://example.com", short_code="BadMax", max_clicks=0)
        )
        db_session.commit()
    db_session.rollback()

    with pytest.raises(IntegrityError):
        db_session.add(
            URL(user_id=alice.id, original_url="https://example.com", short_code="BadCnt", click_count=-1)
        )
        db_session.commit()
    db_session.rollback()

    # Deleting a campaign sets ONLY campaign_id = NULL, preserving user_id & click_events
    alice_url = URL(
        user_id=alice.id,
        campaign_id=alice_camp.id,
        original_url="https://example.com/alice",
        short_code="CampUrl1",
    )
    db_session.add(alice_url)
    db_session.commit()

    event_row = ClickEvent(url_id=alice_url.id, browser="Chrome")
    db_session.add(event_row)
    db_session.commit()

    url_id = alice_url.id
    alice_id = alice.id

    db_session.delete(alice_camp)
    db_session.commit()

    db_session.expire_all()
    refreshed_url = db_session.query(URL).filter(URL.id == url_id).one()
    assert refreshed_url.campaign_id is None
    assert refreshed_url.user_id == alice_id
    assert db_session.query(ClickEvent).filter(ClickEvent.url_id == url_id).count() == 1

    # Hard-deleting a user cascades to campaigns, urls, and click_events
    db_session.delete(db_session.query(User).filter(User.id == alice_id).one())
    db_session.commit()
    assert db_session.query(URL).filter(URL.id == url_id).count() == 0
    assert db_session.query(ClickEvent).filter(ClickEvent.url_id == url_id).count() == 0


# ---------------------------------------------------------------------------
# Optional live PostgreSQL RLS integration test (disposable DB only!)
# ---------------------------------------------------------------------------

@pytest.mark.skipif(
    not os.getenv("TEST_DATABASE_URL"),
    reason="Set TEST_DATABASE_URL to a disposable PostgreSQL 15+ test database (linkpulse_app role) to run.",
)
def test_postgresql_rls_isolation_integration():
    test_url = normalize_database_url(os.environ["TEST_DATABASE_URL"])
    prod_url = normalize_database_url(os.getenv("DATABASE_URL", ""))
    assert test_url != prod_url, "Refusing to run integration tests against DATABASE_URL."
    assert test_url.startswith("postgresql"), "TEST_DATABASE_URL must be a PostgreSQL URL."

    run_id = uuid.uuid4().hex[:8]
    alice_email = f"rls-alice-{run_id}@example.test"
    bob_email = f"rls-bob-{run_id}@example.test"
    mismatch_email = f"rls-mallory-{run_id}@example.test"
    alice_code = f"RlsA{run_id}"
    bob_code = f"RlsB{run_id}"
    spoof_code = f"RlsS{run_id}"
    cross_code = f"RlsC{run_id}"

    pg_engine = create_engine(test_url, pool_pre_ping=True)
    PgSession = sessionmaker(autocommit=False, autoflush=False, bind=pg_engine)
    conn = pg_engine.connect()
    outer_tx = conn.begin()
    db = PgSession(bind=conn)

    try:
        role_info = db.execute(
            text(
                "SELECT current_user, rolsuper, rolbypassrls "
                "FROM pg_roles WHERE rolname = current_user"
            )
        ).mappings().one()
        assert role_info["rolsuper"] is False
        assert role_info["rolbypassrls"] is False

        # Without RLS context, all 4 tables return 0 rows
        clear_rls_context(db)
        for table in ("users", "campaigns", "urls", "click_events"):
            assert db.execute(text(f"SELECT COUNT(*) FROM public.{table}")).scalar() == 0

        # Register Alice via INSERT ... RETURNING under app.register_email
        set_rls_context(db, auth_flow="register", register_email=alice_email)
        alice = User(email=alice_email, hashed_password="fake-bcrypt-hash-alice")
        db.add(alice)
        db.flush()
        alice_id = alice.id
        assert alice_id > 0

        # Register Bob via INSERT ... RETURNING; must not see Alice
        set_rls_context(db, auth_flow="register", register_email=bob_email)
        bob = User(email=bob_email, hashed_password="fake-bcrypt-hash-bob")
        db.add(bob)
        db.flush()
        bob_id = bob.id
        assert bob_id > 0
        assert db.query(User).filter(User.email == alice_email).count() == 0
        assert db.query(User).filter(User.email == bob_email).count() == 1

        # Mismatched register_email cannot INSERT ... RETURNING another email
        with pytest.raises(ProgrammingError) as exc:
            with db.begin_nested():
                db.add(User(email=mismatch_email, hashed_password="fake-hash-mallory"))
                db.flush()
        assert getattr(exc.value.orig, "sqlstate", None) == "42501"

        # Duplicate email is still rejected globally under RLS (SQLSTATE 23505)
        set_rls_context(db, auth_flow="register", register_email=alice_email)
        with pytest.raises(IntegrityError) as exc:
            with db.begin_nested():
                db.add(User(email=alice_email, hashed_password="fake-hash-duplicate"))
                db.flush()
        assert is_unique_violation(exc.value, constraint_name="uq_users_email") is True

        # Login flow sees ONLY the single matching normalized email row
        set_rls_context(db, auth_flow="login", login_email=f"  {alice_email.upper()}  ")
        visible_login_users = db.query(User).all()
        assert [u.email for u in visible_login_users] == [alice_email]

        # Authenticated Alice creates a campaign and URL
        set_rls_context(db, user_id=alice_id)
        alice_camp = Campaign(user_id=alice_id, name=f"Launch-{run_id}")
        db.add(alice_camp)
        db.flush()
        alice_camp_id = alice_camp.id

        alice_url = URL(
            user_id=alice_id,
            campaign_id=alice_camp_id,
            original_url="https://example.com/alice",
            short_code=alice_code,
        )
        db.add(alice_url)
        db.flush()
        alice_url_id = alice_url.id

        # Authenticated Bob cannot read, update, delete, spoof, or cross-link Alice's rows
        set_rls_context(db, user_id=bob_id)
        assert db.query(User).filter(User.id == alice_id).count() == 0
        assert db.query(Campaign).filter(Campaign.id == alice_camp_id).count() == 0
        assert db.query(URL).filter(URL.id == alice_url_id).count() == 0

        updated = db.execute(
            text("UPDATE public.urls SET original_url = 'https://evil.test' WHERE id = :id"),
            {"id": alice_url_id},
        ).rowcount
        assert updated == 0

        deleted = db.execute(
            text("DELETE FROM public.campaigns WHERE id = :id"),
            {"id": alice_camp_id},
        ).rowcount
        assert deleted == 0

        with pytest.raises(ProgrammingError) as exc:
            with db.begin_nested():
                db.add(
                    URL(
                        user_id=alice_id,
                        original_url="https://evil.test",
                        short_code=spoof_code,
                    )
                )
                db.flush()
        assert getattr(exc.value.orig, "sqlstate", None) == "42501"

        with pytest.raises(IntegrityError) as exc:
            with db.begin_nested():
                db.add(
                    URL(
                        user_id=bob_id,
                        campaign_id=alice_camp_id,
                        original_url="https://example.com/cross",
                        short_code=cross_code,
                    )
                )
                db.flush()
        assert getattr(exc.value.orig, "sqlstate", None) == "23503"

        # Bob can insert his own URL; Alice still sees only her own URL
        bob_url = URL(
            user_id=bob_id,
            original_url="https://example.com/bob",
            short_code=bob_code,
        )
        db.add(bob_url)
        db.flush()
        bob_url_id = bob_url.id
        assert db.query(URL).filter(URL.id == bob_url_id).count() == 1

        set_rls_context(db, user_id=alice_id)
        assert db.query(URL).filter(URL.id == bob_url_id).count() == 0
        assert db.query(URL).filter(URL.id == alice_url_id).count() == 1

        # Option 2B public redirect records click with no user context
        clear_rls_context(db)
        redirect_row = db.execute(
            text("SELECT status, destination_url FROM public.resolve_and_record_click(:code)"),
            {"code": alice_code},
        ).mappings().one()
        assert redirect_row["status"] == "ok"
        assert redirect_row["destination_url"] == "https://example.com/alice"

        # Alice sees her click event; Bob sees none
        set_rls_context(db, user_id=alice_id)
        assert db.query(ClickEvent).filter(ClickEvent.url_id == alice_url_id).count() == 1

        set_rls_context(db, user_id=bob_id)
        assert db.query(ClickEvent).filter(ClickEvent.url_id == alice_url_id).count() == 0

        # Clearing context resets all 4 GUCs and hides all rows again
        clear_rls_context(db)
        for guc in ("app.current_user_id", "app.auth_flow", "app.login_email", "app.register_email"):
            assert db.execute(text("SELECT COALESCE(current_setting(:g, true), '')"), {"g": guc}).scalar() == ""
        assert db.execute(text("SELECT COUNT(*) FROM public.users")).scalar() == 0
        assert db.execute(text("SELECT COUNT(*) FROM public.urls")).scalar() == 0
    finally:
        db.info.pop(RLS_INFO_KEY, None)
        db.close()
        outer_tx.rollback()
        conn.close()
        pg_engine.dispose()
