import pytest

from api.app.database import SessionLocal
from api.app.models import User

NEW_USER = {
    "email": "bob@example.com",
    "password": "bob-password-123",
    "first_name": "Bob",
    "last_name": "Lee",
}


# ---------- Register ----------

def test_register_returns_created_user(client):
    resp = client.post("/api/auth/register", json=NEW_USER)

    assert resp.status_code == 201
    body = resp.json()
    assert body["email"] == "bob@example.com"
    assert body["first_name"] == "Bob"
    assert "id" in body
    # The password, plain or hashed, must never come back in a response.
    assert "password" not in body
    assert "password_hash" not in body


def test_register_stores_hashed_password(client):
    client.post("/api/auth/register", json=NEW_USER)

    with SessionLocal() as db:
        user = db.query(User).filter(User.email == NEW_USER["email"]).one()
    assert user.password_hash != NEW_USER["password"]
    assert user.password_hash.startswith("$argon2")


def test_register_duplicate_email_is_rejected(client):
    client.post("/api/auth/register", json=NEW_USER)

    resp = client.post("/api/auth/register", json=NEW_USER)

    assert resp.status_code == 400
    assert "already exists" in resp.json()["detail"]


@pytest.mark.parametrize("missing_field", ["email", "password"])
def test_register_requires_email_and_password(client, missing_field):
    payload = {key: value for key, value in NEW_USER.items() if key != missing_field}

    resp = client.post("/api/auth/register", json=payload)

    assert resp.status_code == 422


# ---------- Login ----------

def test_login_returns_bearer_token(client):
    client.post("/api/auth/register", json=NEW_USER)
    resp = client.post(
        "/api/auth/login",
        data={"username": NEW_USER["email"], "password": NEW_USER["password"]},
    )

    assert resp.status_code == 200
    body = resp.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_wrong_password_and_unknown_email_look_the_same(client):
    client.post("/api/auth/register", json=NEW_USER)

    wrong_password = client.post(
        "/api/auth/login",
        data={"username": NEW_USER["email"], "password": "not-the-password"},
    )
    unknown_email = client.post(
        "/api/auth/login",
        data={"username": "nobody@example.com", "password": "whatever"},
    )

    assert wrong_password.status_code == 401
    assert unknown_email.status_code == 401
    # Same message for both, so the response does not reveal which emails are registered.
    assert wrong_password.json() == unknown_email.json() == {"detail": "Incorrect email or password"}
