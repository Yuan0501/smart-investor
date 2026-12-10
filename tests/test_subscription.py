import pytest

WATCHLIST = "/api/subscription/"


def get_watchlist(client, headers):
    """Return the user's watchlist entries."""
    resp = client.get(WATCHLIST, headers=headers)
    assert resp.status_code == 200
    return resp.json()["subscriptions"]


# ---------- Add ----------

def test_add_stock(client, auth_headers):
    resp = client.post("/api/subscription/AAPL", headers=auth_headers)

    assert resp.status_code == 201
    assert [s["ticker"] for s in get_watchlist(client, auth_headers)] == ["AAPL"]


def test_add_stock_ticker_is_case_insensitive(client, auth_headers):
    client.post("/api/subscription/aapl", headers=auth_headers)

    assert [s["ticker"] for s in get_watchlist(client, auth_headers)] == ["AAPL"]


def test_add_same_stock_twice_is_rejected(client, auth_headers):
    client.post("/api/subscription/AAPL", headers=auth_headers)

    resp = client.post("/api/subscription/AAPL", headers=auth_headers)

    assert resp.status_code == 400
    assert len(get_watchlist(client, auth_headers)) == 1


@pytest.mark.parametrize("ticker", ["ZZZZ", "BTC-USD"])
def test_add_unknown_or_unsupported_ticker_is_rejected(client, auth_headers, ticker):
    resp = client.post(f"/api/subscription/{ticker}", headers=auth_headers)

    assert resp.status_code == 404
    assert get_watchlist(client, auth_headers) == []


# ---------- List ----------

def test_new_user_has_empty_watchlist(client, auth_headers):
    assert get_watchlist(client, auth_headers) == []


def test_watchlist_shows_name_price_and_change(client, auth_headers):
    client.post("/api/subscription/AAPL", headers=auth_headers)

    [entry] = get_watchlist(client, auth_headers)

    assert entry["name"] == "Apple Inc."
    assert entry["currentPrice"] == 200.0
    assert entry["priceChange"] == "+5.00"


def test_watchlist_price_falls_back_to_market_price(client, auth_headers):
    # The fake SPY, like many ETFs, has no currentPrice, only regularMarketPrice.
    client.post("/api/subscription/SPY", headers=auth_headers)

    [entry] = get_watchlist(client, auth_headers)

    assert entry["currentPrice"] == 600.0
    assert entry["priceChange"] == "-3.50"


# ---------- Remove ----------

def test_remove_stock(client, auth_headers):
    client.post("/api/subscription/AAPL", headers=auth_headers)

    resp = client.delete("/api/subscription/AAPL", headers=auth_headers)

    assert resp.status_code == 200
    assert get_watchlist(client, auth_headers) == []


def test_remove_stock_not_in_watchlist_is_rejected(client, auth_headers):
    resp = client.delete("/api/subscription/AAPL", headers=auth_headers)
    assert resp.status_code == 404


# ---------- Access ----------

def test_users_only_see_and_remove_their_own_stocks(client, auth_headers, bob_headers):
    client.post("/api/subscription/AAPL", headers=auth_headers)

    assert get_watchlist(client, bob_headers) == []
    assert client.delete("/api/subscription/AAPL", headers=bob_headers).status_code == 404
    assert [s["ticker"] for s in get_watchlist(client, auth_headers)] == ["AAPL"]


@pytest.mark.parametrize(
    "method, url",
    [
        ("GET", WATCHLIST),
        ("POST", "/api/subscription/AAPL"),
        ("DELETE", "/api/subscription/AAPL"),
    ],
)
def test_watchlist_requires_login(client, method, url):
    resp = client.request(method, url)
    assert resp.status_code == 401
