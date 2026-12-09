"""The single demo creator profile."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..helpers import DEFAULT_CREATOR_ID
from ..models import Creator
from ..serializers import creator_to_dict

router = APIRouter(tags=["creator"])


@router.get("/creator")
def get_creator(db: Session = Depends(get_db)):
    creator = db.scalar(select(Creator).where(Creator.id == DEFAULT_CREATOR_ID))
    if creator is None:
        raise HTTPException(status_code=404, detail="Creator not found.")
    return creator_to_dict(creator)
