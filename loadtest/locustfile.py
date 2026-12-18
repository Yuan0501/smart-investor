"""Load test: each simulated user logs in, then opens the dashboard, stock pages
and search, sending the same requests the web app sends for those pages.

Start the API with MOCK_EXTERNAL_APIS=true and run loadtest/seed.py first, then:
    locust -f loadtest/locustfile.py --host http://localhost:8000
"""
import itertools
import random
import sys

import httpx
from locust import HttpUser, between, events, task

from common import MOCK_AAPL_PRICE, PASSWORD, TICKERS, USER_COUNT, user_email

SEARCH_QUERIES = ["apple", "micro", "nvidia", "tesla", "amazon", "meta", "spy", "goog"]

# Each simulated user takes the next seeded account, wrapping round after USER_COUNT.
_account_numbers = itertools.count()


@events.init.add_listener
def refuse_without_mocks(environment, **kwargs):
    """Stop before any user starts unless the API uses the fakes,
    so a load test never hits Yahoo or OpenAI."""
    with httpx.Client(base_url=environment.host, timeout=10) as client:
        login = client.post("/api/auth/login", data={"username": user_email(1), "password": PASSWORD})
        login.raise_for_status()
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        details = client.get("/api/stocks/AAPL/details", headers=headers)
        details.raise_for_status()
    if details.json()["current_price"] != MOCK_AAPL_PRICE:
        sys.exit("The API is not in mock mode. Restart it with MOCK_EXTERNAL_APIS=true.")


class InvestorUser(HttpUser):
    # Pause 1-3 s between pages, like someone reading the screen
    wait_time = between(1, 3)

    def on_start(self):
        """Log in once per simulated user, then send the token with every request."""
        n = next(_account_numbers) % USER_COUNT + 1
        response = self.client.post(
            "/api/auth/login",
            data={"username": user_email(n), "password": PASSWORD},
        )
        response.raise_for_status()
        self.client.headers["Authorization"] = f"Bearer {response.json()['access_token']}"

    @task(2)
    def dashboard(self):
        """The dashboard page loads these three when it opens."""
        self.client.get("/api/dashboard/overview")
        self.client.get("/api/dashboard/news", params={"limit": 8}, name="/api/dashboard/news")
        self.client.get("/api/dashboard/ai-brief")

    @task(3)
    def stock_page(self):
        """A stock page: details, the default 1-day chart and the news list."""
        symbol = random.choice(TICKERS)
        # name= groups every symbol into one row of the report
        self.client.get(f"/api/stocks/{symbol}/details", name="/api/stocks/[symbol]/details")
        self.client.get(f"/api/stocks/{symbol}/history", params={"period": "1d"}, name="/api/stocks/[symbol]/history")
        self.client.get(f"/api/stocks/{symbol}/news", params={"limit": 8}, name="/api/stocks/[symbol]/news")

    @task(1)
    def search(self):
        """Typing in the search box on the subscriptions page."""
        self.client.get("/api/subscription/search", params={"q": random.choice(SEARCH_QUERIES)}, name="/api/subscription/search")
