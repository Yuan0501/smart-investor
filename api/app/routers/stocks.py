from fastapi import APIRouter, HTTPException, Depends
import yfinance as yf
from ..schemas import StockDetails, StockHistoryResponse
from ..models import User
from ..import oauth2
from typing import Literal

router = APIRouter(
    prefix="/api/stocks",
    tags = ["Stocks"]
)

@router.get("/{symbol}/details", response_model=StockDetails)
def get_stock_details(symbol: str, user: User=Depends(oauth2.get_current_user)):
    try:
        stock = yf.Ticker(symbol)
        info = stock.info

        current_price = info.get("currentPrice") or info.get("regularMarketPrice")
        previous_close = info.get("previousClose")

        regular_market_change = None
        regular_market_change_percent = None
        if current_price and previous_close:
            regular_market_change = round(current_price - previous_close, 2)
            regular_market_change_percent = round((regular_market_change / previous_close) * 100, 2)
        
        post_market_price = info.get("postMarketPrice")
        post_market_change = info.get("postMarketChange")
        post_market_change_percent = info.get("postMarketChangePercent")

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
            "eps":info.get("trailingEps"),
            "regular_market_change": regular_market_change,
            "regular_market_change_percent": regular_market_change_percent,
            "post_market_price": post_market_price,
            "post_market_change": post_market_change,
            "post_market_change_percent": post_market_change_percent
        }
        return details
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stock details: {str(e)}")


@router.get("/{symbol}/history", response_model=StockHistoryResponse)
async def get_stock_history(
    symbol:str, 
    period:Literal['1d', '1w', '1m', '3m', '6m', 'ytd','1y','2y','5y','10y','max']='id',
    current_user:User=Depends(oauth2.get_current_user)
    ):
    try:
        stock = yf.Ticker(symbol)
        period_map = {
            '1d':'1d',
            '1w':'5d',
            '1m':'1mo',
            '3m':'3mo',
            '6m':'6mo',
            'ytd':'ytd',
            '1y':'1y',
            '2y':'2y',
            '5y':'5y',
            '10y':'10y',
            'max':'max'

        }

        interval_map = {
            '1d':'2m',
            '1w':'15m',
            '1m':'1h',
            '3m':'1d',
            '6m':'1d',
            'ytd':'1d',
            '1y':'1d',
            '2y':'1wk',
            '5y':'1wk',
            '10y':'1mo',
            'max':'1mo'
        }

        yf_period = period_map[period]
        yf_interval = interval_map[period]
        hist = stock.history(period=yf_period, interval=yf_interval)

        if hist.empty:
            raise HTTPException(status_code=404, detail="No historical data found for for {symbol}")
        
        data_points = []
        for index, row in hist.iterrows():
            data_points.append({
                "timestamp": index.isoformat(),
                "price": round(float(row['Close']), 2),
                "open": round(float(row['Open']), 2),
                "high": round(float(row['High']), 2),
                "low": round(float(row['Low']), 2),
                "volume": int(row['Volume'])
            })
        if period == '1d':
            base_price = round(float(hist.iloc[0]['Open']), 2)
        else:
            base_price = round(float(hist.iloc[0]['Close']), 2)
        
        return StockHistoryResponse(
            symbol = symbol.upper(),
            period=period,
            data = data_points,
            base_price = base_price
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stock history: {str(e)}")
        