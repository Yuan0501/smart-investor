"""Create the load-test accounts and their subscriptions. Safe to run again.

Start the API with fake yfinance and OpenAI first, then run from the repo root:
    MOCK_EXTERNAL_APIS=true docker compose up -d --build api
    python loadtest/seed.py
"""
import argparse
import sys

import httpx

from common import MOCK_AAPL_PRICE, PASSWORD, USER_COUNT, user_email, user_tickers


def register(client: httpx.Client, email: str) -> None:
    response = client.post("/api/auth/register", json={"email": email, "password": PASSWORD})
    # 400 means the account is already there from an earlier run: that is fine.
    if response.status_code not in (201, 400):
        response.raise_for_status()


def login(client: httpx.Client, email: str) -> dict:
    response = client.post("/api/auth/login", data={"username": email, "password": PASSWORD})
    response.raise_for_status()
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def subscribe(client: httpx.Client, headers: dict, ticker: str) -> None:
    response = client.post(f"/api/subscription/{ticker}", headers=headers)
    # 400 means already subscribed from an earlier run: that is fine.
    if response.status_code not in (201, 400):
        response.raise_for_status()


def check_mock_mode(client: httpx.Client, headers: dict) -> None:
    """Stop unless the API is using the fakes, so a load test never hits Yahoo or OpenAI."""
    response = client.get("/api/stocks/AAPL/details", headers=headers)
    response.raise_for_status()
    if response.json()["current_price"] != MOCK_AAPL_PRICE:
        sys.exit("The API is not in mock mode. Restart it with MOCK_EXTERNAL_APIS=true.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--host", default="http://localhost:8000")
    args = parser.parse_args()

    with httpx.Client(base_url=args.host, timeout=10) as client:
        for n in range(1, USER_COUNT + 1):
            email = user_email(n)
            register(client, email)
            headers = login(client, email)
            if n == 1:
                check_mock_mode(client, headers)
            for ticker in user_tickers(n):
                subscribe(client, headers, ticker)
            print(f"{email}: {', '.join(user_tickers(n))}")

    print(f"Done: {USER_COUNT} accounts ready.")


if __name__ == "__main__":
    main()
