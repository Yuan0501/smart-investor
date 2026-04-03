from pydantic import BaseModel
from typing import Optional, List

class MarketIndex(BaseModel):
    symbol: str
    name: str
    price: float
    change: float
    change_percent: float


class StockMover(BaseModel):
    ticker: str
    name: str
    price: Optional[float] = None
    change: Optional[float] = None
    change_percent: Optional[float] = None


class DashboardOverviewResponse(BaseModel):
    user_name: Optional[str] = None
    indices: List[MarketIndex]
    movers: List[StockMover]
    stock_count: int


class DashboardNewsArticle(BaseModel):
    title: str
    publisher: str
    link: str
    published_at: str
    thumbnail: Optional[str] = None
    summary: Optional[str] = None
    ticker: str


class DashboardNewsResponse(BaseModel):
    articles: List[DashboardNewsArticle]
    total: int


class DashboardAiBriefResponse(BaseModel):
    brief: str
    stocks_analyzed: int


