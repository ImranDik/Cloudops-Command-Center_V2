export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

const commonPasswords = new Set([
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
]);

export const passwordPolicySummary =
  "Use 15–128 characters. Long passphrases and spaces are allowed. Common or account-related passwords are blocked.";

export function validatePassword(
  password: string,
  username = "",
  email = ""
) {
  const normalized = password.normalize("NFC");

  if (Array.from(normalized).length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters. A memorable passphrase is recommended.`;
  }

  if (Array.from(normalized).length > PASSWORD_MAX_LENGTH) {
    return `Password must be no more than ${PASSWORD_MAX_LENGTH} characters.`;
  }

  const candidate = normalized.toLocaleLowerCase();
  const blocked = new Set(commonPasswords);
  const contextValues = [
    username.normalize("NFC").toLocaleLowerCase(),
    email.split("@", 1)[0].normalize("NFC").toLocaleLowerCase(),
  ];

  contextValues.forEach((value) => {
    if (!value) return;

    blocked.add(value);
    blocked.add(`${value}123`);
    blocked.add(`${value}1234`);
    blocked.add(`${value}2026`);
    blocked.add(`${value}password`);
  });

  if (blocked.has(candidate)) {
    return "This password is too common or too closely related to the account. Choose a different passphrase.";
  }

  return null;
}
