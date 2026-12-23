"""No request may hold a database connection while it waits for Yahoo or OpenAI."""
from types import SimpleNamespace

import pytest

from api.app.database import engine
from api.app.repositories import subscription_repo
from api.app.routers import stocks
from api.app.services import dashboard_service
from tests.fakes import FakeSearch, FakeTicker


@pytest.fixture
def connections_in_use(monkeypatch, fake_yfinance, fake_openai):
    """Database connections in use at the moment of each external call."""
    counts = []

    def watch(func):
        def wrapper(*args, **kwargs):
            counts.append(engine.pool.checkedout())
            return func(*args, **kwargs)
        return wrapper

    watched_yf = SimpleNamespace(Ticker=watch(FakeTicker), Search=watch(FakeSearch))
    for module in (subscription_repo, stocks, dashboard_service):
        monkeypatch.setattr(module, "yf", watched_yf)
    monkeypatch.setattr(fake_openai.responses, "create", watch(fake_openai.responses.create))
    return counts


@pytest.mark.parametrize("method, path, body", [
    ("GET", "/api/stocks/AAPL/details", None),
    ("GET", "/api/stocks/AAPL/history", None),
    ("GET", "/api/stocks/AAPL/news", None),
    ("GET", "/api/subscription/", None),
    ("GET", "/api/subscription/search?q=apple", None),
    ("POST", "/api/subscription/SPY", None),
    ("GET", "/api/dashboard/overview", None),
    ("GET", "/api/dashboard/news", None),
    ("GET", "/api/dashboard/ai-brief", None),
    ("POST", "/api/ai-chat/send", {"message": "Hello"}),
    ("POST", "/api/ai-chat/send", {"message": "Hello", "ticker": "AAPL"}),
])
def test_no_connection_is_held_during_external_calls(
    client, auth_headers, connections_in_use, method, path, body
):
    client.post("/api/subscription/AAPL", headers=auth_headers)
    connections_in_use.clear()  # only count the request under test

    resp = client.request(method, path, json=body, headers=auth_headers)

    assert resp.is_success, resp.text
    assert connections_in_use, "the request made no external call"
    assert max(connections_in_use) == 0


def test_no_connection_is_held_when_the_watchlist_is_empty(client, auth_headers, connections_in_use):
    resp = client.post("/api/ai-chat/send", json={"message": "Hello"}, headers=auth_headers)

    assert resp.is_success, resp.text
    assert connections_in_use == [0]
