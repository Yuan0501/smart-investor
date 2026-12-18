"""Fixed-latency stand-ins for yfinance and the OpenAI client.

Used only for load testing (MOCK_EXTERNAL_APIS=true): the load test then measures
this app instead of Yahoo or OpenAI, never gets rate-limited and costs nothing.
"""
import time
from types import SimpleNamespace

import pandas as pd

YF_LATENCY_S = 0.3      # one Yahoo round trip
OPENAI_LATENCY_S = 1.5  # one LLM response

# symbol: (name, quote type, price)
STOCKS = {
    "AAPL": ("Apple Inc.", "EQUITY", 200.0),
    "MSFT": ("Microsoft Corporation", "EQUITY", 450.0),
    "NVDA": ("NVIDIA Corporation", "EQUITY", 140.0),
    "GOOGL": ("Alphabet Inc.", "EQUITY", 180.0),
    "AMZN": ("Amazon.com, Inc.", "EQUITY", 210.0),
    "TSLA": ("Tesla, Inc.", "EQUITY", 350.0),
    "META": ("Meta Platforms, Inc.", "EQUITY", 600.0),
    "SPY": ("SPDR S&P 500 ETF Trust", "ETF", 600.0),
}

# The three indices the dashboard shows: symbol -> price
INDICES = {"^GSPC": 6000.0, "^IXIC": 20000.0, "^DJI": 45000.0}


def _quote_info(symbol: str) -> dict:
    """What yf.Ticker(symbol).info returns; {} for an unknown symbol, like Yahoo."""
    if symbol in INDICES:
        price = INDICES[symbol]
        return {
            "quoteType": "INDEX",
            "regularMarketPrice": price,
            "regularMarketPreviousClose": round(price * 0.99, 2),
        }
    if symbol not in STOCKS:
        return {}
    name, quote_type, price = STOCKS[symbol]
    prev_close = round(price * 0.99, 2)
    return {
        "quoteType": quote_type,
        "longName": name,
        "shortName": name,
        "currentPrice": price,
        "regularMarketPrice": price,
        "previousClose": prev_close,
        "regularMarketPreviousClose": prev_close,
        "open": prev_close,
        "dayHigh": round(price * 1.01, 2),
        "dayLow": round(price * 0.98, 2),
        "volume": 50_000_000,
        "averageVolume": 60_000_000,
        "marketCap": 1_000_000_000_000,
        "trailingPE": 30.0,
        "trailingEps": 6.5,
        "fiftyTwoWeekHigh": round(price * 1.2, 2),
        "fiftyTwoWeekLow": round(price * 0.7, 2),
        "dividendYield": 0.5,
        "beta": 1.1,
        "fullExchangeName": "NasdaqGS",
        "exchange": "NMS",
    }


def _news(symbol: str, count: int = 5) -> list:
    """News items in the nested shape yfinance returns."""
    name = STOCKS[symbol][0]
    return [
        {
            "content": {
                "title": f"{name} headline {i + 1}",
                "pubDate": f"2026-12-{10 + i}T12:00:00Z",
                "summary": f"Mock summary {i + 1} about {name}.",
                "provider": {"displayName": "Mock News"},
                "canonicalUrl": {"url": f"https://news.example.com/{symbol}/{i + 1}"},
            }
        }
        for i in range(count)
    ]


HISTORY_COLUMNS = ["Open", "High", "Low", "Close", "Volume"]
HISTORY_ROWS = 200  # about one trading day of 2-minute bars


def _history(price: float) -> pd.DataFrame:
    """A fixed price series in yfinance's shape: a DataFrame indexed by New York time."""
    index = pd.date_range("2026-12-14 09:30", periods=HISTORY_ROWS, freq="2min", tz="America/New_York")
    closes = [price + (i % 20) * 0.1 for i in range(HISTORY_ROWS)]
    return pd.DataFrame(
        {
            "Open": closes,
            "High": [c + 0.5 for c in closes],
            "Low": [c - 0.5 for c in closes],
            "Close": closes,
            "Volume": [100_000] * HISTORY_ROWS,
        },
        index=index,
    )


class MockTicker:
    """Replaces yf.Ticker. Like the real one, creating it costs nothing;
    reading .info / .news or calling .history() is the "network" call."""

    def __init__(self, symbol: str):
        self.ticker = symbol.upper()

    @property
    def info(self) -> dict:
        time.sleep(YF_LATENCY_S)
        return _quote_info(self.ticker)

    @property
    def news(self) -> list:
        time.sleep(YF_LATENCY_S)
        return _news(self.ticker) if self.ticker in STOCKS else []

    def history(self, period=None, interval=None) -> pd.DataFrame:
        time.sleep(YF_LATENCY_S)
        if self.ticker not in STOCKS:
            return pd.DataFrame(columns=HISTORY_COLUMNS)
        return _history(STOCKS[self.ticker][2])


class MockSearch:
    """Replaces yf.Search, which does its network call as soon as it is created."""

    def __init__(self, query: str, max_results: int = 8, **kwargs):
        time.sleep(YF_LATENCY_S)
        q = query.upper()
        self.quotes = [
            {"symbol": symbol, "longname": name, "quoteType": quote_type, "exchDisp": "NASDAQ"}
            for symbol, (name, quote_type, _) in STOCKS.items()
            if q in symbol or q in name.upper()
        ][:max_results]


# Stands in for the whole yfinance module: the app only uses yf.Ticker and yf.Search.
mock_yf = SimpleNamespace(Ticker=MockTicker, Search=MockSearch)


MOCK_AI_REPLY = "This is a mock AI reply for load testing."


class MockResponses:
    """Replaces client.responses. Keeps no call history, so memory stays flat under load."""

    def create(self, **kwargs):
        time.sleep(OPENAI_LATENCY_S)
        text_block = SimpleNamespace(type="output_text", text=MOCK_AI_REPLY)
        message = SimpleNamespace(type="message", content=[text_block])
        return SimpleNamespace(output=[message])


class MockOpenAI:
    """Replaces openai.OpenAI(api_key=...): only .responses.create() is used."""

    def __init__(self, **kwargs):
        self.responses = MockResponses()
