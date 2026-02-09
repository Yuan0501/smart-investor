from pydantic import BaseModel
from datetime import datetime
from uuid import UUID
from typing import Optional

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


class UserLogin(BaseModel):
    email:str
    password:str


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: str | None = None


class StockDetails(BaseModel):
    symbol: str
    name: str
    current_price:Optional[float] = None

    open: Optional[float] = None
    high: Optional[float] = None
    low: Optional[float] = None
    volume: Optional[int] = None
    pe_ratio: Optional[float] = None
    market_cap: Optional[float] = None
    fifty_two_week_high: Optional[float] = None
    fifty_two_week_low: Optional[float] = None
    dividend_yield: Optional[float] = None
    average_volume: Optional[int] = None
    beta: Optional[float] = None
    eps: Optional[float] = None
    


