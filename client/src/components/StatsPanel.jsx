export default function StatsPanel({ stats }) {
  if (!stats) return null;
  return (
    <section style={{ border: "1px solid #cbd5e1", padding: "12px", marginBottom: "16px" }}>
      <h2>Stats</h2>
      <p>
        Total: {stats.total} | Read: {stats.read} | Unread: {stats.unread} | Avg Rating:{" "}
        {stats.averageRating ?? "N/A"}
      </p>
      <p>
        Genres: {Object.entries(stats.byGenre || {}).map(([k, v]) => `${k}: ${v}`).join(", ") || "None"}
      </p>
    </section>
  );
}