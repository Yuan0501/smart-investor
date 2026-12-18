"""Tests for the load-test fakes in api/app/mocks.py and the switch in api/app/external.py."""
import importlib
from types import SimpleNamespace

import openai
import pytest
import yfinance

from api.app import external, mocks
from api.app.core.config import settings
from api.app.repositories import subscription_repo
from api.app.routers import stocks


@pytest.fixture
def sleeps(monkeypatch):
    """Record each mock "network" wait instead of really sleeping."""
    calls = []
    monkeypatch.setattr(mocks, "time", SimpleNamespace(sleep=calls.append))
    return calls


# --- The mocks on their own ---


def test_creating_a_ticker_does_not_wait(sleeps):
    mocks.MockTicker("AAPL")
    assert sleeps == []


def test_reading_info_waits_once(sleeps):
    info = mocks.MockTicker("aapl").info  # lower case is accepted, like Yahoo
    assert info["longName"] == "Apple Inc."
    assert info["currentPrice"] == 200.0
    assert sleeps == [mocks.YF_LATENCY_S]


def test_index_info_has_market_price(sleeps):
    info = mocks.MockTicker("^GSPC").info
    assert info["quoteType"] == "INDEX"
    assert info["regularMarketPrice"] == 6000.0


def test_unknown_symbol_returns_nothing(sleeps):
    ticker = mocks.MockTicker("ZZZZ")
    assert ticker.info == {}
    assert ticker.news == []
    assert ticker.history().empty
    assert sleeps == [mocks.YF_LATENCY_S] * 3


def test_history_has_yfinance_shape(sleeps):
    history = mocks.MockTicker("AAPL").history(period="1d", interval="2m")
    assert len(history) == mocks.HISTORY_ROWS
    assert list(history.columns) == mocks.HISTORY_COLUMNS
    assert str(history.index.tz) == "America/New_York"
    assert sleeps == [mocks.YF_LATENCY_S]


def test_news_titles_are_unique(sleeps):
    news = mocks.MockTicker("AAPL").news
    titles = {item["content"]["title"] for item in news}
    assert len(news) == 5
    assert len(titles) == 5


def test_search_waits_when_created_and_respects_max_results(sleeps):
    search = mocks.MockSearch("a", max_results=3)
    assert len(search.quotes) == 3
    assert sleeps == [mocks.YF_LATENCY_S]


def test_search_matches_names_and_never_returns_indices(sleeps):
    assert [quote["symbol"] for quote in mocks.MockSearch("apple").quotes] == ["AAPL"]
    assert mocks.MockSearch("^").quotes == []


def test_openai_reply_has_the_sdk_shape(sleeps):
    response = mocks.MockOpenAI(api_key="x").responses.create(model="m", input="hi")
    message = response.output[0]
    assert message.type == "message"
    assert message.content[0].type == "output_text"
    assert message.content[0].text == mocks.MOCK_AI_REPLY
    assert sleeps == [mocks.OPENAI_LATENCY_S]


# --- The mocks plugged into the app ---


def test_stock_endpoints_work_with_mock_yfinance(client, auth_headers, sleeps, monkeypatch):
    monkeypatch.setattr(stocks, "yf", mocks.mock_yf)

    details = client.get("/api/stocks/AAPL/details", headers=auth_headers)
    assert details.status_code == 200
    assert details.json()["name"] == "Apple Inc."
    assert details.json()["current_price"] == 200.0

    history = client.get("/api/stocks/AAPL/history", headers=auth_headers)
    assert history.status_code == 200
    assert len(history.json()["data"]) == mocks.HISTORY_ROWS
    assert history.json()["base_price"] == 200.0

    news = client.get("/api/stocks/AAPL/news", headers=auth_headers)
    assert news.status_code == 200
    assert news.json()["count"] == 5

    # One "network" call per endpoint
    assert sleeps == [mocks.YF_LATENCY_S] * 3


def test_search_endpoint_works_with_mock_yfinance(client, auth_headers, sleeps, monkeypatch):
    monkeypatch.setattr(subscription_repo, "yf", mocks.mock_yf)

    response = client.get("/api/subscription/search", params={"q": "apple"}, headers=auth_headers)

    assert response.status_code == 200
    assert response.json()["count"] == 1
    assert response.json()["results"][0]["ticker"] == "AAPL"


# --- The switch in external.py ---


def test_external_uses_the_real_libraries_by_default():
    assert external.yf is yfinance
    assert external.OpenAI is openai.OpenAI


def test_external_switches_to_mocks_when_the_flag_is_on(monkeypatch, caplog):
    monkeypatch.setattr(settings, "mock_external_apis", True)
    try:
        importlib.reload(external)  # run external.py again so its if/else sees the flag
        assert external.yf is mocks.mock_yf
        assert external.OpenAI is mocks.MockOpenAI
        assert "MOCK_EXTERNAL_APIS is on" in caplog.text
    finally:
        # Put the real libraries back so later tests are unaffected
        monkeypatch.setattr(settings, "mock_external_apis", False)
        importlib.reload(external)
