from typing import Optional

from .cache import get_or_fetch
from .external import yf

# How long each kind of data stays cached, in seconds
INFO_TTL = 60
NEWS_TTL = 600
INTRADAY_TTL = 60  # the 1-day chart changes during trading hours
HISTORY_TTL = 600  # every longer chart

# Period in our API -> (yfinance period, yfinance interval)
HISTORY_PARAMS = {
    "1d": ("1d", "2m"),
    "1w": ("5d", "15m"),
    "1m": ("1mo", "1h"),
    "3m": ("3mo", "1d"),
    "6m": ("6mo", "1d"),
    "ytd": ("ytd", "1d"),
    "1y": ("1y", "1d"),
    "2y": ("2y", "1wk"),
    "5y": ("5y", "1wk"),
    "10y": ("10y", "1mo"),
    "max": ("max", "1mo"),
}

def get_info(symbol: str) -> dict:
    symbol = symbol.upper()
    return get_or_fetch(f"info:{symbol}" ,INFO_TTL, lambda: yf.Ticker(symbol).info or {})


def get_news(symbol: str) -> list:
    symbol = symbol.upper()
    return get_or_fetch(f"news:{symbol}" ,NEWS_TTL, lambda: yf.Ticker(symbol).news or [])


def get_history(symbol: str, period: str) -> Optional[dict]:
    symbol = symbol.upper()
    ttl = INTRADAY_TTL if period == "1d" else HISTORY_TTL
    return get_or_fetch(f"history:{symbol}:{period}", ttl, lambda: _fetch_history(symbol, period))


def _fetch_history(symbol: str, period: str) -> Optional[dict]:
    yf_period, yf_interval = HISTORY_PARAMS[period]
    hist = yf.Ticker(symbol).history(period=yf_period, interval=yf_interval)
    if hist.empty:
        return None

    data = [
        {
            "timestamp": index.isoformat(),
            "price": round(float(row["Close"]), 2),
            "open": round(float(row["Open"]), 2),
            "high": round(float(row["High"]), 2),
            "low": round(float(row["Low"]), 2),
            "volume": int(row["Volume"]),
        }
        for index, row in hist.iterrows()
    ]
    # The 1-day chart starts from the open, longer ones from the first close
    base_column = "Open" if period == "1d" else "Close"
    base_price = round(float(hist.iloc[0][base_column]), 2)
    return {"data": data, "base_price": base_price}
