import { trackedModules } from '../lib/constants';

export default function KpiSection({
  kpis,
  adoptionScore,
  activeModuleCount,
  totalTrackedEvents,
  mostUsedModule,
  leastUsedModule
}) {
  return (
    <section className="kpi-grid">
      {kpis.map((kpi) => (
        <div key={kpi.label} className="kpi-card">
          <div>
            <p>{kpi.label}</p>
            <h3>{kpi.value}</h3>
          </div>
          <span className="trend">{kpi.trend}</span>
        </div>
      ))}
      <div className="kpi-card kpi-card-strong">
        <div>
          <p>Adoption score</p>
          <h3>{adoptionScore}/100</h3>
        </div>
        <span className="trend">
          {activeModuleCount}/{trackedModules.length} active modules
        </span>
      </div>
      <div className="kpi-card">
        <div>
          <p>Tracked interactions</p>
          <h3>{totalTrackedEvents.toLocaleString()}</h3>
        </div>
        <span className="trend">Telemetry view</span>
      </div>
      <div className="kpi-card">
        <div>
          <p>Most used module</p>
          <h3>{mostUsedModule?.label || 'N/A'}</h3>
        </div>
        <span className="trend">{mostUsedModule ? `${mostUsedModule.count} events` : 'No events'}</span>
      </div>
      <div className="kpi-card">
        <div>
          <p>Least used module</p>
          <h3>{leastUsedModule?.label || 'N/A'}</h3>
        </div>
        <span className="trend">{leastUsedModule ? `${leastUsedModule.count} events` : 'No events'}</span>
      </div>
    </section>
  );
}
