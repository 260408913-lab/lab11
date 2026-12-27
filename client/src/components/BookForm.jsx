import { useEffect, useState } from "react";

const GENRES = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];
const EMPTY = { title: "", author: "", year: "2020", genre: "fiction", read: false, rating: "", tags: "" };

export default function BookForm({ authors, editingBook, busy, onSubmit, onCancel }) {
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    if (editingBook) {
      setForm({
        title: editingBook.title,
        author: editingBook.author?.id || "",
        year: String(editingBook.year),
        genre: editingBook.genre,
        read: Boolean(editingBook.read),
        rating: editingBook.rating == null ? "" : String(editingBook.rating),
        tags: (editingBook.tags || []).join(", "),
      });
    } else {
      setForm((prev) => ({ ...EMPTY, author: authors[0]?.id || prev.author }));
    }
  }, [editingBook, authors]);

  function handleSubmit(e) {
    e.preventDefault();
    const tags = form.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    onSubmit(
      {
        title: form.title,
        author: form.author,
        year: Number(form.year),
        genre: form.genre,
        read: form.read,
        rating: form.read && form.rating !== "" ? Number(form.rating) : null,
        tags,
      },
      editingBook ? editingBook.id : null
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexWrap: "wrap", gap: "8px", border: "1px solid #cbd5e1", padding: "12px", marginBottom: "16px" }}>
      <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Title" required />
      <select value={form.author} onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))} required>
        <option value="">Select author</option>
        {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <input type="number" value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} placeholder="Year" required />
      <select value={form.genre} onChange={(e) => setForm((p) => ({ ...p, genre: e.target.value }))}>
        {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
      </select>
      <input value={form.tags} onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))} placeholder="tags (comma-separated)" />
      <label>
        <input
          type="checkbox"
          checked={form.read}
          onChange={(e) => setForm((p) => ({ ...p, read: e.target.checked, rating: e.target.checked ? p.rating : "" }))}
        />{" "}
        Read
      </label>
      <select value={form.rating} disabled={!form.read} onChange={(e) => setForm((p) => ({ ...p, rating: e.target.value }))}>
        <option value="">No rating</option>
        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <button type="submit" disabled={busy}>{busy ? "Saving..." : editingBook ? "Update (PUT)" : "Add Book"}</button>
      {editingBook && <button type="button" disabled={busy} onClick={onCancel}>Cancel</button>}
    </form>
  );
}