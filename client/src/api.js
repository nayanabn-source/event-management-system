function getApiUrl() {
  const configuredUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  if (typeof window === "undefined") {
    return configuredUrl;
  }

  const pageHost = window.location.hostname;
  if (pageHost && pageHost !== "localhost" && pageHost !== "127.0.0.1") {
    return configuredUrl
      .replace("localhost", pageHost)
      .replace("127.0.0.1", pageHost);
  }

  return configuredUrl;
}

const API_URL = getApiUrl();

export function getCurrentApiUrl() {
  return API_URL;
}

export function getSession() {
  const raw = localStorage.getItem("event_session");
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("event_session");
    return null;
  }
}

export function setSession(session) {
  localStorage.setItem("event_session", JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem("event_session");
}

export async function api(path, options = {}) {
  const session = getSession();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers
    });
  } catch {
    throw new Error(`Cannot reach API at ${API_URL}. Make sure the backend is running with npm run dev.`);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`API returned an unreadable response from ${API_URL}${path}`);
  }

  if (!response.ok) {
    throw new Error(data?.message || "Request failed");
  }

  return data;
}
