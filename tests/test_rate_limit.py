"""Per-user limits on the AI endpoints."""
import time

import pytest
import redis

from api.app import cache
from api.app.core.config import settings

SEND = "/api/ai-chat/send"
SESSIONS = "/api/ai-chat/sessions"
AI_BRIEF = "/api/dashboard/ai-brief"


def send(client, headers):
    return client.post(SEND, json={"message": "Hello"}, headers=headers)


def brief(client, headers):
    return client.get(AI_BRIEF, headers=headers)


def set_limits(monkeypatch, per_minute, per_day):
    monkeypatch.setattr(settings, "ai_limit_per_minute", per_minute)
    monkeypatch.setattr(settings, "ai_limit_per_day", per_day)


def only_key(pattern):
    """The single Redis key matching the pattern."""
    [key] = cache.client.keys(pattern)
    return key


def test_default_limits():
    fields = type(settings).model_fields

    assert fields["ai_limit_per_minute"].default == 10
    assert fields["ai_limit_per_day"].default == 50


@pytest.mark.parametrize("call", [send, brief])
@pytest.mark.parametrize("per_minute, per_day, name, window", [
    (2, 100, "minute", 60),
    (100, 2, "day", 86400),
])
def test_over_the_limit_returns_429(client, auth_headers, monkeypatch, call, per_minute, per_day, name, window):
    set_limits(monkeypatch, per_minute, per_day)

    assert [call(client, auth_headers).status_code for _ in range(2)] == [200, 200]
    resp = call(client, auth_headers)

    assert resp.status_code == 429
    assert f"2 per {name}" in resp.json()["detail"]
    # A few seconds may pass between the first request and this one
    assert window - 5 <= int(resp.headers["Retry-After"]) <= window


def test_rejected_message_is_not_saved_or_sent_to_openai(client, auth_headers, fake_openai, monkeypatch):
    set_limits(monkeypatch, 1, 100)
    send(client, auth_headers)

    assert send(client, auth_headers).status_code == 429

    assert len(fake_openai.responses.calls) == 1
    assert len(client.get(SESSIONS, headers=auth_headers).json()) == 1


def test_requests_rejected_by_the_minute_do_not_use_the_daily_limit(client, auth_headers, monkeypatch):
    set_limits(monkeypatch, 1, 100)

    assert [send(client, auth_headers).status_code for _ in range(4)] == [200, 429, 429, 429]

    assert cache.client.get(only_key("rate:chat:day:*")) == "1"


def test_users_are_counted_separately(client, auth_headers, bob_headers, monkeypatch):
    set_limits(monkeypatch, 1, 100)
    send(client, auth_headers)

    assert send(client, auth_headers).status_code == 429
    assert send(client, bob_headers).status_code == 200


def test_chat_and_brief_are_counted_separately(client, auth_headers, monkeypatch):
    set_limits(monkeypatch, 1, 100)
    send(client, auth_headers)

    assert send(client, auth_headers).status_code == 429
    assert brief(client, auth_headers).status_code == 200


def test_requests_are_allowed_again_when_the_window_ends(client, auth_headers, monkeypatch):
    set_limits(monkeypatch, 1, 100)
    send(client, auth_headers)
    assert send(client, auth_headers).status_code == 429

    cache.client.pexpire(only_key("rate:chat:minute:*"), 10)  # end the window in 10 ms, not 60 s
    time.sleep(0.05)

    assert send(client, auth_headers).status_code == 200


def test_later_requests_do_not_extend_the_window(client, auth_headers):
    send(client, auth_headers)
    key = only_key("rate:chat:minute:*")
    cache.client.expire(key, 20)

    send(client, auth_headers)

    assert cache.client.get(key) == "2"
    assert 0 < cache.client.ttl(key) <= 20


@pytest.mark.parametrize("call", [send, brief])
def test_requests_are_allowed_when_redis_is_down(client, auth_headers, monkeypatch, call):
    def redis_error(*args, **kwargs):
        raise redis.ConnectionError("Redis is down")

    set_limits(monkeypatch, 1, 1)
    monkeypatch.setattr(redis.client.Pipeline, "execute", redis_error)

    assert [call(client, auth_headers).status_code for _ in range(3)] == [200, 200, 200]


def test_reading_chat_sessions_is_not_limited(client, auth_headers, monkeypatch):
    set_limits(monkeypatch, 0, 0)

    assert client.get(SESSIONS, headers=auth_headers).status_code == 200
