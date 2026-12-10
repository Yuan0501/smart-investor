from datetime import datetime, timedelta, timezone

import jwt

from api.app.JWTtoken import ALGORITHM, SECRET_KEY, create_access_token


def get_me(client, token):
    """Call a protected endpoint with the given token."""
    return client.get("/api/user/me", headers={"Authorization": f"Bearer {token}"})


def test_token_carries_email_and_expiry():
    token = create_access_token({"sub": "alice@example.com"}, expires_delta=timedelta(minutes=30))

    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

    assert payload["sub"] == "alice@example.com"
    expires_in = payload["exp"] - datetime.now(timezone.utc).timestamp()
    assert 29 * 60 < expires_in <= 30 * 60


def test_valid_token_is_accepted(client, auth_headers):
    resp = client.get("/api/user/me", headers=auth_headers)
    assert resp.status_code == 200


def test_missing_token_is_rejected(client):
    resp = client.get("/api/user/me")
    assert resp.status_code == 401


def test_garbage_token_is_rejected(client, auth_headers):
    resp = get_me(client, "not-a-jwt")
    assert resp.status_code == 401
    assert resp.headers["WWW-Authenticate"] == "Bearer"


def test_expired_token_is_rejected(client, auth_headers):
    token = create_access_token({"sub": "alice@example.com"}, expires_delta=timedelta(minutes=-1))
    assert get_me(client, token).status_code == 401


def test_token_signed_with_another_key_is_rejected(client, auth_headers):
    expire = datetime.now(timezone.utc) + timedelta(minutes=30)
    token = jwt.encode({"sub": "alice@example.com", "exp": expire}, "someone-elses-key", algorithm=ALGORITHM)
    assert get_me(client, token).status_code == 401


def test_unsigned_token_is_rejected(client, auth_headers):
    expire = datetime.now(timezone.utc) + timedelta(minutes=30)
    token = jwt.encode({"sub": "alice@example.com", "exp": expire}, None, algorithm="none")
    assert get_me(client, token).status_code == 401


def test_token_without_email_is_rejected(client, auth_headers):
    token = create_access_token({"user": "alice@example.com"})
    assert get_me(client, token).status_code == 401


def test_token_for_unknown_user_is_rejected(client):
    token = create_access_token({"sub": "ghost@example.com"})
    assert get_me(client, token).status_code == 401
