"""FastAPI application entry point.

Run from the backend folder:
    uvicorn app.main:app --reload
"""

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .database import Base, DATA_DIR, engine
from .routers import creator, forms, public, questions, responses, uploads
from .seed import seed_if_empty

UPLOAD_DIR = DATA_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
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
def uploaded_file(filename: str):
    """Serve an uploaded file from the data folder.

    This is a normal FastAPI route rather than a StaticFiles mount because
    Vercel only promotes build-time static folders to its CDN. Runtime uploads
    must reach the function so they can be read from the writable temp folder.
    """
    file_path = UPLOAD_DIR / filename
    if Path(filename).name != filename or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(file_path)


@app.get("/api/health", tags=["health"])
def health_check():
    return {"status": "ok"}


@app.get("/", include_in_schema=False)
def root():
    return {
        "name": "Typeform Clone API",
        "docs": "/api/docs",
        "health": "/api/health",
    }
