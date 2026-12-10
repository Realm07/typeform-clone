from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateTable

from app.database import Base, normalize_database_url
from app import models  # noqa: F401 - register tables on Base.metadata


def test_normalize_postgres_schemes():
    assert (
        normalize_database_url("postgres://user:pass@host/db") ==
        "postgresql+psycopg://user:pass@host/db"
    )
    assert (
        normalize_database_url("postgresql://user:pass@host/db?sslmode=require") ==
        "postgresql+psycopg://user:pass@host/db?sslmode=require"
    )


def test_normalize_keeps_sqlalchemy_schemes():
    sqlite_url = "sqlite:///backend/data/app.db"
    psycopg_url = "postgresql+psycopg://user:pass@host/db"
    assert normalize_database_url(sqlite_url) == sqlite_url
    assert normalize_database_url(psycopg_url) == psycopg_url


def test_schema_compiles_for_postgres():
    dialect = postgresql.dialect()
    compiled = [
        str(CreateTable(table).compile(dialect=dialect))
        for table in Base.metadata.sorted_tables
    ]
    assert any("CREATE TABLE creators" in statement for statement in compiled)
    assert any("CREATE TABLE stored_files" in statement for statement in compiled)
    assert any("BYTEA" in statement for statement in compiled)
