
def test_register_and_login(client):
    registration = client.post(
        "/auth/register",
        json={
            "email": "test@example.com",
            "password": "TestPassword123!"
        }
    )

    assert registration.status_code == 200

    login = client.post(
        "/auth/login",
        data={
            "username": "test@example.com",
            "password": "TestPassword123!"
        }
    )

    assert login.status_code == 200
    assert "access_token" in login.json()


def test_create_and_redirect_short_url(client):
    client.post(
        "/auth/register",
        json={
            "email": "urltest@example.com",
            "password": "TestPassword123!"
        }
    )

    login = client.post(
        "/auth/login",
        data={
            "username": "urltest@example.com",
            "password": "TestPassword123!"
        }
    )

    token = login.json()["access_token"]

    headers = {
        "Authorization": f"Bearer {token}"
    }

    creation = client.post(
        "/urls/",
        json={
            "original_url": "https://example.com"
        },
        headers=headers
    )

    assert creation.status_code == 200

    short_code = creation.json()["short_code"]

    redirect = client.get(
        f"/urls/{short_code}",
        follow_redirects=False
    )

    assert redirect.status_code == 302
    assert redirect.headers["location"] == "https://example.com/"
