export default function TopBar({
  currentCollegeName,
  collegeOptions,
  filters,
  rangeOptions,
  onFilterChange,
  loadingOverview,
  onRefresh,
  isExporting,
  onExport,
  onLogout
}) {
  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">GV</span>
          <div>
            <h1>Godview Intelligence</h1>
            <p>System decision cockpit for {currentCollegeName}</p>
          </div>
        </div>
        <div className="topbar-actions">
          <div className="filters-row">
            <div className="filter">
              <label>College</label>
              <select value={filters.collegeId} onChange={(event) => onFilterChange('collegeId', event.target.value)}>
                {collegeOptions.map((college) => (
                  <option key={college.id} value={college.id}>
                    {college.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter">
              <label>Range</label>
              <select value={filters.range} onChange={(event) => onFilterChange('range', event.target.value)}>
                {rangeOptions.map((range) => (
                  <option key={range}>{range}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="action-buttons">
            <button className="ghost primary" onClick={onRefresh} disabled={loadingOverview}>
              {loadingOverview ? 'Refreshing...' : 'Refresh data'}
            </button>
            <button className="ghost primary" onClick={onExport} disabled={isExporting}>
              {isExporting ? 'Exporting...' : 'Export data'}
            </button>
            <button className="ghost" onClick={onLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="college-chips">
        {collegeOptions.slice(0, 6).map((college) => (
          <button
            key={college.id}
            type="button"
            className={`chip ${college.id === filters.collegeId ? 'active' : ''}`}
            onClick={() => onFilterChange('collegeId', college.id)}
          >
            {college.name}
          </button>
        ))}
      </div>
    </>
  );
}
