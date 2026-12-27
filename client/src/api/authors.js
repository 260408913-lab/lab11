import { apiRequest } from "./request.js";

export const fetchAuthors = (signal) => apiRequest("/api/authors", { signal }).then((r) => r.data);
export const createAuthor = (body) => apiRequest("/api/authors", { method: "POST", body }).then((r) => r.data);
export const deleteAuthor = (id) => apiRequest(`/api/authors/${id}`, { method: "DELETE" }).then(() => null);