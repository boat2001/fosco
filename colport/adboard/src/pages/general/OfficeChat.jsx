
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet";
import { useLocation, useNavigate } from "react-router-dom";
import {
  PiArrowClockwise,
  PiArrowLeft,
  PiChatsCircle,
  PiMagnifyingGlass,
  PiPaperPlaneTilt,
  PiPaperclip,
  PiX
} from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import "../MvpPages.css";
import "../GeneralModules.css";
import "./OfficeChat.css";
import { api, safeRequest } from "../../lib/api";

const MOBILE_BREAKPOINT = 768;

const ROLE_OPTIONS = [
  { id: "all", label: "All" },
  { id: "admin", label: "Admins" },
  { id: "lecturer", label: "Lecturers" },
  { id: "student", label: "Students" }
];

const normalizeText = (value) => String(value || "").trim();
const normalizeKey = (value) => normalizeText(value).toLowerCase();
const rolePriority = (roleKey) => {
  if (roleKey === "admin") return 0;
  if (roleKey === "lecturer") return 1;
  if (roleKey === "student") return 2;
  return 3;
};

const getCurrentUserId = () => {
  try {
    const raw = localStorage.getItem("adboard_user");
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.id || "";
  } catch {
    return "";
  }
};

const formatThreadTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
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

const formatMessageTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const getInitials = (name = "") =>
  String(name)
    .split(" ")
    .filter(Boolean)
    .map((chunk) => chunk[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

const normalizeStatus = (status) => {
  const value = normalizeKey(status);
  if (value === "online" || value === "active") return "online";
  if (value === "away" || value === "busy") return "away";
  return "offline";
};

const roleLabelFromKey = (roleKey) => {
  if (roleKey === "student") return "Student";
  if (roleKey === "lecturer") return "Lecturer";
  return "Admin";
};

const normalizeRoleKey = (rawMember = {}) => {
  const direct = normalizeKey(rawMember.roleKey);
  if (["student", "lecturer", "admin"].includes(direct)) return direct;

  const role = normalizeKey(rawMember.role);
  if (role.includes("student")) return "student";
  if (role.includes("lecturer")) return "lecturer";

  const userType = normalizeKey(rawMember.userType);
  if (userType === "admin") return "admin";

  return "student";
};

const normalizeMember = (rawMember = {}) => {
  const roleKey = normalizeRoleKey(rawMember);
  return {
    id: rawMember.id || rawMember._id,
    name: rawMember.name || rawMember.fullName || rawMember.email || "Member",
    email: rawMember.email || "",
    roleKey,
    roleLabel: roleLabelFromKey(roleKey),
    status: normalizeStatus(rawMember.status),
    subtitle: rawMember.subtitle || rawMember.department || roleLabelFromKey(roleKey)
  };
};

const findMemberMatch = (members = [], prefill = {}) => {
  if (!Array.isArray(members) || !members.length || !prefill) return null;

  const targetId = normalizeText(prefill.memberId);
  const targetEmail = normalizeKey(prefill.email);
  const targetName = normalizeKey(prefill.name);

  return (
    members.find((member) => targetId && normalizeText(member.id) === targetId) ||
    members.find((member) => targetEmail && normalizeKey(member.email) === targetEmail) ||
    members.find((member) => targetName && normalizeKey(member.name) === targetName) ||
    null
  );
};

const isOneToOneThread = (thread) => {
  const type = normalizeKey(thread?.type);
  return !type || type === "direct" || type === "feedback";
};

const toMs = (value) => {
  const date = new Date(value || 0);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

const buildMessagePayload = (text, attachments) => {
  const cleanText = String(text || "").trim();
  const files = Array.isArray(attachments) ? attachments : [];
  if (!files.length) return cleanText;

  const attachmentLines = files.map((file) => `[file] ${file.name}`).join("\n");
  return cleanText ? `${cleanText}\n${attachmentLines}` : attachmentLines;
};

const normalizeMessage = (msg, index = 0, currentUserId = "") => {
  const senderName = msg.by || msg.senderName || msg.sender?.name || msg.author?.name || msg.user?.name || "Staff";
  const text = msg.text || msg.message || msg.body || "";
  const time = msg.time || msg.createdAt || msg.sentAt || new Date().toISOString();
  const senderId = msg.senderId || msg.sender?.id || msg.authorId || msg.userId || "";
  const isOutgoing = Boolean(msg.isMine || senderName === "You" || (currentUserId && senderId === currentUserId));

  return {
    id: msg.id || msg._id || `msg-${index}-${Date.now()}`,
    by: isOutgoing ? "You" : senderName,
    senderId,
    text,
    time,
    outgoing: isOutgoing
  };
};

function OfficeChatInterface({
  conversation,
  isMessagesLoading,
  onSendMessage,
  isSending,
  onBack,
  showBack = false,
  onClose,
  onRefresh
}) {
  const [message, setMessage] = useState("");
  const [attachments, setAttachments] = useState([]);
  const messagesEndRef = useRef(null);
  const textAreaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [conversation?.messages?.length, conversation?.id]);

  useEffect(() => {
    setMessage("");
    setAttachments([]);
    if (textAreaRef.current) {
      textAreaRef.current.style.height = "auto";
    }
  }, [conversation?.id]);

  const canSend = useMemo(() => Boolean(message.trim() || attachments.length), [message, attachments]);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleAttachmentChange = (event) => {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;

    setAttachments((previous) => {
      const keys = new Set(previous.map((file) => `${file.name}-${file.size}`));
      const next = [...previous];
      selected.forEach((file) => {
        const key = `${file.name}-${file.size}`;
        if (keys.has(key)) return;
        keys.add(key);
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

  if (!conversation) {
    return (
      <div className="office-chat-interface office-chat-interface-empty">
        <EmptyState icon={<PiChatsCircle />} title="Conversation not found" message="Select a member or thread." />
      </div>
    );
  }

  return (
    <div className="office-chat-interface">
      <div className="office-chat-header">
        <div className="office-chat-header-main">
          {showBack && onBack ? (
            <button type="button" className="office-chat-icon-btn" onClick={onBack} title="Back">
              <PiArrowLeft />
            </button>
          ) : null}

          <div className="office-chat-avatar">{getInitials(conversation.name)}</div>

          <div className="office-chat-title-wrap">
            <h3>{conversation.name}</h3>
            <div className="office-chat-meta">
              <span className="office-chat-role">{conversation.roleLabel || "Member"}</span>
              <span className={`office-status-chip ${conversation.status || "offline"}`}>
                {conversation.status || "offline"}
              </span>
            </div>
          </div>
        </div>

        <div className="office-chat-header-actions">
          {onRefresh ? (
            <button type="button" className="office-chat-icon-btn" onClick={onRefresh} title="Refresh messages">
              <PiArrowClockwise />
            </button>
          ) : null}
          {onClose ? (
            <button type="button" className="office-chat-icon-btn" onClick={onClose} title="Close">
              <PiX />
            </button>
          ) : null}
        </div>
      </div>

      <div className="office-chat-messages">
        {isMessagesLoading ? (
          <div className="office-chat-skeleton">
            {[0, 1, 2].map((item) => (
              <div key={item} className="office-chat-skeleton-item">
                <Skeleton style={{ width: "34%", height: 10, marginBottom: 6 }} />
                <Skeleton style={{ width: "72%", height: 12 }} />
              </div>
            ))}
          </div>
        ) : conversation.messages?.length ? (
          conversation.messages.map((msg) => (
            <div key={msg.id} className={`office-message-row ${msg.outgoing ? "outgoing" : "incoming"}`}>
              <div className={`office-message-bubble ${msg.outgoing ? "outgoing" : "incoming"}`}>
                <div className="office-message-meta">
                  <strong>{msg.by}</strong>
                  <span>{formatMessageTime(msg.time)}</span>
                </div>
                <p>{msg.text}</p>
              </div>
            </div>
          ))
        ) : (
          <EmptyState icon={<PiChatsCircle />} title="No messages yet" message="Send a message to begin." />
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="office-chat-composer">
        {attachments.length ? (
          <div className="office-attachment-row">
            {attachments.map((file, index) => (
              <button
                key={`${file.name}-${file.size}-${index}`}
                type="button"
                className="office-attachment-chip"
                onClick={() => removeAttachment(index)}
                title="Remove attachment"
              >
                <span>{file.name}</span>
                <PiX />
              </button>
            ))}
          </div>
        ) : null}

        <form className="office-chat-compose-form" onSubmit={handleSubmit}>
          <textarea
            ref={textAreaRef}
            className="office-chat-input"
            placeholder="Type your message"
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
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />

          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="office-chat-file-input"
            onChange={handleAttachmentChange}
          />

          <button type="button" className="office-chat-attach-btn" onClick={openFilePicker} title="Attach files">
            <PiPaperclip />
          </button>

          <button type="submit" className="office-chat-send-btn" disabled={!canSend || isSending} title="Send">
            <PiPaperPlaneTilt />
          </button>
        </form>

        <p className="office-chat-hint">Press Enter to send. Shift + Enter for a new line.</p>
      </div>
    </div>
  );
}

export default function OfficeChat() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobile, setIsMobile] = useState(window.innerWidth <= MOBILE_BREAKPOINT);

  const [memberSearchQuery, setMemberSearchQuery] = useState("");
  const [memberRoleFilter, setMemberRoleFilter] = useState("all");
  const [recentCategory, setRecentCategory] = useState("all");

  const [conversations, setConversations] = useState([]);
  const [members, setMembers] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");

  const loadingMessagesRef = useRef(new Set());
  const conversationsRef = useRef([]);
  const prefillAppliedRef = useRef("");

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    setCurrentUserId(getCurrentUserId());
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const memberLookup = useMemo(() => new Map(members.map((member) => [member.id, member])), [members]);

  const buildConversation = useCallback(
    (thread, lookup = new Map(), previous = null) => {
      const participants = Array.isArray(thread.participants) ? thread.participants : [];
      const peerId = participants.find((participantId) => participantId !== currentUserId) || previous?.peerId || null;
      const peer = peerId ? lookup.get(peerId) : null;
      const type = normalizeKey(thread.type || previous?.type || "direct");
      const roleKey = peer?.roleKey || previous?.roleKey || (type === "feedback" ? "admin" : "student");

      return {
        id: thread.id || thread._id,
        peerId,
        participantIds: participants,
        type: type || "direct",
        roleKey,
        roleLabel: peer?.roleLabel || previous?.roleLabel || roleLabelFromKey(roleKey),
        status: peer?.status || previous?.status || "offline",
        name: peer?.name || thread.name || previous?.name || "Conversation",
        subtitle: peer?.subtitle || previous?.subtitle || roleLabelFromKey(roleKey),
        lastMessage: thread.lastMessage?.text || thread.lastMessage || previous?.lastMessage || "",
        lastMessageTime:
          thread.lastMessage?.createdAt ||
          thread.updatedAt ||
          previous?.lastMessageTime ||
          new Date().toISOString(),
        unreadCount: Number(thread.unreadCount || previous?.unreadCount || 0),
        messages: previous?.messages || [],
        messagesLoaded: Boolean(previous?.messagesLoaded)
      };
    },
    [currentUserId]
  );

  const loadBaseData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      setError("");

      const [membersRes, threadsRes] = await Promise.all([
        safeRequest(() => api.get("/chat/members")),
        safeRequest(() => api.get("/chat/threads", { scope: "admin" }))
      ]);

      if (membersRes.error || threadsRes.error) {
        setError(membersRes.error || threadsRes.error || "Unable to load office chat data.");
        if (silent) {
          setIsRefreshing(false);
        } else {
          setIsLoading(false);
        }
        return;
      }

      const normalizedMembers = (Array.isArray(membersRes.data) ? membersRes.data : membersRes.data?.items || [])
        .map(normalizeMember)
        .filter((member) => member.id && member.id !== currentUserId);

      const lookup = new Map(normalizedMembers.map((member) => [member.id, member]));
      const normalizedThreads = (Array.isArray(threadsRes.data) ? threadsRes.data : threadsRes.data?.items || []).filter(
        isOneToOneThread
      );
      const normalizedThreadIds = new Set(normalizedThreads.map((thread) => thread.id || thread._id).filter(Boolean));

      setMembers(normalizedMembers);
      setConversations((previous) => {
        const previousById = new Map(previous.map((conversation) => [conversation.id, conversation]));
        return normalizedThreads
          .map((thread) => {
            const threadId = thread.id || thread._id;
            return buildConversation(thread, lookup, previousById.get(threadId));
          })
          .sort((left, right) => toMs(right.lastMessageTime) - toMs(left.lastMessageTime));
      });
      setActiveChatId((previous) => {
        if (previous && normalizedThreadIds.has(previous)) return previous;
        return null;
      });

      if (silent) {
        setIsRefreshing(false);
      } else {
        setIsLoading(false);
      }
    },
    [buildConversation, currentUserId]
  );

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (!currentUserId) return undefined;
    const timer = window.setInterval(() => {
      loadBaseData({ silent: true });
    }, 12000);
    return () => window.clearInterval(timer);
  }, [currentUserId, loadBaseData]);

  useEffect(() => {
    if (!memberLookup.size) return;

    setConversations((previous) =>
      previous.map((conversation) => {
        const peer = conversation.peerId ? memberLookup.get(conversation.peerId) : null;
        if (!peer) return conversation;

        return {
          ...conversation,
          name: peer.name,
          roleKey: peer.roleKey,
          roleLabel: peer.roleLabel,
          status: peer.status,
          subtitle: peer.subtitle
        };
      })
    );
  }, [memberLookup]);

  const loadMessages = useCallback(
    async (threadId, options = {}) => {
      const { silent = true, force = false } = options;
      if (!threadId || loadingMessagesRef.current.has(threadId)) return;

      const target = conversationsRef.current.find((entry) => entry.id === threadId);
      if (!target) return;
      if (target.messagesLoaded && !force) return;

      loadingMessagesRef.current.add(threadId);
      if (!silent) setIsMessagesLoading(true);

      const { data, error: loadError } = await safeRequest(() => api.get(`/chat/threads/${threadId}/messages`));

      loadingMessagesRef.current.delete(threadId);
      if (!silent) setIsMessagesLoading(false);

      if (loadError) {
        setError(loadError);
        return;
      }

      const source = Array.isArray(data) ? data : data?.items || [];
      const messages = source.map((msg, index) => normalizeMessage(msg, index, currentUserId));

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === threadId
            ? {
                ...conversation,
                messages,
                messagesLoaded: true,
                lastMessage: messages[messages.length - 1]?.text || conversation.lastMessage,
                lastMessageTime: messages[messages.length - 1]?.time || conversation.lastMessageTime
              }
            : conversation
        )
      );
    },
    [currentUserId]
  );

  useEffect(() => {
    if (!activeChatId) return;
    loadMessages(activeChatId, { silent: false });
  }, [activeChatId, loadMessages]);

  useEffect(() => {
    if (!activeChatId) return undefined;
    const timer = window.setInterval(() => {
      loadMessages(activeChatId, { silent: true, force: true });
    }, 9000);
    return () => window.clearInterval(timer);
  }, [activeChatId, loadMessages]);

  const openChat = (chatId) => {
    if (!chatId) return;

    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === chatId ? { ...conversation, unreadCount: 0 } : conversation
      )
    );

    setActiveChatId(chatId);
  };

  const closeChat = () => {
    setActiveChatId(null);
  };

  const handleSelectMember = useCallback(async (member) => {
    if (!member?.id) return;

    const existing = conversationsRef.current.find((conversation) => conversation.peerId === member.id);
    if (existing) {
      openChat(existing.id);
      return;
    }

    setError("");
    const threadType = member.roleKey === "admin" ? "feedback" : "direct";

    const { data, error: createError } = await safeRequest(() =>
      api.post("/chat/threads", {
        participantId: member.id,
        name: member.name,
        type: threadType
      }),
      {
        successMessage: "Conversation started.",
        errorTitle: "Could not start conversation",
        reportPath: "/reported-issues",
        allowRetry: true
      }
    );

    if (createError) {
      setError(createError);
      return;
    }

    const lookup = new Map(memberLookup);
    lookup.set(member.id, member);
    const nextConversation = buildConversation(data || {}, lookup, null);

    setConversations((previous) => [nextConversation, ...previous.filter((item) => item.id !== nextConversation.id)]);
    openChat(nextConversation.id);
    setNotice("Conversation started.");
  }, [buildConversation, memberLookup]);

  useEffect(() => {
    const prefill = location.state?.prefillChat;
    if (!prefill || !members.length) return;

    const prefillKey = JSON.stringify(prefill);
    if (prefillAppliedRef.current === prefillKey) return;

    const matchedMember = findMemberMatch(members, prefill);
    if (!matchedMember) {
      setMemberSearchQuery(prefill.name || prefill.email || "");
      setNotice(
        prefill.name
          ? `Could not auto-open a chat for ${prefill.name}. Search results were prepared instead.`
          : "Could not auto-open the student chat. Search results were prepared instead."
      );
      prefillAppliedRef.current = prefillKey;
      navigate(location.pathname, { replace: true, state: null });
      return;
    }

    prefillAppliedRef.current = prefillKey;

    Promise.resolve(handleSelectMember(matchedMember)).finally(() => {
      navigate(location.pathname, { replace: true, state: null });
    });
  }, [handleSelectMember, location.pathname, location.state, members, navigate]);

  const handleSendMessage = async (payloadText) => {
    if (!activeChatId || !String(payloadText || "").trim() || isSending) return false;

    setIsSending(true);
    setError("");

    const { data, error: sendError } = await safeRequest(() =>
      api.post(`/chat/threads/${activeChatId}/messages`, {
        text: String(payloadText).trim()
      }),
      {
        errorTitle: "Message not sent",
        reportPath: "/reported-issues",
        allowRetry: true
      }
    );

    setIsSending(false);

    if (sendError) {
      setError(sendError);
      return false;
    }

    const mappedMessage = normalizeMessage(
      data
        ? { ...data, isMine: data.isMine ?? true }
        : {
            text: payloadText,
            senderId: currentUserId,
            createdAt: new Date().toISOString(),
            isMine: true
          },
      0,
      currentUserId
    );

    setConversations((previous) =>
      previous
        .map((conversation) =>
          conversation.id === activeChatId
            ? {
                ...conversation,
                messagesLoaded: true,
                messages: [...(conversation.messages || []), mappedMessage],
                lastMessage: mappedMessage.text,
                lastMessageTime: mappedMessage.time
              }
            : conversation
        )
        .sort((left, right) => toMs(right.lastMessageTime) - toMs(left.lastMessageTime))
    );

    return true;
  };

  const filteredMembers = useMemo(() => {
    const query = normalizeKey(memberSearchQuery);

    return members
      .filter((member) => memberRoleFilter === "all" || member.roleKey === memberRoleFilter)
      .filter((member) => {
        if (!query) return true;
        const haystack = [member.name, member.roleLabel, member.subtitle].filter(Boolean).join(" ").toLowerCase();
        return haystack.includes(query);
      })
      .sort((left, right) => {
        const priorityDelta = rolePriority(left.roleKey) - rolePriority(right.roleKey);
        if (priorityDelta !== 0) return priorityDelta;
        return left.name.localeCompare(right.name);
      });
  }, [memberSearchQuery, memberRoleFilter, members]);

  const filteredRecent = useMemo(() => {
    return conversations
      .filter((conversation) => recentCategory === "all" || conversation.roleKey === recentCategory)
      .sort((left, right) => {
        const priorityDelta = rolePriority(left.roleKey) - rolePriority(right.roleKey);
        if (priorityDelta !== 0) return priorityDelta;
        const timeDelta = toMs(right.lastMessageTime) - toMs(left.lastMessageTime);
        if (timeDelta !== 0) return timeDelta;
        return left.name.localeCompare(right.name);
      });
  }, [conversations, recentCategory]);

  const showJoinedMobileMembers =
    isMobile && (Boolean(memberSearchQuery.trim()) || memberRoleFilter !== "all");
  const activeConversation = conversations.find((conversation) => conversation.id === activeChatId) || null;

  return (
    <main className="office-chat-page">
      <Helmet>
        <title>Office Chat | Adboard</title>
      </Helmet>

      <div className="general-module-page-shell">
        <PageHeader
          title="Office Chat"
          subtitle="Fast, structured messaging to staff, lecturers, and students."
          actions={
            <div className="office-chat-toolbar-actions">
              <button
                className="btn btn-outline"
                onClick={() => loadBaseData({ silent: true })}
                disabled={isRefreshing || isLoading}
              >
                <PiArrowClockwise /> {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          }
        />

        {notice ? <div className="mvp-inline-alert success">{notice}</div> : null}
        {error ? <div className="mvp-inline-alert error">{error}</div> : null}

        {isMobile ? (
          <section className="office-mobile-layout">
            <section className={`office-mobile-search${showJoinedMobileMembers ? " joined" : ""}`}>
              <div className="office-search-box">
                <PiMagnifyingGlass />
                <input
                  type="text"
                  placeholder="Search people directory"
                  value={memberSearchQuery}
                  onChange={(event) => setMemberSearchQuery(event.target.value)}
                />
                <select
                  className="office-search-inline-filter"
                  value={memberRoleFilter}
                  onChange={(event) => setMemberRoleFilter(event.target.value)}
                  aria-label="Filter people directory by member type"
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {showJoinedMobileMembers ? (
                <div className="office-joined-members">
                  <div className="office-panel-head">
                    <h3>Members</h3>
                    <span>{isLoading ? "..." : filteredMembers.length}</span>
                  </div>

                  <div className="office-list-scroll">
                    {isLoading ? (
                      <div className="office-list-skeleton">
                        {[0, 1, 2, 3].map((item) => (
                          <div key={item} className="office-list-skeleton-item">
                            <Skeleton variant="circle" style={{ width: 36, height: 36 }} />
                            <div style={{ flex: 1 }}>
                              <Skeleton style={{ width: "60%", height: 12 }} />
                              <Skeleton style={{ width: "70%", height: 10, marginTop: 6 }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : filteredMembers.length ? (
                      filteredMembers.map((member) => (
                        <button key={member.id} className="office-member-item" onClick={() => handleSelectMember(member)}>
                          <span className="office-member-avatar">{getInitials(member.name)}</span>
                          <span className="office-member-main">
                            <strong>{member.name}</strong>
                            <small>{member.subtitle}</small>
                          </span>
                          <span className={`office-role-pill ${member.roleKey}`}>{member.roleLabel}</span>
                        </button>
                      ))
                    ) : (
                      <EmptyState icon={<PiChatsCircle />} title="No matching members" message="Try another search." />
                    )}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="office-panel">
              <div className="office-panel-head">
                <h3>Recent Conversations</h3>
                <span>{isLoading ? "..." : filteredRecent.length}</span>
              </div>

              <div className="office-role-tabs">
                {ROLE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`office-role-tab${recentCategory === option.id ? " active" : ""}`}
                    onClick={() => setRecentCategory(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="office-list-scroll">
                {isLoading ? (
                  <div className="office-list-skeleton">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="office-list-skeleton-item">
                        <Skeleton variant="circle" style={{ width: 36, height: 36 }} />
                        <div style={{ flex: 1 }}>
                          <Skeleton style={{ width: "60%", height: 12 }} />
                          <Skeleton style={{ width: "70%", height: 10, marginTop: 6 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredRecent.length ? (
                  filteredRecent.map((conversation) => (
                    <button
                      key={conversation.id}
                      className="office-recent-item"
                      onClick={() => openChat(conversation.id)}
                    >
                      <span className="office-member-avatar">{getInitials(conversation.name)}</span>
                      <span className="office-member-main">
                        <strong>{conversation.name}</strong>
                        <small>{conversation.lastMessage || "No messages yet"}</small>
                      </span>
                      <span className="office-recent-meta">
                        <em>{formatThreadTime(conversation.lastMessageTime)}</em>
                        {conversation.unreadCount > 0 ? <b>{conversation.unreadCount}</b> : null}
                      </span>
                    </button>
                  ))
                ) : (
                  <EmptyState
                    icon={<PiChatsCircle />}
                    title="No recent conversations"
                    message="Start from members to begin chatting."
                  />
                )}
              </div>
            </section>

            {!showJoinedMobileMembers ? (
              <section className="office-panel">
                <div className="office-panel-head">
                  <h3>All Members</h3>
                  <span>{isLoading ? "..." : filteredMembers.length}</span>
                </div>

                <div className="office-list-scroll">
                  {isLoading ? (
                    <div className="office-list-skeleton">
                      {[0, 1, 2, 3].map((item) => (
                        <div key={item} className="office-list-skeleton-item">
                          <Skeleton variant="circle" style={{ width: 36, height: 36 }} />
                          <div style={{ flex: 1 }}>
                            <Skeleton style={{ width: "60%", height: 12 }} />
                            <Skeleton style={{ width: "70%", height: 10, marginTop: 6 }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : filteredMembers.length ? (
                    filteredMembers.map((member) => (
                      <button key={member.id} className="office-member-item" onClick={() => handleSelectMember(member)}>
                        <span className="office-member-avatar">{getInitials(member.name)}</span>
                        <span className="office-member-main">
                          <strong>{member.name}</strong>
                          <small>{member.subtitle}</small>
                        </span>
                        <span className={`office-role-pill ${member.roleKey}`}>{member.roleLabel}</span>
                      </button>
                    ))
                  ) : (
                    <EmptyState icon={<PiChatsCircle />} title="No matching members" message="Try another search." />
                  )}
                </div>
              </section>
            ) : null}
          </section>
        ) : (
          <div className="office-chat-grid">
            <section className="office-panel office-members-panel">
              <div className="office-panel-head">
                <h3>People Directory</h3>
                <span>{isLoading ? "..." : filteredMembers.length}</span>
              </div>

              <div className="office-search-box">
                <PiMagnifyingGlass />
                <input
                  type="text"
                  placeholder="Search people directory"
                  value={memberSearchQuery}
                  onChange={(event) => setMemberSearchQuery(event.target.value)}
                />
                <select
                  className="office-search-inline-filter"
                  value={memberRoleFilter}
                  onChange={(event) => setMemberRoleFilter(event.target.value)}
                  aria-label="Filter people directory by member type"
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="office-list-scroll">
                {isLoading ? (
                  <div className="office-list-skeleton">
                    {[0, 1, 2, 3].map((item) => (
                      <div key={item} className="office-list-skeleton-item">
                        <Skeleton variant="circle" style={{ width: 36, height: 36 }} />
                        <div style={{ flex: 1 }}>
                          <Skeleton style={{ width: "60%", height: 12 }} />
                          <Skeleton style={{ width: "70%", height: 10, marginTop: 6 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredMembers.length ? (
                  filteredMembers.map((member) => (
                    <button key={member.id} className="office-member-item" onClick={() => handleSelectMember(member)}>
                      <span className="office-member-avatar">{getInitials(member.name)}</span>
                      <span className="office-member-main">
                        <strong>{member.name}</strong>
                        <small>{member.subtitle}</small>
                      </span>
                      <span className={`office-role-pill ${member.roleKey}`}>{member.roleLabel}</span>
                    </button>
                  ))
                ) : (
                  <EmptyState icon={<PiChatsCircle />} title="No matching members" message="Try another search." />
                )}
              </div>
            </section>

            <section className="office-panel office-recent-panel">
              <div className="office-panel-head">
                <h3>Recent Conversations</h3>
                <span>{isLoading ? "..." : filteredRecent.length}</span>
              </div>

              <div className="office-role-tabs">
                {ROLE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`office-role-tab${recentCategory === option.id ? " active" : ""}`}
                    onClick={() => setRecentCategory(option.id)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              <div className="office-list-scroll">
                {isLoading ? (
                  <div className="office-list-skeleton">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="office-list-skeleton-item">
                        <Skeleton variant="circle" style={{ width: 36, height: 36 }} />
                        <div style={{ flex: 1 }}>
                          <Skeleton style={{ width: "60%", height: 12 }} />
                          <Skeleton style={{ width: "70%", height: 10, marginTop: 6 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredRecent.length ? (
                  filteredRecent.map((conversation) => (
                    <button
                      key={conversation.id}
                      className="office-recent-item"
                      onClick={() => openChat(conversation.id)}
                    >
                      <span className="office-member-avatar">{getInitials(conversation.name)}</span>
                      <span className="office-member-main">
                        <strong>{conversation.name}</strong>
                        <small>{conversation.lastMessage || "No messages yet"}</small>
                      </span>
                      <span className="office-recent-meta">
                        <em>{formatThreadTime(conversation.lastMessageTime)}</em>
                        {conversation.unreadCount > 0 ? <b>{conversation.unreadCount}</b> : null}
                      </span>
                    </button>
                  ))
                ) : (
                  <EmptyState
                    icon={<PiChatsCircle />}
                    title="No recent conversations"
                    message="Start from members to begin chatting."
                  />
                )}
              </div>
            </section>
          </div>
        )}

        {!isMobile && activeConversation ? (
          <div className="office-chat-modal-overlay" onClick={closeChat}>
            <div className="office-chat-modal" onClick={(event) => event.stopPropagation()}>
                <OfficeChatInterface
                  conversation={activeConversation}
                  isMessagesLoading={isMessagesLoading}
                  onSendMessage={handleSendMessage}
                  isSending={isSending}
                  onClose={closeChat}
                  onRefresh={() => loadMessages(activeConversation.id, { silent: true, force: true })}
                />
              </div>
            </div>
        ) : null}

        {isMobile && activeConversation ? (
          <div className="office-chat-mobile-surface">
            <OfficeChatInterface
              conversation={activeConversation}
              isMessagesLoading={isMessagesLoading}
              onSendMessage={handleSendMessage}
              isSending={isSending}
              showBack
              onBack={closeChat}
              onRefresh={() => loadMessages(activeConversation.id, { silent: true, force: true })}
            />
          </div>
        ) : null}
      </div>
    </main>
  );
}
