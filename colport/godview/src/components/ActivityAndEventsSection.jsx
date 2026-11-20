import { statusOptions } from '../lib/constants';
import { toTitle } from '../lib/format';

export default function ActivityAndEventsSection({
  activity,
  eventFilters,
  onEventFilterChange,
  eventModuleOptions,
  eventUserTypeOptions,
  eventsState,
  onEventClick
}) {
  return (
    <section className="grid-2">
      <div className="card">
        <div className="card-head">
          <h2>Weekly activity</h2>
          <span>Average sessions</span>
        </div>
        <div className="sparkline">
          {activity.map((day) => (
            <div key={day.label} className="spark-bar">
              <span style={{ height: `${day.value}%` }} />
              <label>{day.label}</label>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Events intelligence</h2>
          <span>Filtered operations feed</span>
        </div>
        <div className="event-filter-row">
          <label>
            Module
            <select value={eventFilters.module} onChange={(event) => onEventFilterChange('module', event.target.value)}>
              {eventModuleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select value={eventFilters.status} onChange={(event) => onEventFilterChange('status', event.target.value)}>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            User type
            <select value={eventFilters.userType} onChange={(event) => onEventFilterChange('userType', event.target.value)}>
              {eventUserTypeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="feed">
          {eventsState.loading ? (
            <div className="feed-placeholder">Loading events...</div>
          ) : eventsState.items.length === 0 ? (
            <div className="feed-placeholder">No notable events in this window.</div>
          ) : (
            eventsState.items.slice(0, 15).map((event) => (
              <div
                key={event.id}
                className="feed-item"
                role="button"
                tabIndex={0}
                onClick={() => onEventClick(event)}
              >
                <div className="feed-item-main">
                  <div>
                    <h4>{toTitle(event.action || event.title)}</h4>
                    <p>{event.detail || event.entity || 'No details'}</p>
                    <div className="feed-tags">
                      {event.module && <span className="tag">{toTitle(event.module)}</span>}
                      {event.entity && <span className="tag neutral">{toTitle(event.entity)}</span>}
                      {event.userType && <span className="tag subtle">{toTitle(event.userType)}</span>}
                      {event.userRole && <span className="tag subtle">{toTitle(event.userRole)}</span>}
                      {event.status && (
                        <span className={`tag status ${event.status.toLowerCase()}`}>{event.status}</span>
                      )}
                    </div>
                  </div>
                  <span>{event.time}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
