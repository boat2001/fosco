import { percent, toTitle } from '../lib/format';

export default function ModuleAndTrendSection({
  moduleSummaries,
  totalTrackedEvents,
  feesTrend,
  categoryAnalysis
}) {
  return (
    <section className="grid-2">
      <div className="card">
        <div className="card-head">
          <h2>Module performance matrix</h2>
          <span>Most and least used capabilities</span>
        </div>
        <div className="module-matrix">
          {moduleSummaries.slice(0, 10).map((module) => {
            const moduleShare = percent(module.count, totalTrackedEvents || 1);
            return (
              <div key={module.key} className="module-row">
                <div>
                  <strong>{module.label}</strong>
                  <span>
                    {toTitle(module.product)} - {module.count} events
                  </span>
                </div>
                <div className={`bar product-${module.product || 'core'}`}>
                  <span style={{ width: `${moduleShare}%` }} />
                </div>
                <b>{moduleShare}%</b>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Trend signals</h2>
          <span>Fees and categories</span>
        </div>
        <div className="trend-mini">
          {feesTrend.length === 0 ? (
            <div className="feed-placeholder">No fee trend data.</div>
          ) : (
            feesTrend.map((point) => (
              <div key={point.label} className="trend-mini-item">
                <span
                  style={{
                    height: `${Math.max(10, percent(point.value, Math.max(...feesTrend.map((item) => item.value || 0), 1)))}%`
                  }}
                />
                <label>{point.label}</label>
              </div>
            ))
          )}
        </div>
        <div className="category-list">
          {categoryAnalysis.slice(0, 4).map((entry) => (
            <div key={entry.name} className="category-item">
              <span>{entry.name}</span>
              <strong>{entry.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
