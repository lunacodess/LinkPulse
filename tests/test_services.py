import pytest
from pydantic import ValidationError

from app.services.code_generator import generate_short_code
from app.services.auth_service import hash_password, verify_password
from app.services.qr_service import generate_qr_code
from app.schemas.url import URLCreate
from unittest.mock import patch
from main import app


def test_short_code_has_seven_characters():
    code = generate_short_code()
    assert len(code) == 7
    assert code.isalnum()


def test_password_hash_is_not_plain_text():
    password = "TestPassword123!"
    hashed = hash_password(password)
    assert hashed != password


def test_password_verification_accepts_correct_password():
    password = "TestPassword123!"
    hashed = hash_password(password)
    assert verify_password(password, hashed) is True


def test_url_schema_accepts_valid_https_url():
    url = URLCreate(original_url="https://example.com")
    assert str(url.original_url).startswith("https://")


def test_qr_code_generates_png():
    qr_image = generate_qr_code("https://example.com")
    assert qr_image.startswith(b"\x89PNG\r\n\x1a\n")


@pytest.mark.parametrize("url", [
    "http://localhost",
    "http://127.0.0.1",
    "http://192.168.1.10",
    "http://10.0.0.1",
    "http://example.local",
    "http://user:password@example.com",
])
def test_url_schema_rejects_unsafe_destinations(url):
    with pytest.raises(ValidationError):
        URLCreate(original_url=url)


def test_url_schema_rejects_backend_destination():
    from app.core.config import BACKEND_URL

    with pytest.raises(ValidationError):
        URLCreate(original_url=BACKEND_URL)


def test_url_schema_accepts_public_https_destination():
    url = URLCreate(original_url="https://example.com/page")
    assert str(url.original_url).startswith("https://")

def test_create_url_retries_when_generated_code_exists(client):
    from app.database.dependencies import get_db
    from app.models.url import URL
    from app.models.user import User
    from app.schemas.url import URLCreate
    from app.services.url_service import create_url

    # Register a user in the test database.
    client.post(
        "/auth/register",
        json={
            "email": "collision@example.com",
            "password": "TestPassword123!"
        }
    )

    # Get the test database session.
    db_dependency = app.dependency_overrides[get_db]()
    db = next(db_dependency)

    try:
        user = db.query(User).filter(
            User.email == "collision@example.com"
        ).first()

        # Reserve the first generated code.
        existing_url = URL(
            original_url="https://example.com",
            short_code="abc1234",
            user_id=user.id
        )
        db.add(existing_url)
        db.commit()

        # First generation collides; second one is available.
        with patch(
            "app.services.url_service.generate_short_code",
            side_effect=["abc1234", "xyz5678"]
        ):
            result = create_url(
                db,
                URLCreate(original_url="https://openai.com"),
                user
            )

        assert result.short_code == "xyz5678"

    finally:
        db.close()
        db_dependency.close()