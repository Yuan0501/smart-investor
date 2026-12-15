"""The logged-in user's profile: PATCH /api/user/me updates first and last name."""
ME = "/api/user/me"


def update_me(client, headers, **fields):
    return client.patch(ME, json=fields, headers=headers)


def test_update_both_names(client, auth_headers):
    resp = update_me(client, auth_headers, first_name="Alice", last_name="Smith")

    assert resp.status_code == 200
    body = resp.json()
    assert body["email"] == "alice@example.com"
    assert body["first_name"] == "Alice"
    assert body["last_name"] == "Smith"


def test_update_is_saved(client, auth_headers):
    update_me(client, auth_headers, first_name="Alice", last_name="Smith")

    # A fresh read from the database shows the new names.
    body = client.get(ME, headers=auth_headers).json()
    assert (body["first_name"], body["last_name"]) == ("Alice", "Smith")


def test_fields_left_out_are_not_changed(client, auth_headers):
    update_me(client, auth_headers, first_name="Alice", last_name="Smith")

    body = update_me(client, auth_headers, first_name="Ally").json()

    assert body["first_name"] == "Ally"
    assert body["last_name"] == "Smith"


def test_empty_update_changes_nothing(client, auth_headers):
    update_me(client, auth_headers, first_name="Alice", last_name="Smith")

    resp = update_me(client, auth_headers)

    assert resp.status_code == 200
    assert (resp.json()["first_name"], resp.json()["last_name"]) == ("Alice", "Smith")


def test_update_only_changes_the_logged_in_user(client, auth_headers, bob_headers):
    update_me(client, auth_headers, first_name="Alice")

    assert client.get(ME, headers=bob_headers).json()["first_name"] is None


def test_update_requires_login(client):
    resp = client.patch(ME, json={"first_name": "Alice"})
    assert resp.status_code == 401
