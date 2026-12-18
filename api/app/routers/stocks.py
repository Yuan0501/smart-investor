import logging
from fastapi import APIRouter, HTTPException, Depends
from ..external import yf
from ..schemas import StockDetails, StockHistoryResponse,NewsArticle, StockNewsResponse
from ..models import User
from ..import oauth2
from typing import Literal
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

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
    period:Literal['1d', '1w', '1m', '3m', '6m', 'ytd','1y','2y','5y','10y','max']='1d',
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
            raise HTTPException(status_code=404, detail=f"No historical data found for {symbol}")
        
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


@router.get("/{symbol}/news", response_model=StockNewsResponse)
def get_stock_news(symbol:str, limit:int = 10, user: User=Depends(oauth2.get_current_user)):
    try:
        stock = yf.Ticker(symbol.upper())
        # News is optional on the page: if Yahoo/yfinance fails, log it and
        # return an empty list instead of a 500. Parsing errors below still 500.
        try:
            raw_news = stock.news
        except Exception as e:
            logger.warning("Could not fetch news for %s: %s", symbol.upper(), e)
            return StockNewsResponse(symbol=symbol.upper(), articles=[], count=0)
        if not raw_news:
            return StockNewsResponse(symbol=symbol.upper(), articles=[], count=0)
        
        articles = []
        for item in raw_news[:limit]:
            content = item.get("content", {})

            if not content:
                continue

            title = content.get("title","Untitled")
            provider = content.get("provider",{})
            publisher = provider.get("displayName","Unknown")

            canonical_url = content.get("canonicalUrl",{})
            link = canonical_url.get("url","")
            published_at = content.get("pubDate","")
            summary = content.get("summary","")
            content_type = content.get("contentType","")
            thumbnail_url = None
            thumb_data = content.get("thumbnail")

            if thumb_data and isinstance(thumb_data, dict):
                resolutions = thumb_data.get("resolutions", [])
                if resolutions:
                    for res in resolutions:
                        if res.get("tag") == "170x128":
                            thumbnail_url = res.get("url")
                            break
                    
                    if not thumbnail_url:
                        thumbnail_url = thumb_data.get("originalUrl", resolutions[0].get("url"))
        
           
            articles.append(
                NewsArticle(
                    title=title,
                    publisher=publisher,
                    link=link,
                    published_at=published_at,
                    thumbnail=thumbnail_url,
                    summary=summary,
                    content_type =content_type,
                )
            )
        
        return StockNewsResponse(
            symbol=symbol.upper(),
            articles=articles,
            count=len(articles)
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stock news: {str(e)}")
