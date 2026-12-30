import os
from pathlib import Path

# The app reads its settings once, at import time (api/app/core/config.py), so
# these must be set before anything from api.app is imported. Environment
# variables take priority over .env, so no real secret from .env is used.
TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5433/smartinvest_test",
)
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["REDIS_URL"] = os.environ.get("TEST_REDIS_URL", "redis://localhost:6379/1")
os.environ["SECRET_KEY"] = "test-secret-key"
os.environ["ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"
os.environ["OPENAI_API_KEY"] = "test-openai-key"

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from fastapi.testclient import TestClient

from api.app import models  # noqa: F401  (registers every table on Base.metadata)
from api.app.database import Base, engine
from api.app.main import app
from api.app.repositories import subscription_repo
from api.app.routers import ai_chat, dashboard
from tests.fakes import FakeOpenAI, fake_yf
from api.app import cache, market_data

REPO_ROOT = Path(__file__).resolve().parent.parent

# Tests empty every table, so refuse to run against anything but a test database.
if not make_url(TEST_DATABASE_URL).database.endswith("_test"):
    raise RuntimeError(f"Refusing to run tests: database name must end with _test ({TEST_DATABASE_URL})")


def _create_test_database():
    """Create the test database if it does not exist yet."""
    url = make_url(TEST_DATABASE_URL)
    # CREATE DATABASE cannot run inside a transaction, so connect to the default
    # "postgres" database with autocommit.
    admin_engine = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin_engine.connect() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database}
        ).scalar()
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    admin_engine.dispose()


@pytest.fixture(scope="session", autouse=True)
def test_database():
    """Once per test run: create the test database and bring it to the latest migration."""
    _create_test_database()
    command.upgrade(Config(str(REPO_ROOT / "alembic.ini")), "head")
    yield


@pytest.fixture(autouse=True)
def clean_tables():
    """Before every test: empty all app tables so each test starts from a blank database."""
    table_names = ", ".join(table.name for table in Base.metadata.sorted_tables)
    with engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {table_names} RESTART IDENTITY CASCADE"))
    yield


@pytest.fixture(autouse=True)
def empty_cache():
    """Before every test: empty the test cache, so no test sees data cached by another."""
    cache.client.flushdb()
    yield


@pytest.fixture
def client():
    """An HTTP client that calls the app in memory, without starting a server."""
    with TestClient(app) as test_client:
        yield test_client


def register_and_login(client, email, password="test-password-123"):
    """Register a user through the API, log in, and return the Authorization header."""
    resp = client.post("/api/auth/register", json={"email": email, "password": password})
    assert resp.status_code == 201, resp.text
    resp = client.post("/api/auth/login", data={"username": email, "password": password})
    assert resp.status_code == 200, resp.text
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


@pytest.fixture
def auth_headers(client):
    """Headers for a logged-in user, alice@example.com."""
    return register_and_login(client, "alice@example.com")


@pytest.fixture
def bob_headers(client):
    """Headers for a second logged-in user, bob@example.com."""
    return register_and_login(client, "bob@example.com")


@pytest.fixture(autouse=True)
def fake_yfinance(monkeypatch):
    """Every test: the app's yfinance calls go to fake_yf instead of Yahoo."""
    for module in (subscription_repo, market_data):
        monkeypatch.setattr(module, "yf", fake_yf)


@pytest.fixture(autouse=True)
def fake_openai(monkeypatch):
    """Every test: both AI services talk to a fake client instead of OpenAI."""
    fake = FakeOpenAI()
    monkeypatch.setattr(ai_chat.ai_service, "client", fake)
    monkeypatch.setattr(dashboard.ai_service, "client", fake)
    return fake
