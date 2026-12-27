const GENRES = ["all", "fiction", "non-fiction", "science", "history", "fantasy", "other"];

export default function ControlsBar({ filters, authors, onChange }) {
  return (
    <section style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "16px" }}>
      <input
        type="search"
        value={filters.q}
        onChange={(e) => onChange({ q: e.target.value, page: 1 })}
        placeholder="Search title..."
      />
      <input
        type="search"
        value={filters.tag}
        onChange={(e) => onChange({ tag: e.target.value, page: 1 })}
        placeholder="Filter tag..."
      />
      <select value={filters.author} onChange={(e) => onChange({ author: e.target.value, page: 1 })}>
        <option value="all">All authors</option>
        {authors.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </select>
      <select value={filters.genre} onChange={(e) => onChange({ genre: e.target.value, page: 1 })}>
        {GENRES.map((g) => (
          <option key={g} value={g}>{g === "all" ? "All genres" : g}</option>
        ))}
      </select>
      <select value={filters.read} onChange={(e) => onChange({ read: e.target.value, page: 1 })}>
        <option value="all">All read states</option>
        <option value="true">Read</option>
        <option value="false">Unread</option>
      </select>
      <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value, page: 1 })}>
        <option value="createdAt">Sort: Created</option>
        <option value="title">Sort: Title</option>
        <option value="year">Sort: Year</option>
        <option value="rating">Sort: Rating</option>
      </select>
      <select value={filters.order} onChange={(e) => onChange({ order: e.target.value, page: 1 })}>
        <option value="asc">Asc</option>
        <option value="desc">Desc</option>
      </select>
    </section>
  );
}