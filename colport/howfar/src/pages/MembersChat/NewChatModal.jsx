import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { PiChatCenteredText, PiMagnifyingGlass, PiNotePencil, PiUserCirclePlus, PiX } from "react-icons/pi";
import "../../components/ui/Modal.css";

export default function NewChatModal({ isOpen, members = [], onClose, onCreate }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return members;
    return members.filter((member) => member.name?.toLowerCase().includes(normalized));
  }, [members, query]);

  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-shell" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Start conversation</div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <PiX />
          </button>
        </div>

        <div className="modal-content">
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label>Find member</label>
            <div style={{ position: "relative" }}>
              <PiMagnifyingGlass style={{ position: "absolute", left: 10, top: 11, color: "#64748b" }} />
              <input
                className="form-control"
                placeholder="Search by name"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                style={{ paddingLeft: 34 }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gap: 8, maxHeight: "46vh", overflowY: "auto", paddingRight: 2 }}>
            {filtered.length === 0 ? (
              <div className="mvp-muted">No members found.</div>
            ) : (
              filtered.map((member) => {
                const isFeedback = member.channelType === "feedback";
                return (
                  <button
                    key={member.id || member._id}
                    className="filter-btn"
                    style={{ justifyContent: "space-between", borderRadius: 12 }}
                    onClick={() => onCreate?.(member)}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <PiUserCirclePlus />
                      {member.name}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      {isFeedback ? <PiNotePencil /> : <PiChatCenteredText />}
                      {isFeedback ? "Feedback" : "Chat"}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
