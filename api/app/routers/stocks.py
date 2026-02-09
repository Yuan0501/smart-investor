from fastapi import APIRouter, HTTPException, Depends
import yfinance as yf
from ..schemas import StockDetails
from ..models import User
from ..import oauth2

router = APIRouter(
    prefix="/api/stocks",
    tags = ["Stocks"]
)

@router.get("/{symbol}/details", response_model=StockDetails)
def get_stock_details(symbol: str, user: User=Depends(oauth2.get_current_user)):
    try:
        stock = yf.Ticker(symbol)
        info = stock.info

        details = {
            "symbol": symbol.upper(),
            "name": info.get("longName",symbol),
            "current_price": info.get("currentPrice")or info.get("regularMarketPrice"),
            "open":info.get("open"),
            "high":info.get("dayHigh"),
            "low":info.get("dayLow"),
            "volume":info.get("volume"),
            "pe_ratio":info.get("trailingPE"),
            "market_cap":info.get("marketCap"),
            "fifty_two_week_high":info.get("fiftyTwoWeekHigh"),
            "fifty_two_week_low":info.get("fiftyTwoWeekLow"),
            "dividend_yield":info.get("dividendYield"),
            "average_volume":info.get("averageVolume"),
            "beta":info.get("beta"),
            "eps":info.get("trailingEps")
        }
        return details
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stock details: {str(e)}")
