import { toTitle } from '../lib/format';

export default function RoleAndFailureSection({ roleActivity, failureRadar }) {
  return (
    <section className="grid-2">
      <div className="card">
        <div className="card-head">
          <h2>Role activity</h2>
          <span>Who is driving usage</span>
        </div>
        <div className="bar-list">
          {roleActivity.length === 0 ? (
            <div className="feed-placeholder">No role activity available.</div>
          ) : (
            roleActivity.map((item) => (
              <div key={item.key} className="bar-row">
                <div>
                  <p>{item.label}</p>
                  <span>{item.count} events</span>
                </div>
                <div className="bar product-adboard">
                  <span style={{ width: `${item.share}%` }} />
                </div>
                <strong className="bar-value">{item.share}%</strong>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Failure radar</h2>
          <span>Recent faults and blocked operations</span>
        </div>
        <div className="failure-list">
          {failureRadar.length === 0 ? (
            <div className="feed-placeholder">No recent failures or blocked actions.</div>
          ) : (
            failureRadar.map((event) => (
              <div key={event.id} className="failure-item">
                <div>
                  <strong>{toTitle(event.action || event.title)}</strong>
                  <p>{event.detail || event.module || 'No detail'}</p>
                </div>
                <span>{event.time}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
