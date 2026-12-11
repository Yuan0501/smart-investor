import uuid

import pytest

from tests.fakes import FAKE_AI_REPLY

SEND = "/api/ai-chat/send"
SESSIONS = "/api/ai-chat/sessions"


def send(client, headers, message, **extra):
    """Send a chat message; extra fields (session_id, ticker) go into the request body."""
    return client.post(SEND, json={"message": message, **extra}, headers=headers)


def start_chat(client, headers, message="Hello", **extra):
    """Send a first message and return the new session's id."""
    resp = send(client, headers, message, **extra)
    assert resp.status_code == 200, resp.text
    return resp.json()["session_id"]


def roles_and_contents(messages):
    """(role, content) for each message, in order."""
    return [(m["role"], m["content"]) for m in messages]


# ---------- starting a chat ----------

def test_first_message_starts_a_session(client, auth_headers):
    resp = send(client, auth_headers, "How is the market today?")

    assert resp.status_code == 200
    body = resp.json()
    uuid.UUID(body["session_id"])  # a valid UUID
    assert body["reply"] == FAKE_AI_REPLY
    assert roles_and_contents(body["messages"]) == [
        ("user", "How is the market today?"),
        ("assistant", FAKE_AI_REPLY),
    ]


def test_session_title_is_the_short_message(client, auth_headers):
    start_chat(client, auth_headers, "Is AAPL a buy?")

    [session] = client.get(SESSIONS, headers=auth_headers).json()

    assert session["title"] == "Is AAPL a buy?"


def test_session_title_cuts_a_long_message_to_30_characters(client, auth_headers):
    message = "What do you think about the semiconductor sector this year?"
    start_chat(client, auth_headers, message)

    [session] = client.get(SESSIONS, headers=auth_headers).json()

    assert session["title"] == message[:30] + "..."


def test_session_title_for_a_stock_chat(client, auth_headers):
    start_chat(client, auth_headers, "Why did it drop?", ticker="aapl")

    [session] = client.get(SESSIONS, headers=auth_headers).json()

    assert session["title"] == "AAPL Analysis"


# ---------- what is sent to OpenAI ----------

def test_general_chat_tells_openai_the_watchlist(client, auth_headers, fake_openai):
    client.post("/api/subscription/AAPL", headers=auth_headers)

    send(client, auth_headers, "Any news?")

    system_prompt = fake_openai.responses.calls[-1]["input"][0]["content"]
    assert "AAPL" in system_prompt


def test_stock_chat_tells_openai_the_ticker(client, auth_headers, fake_openai):
    send(client, auth_headers, "Why did it drop?", ticker="SPY")

    system_prompt = fake_openai.responses.calls[-1]["input"][0]["content"]
    assert "SPY" in system_prompt


def test_follow_up_message_continues_the_session(client, auth_headers, fake_openai):
    session_id = start_chat(client, auth_headers, "Hello")

    resp = send(client, auth_headers, "Tell me more", session_id=session_id)

    assert resp.status_code == 200
    assert resp.json()["session_id"] == session_id
    assert roles_and_contents(resp.json()["messages"]) == [
        ("user", "Hello"),
        ("assistant", FAKE_AI_REPLY),
        ("user", "Tell me more"),
        ("assistant", FAKE_AI_REPLY),
    ]
    # OpenAI got the earlier conversation, then the new message (after the system prompt).
    sent = fake_openai.responses.calls[-1]["input"][1:]
    assert roles_and_contents(sent) == [
        ("user", "Hello"),
        ("assistant", FAKE_AI_REPLY),
        ("user", "Tell me more"),
    ]
    # Still one session, not two.
    assert len(client.get(SESSIONS, headers=auth_headers).json()) == 1


def test_openai_failure_returns_500(client, auth_headers, fake_openai, monkeypatch):
    def openai_is_down(**kwargs):
        raise RuntimeError("OpenAI is down")

    monkeypatch.setattr(fake_openai.responses, "create", openai_is_down)

    resp = send(client, auth_headers, "Hello")

    assert resp.status_code == 500


# ---------- listing, reading and deleting sessions ----------

def test_new_user_has_no_sessions(client, auth_headers):
    resp = client.get(SESSIONS, headers=auth_headers)

    assert resp.status_code == 200
    assert resp.json() == []


def test_sessions_are_listed_newest_first(client, auth_headers):
    first = start_chat(client, auth_headers, "First chat")
    second = start_chat(client, auth_headers, "Second chat")

    sessions = client.get(SESSIONS, headers=auth_headers).json()

    assert [s["id"] for s in sessions] == [second, first]


def test_read_session_messages(client, auth_headers):
    session_id = start_chat(client, auth_headers, "Hello")

    resp = client.get(f"{SESSIONS}/{session_id}/messages", headers=auth_headers)

    assert resp.status_code == 200
    body = resp.json()
    assert body["session_id"] == session_id
    assert body["title"] == "Hello"
    assert roles_and_contents(body["messages"]) == [("user", "Hello"), ("assistant", FAKE_AI_REPLY)]


def test_delete_session(client, auth_headers):
    session_id = start_chat(client, auth_headers)

    resp = client.delete(f"{SESSIONS}/{session_id}", headers=auth_headers)

    assert resp.status_code == 200
    assert client.get(SESSIONS, headers=auth_headers).json() == []
    assert client.get(f"{SESSIONS}/{session_id}/messages", headers=auth_headers).status_code == 404


# ---------- unknown or malformed session ids ----------

def test_unknown_session_id_returns_404(client, auth_headers):
    unknown = str(uuid.uuid4())

    assert send(client, auth_headers, "Hello", session_id=unknown).status_code == 404
    assert client.get(f"{SESSIONS}/{unknown}/messages", headers=auth_headers).status_code == 404
    assert client.delete(f"{SESSIONS}/{unknown}", headers=auth_headers).status_code == 404


def test_malformed_session_id_returns_422(client, auth_headers):
    assert send(client, auth_headers, "Hello", session_id="not-a-uuid").status_code == 422
    assert client.get(f"{SESSIONS}/not-a-uuid/messages", headers=auth_headers).status_code == 422
    assert client.delete(f"{SESSIONS}/not-a-uuid", headers=auth_headers).status_code == 422


# ---------- access ----------

def test_users_cannot_see_or_change_each_others_sessions(client, auth_headers, bob_headers):
    session_id = start_chat(client, auth_headers, "Alice's chat")

    assert client.get(SESSIONS, headers=bob_headers).json() == []
    assert client.get(f"{SESSIONS}/{session_id}/messages", headers=bob_headers).status_code == 404
    assert send(client, bob_headers, "Hi", session_id=session_id).status_code == 404
    assert client.delete(f"{SESSIONS}/{session_id}", headers=bob_headers).status_code == 404

    # Alice's session is untouched.
    resp = client.get(f"{SESSIONS}/{session_id}/messages", headers=auth_headers)
    assert len(resp.json()["messages"]) == 2


# A fixed id, so the test names pytest prints stay the same on every run.
SOME_SESSION_ID = "00000000-0000-0000-0000-000000000001"


@pytest.mark.parametrize(
    "method, url",
    [
        ("POST", SEND),
        ("GET", SESSIONS),
        ("GET", f"{SESSIONS}/{SOME_SESSION_ID}/messages"),
        ("DELETE", f"{SESSIONS}/{SOME_SESSION_ID}"),
    ],
)
def test_chat_requires_login(client, method, url):
    resp = client.request(method, url, json={"message": "Hello"} if method == "POST" else None)
    assert resp.status_code == 401
