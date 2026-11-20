export default function UserKpiSection({ userKpis }) {
  return (
    <section className="card user-kpi-card">
      <div className="card-head">
        <h2>User KPIs</h2>
        <span>Daily, weekly and monthly active usage</span>
      </div>
      <div className="user-kpi-grid">
        {userKpis.map((item) => (
          <article key={item.id} className="user-kpi-tile">
            <p className="user-kpi-label">{item.label}</p>
            <h3>{item.users}</h3>
            <span className="user-kpi-meta">{item.sessions} tracked sessions</span>
            <div className="user-kpi-progress">
              <span style={{ width: `${item.engagement}%` }} />
            </div>
            <small>{item.engagement}% user/session density</small>
          </article>
        ))}
      </div>
    </section>
  );
}
