import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  PiCalendarBlank,
  PiClockCountdown,
  PiDownloadSimple,
  PiEye,
  PiPaperclip,
  PiThumbsUp,
  PiThumbsUpFill,
  PiMegaphone,
  PiX
} from "react-icons/pi";
import { api, safeRequest } from "../../lib/api";

const extractDataUrlAttachments = (value) =>
  (Array.isArray(value) ? value : []).filter((item) =>
    String(item?.dataUrl || item?.url || "").trim().startsWith("data:")
  );

export default function AnnouncementModal({ announcement, onClose }) {
  const [liked, setLiked] = useState(false);
  const [resolvedAttachments, setResolvedAttachments] = useState(() =>
    extractDataUrlAttachments(announcement.attachments)
  );
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const baseLikes = Number(announcement.likes || 0);
  const totalLikes = liked ? baseLikes + 1 : baseLikes;
  const totalViews = Number(announcement.views || 0);
  const attachments = useMemo(() => resolvedAttachments, [resolvedAttachments]);

  const bodyParagraphs = useMemo(
    () =>
      String(announcement.message || "")
        .split(/\n{2,}/)
        .map((text) => text.trim())
        .filter(Boolean),
    [announcement.message]
  );

  const formatFileSize = (value) => {
    const size = Number(value || 0);
    if (!Number.isFinite(size) || size <= 0) return "";
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  };

  useEffect(() => {
    const handleKeydown = (event) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeydown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeydown);
    };
  }, [onClose]);

  useEffect(() => {
    const localAttachments = extractDataUrlAttachments(announcement.attachments);
    setResolvedAttachments(localAttachments);
    setAttachmentError("");

    const hasExpectedAttachments = Number(announcement.attachmentsCount || 0) > 0;
    if (!announcement.id || !hasExpectedAttachments || localAttachments.length > 0) {
      setIsLoadingAttachments(false);
      return undefined;
    }

    let active = true;
    setIsLoadingAttachments(true);
    safeRequest(
      () => api.get(`/announcements/${announcement.id}/attachments`),
      { silentErrorModal: true }
    ).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAttachmentError(error);
        setIsLoadingAttachments(false);
        return;
      }
      const fetched = extractDataUrlAttachments(data?.attachments);
      setResolvedAttachments(fetched);
      setIsLoadingAttachments(false);
    });

    return () => {
      active = false;
    };
  }, [announcement.id, announcement.attachments, announcement.attachmentsCount]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="notification-modal-overlay" onClick={onClose}>
      <div
        className="notification-modal announcement-as-notification-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="notification-modal-header">
          <div className="notification-modal-head-row">
            <div>
              <p className="notification-modal-kicker">Announcement details</p>
              <h3 id="announcement-modal-title">{announcement.title || "Announcement"}</h3>
            </div>
            <button className="modal-close" onClick={onClose} aria-label="Close announcement">
              <PiX />
            </button>
          </div>
        </header>

        <div className="notification-modal-tags">
          <span className="notification-modal-tag neutral">
            <PiMegaphone /> {announcement.source}
          </span>
          <span className="notification-modal-tag neutral">
            <PiCalendarBlank /> {announcement.date}
          </span>
          <span className="notification-modal-tag neutral">
            <PiClockCountdown /> {announcement.timeAgo}
          </span>
        </div>

        <div className="notification-modal-body">
          <div className="modal-description announcement-modal-description">
            {bodyParagraphs.length > 0 ? (
              bodyParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
            ) : (
              <p>{announcement.text}</p>
            )}
          </div>

          {isLoadingAttachments && (
            <div className="announcement-attachment-loading">Loading attachments...</div>
          )}
          {attachmentError && !isLoadingAttachments && (
            <div className="announcement-attachment-loading error">{attachmentError}</div>
          )}
          {attachments.length > 0 && (
            <div className="announcement-modal-attachments">
              <div className="announcement-modal-attachments-head">
                <PiPaperclip />
                <span>
                  Attachments ({attachments.length})
                </span>
              </div>
              <div className="announcement-modal-attachments-list">
                {attachments.map((attachment, index) => {
                  const attachmentUrl = String(attachment.dataUrl || attachment.url || "").trim();
                  const isImage = String(attachment.kind || attachment.mimeType || "").toLowerCase().startsWith("image");
                  return (
                    <article className="announcement-attachment-item" key={attachment.id || `${attachment.name}-${index}`}>
                      {isImage && (
                        <a
                          href={attachmentUrl}
                          className="announcement-attachment-preview"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img src={attachmentUrl} alt={attachment.name || "Attachment preview"} loading="lazy" />
                        </a>
                      )}
                      <div className="announcement-attachment-meta">
                        <strong>{attachment.name || `Attachment ${index + 1}`}</strong>
                        <span>{formatFileSize(attachment.size)}</span>
                      </div>
                      <a className="announcement-attachment-download" href={attachmentUrl} download={attachment.name || undefined}>
                        <PiDownloadSimple />
                        Download
                      </a>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <div className="announcement-modal-metrics" aria-label="Announcement stats and reactions">
            <span className="announcement-metric-item">
              <PiEye />
              <span>{totalViews} views</span>
            </span>
            <span className="announcement-metric-item likes-count">
              {totalLikes} likes
            </span>
            <button
              className={`announcement-inline-like-btn ${liked ? "liked" : ""}`}
              onClick={() => setLiked((value) => !value)}
              aria-pressed={liked}
              type="button"
            >
              {liked ? <PiThumbsUpFill /> : <PiThumbsUp />}
              <span>{liked ? "Liked" : "Like"}</span>
            </button>
          </div>
        </div>

        <div className="modal-actions">
          <button className="modal-secondary-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
