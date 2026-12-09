"""Database connection and session helpers.

The app uses one SQLite file at backend/data/app.db.
SQLite is enough for this project and needs no extra server.
"""

import os
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# All data lives in backend/data so it is easy to back up.
BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BACKEND_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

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
