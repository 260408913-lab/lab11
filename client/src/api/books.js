import { apiRequest } from "./request.js";

export async function fetchBooks(params, signal) {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== "" && v !== "all" && v !== null && v !== undefined) search.set(k, String(v));
  }
  const qs = search.toString();
  const { data, headers } = await apiRequest(`/api/books${qs ? `?${qs}` : ""}`, { signal });
  return { items: data, total: Number(headers.get("X-Total-Count") || data.length) };
}

export const fetchStats = (signal) => apiRequest("/api/stats", { signal }).then((r) => r.data);
export const createBook = (body) => apiRequest("/api/books", { method: "POST", body }).then((r) => r.data);
export const replaceBook = (id, body) => apiRequest(`/api/books/${id}`, { method: "PUT", body }).then((r) => r.data);
export const patchBook = (id, body) => apiRequest(`/api/books/${id}`, { method: "PATCH", body }).then((r) => r.data);
export const deleteBook = (id) => apiRequest(`/api/books/${id}`, { method: "DELETE" }).then(() => null);