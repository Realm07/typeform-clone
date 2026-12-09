"""Anonymous file uploads for the file-upload question type."""

import re
import uuid

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi import status as http_status

from ..database import DATA_DIR

router = APIRouter(prefix="/public", tags=["uploads"])

UPLOAD_DIR = DATA_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_BYTES = 4 * 1024 * 1024  # 4 MB, under Vercel's request body limit
ALLOWED_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    ".csv",
    ".txt",
    ".zip",
}


@router.post("/uploads", status_code=201)
async def upload_file(file: UploadFile = File(...)):
    original_name = file.filename or "file"
    dot_index = original_name.rfind(".")
    extension = original_name[dot_index:].lower() if dot_index != -1 else ""

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="This file type is not supported.",
        )

    contents = await file.read()
    await file.close()

    if len(contents) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=http_status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Files must be 4 MB or smaller.",
        )
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="The file is empty.")

    base_name = original_name[:dot_index] if dot_index != -1 else original_name
    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "-", base_name).strip("-._")[:60]
    safe_name = safe_name or "file"
    stored_name = f"{uuid.uuid4().hex[:10]}-{safe_name}{extension}"

    file_path = UPLOAD_DIR / stored_name
    file_path.write_bytes(contents)

    return {
        "url": f"/uploads/{stored_name}",
        "name": original_name,
        "size": len(contents),
    }
