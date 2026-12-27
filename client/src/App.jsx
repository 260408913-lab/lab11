import { useCallback, useEffect, useState } from "react";
import { createAuthor, deleteAuthor, fetchAuthors } from "./api/authors.js";
import { createBook, deleteBook, fetchBooks, fetchStats, patchBook, replaceBook } from "./api/books.js";
import BookForm from "./components/BookForm.jsx";
import BookList from "./components/BookList.jsx";
import ControlsBar from "./components/ControlsBar.jsx";
import StatsPanel from "./components/StatsPanel.jsx";

const PAGE_SIZE = 5;

export default function App() {
  const [filters, setFilters] = useState({ q: "", tag: "", author: "all", genre: "all", read: "all", sort: "createdAt", order: "asc", page: 1 });
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0);
  const [authors, setAuthors] = useState([]);
  const [stats, setStats] = useState(null);
  const [newAuthorName, setNewAuthorName] = useState("");
  const [newAuthorBorn, setNewAuthorBorn] = useState("");
  const [editingBook, setEditingBook] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [details, setDetails] = useState([]);
  const [tick, setTick] = useState(0);

  const refreshAuthorsAndStats = useCallback(async () => {
    const [nextAuthors, nextStats] = await Promise.all([fetchAuthors(), fetchStats()]);
    setAuthors(nextAuthors);
    setStats(nextStats);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [listRes, authorsRes, statsRes] = await Promise.all([
          fetchBooks({ ...filters, limit: PAGE_SIZE }, controller.signal),
          fetchAuthors(controller.signal),
          fetchStats(controller.signal),
        ]);
        if (!active) return;
        setBooks(listRes.items);
        setTotal(listRes.total);
        setAuthors(authorsRes);
        setStats(statsRes);
      } catch (err) {
        if (!active || err.name === "AbortError") return;
        setError(err.message);
        setDetails(err.details || []);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; controller.abort(); };
  }, [filters, tick]);

  function applyErr(err) {
    setError(err.message);
    setDetails(err.details || []);
  }

  async function handleBookSubmit(payload, editingId) {
    setBusy(true); setError(""); setDetails([]);
    try {
      if (editingId) {
        await replaceBook(editingId, payload);
        setEditingBook(null);
      } else {
        await createBook(payload);
      }
      setTick((t) => t + 1);
      await refreshAuthorsAndStats();
    } catch (err) { applyErr(err); } finally { setBusy(false); }
  }

  async function handleToggleRead(book) {
    setBusy(true); setError(""); setDetails([]);
    try {
      await patchBook(book.id, book.read ? { read: false, rating: null } : { read: true });
      setTick((t) => t + 1);
      await refreshAuthorsAndStats();
    } catch (err) { applyErr(err); } finally { setBusy(false); }
  }

  async function handleRate(id, rating) {
    setBusy(true); setError(""); setDetails([]);
    try {
      await patchBook(id, { rating });
      setTick((t) => t + 1);
      await refreshAuthorsAndStats();
    } catch (err) { applyErr(err); } finally { setBusy(false); }
  }

  async function handleDeleteBook(id) {
    setBusy(true); setError(""); setDetails([]);
    try {
      await deleteBook(id);
      if (editingBook?.id === id) setEditingBook(null);
      const nextTotal = Math.max(0, total - 1);
      const maxPage = Math.max(1, Math.ceil(nextTotal / PAGE_SIZE));
      if (filters.page > maxPage) {
        setFilters((p) => ({ ...p, page: maxPage }));
      } else {
        setTick((t) => t + 1);
      }
      await refreshAuthorsAndStats();
    } catch (err) { applyErr(err); } finally { setBusy(false); }
  }

  async function handleAddAuthor(e) {
    e.preventDefault();
    setBusy(true); setError(""); setDetails([]);
    try {
      const body = { name: newAuthorName };
      if (newAuthorBorn.trim() !== "") body.born = Number(newAuthorBorn);
      await createAuthor(body);
      setNewAuthorName(""); setNewAuthorBorn("");
      await refreshAuthorsAndStats();
    } catch (err) { applyErr(err); } finally { setBusy(false); }
  }

  async function handleDeleteAuthor(id) {
    setBusy(true); setError(""); setDetails([]);
    try {
      await deleteAuthor(id);
      await refreshAuthorsAndStats();
    } catch (err) { applyErr(err); } finally { setBusy(false); }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main style={{ maxWidth: "960px", margin: "24px auto", fontFamily: "sans-serif" }}>
      <h1>Reading List (MongoDB)</h1>
      <StatsPanel stats={stats} />

      <section style={{ border: "1px solid #cbd5e1", padding: "12px", marginBottom: "16px" }}>
        <h2>Authors</h2>
        <form onSubmit={handleAddAuthor} style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
          <input value={newAuthorName} onChange={(e) => setNewAuthorName(e.target.value)} placeholder="Author name" required />
          <input type="number" value={newAuthorBorn} onChange={(e) => setNewAuthorBorn(e.target.value)} placeholder="Born (optional)" />
          <button type="submit" disabled={busy}>Add Author</button>
        </form>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {authors.map((a) => (
            <span key={a.id} style={{ border: "1px solid #94a3b8", padding: "4px 8px" }}>
              {a.name}{" "}
              <button type="button" disabled={busy} onClick={() => handleDeleteAuthor(a.id)}>x</button>
            </span>
          ))}
        </div>
      </section>

      <BookForm authors={authors} editingBook={editingBook} busy={busy} onSubmit={handleBookSubmit} onCancel={() => setEditingBook(null)} />
      <ControlsBar filters={filters} authors={authors} onChange={(patch) => setFilters((p) => ({ ...p, ...patch }))} />

      {error && (
        <div style={{ color: "#b91c1c", marginBottom: "12px" }}>
          <strong>Error: {error}</strong>
          {details.length > 0 && (
            <ul>{details.map((d, i) => <li key={i}>{d}</li>)}</ul>
          )}
        </div>
      )}

      {loading ? <p>Loading books...</p> : (
        <BookList books={books} busy={busy} onEdit={setEditingBook} onToggleRead={handleToggleRead} onRate={handleRate} onDelete={handleDeleteBook} />
      )}

      <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "16px" }}>
        <button type="button" disabled={busy || filters.page <= 1} onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}>Previous</button>
        <span>Page {filters.page} of {totalPages} (Total: {total})</span>
        <button type="button" disabled={busy || filters.page >= totalPages} onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
      </div>
    </main>
  );
}