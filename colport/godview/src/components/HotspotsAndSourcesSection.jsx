export default function HotspotsAndSourcesSection({ actionHotspots, eventSourceBreakdown }) {
  return (
    <section className="grid-2">
      <div className="card">
        <div className="card-head">
          <h2>Action hotspots</h2>
          <span>Most frequent workflows</span>
        </div>
        <div className="bar-list">
          {actionHotspots.length === 0 ? (
            <div className="feed-placeholder">No workflow actions captured.</div>
          ) : (
            actionHotspots.map((item) => (
              <div key={item.key} className="bar-row">
                <div>
                  <p>{item.label}</p>
                  <span>{item.module}</span>
                </div>
                <div className="bar product-godview">
                  <span style={{ width: `${item.share}%` }} />
                </div>
                <strong className="bar-value">{item.count}</strong>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Traffic sources</h2>
          <span>Which clients generate telemetry</span>
        </div>
        <div className="bar-list">
          {eventSourceBreakdown.length === 0 ? (
            <div className="feed-placeholder">No source data available.</div>
          ) : (
            eventSourceBreakdown.map((item) => (
              <div key={item.key} className="bar-row">
                <div>
                  <p>{item.label}</p>
                  <span>{item.count} events</span>
                </div>
                <div className="bar product-howfar">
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
