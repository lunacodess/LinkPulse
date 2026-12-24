import pytest
from pydantic import ValidationError

from app.services.code_generator import generate_short_code
from app.services.auth_service import hash_password, verify_password
from app.services.qr_service import generate_qr_code
from app.schemas.url import URLCreate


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