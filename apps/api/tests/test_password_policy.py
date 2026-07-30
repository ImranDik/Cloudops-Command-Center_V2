from app.services.password_policy import (
    MAX_PASSWORD_LENGTH,
    MIN_PASSWORD_LENGTH,
    normalize_password,
    validate_password,
)


def test_rejects_short_password():
    password, error = validate_password("too short", "user", "user@example.com")

    assert password is None
    assert str(MIN_PASSWORD_LENGTH) in error


def test_rejects_common_long_password():
    password, error = validate_password(
        "passwordpassword",
        "user",
        "user@example.com",
    )

    assert password is None
    assert "too common" in error


def test_rejects_context_specific_password():
    password, error = validate_password(
        "longusername2026",
        "longusername",
        "longusername@example.com",
    )

    assert password is None
    assert "account" in error


def test_accepts_long_passphrase_with_spaces_and_unicode():
    proposed = "Blue gum trees shade my café at noon"
    password, error = validate_password(
        proposed,
        "user",
        "user@example.com",
    )

    assert error is None
    assert password == normalize_password(proposed)


def test_rejects_password_over_maximum():
    password, error = validate_password(
        "x" * (MAX_PASSWORD_LENGTH + 1),
        "user",
        "user@example.com",
    )

    assert password is None
    assert str(MAX_PASSWORD_LENGTH) in error
