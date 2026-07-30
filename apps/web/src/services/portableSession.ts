const PORTABLE_SESSION_VERSION = "2026.07.28.3";
const SESSION_VERSION_KEY = "cloudops_portable_session";

export function clearStoredSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("current_user");
  localStorage.removeItem(SESSION_VERSION_KEY);
}

export function markStoredSessionCurrent() {
  localStorage.setItem(SESSION_VERSION_KEY, PORTABLE_SESSION_VERSION);
}

function isUnexpiredJwt(token: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return false;
    }

    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };

    return (
      typeof payload.exp === "number" &&
      payload.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export function prepareStoredSession() {
  const token = localStorage.getItem("access_token");
  const user = localStorage.getItem("current_user");
  const version = localStorage.getItem(SESSION_VERSION_KEY);

  if (!token || !user || version !== PORTABLE_SESSION_VERSION) {
    clearStoredSession();
    return;
  }

  try {
    const parsedUser = JSON.parse(user) as unknown;
    if (
      !parsedUser ||
      typeof parsedUser !== "object" ||
      !isUnexpiredJwt(token)
    ) {
      clearStoredSession();
    }
  } catch {
    clearStoredSession();
  }
}
