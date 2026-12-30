import os
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, event, text
from sqlalchemy.exc import IntegrityError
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
# Email normalization & JWT authentication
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
        set_rls_context(db_session, auth_flow="register", login_email="a@example.com")
    with pytest.raises(ValueError):
        set_rls_context(db_session, user_id=1, auth_flow="register")

    ctx = set_rls_context(db_session, auth_flow="login", login_email="  Bob@Example.COM ")
    assert ctx == {
        "current_user_id": "",
        "auth_flow": "login",
        "login_email": "bob@example.com",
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
            }
        }
    )

    _apply_rls_after_begin(pg_session, MagicMock(), pg_conn)
    assert pg_conn.execute.call_count == 1
    sql_arg, params_arg = pg_conn.execute.call_args.args
    assert "pg_catalog.set_config('app.current_user_id', :current_user_id, true)" in str(sql_arg)
    assert "pg_catalog.set_config('app.auth_flow', :auth_flow, true)" in str(sql_arg)
    assert "pg_catalog.set_config('app.login_email', :login_email, true)" in str(sql_arg)
    assert params_arg == {"current_user_id": "42", "auth_flow": "", "login_email": ""}

    # Re-applying on a second transaction (e.g., after commit) re-sends context
    _apply_rls_after_begin(pg_session, MagicMock(), pg_conn)
    assert pg_conn.execute.call_count == 2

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
    fake_db.info = {RLS_INFO_KEY: {"current_user_id": "7", "auth_flow": "", "login_email": ""}}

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

    pg_engine = create_engine(test_url, pool_pre_ping=True)
    PgSession = sessionmaker(autocommit=False, autoflush=False, bind=pg_engine)
    db = PgSession()
    try:
        role_info = db.execute(
            text("SELECT current_user, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user")
        ).mappings().one()
        assert role_info["rolsuper"] is False
        assert role_info["rolbypassrls"] is False

        # Without RLS context, all 4 tables return 0 rows
        for table in ("users", "campaigns", "urls", "click_events"):
            assert db.execute(text(f"SELECT COUNT(*) FROM public.{table}")).scalar() == 0
        db.rollback()

        # Verify transaction-local context does not leak across pooled sessions
        set_rls_context(db, user_id=999999)
        assert db.execute(text("SELECT current_setting('app.current_user_id', true)")).scalar() == "999999"
        db.commit()
        clear_rls_context(db, reset_active_transaction=False)
        assert db.execute(text("SELECT COALESCE(current_setting('app.current_user_id', true), '')")).scalar() == ""
    finally:
        db.info.pop(RLS_INFO_KEY, None)
        db.close()
        pg_engine.dispose()
