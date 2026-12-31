import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import MetaData, create_engine, event
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.schema import ForeignKeyConstraint
from sqlalchemy.sql.expression import FunctionElement

BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_DIR / ".env"

# Load backend/.env directly without importing app.core.config (which requires
# SECRET_KEY), so standalone DB tools and Alembic can reuse this module safely.
load_dotenv(ENV_FILE)


def normalize_database_url(url: str) -> str:
    """Ensure PostgreSQL URLs use the installed Psycopg 3 driver."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


DATABASE_URL = normalize_database_url(
    os.getenv("DATABASE_URL", "sqlite:///./linkpulse.db")
)

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_N_name)s",
    "pk": "pk_%(table_name)s",
}

metadata = MetaData(naming_convention=NAMING_CONVENTION)


class btrim(FunctionElement):
    """Cross-dialect ASCII-space trim matching PostgreSQL btrim(x)."""

    name = "btrim"
    inherit_cache = True


@compiles(btrim, "postgresql")
def _compile_btrim_postgresql(element, compiler, **kw):
    return f"btrim({compiler.process(element.clauses, **kw)})"


@compiles(btrim)
def _compile_btrim_default(element, compiler, **kw):
    # SQLite trim(x, ' ') trims ASCII spaces (U+0020) only, matching PG btrim.
    return f"trim({compiler.process(element.clauses, **kw)}, ' ')"


@compiles(ForeignKeyConstraint, "sqlite")
def _compile_fk_sqlite(element, compiler, **kw):
    # SQLite does not support PostgreSQL 15+ column-scoped
    # `ON DELETE SET NULL (column)` syntax. Omit it on SQLite and rely on the
    # BEFORE DELETE trigger installed by install_sqlite_triggers().
    if element.ondelete and "(" in element.ondelete:
        original_ondelete = element.ondelete
        element.ondelete = None
        try:
            return compiler.visit_foreign_key_constraint(element, **kw)
        finally:
            element.ondelete = original_ondelete
    return compiler.visit_foreign_key_constraint(element, **kw)


def enable_sqlite_foreign_keys(dbapi_connection, connection_record):
    """Enable SQLite foreign key enforcement for every DB-API connection."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


SQLITE_CAMPAIGN_DELETE_TRIGGER = """
CREATE TRIGGER IF NOT EXISTS trg_campaigns_after_delete_set_null_campaign_id
BEFORE DELETE ON campaigns
BEGIN
    UPDATE urls
    SET campaign_id = NULL
    WHERE campaign_id = OLD.id
      AND user_id = OLD.user_id;
END;
"""


def install_sqlite_triggers(target_engine) -> None:
    """Install SQLite-only trigger emulating ON DELETE SET NULL (campaign_id)."""
    if target_engine.dialect.name != "sqlite":
        return
    with target_engine.begin() as conn:
        conn.exec_driver_sql(SQLITE_CAMPAIGN_DELETE_TRIGGER)


def is_sqlite_url(url: str) -> bool:
    return url.startswith("sqlite")


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if is_sqlite_url(DATABASE_URL) else {},
    pool_pre_ping=not is_sqlite_url(DATABASE_URL),
)

if engine.dialect.name == "sqlite":
    event.listen(engine, "connect", enable_sqlite_foreign_keys)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base(metadata=metadata)
