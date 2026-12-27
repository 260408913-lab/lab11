const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  const init = { method, signal, headers };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${path}`, init);
  if (response.status === 204) return { data: null, headers: response.headers };

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const err = new Error(payload?.error || `Request failed (${response.status})`);
    err.details = Array.isArray(payload?.details) ? payload.details : [];
    throw err;
  }

  return { data: payload, headers: response.headers };
}