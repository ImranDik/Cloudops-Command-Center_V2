import unicodedata


MIN_PASSWORD_LENGTH = 15
MAX_PASSWORD_LENGTH = 128

# NIST SP 800-63B requires checking the entire proposed password against a
# blocklist. Short common passwords are already rejected by the length rule;
# these entries cover common longer patterns and CloudOps-specific guesses.
COMMON_PASSWORDS = frozenset({
    "123456789012345",
    "adminadminadminadmin",
    "changemechangeme",
    "cloudops command center",
    "cloudops-command-center",
    "cloudopscommandcenter",
    "cloudopscommandcenter2026",
    "cloudopslauncher2026",
    "correcthorsebatterystaple",
    "iloveyouiloveyou",
    "letmeinletmeinletmein",
    "password1234567",
    "passwordpassword",
    "qwertyuiopasdfgh",
    "thisisapassword",
    "welcome123456789",
})


def normalize_password(password):
    if not isinstance(password, str):
        return ""

    return unicodedata.normalize("NFC", password)


def validate_password(password, username="", email=""):
    normalized = normalize_password(password)
    length = len(normalized)

    if length < MIN_PASSWORD_LENGTH:
        return None, (
            f"Password must be at least {MIN_PASSWORD_LENGTH} characters. "
            "A memorable passphrase is recommended."
        )

    if length > MAX_PASSWORD_LENGTH:
        return None, (
            f"Password must be no more than {MAX_PASSWORD_LENGTH} characters."
        )

    candidate = normalized.casefold()
    blocked = set(COMMON_PASSWORDS)

    username_value = unicodedata.normalize("NFC", username or "").casefold()
    email_name = unicodedata.normalize(
        "NFC",
        (email or "").split("@", 1)[0],
    ).casefold()

    for context_value in (username_value, email_name):
        if not context_value:
            continue

        blocked.update({
            context_value,
            f"{context_value}123",
            f"{context_value}1234",
            f"{context_value}2026",
            f"{context_value}password",
        })

    if candidate in blocked:
        return None, (
            "This password is too common or too closely related to the "
            "account. Choose a different passphrase."
        )

    return normalized, None
