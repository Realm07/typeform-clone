"""FastAPI application entry point.

Run from the backend folder:
    uvicorn app.main:app --reload
"""

import os
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from sqlalchemy import select
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.orm import Session

from .database import Base, DATA_DIR, DB_BACKEND, engine, get_db
from .models import StoredFile
from .routers import creator, forms, public, questions, responses, uploads
from .seed import seed_if_empty

UPLOAD_DIR = DATA_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def create_schema() -> None:
    """Create tables, tolerating a concurrent instance doing the same.

    A fresh Postgres database can receive two cold starts at once. SQLAlchemy's
    checkfirst pass is not atomic across instances, so a duplicate-table error
    means the other instance won the race. Retry once the DDL has committed.
    """
    for attempt in range(5):
        try:
            Base.metadata.create_all(bind=engine)
            return
        except (ProgrammingError, OperationalError):
            if attempt == 4:
                raise
            time.sleep(0.5 * (attempt + 1))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    create_schema()
    seed_if_empty()
    yield


app = FastAPI(
    title="Typeform Clone API",
    description="Forms, questions, public responses, results, and uploads.",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)

cors_setting = os.getenv("CORS_ORIGINS", "*")
cors_origins = [origin.strip() for origin in cors_setting.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(creator.router, prefix="/api")
app.include_router(forms.router, prefix="/api")
app.include_router(questions.router, prefix="/api")
app.include_router(public.router, prefix="/api")
app.include_router(responses.router, prefix="/api")
app.include_router(uploads.router, prefix="/api")


@app.get("/uploads/{filename}", include_in_schema=False)
def uploaded_file(filename: str, db: Session = Depends(get_db)):
    """Serve an uploaded file.

    New uploads live in the database so every function instance can serve them.
    The disk lookup keeps files uploaded before this change (and local demo
    files) working.
    """
    if Path(filename).name != filename:
        raise HTTPException(status_code=404, detail="File not found.")

    stored = db.scalar(select(StoredFile).where(StoredFile.name == filename))
    if stored is not None:
        return Response(
            content=stored.data,
            media_type=stored.content_type,
            headers={"Cache-Control": "public, max-age=31536000, immutable"},
        )

    file_path = UPLOAD_DIR / filename
    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(file_path)


@app.get("/api/health", tags=["health"])
def health_check():
    return {"status": "ok", "database": DB_BACKEND}


@app.get("/", include_in_schema=False)
def root():
    return {
        "name": "Typeform Clone API",
        "docs": "/api/docs",
        "health": "/api/health",
    }
