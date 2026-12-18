"""Settings shared by the seed script and the Locust file."""

# How many accounts to create: at least the most Locust users you will run at once.
USER_COUNT = 100
PASSWORD = "loadtest-password-123"  # local test accounts only, not a secret

# Must all exist in STOCKS in api/app/mocks.py, or subscribing returns 404.
TICKERS = ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "TSLA", "META", "SPY"]
SUBSCRIPTIONS_PER_USER = 4

# The price api/app/mocks.py gives AAPL; real Yahoo is never exactly this.
MOCK_AAPL_PRICE = 200.0


def user_email(n: int) -> str:
    """Email of load-test account n, e.g. loadtest007@example.com."""
    return f"loadtest{n:03d}@example.com"


def user_tickers(n: int) -> list:
    """The 4 tickers account n subscribes to. Shifts by one per account, so the
    accounts have different watchlists, and the same ones every run."""
    return [TICKERS[(n + k) % len(TICKERS)] for k in range(SUBSCRIPTIONS_PER_USER)]
