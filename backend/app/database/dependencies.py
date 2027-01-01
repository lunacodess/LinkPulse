from typing import Optional

from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy import event, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import ALGORITHM, SECRET_KEY
from app.database.connection import SessionLocal
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

RLS_INFO_KEY = "rls"
ALLOWED_AUTH_FLOWS = frozenset({"register", "login"})

_SET_RLS_CONTEXT_SQL = text(
    """
    SELECT
        pg_catalog.set_config('app.current_user_id', :current_user_id, true),
        pg_catalog.set_config('app.auth_flow', :auth_flow, true),
        pg_catalog.set_config('app.login_email', :login_email, true),
        pg_catalog.set_config('app.register_email', :register_email, true)
    """
)

_EMPTY_RLS_CONTEXT = {
    "current_user_id": "",
    "auth_flow": "",
    "login_email": "",
    "register_email": "",
}


def apply_rls_context_to_connection(
    connection,
    rls_context: dict[str, str],
) -> None:
    """Apply transaction-local PostgreSQL RLS settings (is_local = true).

    Trust boundary: custom PostgreSQL GUCs are only as trustworthy as the
    backend holding database credentials. Never expose database credentials
    to clients and never derive context values from unvalidated user headers.
    """
    if connection.dialect.name != "postgresql":
        return

    params = {
        "current_user_id": rls_context.get("current_user_id", ""),
        "auth_flow": rls_context.get("auth_flow", ""),
        "login_email": rls_context.get("login_email", ""),
        "register_email": rls_context.get("register_email", ""),
    }
    connection.execute(_SET_RLS_CONTEXT_SQL, params)


def _apply_rls_after_begin(session, transaction, connection) -> None:
    """Re-apply validated RLS context at the start of every transaction.

    Because SQLAlchemy starts a new transaction after commit()/rollback()
    (for example, db.refresh() after db.commit()), storing validated context in
    session.info and re-applying it with is_local=true ensures every transaction
    in an authenticated request has the right context while preventing leakage
    across pooled connections.
    """
    if connection.dialect.name != "postgresql":
        return

    rls_context = session.info.get(RLS_INFO_KEY)
    if not rls_context:
        return

    apply_rls_context_to_connection(connection, rls_context)


# Attach globally to Session so SessionLocal, TestingSessionLocal, and any
# standalone Session(engine) share identical transaction-safe RLS behavior.
event.listen(Session, "after_begin", _apply_rls_after_begin)


def _validate_positive_user_id(user_id: int | str) -> str:
    if isinstance(user_id, bool):
        raise ValueError("user_id must be a positive integer.")

    if isinstance(user_id, int):
        if user_id <= 0:
            raise ValueError("user_id must be a positive integer.")
        return str(user_id)

    if isinstance(user_id, str):
        if not user_id.isascii() or not user_id.isdigit() or int(user_id) <= 0:
            raise ValueError("user_id must be a positive integer.")
        return str(int(user_id))

    raise ValueError("user_id must be a positive integer.")


def _normalize_email_context_value(email: Optional[str], field_name: str) -> str:
    if not isinstance(email, str):
        raise ValueError(f"{field_name} must be a non-empty string.")
    if any(ch in email for ch in ("\x00", "\r", "\n")):
        raise ValueError(f"{field_name} contains invalid control characters.")
    normalized = email.strip().lower()
    if not normalized:
        raise ValueError(f"{field_name} is required.")
    return normalized


def set_rls_context(
    db: Session,
    *,
    user_id: Optional[int | str] = None,
    auth_flow: Optional[str] = None,
    login_email: Optional[str] = None,
    register_email: Optional[str] = None,
) -> dict[str, str]:
    """Validate and bind transaction-local RLS context to a SQLAlchemy Session."""
    if user_id is not None and auth_flow is not None:
        raise ValueError("Cannot combine user_id and auth_flow in the same context.")

    if login_email is not None and auth_flow != "login":
        raise ValueError("login_email may only be set when auth_flow is 'login'.")

    if register_email is not None and auth_flow != "register":
        raise ValueError("register_email may only be set when auth_flow is 'register'.")

    normalized_user_id = ""
    normalized_auth_flow = ""
    normalized_login_email = ""
    normalized_register_email = ""

    if user_id is not None:
        normalized_user_id = _validate_positive_user_id(user_id)
    elif auth_flow is not None:
        if auth_flow not in ALLOWED_AUTH_FLOWS:
            raise ValueError(f"Unsupported auth_flow: {auth_flow!r}")
        normalized_auth_flow = auth_flow
        if auth_flow == "login":
            normalized_login_email = _normalize_email_context_value(
                login_email, "login_email"
            )
        elif auth_flow == "register":
            normalized_register_email = _normalize_email_context_value(
                register_email, "register_email"
            )
    else:
        raise ValueError("Either user_id or auth_flow must be provided.")

    context = {
        "current_user_id": normalized_user_id,
        "auth_flow": normalized_auth_flow,
        "login_email": normalized_login_email,
        "register_email": normalized_register_email,
    }
    db.info[RLS_INFO_KEY] = context

    # If a transaction is already open, after_begin already fired before
    # session.info was updated, so apply immediately to the active transaction.
    if db.in_transaction():
        apply_rls_context_to_connection(db.connection(), context)

    return context


def clear_rls_context(db: Session, *, reset_active_transaction: bool = True) -> None:
    """Remove RLS context from a session and optionally clear active PG GUCs."""
    db.info.pop(RLS_INFO_KEY, None)

    if reset_active_transaction and db.in_transaction():
        connection = db.connection()
        if connection.dialect.name == "postgresql":
            apply_rls_context_to_connection(connection, _EMPTY_RLS_CONTEXT)


def is_unique_violation(
    error: IntegrityError,
    *,
    constraint_name: Optional[str] = None,
    sqlite_target: Optional[str] = None,
) -> bool:
    """Detect PostgreSQL SQLSTATE 23505 (Psycopg 3) or SQLite UNIQUE failures."""
    orig = getattr(error, "orig", None)
    if orig is None:
        return False

    sqlstate = getattr(orig, "sqlstate", None) or getattr(orig, "pgcode", None)
    if sqlstate == "23505":
        if constraint_name is None:
            return True
        diag = getattr(orig, "diag", None)
        actual_constraint = getattr(diag, "constraint_name", None)
        if actual_constraint is not None:
            return actual_constraint == constraint_name
        return constraint_name in str(orig)

    message = str(orig)
    if "UNIQUE constraint failed" in message:
        if sqlite_target is None:
            return True
        return sqlite_target in message

    return False


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        # Always drop session-level context before returning the connection.
        # db.close() rolls back any open/aborted transaction, which also clears
        # all PostgreSQL transaction-local (is_local=true) GUCs safely.
        db.info.pop(RLS_INFO_KEY, None)
        db.close()


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if (
            not isinstance(user_id, str)
            or not user_id.isascii()
            or not user_id.isdigit()
            or int(user_id) <= 0
        ):
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    parsed_user_id = int(user_id)
    set_rls_context(db, user_id=parsed_user_id)

    user = db.query(User).filter(User.id == parsed_user_id).first()

    if user is None:
        clear_rls_context(db)
        raise credentials_exception

    return user
