"""The Redis cache: what is stored, for how long, and what happens when Redis fails."""
import time

import pytest
import redis

from api.app import cache, market_data
from api.app.cache import get_or_fetch
from tests.fakes import FAKE_NEWS, FAKE_QUOTES


class CountingFetch:
    """A fetch function that returns a fixed value and counts its calls."""

    def __init__(self, value):
        self.value = value
        self.calls = 0

    def __call__(self):
        self.calls += 1
        return self.value


def redis_error(*args, **kwargs):
    raise redis.ConnectionError("Redis is down")


# --- get_or_fetch ---


def test_second_call_is_served_from_the_cache():
    fetch = CountingFetch({"price": 200.0})

    assert get_or_fetch("key", 60, fetch) == {"price": 200.0}
    assert get_or_fetch("key", 60, fetch) == {"price": 200.0}
    assert fetch.calls == 1


def test_expired_value_is_fetched_again():
    fetch = CountingFetch({"price": 200.0})
    get_or_fetch("key", 60, fetch)

    cache.client.pexpire("key", 10)  # expire in 10 ms instead of waiting 60 s
    time.sleep(0.05)
    get_or_fetch("key", 60, fetch)

    assert fetch.calls == 2


@pytest.mark.parametrize("empty", [{}, [], None])
def test_empty_result_is_not_cached(empty):
    fetch = CountingFetch(empty)

    assert get_or_fetch("key", 60, fetch) == empty
    assert get_or_fetch("key", 60, fetch) == empty
    assert fetch.calls == 2


def test_fetch_error_is_raised_and_not_cached():
    def broken_fetch():
        raise RuntimeError("Yahoo is down")

    with pytest.raises(RuntimeError, match="Yahoo is down"):
        get_or_fetch("key", 60, broken_fetch)
    assert cache.client.exists("key") == 0


def test_read_failure_falls_back_to_fetch(monkeypatch):
    monkeypatch.setattr(cache.client, "get", redis_error)

    assert get_or_fetch("key", 60, CountingFetch({"price": 200.0})) == {"price": 200.0}


def test_write_failure_still_returns_the_value(monkeypatch):
    monkeypatch.setattr(cache.client, "set", redis_error)

    assert get_or_fetch("key", 60, CountingFetch({"price": 200.0})) == {"price": 200.0}


# --- market_data: keys and TTLs ---


def test_info_and_news_do_not_share_a_key():
    assert market_data.get_info("AAPL") == FAKE_QUOTES["AAPL"]
    assert market_data.get_news("AAPL") == FAKE_NEWS["AAPL"]


def test_symbols_do_not_share_a_key():
    assert market_data.get_info("AAPL") == FAKE_QUOTES["AAPL"]
    assert market_data.get_info("SPY") == FAKE_QUOTES["SPY"]


def test_symbol_case_does_not_matter():
    market_data.get_info("aapl")
    market_data.get_info("AAPL")

    assert cache.client.keys("*") == ["info:AAPL"]


@pytest.mark.parametrize("call, key, ttl", [
    (lambda: market_data.get_info("AAPL"), "info:AAPL", 60),
    (lambda: market_data.get_news("AAPL"), "news:AAPL", 600),
    (lambda: market_data.get_history("AAPL", "1d"), "history:AAPL:1d", 60),
    (lambda: market_data.get_history("AAPL", "1y"), "history:AAPL:1y", 600),
])
def test_each_kind_of_data_has_its_own_key_and_ttl(call, key, ttl):
    call()

    # A second may pass between storing the key and reading its TTL
    assert ttl - 2 <= cache.client.ttl(key) <= ttl


# --- Through the API ---


@pytest.mark.parametrize("path", [
    "/api/stocks/AAPL/details",
    "/api/stocks/AAPL/history",
    "/api/stocks/AAPL/news",
    "/api/dashboard/overview",
    "/api/dashboard/news",
])
def test_endpoints_work_when_redis_is_down(client, auth_headers, monkeypatch, path):
    client.post("/api/subscription/AAPL", headers=auth_headers)
    expected = client.get(path, headers=auth_headers)

    monkeypatch.setattr(cache.client, "get", redis_error)
    monkeypatch.setattr(cache.client, "set", redis_error)
    resp = client.get(path, headers=auth_headers)

    assert resp.status_code == 200
    assert resp.json() == expected.json()
