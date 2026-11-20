export default function EventDetailModal({ event, onClose, onNavigate }) {
  if (!event) return null;
  return (
    <div className="event-modal-overlay" onClick={onClose}>
      <div className="event-modal" onClick={(evt) => evt.stopPropagation()}>
        <div className="event-modal-head">
          <h3>{event.title}</h3>
          <button type="button" className="modal-close" onClick={onClose}>
            x
          </button>
        </div>
        <p className="event-modal-detail">{event.detail}</p>
        <div className="event-modal-meta">
          <span>{event.time}</span>
          <span>{event.module || event.entity || event.id}</span>
        </div>
        <div className="event-modal-tags">
          {event.source && <span className="tag neutral">{event.source}</span>}
          {event.entity && <span className="tag neutral">{event.entity}</span>}
          {event.userType && <span className="tag subtle">{event.userType}</span>}
          {event.userRole && <span className="tag subtle">{event.userRole}</span>}
          {event.status && <span className={`tag status ${event.status.toLowerCase()}`}>{event.status}</span>}
        </div>
        <div className="event-modal-actions">
          <button type="button" className="ghost primary" onClick={onNavigate}>
            Open related module
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
