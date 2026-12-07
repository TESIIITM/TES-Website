/** Shown the moment a dashboard link is clicked, while the next page renders on the server. */
export default function Loading() {
  return (
    <div className="admin-loading" role="status">
      <span className="sr-only">Loading…</span>
      <span className="admin-loading-title" aria-hidden="true" />
      <span className="admin-loading-card" aria-hidden="true" />
      <span className="admin-loading-card" aria-hidden="true" />
    </div>
  );
}
