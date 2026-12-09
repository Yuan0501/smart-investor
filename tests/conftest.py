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
os.environ["SECRET_KEY"] = "test-secret-key"
os.environ["ALGORITHM"] = "HS256"
os.environ["ACCESS_TOKEN_EXPIRE_MINUTES"] = "30"
os.environ["OPENAI_API_KEY"] = "test-openai-key"

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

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
