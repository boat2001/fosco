import { PiSparkle } from "react-icons/pi";
import "./EmptyState.css";

export default function EmptyState({
  icon = <PiSparkle />,
  title = "Nothing here yet",
  message,
  action
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3 className="empty-state-title">{title}</h3>
      {message && <p className="empty-state-message">{message}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
