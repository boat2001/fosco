import { useEffect, useMemo, useRef, useState } from "react";
import {
  PiArrowClockwise,
  PiArrowLeft,
  PiDownloadSimple,
  PiPaperPlaneRight,
  PiPaperclip,
  PiX
} from "react-icons/pi";
import Skeleton from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";

const formatTime = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

const toTitle = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
};

const buildMessagePayload = (text, attachments) => {
  const cleanText = String(text || "").trim();
  const files = Array.isArray(attachments) ? attachments : [];

  if (!files.length) return cleanText;

  const attachmentLines = files.map((file) => `[file] ${file.name}`).join("\n");
  return cleanText ? `${cleanText}\n${attachmentLines}` : attachmentLines;
};

export default function ChatInterface({
  chat,
  onSendMessage,
  onClose,
  isLoading,
  onRefreshMessages,
  showBack = false,
  onBack
}) {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState([]);
  const messagesEndRef = useRef(null);
  const textAreaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat?.messages?.length, chat?.id]);

  useEffect(() => {
    setMessage("");
    setAttachments([]);
    if (textAreaRef.current) {
      textAreaRef.current.style.height = "auto";
    }
  }, [chat?.id]);

  const statusKey = String(chat?.status || "offline")
    .trim()
    .toLowerCase();
  const statusLabel = toTitle(statusKey) || "Offline";
  const subtitle = chat?.roleLabel || "Member";

  const downloadTranscript = () => {
    if (!chat) return;
    const content = (chat.messages || [])
      .map((item) => {
        const sender = item.sender === "me" ? "You" : chat.name;
        return `[${new Date(item.timestamp).toLocaleString()}] ${sender}: ${item.content}`;
      })
      .join("\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `conversation-${chat.id}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const canSend = useMemo(() => Boolean(message.trim() || attachments.length), [message, attachments]);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleAttachmentChange = (event) => {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;

    setAttachments((previous) => {
      const taken = new Set(previous.map((file) => `${file.name}-${file.size}`));
      const next = [...previous];
      selected.forEach((file) => {
        const key = `${file.name}-${file.size}`;
        if (taken.has(key)) return;
        taken.add(key);
        next.push(file);
      });
      return next.slice(0, 6);
    });

    event.target.value = "";
  };

  const removeAttachment = (index) => {
    setAttachments((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSend || !onSendMessage) return;

    const payload = buildMessagePayload(message, attachments);
    if (!payload) return;

    const sent = await Promise.resolve(onSendMessage(payload, attachments));
    if (sent === false) return;

    setMessage("");
    setAttachments([]);

    if (textAreaRef.current) {
      textAreaRef.current.style.height = "auto";
    }
  };

  if (isLoading && !chat) {
    return (
      <div className="chat-interface">
        <div className="chat-header">
          <Skeleton style={{ width: 180, height: 14 }} />
        </div>
        <div className="chat-messages">
          {[0, 1, 2].map((item) => (
            <div key={item} className="chat-skeleton-item">
              <Skeleton style={{ width: "55%", height: 12 }} />
              <Skeleton style={{ width: "35%", height: 10, marginTop: 5 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!chat) {
    return (
      <div className="chat-interface">
        <div className="chat-empty-wrap">
          <EmptyState title="Conversation not found" message="Go back and select a member." />
        </div>
      </div>
    );
  }

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="chat-header-info">
          {showBack && onBack ? (
            <button type="button" className="chat-action-btn chat-back-btn" title="Back" onClick={onBack}>
              <PiArrowLeft />
            </button>
          ) : null}
          <div className="chat-header-avatar">{getInitials(chat.name)}</div>
          <div className="chat-header-details">
            <h3>{chat.name}</h3>
            <div className="chat-header-meta">
              <p>{subtitle}</p>
              <span className={`chat-status-chip chat-status-${statusKey}`}>
                <span className="presence-dot" />
                {statusLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="chat-actions">
          {onRefreshMessages ? (
            <button type="button" className="chat-action-btn" title="Refresh messages" onClick={onRefreshMessages}>
              <PiArrowClockwise />
            </button>
          ) : null}
          <button type="button" className="chat-action-btn" title="Download transcript" onClick={downloadTranscript}>
            <PiDownloadSimple />
          </button>
          {onClose ? (
            <button type="button" className="chat-action-btn" title="Close" onClick={onClose}>
              <PiX />
            </button>
          ) : null}
        </div>
      </div>

      <div className="chat-messages">
        {chat.messages?.length ? (
          chat.messages.map((item) => (
            <div key={item.id} className={`message-row ${item.sender === "me" ? "sent" : "received"}`}>
              <div className={`message-bubble ${item.sender === "me" ? "sent" : "received"}`}>
                <p>{item.content}</p>
                <span className="message-time">{formatTime(item.timestamp)}</span>
              </div>
            </div>
          ))
        ) : (
          <EmptyState title="No messages yet" message="Say hello to begin." />
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-section">
        {attachments.length ? (
          <div className="chat-attachments-row">
            {attachments.map((file, index) => (
              <button
                key={`${file.name}-${file.size}-${index}`}
                type="button"
                className="chat-attachment-chip"
                onClick={() => removeAttachment(index)}
                title="Remove attachment"
              >
                <span>{file.name}</span>
                <PiX />
              </button>
            ))}
          </div>
        ) : null}

        <form className="chat-input-form" onSubmit={handleSubmit}>
          <textarea
            ref={textAreaRef}
            className="chat-input"
            placeholder="Type a message..."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={1}
            onInput={(event) => {
              const node = event.currentTarget;
              node.style.height = "auto";
              node.style.height = `${Math.min(node.scrollHeight, 170)}px`;
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (!canSend) return;
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />

          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="chat-file-input"
            onChange={handleAttachmentChange}
          />

          <button type="button" className="attach-btn" title="Attach files" onClick={openFilePicker}>
            <PiPaperclip />
          </button>

          <button type="submit" className="send-btn" title="Send" disabled={!canSend}>
            <PiPaperPlaneRight />
          </button>
        </form>

        <p className="chat-compose-hint">Press Enter to send. Shift + Enter adds a new line.</p>
      </div>
    </div>
  );
}
