export default function WatchlistAndStatusSection({ developerWatchlist, eventStatusBreakdown }) {
  return (
    <section className="grid-2">
      <div className="card">
        <div className="card-head">
          <h2>Developer watchlist</h2>
          <span>Immediate health checks</span>
        </div>
        <div className="watchlist-grid">
          {developerWatchlist.map((item) => (
            <article key={item.label} className="watchlist-item">
              <p>{item.label}</p>
              <h3>{item.value}</h3>
              <span>{item.note}</span>
            </article>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Event status pressure</h2>
          <span>What outcomes the system is producing</span>
        </div>
        <div className="bar-list">
          {eventStatusBreakdown.length === 0 ? (
            <div className="feed-placeholder">No status telemetry in this window.</div>
          ) : (
            eventStatusBreakdown.map((item) => (
              <div key={item.key} className="bar-row">
                <div>
                  <p>{item.label}</p>
                  <span>{item.count} events</span>
                </div>
                <div className="bar product-core">
                  <span style={{ width: `${item.share}%` }} />
                </div>
                <strong className="bar-value">{item.share}%</strong>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
