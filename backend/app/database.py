"""Database connection and session helpers.

Locally the app uses one SQLite file at backend/data/app.db.
On Vercel the deployment filesystem is read-only, so runtime data is kept in
/tmp instead. Set DATA_DIR to choose a different writable folder.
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

DATABASE_FILE = DATA_DIR / "app.db"
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATABASE_FILE}")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)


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
