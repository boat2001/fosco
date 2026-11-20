import { PiChats } from "react-icons/pi";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";

const formatTime = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  if (diff < 86400000) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  if (diff < 604800000) {
    return date.toLocaleDateString([], { weekday: "short" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

export default function ChatList({
  entries,
  activeChatId,
  onSelectEntry,
  isLoading,
  emptyTitle = "No conversations",
  emptyMessage = "Try another search or filter."
}) {
  if (isLoading) {
    return (
      <div className="entries-list">
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="entry-item">
            <Skeleton variant="circle" style={{ width: 42, height: 42 }} />
            <div style={{ flex: 1 }}>
              <Skeleton style={{ width: "64%", height: 12 }} />
              <Skeleton style={{ width: "82%", height: 10, marginTop: 6 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!entries.length) {
    return (
      <div className="entries-list">
        <EmptyState icon={<PiChats />} title={emptyTitle} message={emptyMessage} />
      </div>
    );
  }

  return (
    <div className="entries-list">
      {entries.map((entry) => {
        const isActive = Boolean(entry.chatId && entry.chatId === activeChatId);

        return (
          <div
            key={entry.memberId}
            className={`entry-item ${isActive ? "active" : ""}`}
            onClick={() => onSelectEntry(entry)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelectEntry(entry);
              }
            }}
          >
            <div className="entry-avatar-wrap">
              <div className="entry-avatar">{getInitials(entry.name)}</div>
              <span className={`presence-dot status-${entry.status || "offline"}`} />
            </div>

            <div className="entry-info">
              <div className="entry-top-row">
                <div className="entry-name-inline">
                  <span className="entry-name">{entry.name}</span>
                  <span className={`member-role-badge role-${entry.roleKey || "member"}`}>{entry.roleLabel}</span>
                </div>
                {entry.lastMessageTime ? <span className="entry-time">{formatTime(entry.lastMessageTime)}</span> : null}
              </div>

              <span className="entry-subtext">{entry.lastMessage || entry.subtitle || "No messages yet"}</span>
            </div>

            {entry.unreadCount > 0 ? <span className="unread-badge">{entry.unreadCount}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

