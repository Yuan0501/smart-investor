from pydantic import BaseModel, ConfigDict
from datetime import datetime
from uuid import UUID
from typing import Optional,List, Literal

class UserCreate(BaseModel):
    email: str
    password: str
    first_name:Optional[str] = None
    last_name: Optional[str] = None


class UserResponse(BaseModel):
    id: UUID
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    email:str
    password:str


class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None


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
    regular_market_change: Optional[float] = None
    regular_market_change_percent: Optional[float] = None
    post_market_price: Optional[float] = None
    post_market_change: Optional[float] = None
    post_market_change_percent: Optional[float] = None


class StockHistoryPoint(BaseModel):
    timestamp: str
    price: float
    open: float
    high: float
    low: float
    volume: int


class StockHistoryResponse(BaseModel):
    symbol: str
    period: Literal['1d', '1w', '1m', '3m', '6m', 'ytd','1y','2y','5y','10y','max']
    data: List[StockHistoryPoint]
    base_price:float

    class Config:
        json_schema_extra = {
            "example": {
                "symbol": "AAPL",
                "period": "1d",
                "data": [
                    {
                        "timestamp": "2024-06-01T10:00:00",
                        "price": 150.25,
                        "open": 149.00,
                        "high": 151.00,
                        "low": 148.50,
                        "volume": 1000000
                    }
                ]
            }
        }


class TodayTrendResponse(BaseModel):
    analysis: str
    stocks_analyzed: int


class ChatMessageRequest(BaseModel):
    message:str
    session_id: Optional[UUID] = None
    ticker: Optional[str] = None


class ChatMessageOut(BaseModel):
    id: UUID
    role: str
    content: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatResponse(BaseModel):
    session_id: UUID
    reply: str
    messages: List[ChatMessageOut]


class ChatSessionOut(BaseModel):
    id: UUID
    title: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NewsArticle(BaseModel):
    title: str
    publisher: str
    link: str
    published_at: str
    thumbnail:Optional[str] = None
    summary: Optional[str] = None
    content_type:Optional[str] = None
    related_tickers: List[str] = []


class StockNewsResponse(BaseModel):
    symbol: str
    articles: List[NewsArticle]
    count: int




    


