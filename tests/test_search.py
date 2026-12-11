import pytest

SEARCH = "/api/subscription/search"


def search(client, headers, **params):
    """Call the search endpoint with the given query parameters."""
    return client.get(SEARCH, params=params, headers=headers)


def tickers(resp):
    """The tickers in a search response, in order."""
    return [r["ticker"] for r in resp.json()["results"]]


# ---------- limit validation ----------

@pytest.mark.parametrize("limit", [1, 50])
def test_limit_at_the_edges_is_accepted(client, auth_headers, limit):
    resp = search(client, auth_headers, q="apple", limit=limit)
    assert resp.status_code == 200


@pytest.mark.parametrize("limit", [0, 51, -1])
def test_limit_outside_1_to_50_is_rejected(client, auth_headers, limit):
    resp = search(client, auth_headers, q="apple", limit=limit)

    assert resp.status_code == 400
    assert resp.json()["detail"] == "Limit must be between 1 and 50"


def test_limit_that_is_not_a_number_is_rejected(client, auth_headers):
    resp = search(client, auth_headers, q="apple", limit="abc")
    assert resp.status_code == 422


def test_limit_caps_the_number_of_results(client, auth_headers):
    # "p" matches both AAPL and SPY in the fake Yahoo search.
    assert tickers(search(client, auth_headers, q="p")) == ["AAPL", "SPY"]
    assert tickers(search(client, auth_headers, q="p", limit=1)) == ["AAPL"]


# ---------- query validation ----------

@pytest.mark.parametrize("q", ["", "   "])
def test_empty_query_is_rejected(client, auth_headers, q):
    resp = search(client, auth_headers, q=q)

    assert resp.status_code == 400
    assert resp.json()["detail"] == "Search query cannot be empty"


def test_missing_query_is_rejected(client, auth_headers):
    resp = search(client, auth_headers)
    assert resp.status_code == 422


# ---------- results ----------

def test_search_by_company_name(client, auth_headers):
    resp = search(client, auth_headers, q="apple")

    assert resp.status_code == 200
    body = resp.json()
    assert body["query"] == "apple"
    assert body["count"] == 1
    assert body["results"] == [
        {"ticker": "AAPL", "name": "Apple Inc.", "exchange": "NASDAQ", "type": "EQUITY"}
    ]


def test_search_is_case_insensitive(client, auth_headers):
    assert tickers(search(client, auth_headers, q="aapl")) == ["AAPL"]


@pytest.mark.parametrize("q", ["bitcoin", "zzzz"])
def test_unsupported_or_unknown_results_are_empty(client, auth_headers, q):
    # "bitcoin" finds BTC-USD, but crypto is not a supported quote type.
    resp = search(client, auth_headers, q=q)

    assert resp.status_code == 200
    assert resp.json()["results"] == []
    assert resp.json()["count"] == 0


# ---------- access ----------

def test_search_requires_login(client):
    resp = client.get(SEARCH, params={"q": "apple"})
    assert resp.status_code == 401
