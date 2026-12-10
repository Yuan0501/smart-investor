import pytest

from api.app.database import get_db
from api.app.main import app


class BrokenSession:
    def execute(self, *args, **kwargs):
        raise Exception("database is down")


@pytest.fixture
def database_down():
    app.dependency_overrides[get_db] = lambda:BrokenSession() 
    yield
    app.dependency_overrides.clear()


def test_health_ok(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "database": "ok"}


def test_health_returns_503_database_is_down(client, database_down):
    resp = client.get("/health")
    assert resp.status_code == 503
    assert resp.json() == {"status": "error", "database": "unreachable"}
