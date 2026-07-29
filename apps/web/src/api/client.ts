import { clearStoredSession } from "../services/portableSession";

const DEFAULT_API_BASE_URL = "/api";
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/$/, "");
const API_UNREACHABLE_MESSAGE =
  "Unable to reach the CloudOps API. Check the backend deployment and try again.";

function buildApiUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${API_BASE_URL}${normalizedPath}`;
}

function getHeaders(headers?: HeadersInit) {
  const mergedHeaders = new Headers(headers);
  const token = localStorage.getItem("access_token");

  if (!mergedHeaders.has("Content-Type")) {
    mergedHeaders.set("Content-Type", "application/json");
  }

  if (token && !mergedHeaders.has("Authorization")) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  }

  return mergedHeaders;
}

async function parseResponseBody(response: Response) {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function getErrorMessage(
  path: string,
  response: Response,
  body: unknown,
  method = "GET"
) {
  if (response.status === 502 || response.status === 504) {
    return API_UNREACHABLE_MESSAGE;
  }

  if (
    body &&
    typeof body === "object" &&
    "error" in body &&
    typeof body.error === "string"
  ) {
    return body.error;
  }

  return `${method} ${path} failed (${response.status} ${response.statusText})`;
}

function recoverFromExpiredSession(path: string, status: number) {
  if (status !== 401 || path === "/login") {
    return;
  }

  clearStoredSession();
  if (window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = options.method || "GET";

  try {
    const response = await fetch(buildApiUrl(path), {
      ...options,
      headers: getHeaders(options.headers),
    });
    const body = await parseResponseBody(response);

    if (!response.ok) {
      recoverFromExpiredSession(path, response.status);
      throw new Error(getErrorMessage(path, response, body, method));
    }

    return body as T;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(API_UNREACHABLE_MESSAGE);
    }

    throw error;
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path);
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function apiDelete(path: string): Promise<void> {
  await apiRequest(path, {
    method: "DELETE",
  });
}
