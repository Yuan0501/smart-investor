from fastapi import APIRouter, HTTPException
import yfinance as yf


router = APIRouter(
    prefix="/stocks",
    tags = ["Stocks"]
)

@router.get('/')
def get_stocks():
    return {"message": "List of stocks"}

@router.get('/{ticker}')
def get_stock_data(ticker:str):
    try:
        stock = yf.Ticker(ticker.upper())
        info = stock.info

        if not info or len(info) < 5:
            raise HTTPException(status_code=404, detail="Stock not found")
        
        return {
            "ticker":ticker.upper(),
            "name": info.get("longName", "N/A"),
            "currentPrice": info.get("currentPrice", "N/A"),
            "open": info.get("open", "N/A"),
            "dayHigh": info.get("dayHigh", "N/A"),
            "dayLow": info.get("dayLow", "N/A"),
            "volume": info.get("volume", "N/A"),

        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error {str(e)}")
