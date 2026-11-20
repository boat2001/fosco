import { PiChatCircleDots, PiPaperclip } from "react-icons/pi";

export default function AnnouncementItem({ announcement, onClick }) {
  const timeLabel = announcement.time || announcement.timestamp || "";
  const attachmentsCount = Number(announcement.attachmentsCount || 0);
  return (
    <div
      id={announcement?.id ? `announcement-${announcement.id}` : undefined}
      className="announcement-item"
      onClick={() => onClick(announcement)}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick(announcement);
        }
      }}
    >
      <div className="announcement-item__top">
        <span className="announcement-item__icon"><PiChatCircleDots /></span>
        <span className="announcement-item__text">{announcement.text}</span>
      </div>
      <div className="announcement-item__meta">
        <span className="announcement-item__source">{announcement.source}</span>
        {attachmentsCount > 0 && (
          <span className="announcement-item__source">
            <PiPaperclip /> {attachmentsCount} file{attachmentsCount > 1 ? "s" : ""}
          </span>
        )}
        <span className="announcement-item__time">{timeLabel}</span>
      </div>
    </div>
  );
}
