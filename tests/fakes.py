"""Stand-ins for yfinance and the OpenAI client, so tests never touch the network."""
from types import SimpleNamespace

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


class FakeTicker:
    """Replaces yf.Ticker: same attributes the app reads, filled from FAKE_QUOTES."""

    def __init__(self, symbol):
        self.ticker = symbol
        self.info = dict(FAKE_QUOTES.get(symbol.upper(), {}))
        self.news = []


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
