from pydantic import BaseModel
from datetime import datetime
from uuid import UUID

class UserCreate(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: UUID
    email: str
    password_hash: str
    created_at: datetime

    class Config:
        orm_mode = True