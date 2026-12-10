"""Database connection and session helpers.

Locally the app uses one SQLite file at backend/data/app.db.
On Vercel the deployment filesystem is read-only, so runtime data is kept in
/tmp unless a shared database is configured. Function instances do not share
/tmp, which is why production should set DATABASE_URL (or Vercel Postgres'
POSTGRES_URL). Set DATA_DIR to choose a different writable folder.
"""

import os
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent


def choose_data_dir() -> Path:
    """Return the folder for the SQLite file and uploaded files."""
    configured_dir = os.getenv("DATA_DIR")
    if configured_dir:
        return Path(configured_dir)
    if os.getenv("VERCEL") and os.name == "posix":
        # Vercel Functions can only write to /tmp. This data is temporary and
        # is re-seeded when a new function instance starts.
        return Path("/tmp/formstudio")
    return BACKEND_DIR / "data"


DATA_DIR = choose_data_dir()
DATA_DIR.mkdir(parents=True, exist_ok=True)


def normalize_database_url(value: str) -> str:
    """Return a SQLAlchemy URL, accepting the schemes database providers emit.

    Vercel Postgres and Neon hand out ``postgres://`` or ``postgresql://``
    URLs. SQLAlchemy needs the driver in the scheme so it picks psycopg 3.
    """
    url = value.strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def resolve_database_url() -> str:
    """Pick the shared database when configured, otherwise local SQLite."""
    configured = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
    if configured:
        return normalize_database_url(configured)
    return f"sqlite:///{DATA_DIR / 'app.db'}"


DATABASE_URL = resolve_database_url()
IS_SQLITE = DATABASE_URL.startswith("sqlite")
DB_BACKEND = "sqlite" if IS_SQLITE else "postgresql"

engine_options = {}
if IS_SQLITE:
    engine_options["connect_args"] = {"check_same_thread": False}
else:
    # Serverless instances can be frozen between requests, so stale pooled
    # connections are common. Check them before use, recycle periodically, and
    # keep each instance's pool small enough for a managed database free tier.
    engine_options["pool_pre_ping"] = True
    engine_options["pool_recycle"] = 300
    engine_options["pool_size"] = 2
    engine_options["max_overflow"] = 3

engine = create_engine(DATABASE_URL, **engine_options)

if IS_SQLITE:

    @event.listens_for(engine, "connect")
    def turn_on_foreign_keys(dbapi_connection, _connection_record):
        """SQLite ignores foreign keys unless we turn them on."""
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """Every database table inherits from this class."""


def get_db():
    """FastAPI dependency that opens one session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
