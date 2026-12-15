"""Stand-ins for yfinance and the OpenAI client, so tests never touch the network."""
from types import SimpleNamespace

import pandas as pd

# Every ticker the fake Yahoo knows about. Anything else looks like an unknown ticker.
FAKE_QUOTES = {
    "AAPL": {
        "quoteType": "EQUITY",
        "longName": "Apple Inc.",
        "currentPrice": 200.0,
        "regularMarketPrice": 200.0,
        "previousClose": 195.0,
    },
    "SPY": {
        "quoteType": "ETF",
        "longName": "SPDR S&P 500 ETF Trust",
        "regularMarketPrice": 600.0,
        "previousClose": 603.5,
    },
    # A real symbol the app must refuse: crypto is not a supported quote type.
    "BTC-USD": {
        "quoteType": "CRYPTOCURRENCY",
        "longName": "Bitcoin USD",
        "regularMarketPrice": 90000.0,
        "previousClose": 89000.0,
    },
}

# The three market indices the dashboard shows. Kept out of FAKE_QUOTES so the
# fake search below does not return them (e.g. "^GSPC" would match the query "p").
FAKE_INDEX_QUOTES = {
    "^GSPC": {"quoteType": "INDEX", "regularMarketPrice": 6000.0, "regularMarketPreviousClose": 5950.0},
    "^IXIC": {"quoteType": "INDEX", "regularMarketPrice": 20000.0, "regularMarketPreviousClose": 20200.0},
    "^DJI": {"quoteType": "INDEX", "regularMarketPrice": 45000.0, "regularMarketPreviousClose": 45000.0},
}


def _news_item(title, published_at, summary=""):
    """One news item in the nested shape yfinance returns."""
    return {
        "content": {
            "title": title,
            "pubDate": published_at,
            "summary": summary,
            "provider": {"displayName": "Fake News"},
            "canonicalUrl": {"url": f"https://news.example.com/{published_at}"},
        }
    }


# News per ticker. "Chip stocks rally" appears under both AAPL and SPY, so the
# dashboard has a duplicate to remove.
FAKE_NEWS = {
    "AAPL": [
        _news_item("Apple unveils new iPhone", "2026-12-09T15:00:00Z", "<p>Apple <b>launched</b> a phone.</p>"),
        _news_item("Chip stocks rally", "2026-12-08T12:00:00Z"),
    ],
    "SPY": [
        _news_item("Chip stocks rally", "2026-12-08T13:00:00Z"),
        _news_item("S&P 500 hits a record", "2026-12-10T09:00:00Z"),
    ],
}


HISTORY_COLUMNS = ["Open", "High", "Low", "Close", "Volume"]


def _history(rows):
    """Price history in the shape yfinance returns: a DataFrame indexed by New York time."""
    index = pd.DatetimeIndex([row[0] for row in rows], tz="America/New_York")
    return pd.DataFrame([row[1:] for row in rows], index=index, columns=HISTORY_COLUMNS)


# Price history per ticker. Any other ticker gets an empty DataFrame, as yfinance
# does for an unknown symbol.
FAKE_HISTORY = {
    "AAPL": _history([
        ("2026-12-08 09:30", 195.0, 198.5, 194.2, 197.456, 1_000_000),
        ("2026-12-09 09:30", 197.5, 201.0, 196.8, 200.0, 1_200_000),
        ("2026-12-10 09:30", 200.1, 202.3, 199.0, 201.25, 900_000),
    ]),
}


class FakeTicker:
    """Replaces yf.Ticker: same attributes the app reads, filled from the fake data above."""

    def __init__(self, symbol):
        self.ticker = symbol
        quotes = {**FAKE_QUOTES, **FAKE_INDEX_QUOTES}
        self.info = dict(quotes.get(symbol.upper(), {}))
        self.news = list(FAKE_NEWS.get(symbol.upper(), []))

    def history(self, period=None, interval=None):
        empty = pd.DataFrame(columns=HISTORY_COLUMNS)
        return FAKE_HISTORY.get(self.ticker.upper(), empty).copy()


class FakeSearch:
    """Replaces yf.Search: matches the query against FAKE_QUOTES symbols and names."""

    def __init__(self, query, max_results=8, **kwargs):
        q = query.upper()
        matches = [
            {"symbol": symbol, "longname": info["longName"], "quoteType": info["quoteType"], "exchDisp": "NASDAQ"}
            for symbol, info in FAKE_QUOTES.items()
            if q in symbol or q in info["longName"].upper()
        ]
        self.quotes = matches[:max_results]


# Stands in for the whole yfinance module: the app only uses yf.Ticker and yf.Search.
fake_yf = SimpleNamespace(Ticker=FakeTicker, Search=FakeSearch)


FAKE_AI_REPLY = "This is a fake AI reply."


class FakeResponses:
    """Replaces client.responses: returns the same nested shape the OpenAI SDK returns."""

    def __init__(self):
        self.calls = []  # every create(...) call, so tests can check what was sent

    def create(self, **kwargs):
        self.calls.append(kwargs)
        text_block = SimpleNamespace(type="output_text", text=FAKE_AI_REPLY)
        message = SimpleNamespace(type="message", content=[text_block])
        return SimpleNamespace(output=[message])


class FakeOpenAI:
    """Replaces the OpenAI client held by each AIStockAnalysisService."""

    def __init__(self):
        self.responses = FakeResponses()
