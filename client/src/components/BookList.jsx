export default function BookList({ books, busy, onEdit, onToggleRead, onRate, onDelete }) {
  if (books.length === 0) return <p>No books found.</p>;
  return (
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "10px" }}>
      {books.map((book) => (
        <li key={book.id} style={{ border: "1px solid #cbd5e1", padding: "12px", display: "flex", justifyContent: "space-between", gap: "12px" }}>
          <div>
            <strong>{book.title}</strong> by {book.author?.name || "Unknown"} ({book.year}) — {book.genre}
            <div>Read: {book.read ? "Yes" : "No"} | Rating: {book.rating ?? "None"}</div>
            <div>Tags: {(book.tags || []).join(", ") || "None"}</div>
          </div>
          <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" disabled={busy} onClick={() => onToggleRead(book)}>Toggle Read</button>
            <select
              value={book.rating ?? ""}
              disabled={busy || !book.read}
              onChange={(e) => onRate(book.id, e.target.value === "" ? null : Number(e.target.value))}
            >
              <option value="">Rate...</option>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <button type="button" disabled={busy} onClick={() => onEdit(book)}>Edit</button>
            <button type="button" disabled={busy} onClick={() => onDelete(book.id)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}