"""Stock detail page: quote details, price history and news for one ticker."""
import inspect
from types import SimpleNamespace

import pytest

from api.app.routers import stocks
from tests.fakes import FakeSearch, FakeTicker
from api.app import market_data


def details(client, headers, symbol):
    return client.get(f"/api/stocks/{symbol}/details", headers=headers)


def history(client, headers, symbol, **params):
    return client.get(f"/api/stocks/{symbol}/history", params=params, headers=headers)


def news(client, headers, symbol, **params):
    return client.get(f"/api/stocks/{symbol}/news", params=params, headers=headers)


class BrokenTicker:
    """A ticker whose every Yahoo call fails, as when Yahoo is down or rate-limits us."""

    def __init__(self, symbol):
        pass

    @property
    def info(self):
        raise RuntimeError("Yahoo is down")

    @property
    def news(self):
        raise RuntimeError("Yahoo is down")

    def history(self, period=None, interval=None):
        raise RuntimeError("Yahoo is down")


def use_ticker(monkeypatch, ticker_class):
    """Make the market_data router build its tickers from ticker_class for this test."""
    monkeypatch.setattr(market_data, "yf", SimpleNamespace(Ticker=ticker_class, Search=FakeSearch))


def use_news(monkeypatch, items):
    """Make every ticker in the stocks router return these raw news items."""
    use_ticker(monkeypatch, lambda symbol: SimpleNamespace(news=items))


# ---------- login ----------

@pytest.mark.parametrize("path", ["details", "history", "news"])
def test_stock_endpoints_require_login(client, path):
    resp = client.get(f"/api/stocks/AAPL/{path}")
    assert resp.status_code == 401


# ---------- details ----------

def test_details_returns_price_and_change_from_previous_close(client, auth_headers):
    resp = details(client, auth_headers, "AAPL")

    assert resp.status_code == 200
    body = resp.json()
    assert body["symbol"] == "AAPL"
    assert body["name"] == "Apple Inc."
    assert body["current_price"] == 200.0
    # 200.0 - 195.0 = 5.0, and 5.0 / 195.0 = 2.56%
    assert body["regular_market_change"] == 5.0
    assert body["regular_market_change_percent"] == 2.56


def test_details_symbol_is_upper_cased(client, auth_headers):
    resp = details(client, auth_headers, "aapl")

    assert resp.status_code == 200
    assert resp.json()["symbol"] == "AAPL"


def test_details_falls_back_to_market_price(client, auth_headers):
    # ETFs have no currentPrice in Yahoo's data, only regularMarketPrice.
    body = details(client, auth_headers, "SPY").json()

    assert body["current_price"] == 600.0
    assert body["regular_market_change"] == -3.5
    assert body["regular_market_change_percent"] == -0.58


def test_details_missing_fields_come_back_as_null(client, auth_headers):
    # Yahoo returns no prices for this ticker: no change can be computed, but no error either.
    resp = details(client, auth_headers, "ZZZZ")

    assert resp.status_code == 200
    body = resp.json()
    assert body["name"] == "ZZZZ"
    assert body["current_price"] is None
    assert body["regular_market_change"] is None
    assert body["regular_market_change_percent"] is None


def test_details_yahoo_failure_returns_500(client, auth_headers, monkeypatch):
    use_ticker(monkeypatch, BrokenTicker)

    resp = details(client, auth_headers, "AAPL")

    assert resp.status_code == 500
    assert resp.json()["detail"].startswith("Error fetching stock details")


# ---------- history ----------

@pytest.fixture
def history_calls(monkeypatch):
    """Record the period and interval the router asks yfinance for."""
    calls = []

    class RecordingTicker(FakeTicker):
        def history(self, period=None, interval=None):
            calls.append((period, interval))
            return super().history(period=period, interval=interval)

    use_ticker(monkeypatch, RecordingTicker)
    return calls


def test_history_returns_one_point_per_row(client, auth_headers):
    resp = history(client, auth_headers, "aapl", period="1w")

    assert resp.status_code == 200
    body = resp.json()
    assert body["symbol"] == "AAPL"
    assert body["period"] == "1w"
    assert len(body["data"]) == 3
    assert body["data"][0] == {
        "timestamp": "2026-12-08T09:30:00-05:00",
        "price": 197.46,  # the close, rounded to cents
        "open": 195.0,
        "high": 198.5,
        "low": 194.2,
        "volume": 1_000_000,
    }


def test_history_default_period_is_one_day(client, auth_headers, history_calls):
    resp = history(client, auth_headers, "AAPL")

    assert resp.json()["period"] == "1d"
    assert history_calls == [("1d", "2m")]


def test_history_one_day_base_price_is_the_first_open(client, auth_headers):
    # The 1-day chart compares against today's open...
    body = history(client, auth_headers, "AAPL", period="1d").json()
    assert body["base_price"] == 195.0


def test_history_longer_period_base_price_is_the_first_close(client, auth_headers):
    # ...longer charts compare against the first close in the range.
    body = history(client, auth_headers, "AAPL", period="1m").json()
    assert body["base_price"] == 197.46


@pytest.mark.parametrize(
    "period, yf_period, yf_interval",
    [
        ("1d", "1d", "2m"),
        ("1w", "5d", "15m"),
        ("1m", "1mo", "1h"),
        ("3m", "3mo", "1d"),
        ("6m", "6mo", "1d"),
        ("ytd", "ytd", "1d"),
        ("1y", "1y", "1d"),
        ("2y", "2y", "1wk"),
        ("5y", "5y", "1wk"),
        ("10y", "10y", "1mo"),
        ("max", "max", "1mo"),
    ],
)
def test_history_period_maps_to_yfinance_period_and_interval(
    client, auth_headers, history_calls, period, yf_period, yf_interval
):
    resp = history(client, auth_headers, "AAPL", period=period)

    assert resp.status_code == 200
    assert history_calls == [(yf_period, yf_interval)]


def test_history_unknown_period_is_rejected(client, auth_headers, history_calls):
    resp = history(client, auth_headers, "AAPL", period="2d")

    assert resp.status_code == 422
    assert history_calls == []  # rejected before Yahoo is called


def test_history_no_data_returns_404(client, auth_headers):
    resp = history(client, auth_headers, "ZZZZ", period="1m")

    assert resp.status_code == 404
    assert resp.json()["detail"] == "No historical data found for ZZZZ"


def test_history_yahoo_failure_returns_500(client, auth_headers, monkeypatch):
    use_ticker(monkeypatch, BrokenTicker)

    resp = history(client, auth_headers, "AAPL", period="1m")

    assert resp.status_code == 500
    assert resp.json()["detail"].startswith("Error fetching stock history")


def test_history_does_not_block_the_event_loop():
    # yfinance is synchronous. FastAPI runs a plain def endpoint in a worker
    # thread; an async def one would freeze every other request while it waits.
    assert not inspect.iscoroutinefunction(stocks.get_stock_history)

# ---------- news ----------

def test_news_returns_articles(client, auth_headers):
    resp = news(client, auth_headers, "aapl")

    assert resp.status_code == 200
    body = resp.json()
    assert body["symbol"] == "AAPL"
    assert body["count"] == 2
    first = body["articles"][0]
    assert first["title"] == "Apple unveils new iPhone"
    assert first["publisher"] == "Fake News"
    assert first["link"] == "https://news.example.com/2026-12-09T15:00:00Z"
    assert first["published_at"] == "2026-12-09T15:00:00Z"
    assert first["thumbnail"] is None


def test_news_limit_caps_the_number_of_articles(client, auth_headers):
    body = news(client, auth_headers, "AAPL", limit=1).json()

    assert body["count"] == 1
    assert [a["title"] for a in body["articles"]] == ["Apple unveils new iPhone"]


def test_news_ticker_without_news_returns_empty_list(client, auth_headers):
    resp = news(client, auth_headers, "ZZZZ")

    assert resp.status_code == 200
    assert resp.json() == {"symbol": "ZZZZ", "articles": [], "count": 0}


def test_news_yahoo_failure_returns_empty_list_not_500(client, auth_headers, monkeypatch):
    # News is optional on the page, so a Yahoo failure must not break it.
    use_ticker(monkeypatch, BrokenTicker)

    resp = news(client, auth_headers, "AAPL")

    assert resp.status_code == 200
    assert resp.json() == {"symbol": "AAPL", "articles": [], "count": 0}


def test_news_items_without_content_are_skipped(client, auth_headers, monkeypatch):
    use_news(monkeypatch, [{"id": "no-content"}, {"content": {"title": "Kept"}}])

    body = news(client, auth_headers, "AAPL").json()

    assert body["count"] == 1
    article = body["articles"][0]
    # Missing fields get defaults instead of failing the whole list.
    assert article["title"] == "Kept"
    assert article["publisher"] == "Unknown"
    assert article["link"] == ""


def test_news_thumbnail_prefers_the_170x128_size(client, auth_headers, monkeypatch):
    thumbnail = {
        "originalUrl": "https://img.example.com/original.jpg",
        "resolutions": [
            {"tag": "original", "url": "https://img.example.com/big.jpg"},
            {"tag": "170x128", "url": "https://img.example.com/small.jpg"},
        ],
    }
    use_news(monkeypatch, [{"content": {"title": "With picture", "thumbnail": thumbnail}}])

    article = news(client, auth_headers, "AAPL").json()["articles"][0]

    assert article["thumbnail"] == "https://img.example.com/small.jpg"


def test_news_thumbnail_falls_back_to_the_original(client, auth_headers, monkeypatch):
    thumbnail = {
        "originalUrl": "https://img.example.com/original.jpg",
        "resolutions": [{"tag": "original", "url": "https://img.example.com/big.jpg"}],
    }
    use_news(monkeypatch, [{"content": {"title": "With picture", "thumbnail": thumbnail}}])

    article = news(client, auth_headers, "AAPL").json()["articles"][0]

    assert article["thumbnail"] == "https://img.example.com/original.jpg"


def test_news_malformed_item_returns_500(client, auth_headers, monkeypatch):
    # provider should be a dict; a string means Yahoo changed its format.
    use_news(monkeypatch, [{"content": {"title": "Odd", "provider": "Reuters"}}])

    resp = news(client, auth_headers, "AAPL")

    assert resp.status_code == 500
    assert resp.json()["detail"].startswith("Error fetching stock news")
