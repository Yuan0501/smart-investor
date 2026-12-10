import pytest

from tests.fakes import FAKE_AI_REPLY

OVERVIEW = "/api/dashboard/overview"
NEWS = "/api/dashboard/news"
AI_BRIEF = "/api/dashboard/ai-brief"


def subscribe(client, headers, *tickers):
    """Add each ticker to the user's watchlist."""
    for ticker in tickers:
        resp = client.post(f"/api/subscription/{ticker}", headers=headers)
        assert resp.status_code == 201, resp.text


# ---------- overview ----------

def test_overview_shows_the_three_market_indices(client, auth_headers):
    resp = client.get(OVERVIEW, headers=auth_headers)

    assert resp.status_code == 200
    assert resp.json()["indices"] == [
        {"symbol": "^GSPC", "name": "S&P 500", "price": 6000.0, "change": 50.0, "change_percent": 0.84},
        {"symbol": "^IXIC", "name": "NASDAQ", "price": 20000.0, "change": -200.0, "change_percent": -0.99},
        {"symbol": "^DJI", "name": "Dow Jones", "price": 45000.0, "change": 0.0, "change_percent": 0.0},
    ]


def test_overview_with_empty_watchlist(client, auth_headers):
    body = client.get(OVERVIEW, headers=auth_headers).json()

    assert body["movers"] == []
    assert body["stock_count"] == 0


def test_overview_movers_are_sorted_by_size_of_move(client, auth_headers):
    # SPY moved -0.58%, AAPL +2.56%: AAPL comes first even though it was added second.
    subscribe(client, auth_headers, "SPY", "AAPL")

    body = client.get(OVERVIEW, headers=auth_headers).json()

    assert body["stock_count"] == 2
    assert body["movers"] == [
        {"ticker": "AAPL", "name": "Apple Inc.", "price": 200.0, "change": 5.0, "change_percent": 2.56},
        {"ticker": "SPY", "name": "SPDR S&P 500 ETF Trust", "price": 600.0, "change": -3.5, "change_percent": -0.58},
    ]


def test_overview_user_name_defaults_to_email_prefix(client, auth_headers):
    body = client.get(OVERVIEW, headers=auth_headers).json()
    assert body["user_name"] == "alice"


def test_overview_user_name_uses_first_name(client):
    resp = client.post(
        "/api/auth/register",
        json={"email": "carol@example.com", "password": "test-password-123", "first_name": "Carol"},
    )
    assert resp.status_code == 201, resp.text
    token = client.post(
        "/api/auth/login", data={"username": "carol@example.com", "password": "test-password-123"}
    ).json()["access_token"]

    body = client.get(OVERVIEW, headers={"Authorization": f"Bearer {token}"}).json()

    assert body["user_name"] == "Carol"


def test_overview_only_counts_the_users_own_stocks(client, auth_headers, bob_headers):
    subscribe(client, auth_headers, "AAPL")

    body = client.get(OVERVIEW, headers=bob_headers).json()

    assert body["stock_count"] == 0
    assert body["movers"] == []


# ---------- news ----------

def news_titles(resp):
    """The article titles in a news response, in order."""
    return [a["title"] for a in resp.json()["articles"]]


def test_news_with_empty_watchlist(client, auth_headers):
    resp = client.get(NEWS, headers=auth_headers)

    assert resp.status_code == 200
    assert resp.json() == {"articles": [], "total": 0}


def test_news_is_newest_first_without_duplicates(client, auth_headers):
    # "Chip stocks rally" is in both AAPL's and SPY's news, but is shown once.
    subscribe(client, auth_headers, "AAPL", "SPY")

    resp = client.get(NEWS, headers=auth_headers)

    assert news_titles(resp) == ["S&P 500 hits a record", "Apple unveils new iPhone", "Chip stocks rally"]
    assert resp.json()["total"] == 3


def test_news_article_fields(client, auth_headers):
    subscribe(client, auth_headers, "AAPL")

    [newest, _] = client.get(NEWS, headers=auth_headers).json()["articles"]

    assert newest["title"] == "Apple unveils new iPhone"
    assert newest["ticker"] == "AAPL"
    assert newest["publisher"] == "Fake News"
    assert newest["published_at"] == "2026-12-09T15:00:00Z"
    # HTML tags are stripped from the summary.
    assert newest["summary"] == "Apple launched a phone."


def test_news_limit(client, auth_headers):
    subscribe(client, auth_headers, "AAPL", "SPY")

    resp = client.get(NEWS, params={"limit": 1}, headers=auth_headers)

    assert news_titles(resp) == ["S&P 500 hits a record"]
    assert resp.json()["total"] == 1


# ---------- AI brief ----------

def test_ai_brief_with_empty_watchlist_does_not_call_openai(client, auth_headers, fake_openai):
    resp = client.get(AI_BRIEF, headers=auth_headers)

    assert resp.status_code == 200
    assert resp.json() == {
        "brief": "Subscribe to stocks to get an AI-generated market brief.",
        "stocks_analyzed": 0,
    }
    assert fake_openai.responses.calls == []


def test_ai_brief_covers_the_watchlist(client, auth_headers, fake_openai):
    subscribe(client, auth_headers, "AAPL", "SPY")

    resp = client.get(AI_BRIEF, headers=auth_headers)

    assert resp.status_code == 200
    assert resp.json() == {"brief": FAKE_AI_REPLY, "stocks_analyzed": 2}
    # The prompt sent to OpenAI names both stocks.
    [call] = fake_openai.responses.calls
    user_prompt = call["input"][-1]["content"]
    assert "AAPL" in user_prompt and "SPY" in user_prompt


def test_ai_brief_returns_500_when_openai_fails(client, auth_headers, fake_openai, monkeypatch):
    def openai_is_down(**kwargs):
        raise RuntimeError("OpenAI is down")

    monkeypatch.setattr(fake_openai.responses, "create", openai_is_down)
    subscribe(client, auth_headers, "AAPL")

    resp = client.get(AI_BRIEF, headers=auth_headers)

    assert resp.status_code == 500


# ---------- access ----------

@pytest.mark.parametrize("url", [OVERVIEW, NEWS, AI_BRIEF])
def test_dashboard_requires_login(client, url):
    resp = client.get(url)
    assert resp.status_code == 401
