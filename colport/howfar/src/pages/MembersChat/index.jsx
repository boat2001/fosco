import { Helmet } from "react-helmet";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createPortal } from "react-dom";
import "./MembersChat.css";
import SearchSection from "./SearchSection";
import ChatList from "./ChatList";
import ChatInterface from "./ChatInterface";
import { api, safeRequest } from "../../lib/api";
import { useAuth } from "../../lib/AuthContext";

const MOBILE_BREAKPOINT = 768;

const HALL_FILTER_OPTIONS = [
  { value: "all", label: "All Halls" },
  { value: "aboabo", label: "Aboabo" },
  { value: "obiri", label: "Obiri" },
  { value: "quason", label: "Quason" },
  { value: "essah", label: "Essah" }
];

const IDENTITY_OPTIONS = [
  { id: "all", label: "All" },
  { id: "student", label: "Students" },
  { id: "lecturer", label: "Lecturers" },
  { id: "admin", label: "Admins" }
];

const RECENT_CATEGORY_OPTIONS = [
  { id: "all", label: "All" },
  { id: "student", label: "Students" },
  { id: "lecturer", label: "Lecturers" },
  { id: "admin", label: "Admins" }
];

const normalizeText = (value) => String(value || "").trim();
const normalizeKey = (value) => normalizeText(value).toLowerCase();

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

const normalizeRoleKey = (member) => {
  const direct = normalizeKey(member.roleKey);
  if (["student", "lecturer", "admin"].includes(direct)) return direct;

  const role = normalizeKey(member.role);
  if (role.includes("student")) return "student";
  if (role.includes("lecturer")) return "lecturer";

  if (normalizeKey(member.channelType) === "feedback") return "admin";
  if (normalizeKey(member.userType) === "admin") return "admin";

  return "student";
};

const resolveCurrentRoleKey = (user) => {
  if (normalizeKey(user?.userType) === "student") return "student";

  const activeRole = normalizeKey(user?.activeRole);
  const mainRole = normalizeKey(user?.mainRole);
  const roles = Array.isArray(user?.roles) ? user.roles.map((item) => normalizeKey(item)) : [];

  if (activeRole === "lecturer" || mainRole === "lecturer" || roles.includes("lecturer") || user?.isLecturer) {
    return "lecturer";
  }

  return "admin";
};

const resolveThreadType = (senderRoleKey, recipientRoleKey) => {
  if (senderRoleKey === "student") {
    return recipientRoleKey === "student" ? "direct" : "feedback";
  }

  if (recipientRoleKey === "admin") return "feedback";
  return "direct";
};

const normalizeMember = (member) => {
  const roleKey = normalizeRoleKey(member);
  const roleLabel = roleLabelFromKey(roleKey);

  const hall = normalizeText(member.hall);
  const course = normalizeText(member.course || member.program || member.department);
  const level = normalizeText(member.level);

  return {
    id: member.id || member._id,
    name: member.name || "Member",
    roleLabel,
    roleKey,
    status: normalizeStatus(member.status),
    department: normalizeText(member.department),
    hall,
    course,
    level,
    subtitle: member.subtitle || [hall, course, level].filter(Boolean).join(" • ") || roleLabel
  };
};

const isOneToOneThread = (thread) => {
  const type = normalizeKey(thread?.type);
  return !type || type === "direct" || type === "feedback";
};

const toMs = (value) => {
  const date = new Date(value || 0);
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

const buildSelectOptions = (values, allLabel) => {
  const seen = new Set();
  const items = [];

  values
    .map((value) => normalizeText(value))
    .filter(Boolean)
    .forEach((value) => {
      const key = normalizeKey(value);
      if (seen.has(key)) return;
      seen.add(key);
      items.push({ value: key, label: value });
    });

  return [{ value: "all", label: allLabel }, ...items.sort((left, right) => left.label.localeCompare(right.label))];
};

export default function MembersChat() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { chatId: routeChatId } = useParams();

  const currentUserId = user?.id || user?._id;
  const currentUserRoleKey = useMemo(() => resolveCurrentRoleKey(user), [user]);

  const [isMobile, setIsMobile] = useState(window.innerWidth <= MOBILE_BREAKPOINT);
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [identityFilter, setIdentityFilter] = useState("all");
  const [hallFilter, setHallFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");

  const [recentCategory, setRecentCategory] = useState("all");

  const [desktopActiveChatId, setDesktopActiveChatId] = useState(null);
  const [chats, setChats] = useState([]);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const activeChatId = isMobile ? routeChatId || null : desktopActiveChatId;
  const isMobileChatRoute = isMobile && Boolean(routeChatId);

  const memberLookup = useMemo(() => new Map(members.map((member) => [member.id, member])), [members]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!routeChatId || isMobile) return;
    setDesktopActiveChatId(routeChatId);
    navigate("/members-chat", { replace: true });
  }, [routeChatId, isMobile, navigate]);

  useEffect(() => {
    if (!isMobile || !desktopActiveChatId) return;
    navigate(`/members-chat/chat/${desktopActiveChatId}`, { replace: true });
    setDesktopActiveChatId(null);
  }, [isMobile, desktopActiveChatId, navigate]);

  const buildThreadView = useCallback(
    (thread, previous = null, lookup = new Map()) => {
      const participants = Array.isArray(thread.participants) ? thread.participants : [];
      const peerId = participants.find((participantId) => participantId !== currentUserId) || previous?.peerId || null;
      const peer = peerId ? lookup.get(peerId) : null;
      const peerRoleKey = peer?.roleKey || previous?.roleKey || "student";

      const inferredType = thread.type || previous?.type || resolveThreadType(currentUserRoleKey, peerRoleKey);

      return {
        id: thread.id || thread._id,
        peerId,
        name: peer?.name || thread.name || previous?.name || "Conversation",
        status: peer?.status || previous?.status || "offline",
        roleKey: peerRoleKey,
        roleLabel: peer?.roleLabel || previous?.roleLabel || roleLabelFromKey(peerRoleKey),
        type: normalizeKey(inferredType) || "direct",
        hall: peer?.hall || previous?.hall || "",
        course: peer?.course || previous?.course || "",
        level: peer?.level || previous?.level || "",
        subtitle: peer?.subtitle || previous?.subtitle || "",
        lastMessage: thread.lastMessage?.text || thread.lastMessage || previous?.lastMessage || "",
        lastMessageTime:
          thread.lastMessage?.createdAt ||
          thread.updatedAt ||
          previous?.lastMessageTime ||
          new Date().toISOString(),
        unreadCount: Number(thread.unreadCount || previous?.unreadCount || 0),
        messages: previous?.messages || []
      };
    },
    [currentUserId, currentUserRoleKey]
  );

  const mergeThreads = useCallback(
    (threadList, lookup = memberLookup) => {
      setChats((previousChats) => {
        const previousById = new Map(previousChats.map((chat) => [chat.id, chat]));
        return threadList
          .map((thread) => buildThreadView(thread, previousById.get(thread.id || thread._id), lookup))
          .sort((left, right) => toMs(right.lastMessageTime) - toMs(left.lastMessageTime));
      });
    },
    [buildThreadView, memberLookup]
  );

  const loadMessages = useCallback(
    async (threadId, silent = true) => {
      if (!threadId) return;

      const { data, error: loadError } = await safeRequest(() => api.get(`/chat/threads/${threadId}/messages`));
      if (loadError) {
        if (!silent) setError(loadError);
        return;
      }

      const list = Array.isArray(data) ? data : data?.items || [];
      const mapped = list.map((message) => ({
        id: message._id || message.id || `${threadId}-${message.createdAt}`,
        sender: message.senderId === currentUserId ? "me" : "other",
        content: message.text || "",
        timestamp: message.createdAt || new Date().toISOString(),
        read: true
      }));

      setChats((previousChats) =>
        previousChats.map((chat) =>
          chat.id === threadId
            ? {
                ...chat,
                messages: mapped,
                lastMessage: mapped[mapped.length - 1]?.content || chat.lastMessage,
                lastMessageTime: mapped[mapped.length - 1]?.timestamp || chat.lastMessageTime
              }
            : chat
        )
      );
    },
    [currentUserId]
  );

  const refreshThreads = useCallback(
    async (silent = true) => {
      if (!currentUserId) return;
      if (!silent) setIsLoading(true);

      const { data, error: loadError } = await safeRequest(() => api.get("/chat/threads"));
      if (loadError) {
        setError(loadError);
        if (!silent) setIsLoading(false);
        return;
      }

      const list = (Array.isArray(data) ? data : data?.items || []).filter(isOneToOneThread);
      mergeThreads(list);

      if (!silent) setIsLoading(false);
    },
    [currentUserId, mergeThreads]
  );

  useEffect(() => {
    if (!currentUserId) return;

    const loadData = async () => {
      setIsLoading(true);
      setError("");

      const [membersRes, threadsRes] = await Promise.all([
        safeRequest(() => api.get("/chat/members")),
        safeRequest(() => api.get("/chat/threads"))
      ]);

      if (membersRes.error || threadsRes.error) {
        setError(membersRes.error || threadsRes.error || "Unable to load chat data.");
      }

      const normalizedMembers = (Array.isArray(membersRes.data) ? membersRes.data : membersRes.data?.items || [])
        .map(normalizeMember)
        .filter((member) => member.id && member.id !== currentUserId);

      setMembers(normalizedMembers);

      const initialLookup = new Map(normalizedMembers.map((member) => [member.id, member]));
      const threads = (Array.isArray(threadsRes.data) ? threadsRes.data : threadsRes.data?.items || []).filter(
        isOneToOneThread
      );

      setChats((previousChats) => {
        const previousById = new Map(previousChats.map((chat) => [chat.id, chat]));
        return threads
          .map((thread) => buildThreadView(thread, previousById.get(thread.id || thread._id), initialLookup))
          .sort((left, right) => toMs(right.lastMessageTime) - toMs(left.lastMessageTime));
      });

      setIsLoading(false);
    };

    loadData();
  }, [currentUserId, buildThreadView]);

  useEffect(() => {
    if (!currentUserId) return undefined;
    const interval = window.setInterval(() => {
      refreshThreads(true);
    }, 12000);
    return () => window.clearInterval(interval);
  }, [currentUserId, refreshThreads]);

  useEffect(() => {
    if (!activeChatId) return undefined;
    const interval = window.setInterval(() => {
      loadMessages(activeChatId, true);
    }, 9000);
    return () => window.clearInterval(interval);
  }, [activeChatId, loadMessages]);

  useEffect(() => {
    if (!activeChatId) return;
    loadMessages(activeChatId, true);
  }, [activeChatId, loadMessages]);

  const openChat = (chatId) => {
    if (!chatId) return;

    setChats((previousChats) =>
      previousChats.map((chat) => (chat.id === chatId ? { ...chat, unreadCount: 0 } : chat))
    );

    if (isMobile) {
      navigate(`/members-chat/chat/${chatId}`);
    } else {
      setDesktopActiveChatId(chatId);
    }

    loadMessages(chatId, false);
  };

  const handleCloseChat = () => {
    if (isMobile) {
      navigate("/members-chat", { replace: true });
    } else {
      setDesktopActiveChatId(null);
    }
  };

  const handleSendMessage = async (text) => {
    if (!activeChatId || !text) return false;

    const { data, error: sendError } = await safeRequest(
      () => api.post(`/chat/threads/${activeChatId}/messages`, { text }),
      {
        errorTitle: "Message not sent",
        reportPath: "/help",
        allowRetry: true
      }
    );

    if (sendError) {
      setError(sendError);
      return false;
    }

    const nextMessage = {
      id: data?._id || data?.id || Date.now(),
      sender: "me",
      content: text,
      timestamp: data?.createdAt || new Date().toISOString(),
      read: true
    };

    setChats((previousChats) =>
      previousChats
        .map((chat) =>
          chat.id === activeChatId
            ? {
                ...chat,
                lastMessage: text,
                lastMessageTime: nextMessage.timestamp,
                messages: [...(chat.messages || []), nextMessage]
              }
            : chat
        )
        .sort((left, right) => toMs(right.lastMessageTime) - toMs(left.lastMessageTime))
    );

    return true;
  };

  const handleSelectEntry = async (entry) => {
    if (!entry?.memberId) return;

    if (entry.chatId) {
      openChat(entry.chatId);
      return;
    }

    const threadType = resolveThreadType(currentUserRoleKey, entry.roleKey);

    const { data, error: createError } = await safeRequest(() =>
      api.post("/chat/threads", {
        participantId: entry.memberId,
        name: entry.name,
        type: threadType
      }),
      {
        successMessage: "Conversation started.",
        errorTitle: "Could not start conversation",
        reportPath: "/help",
        allowRetry: true
      }
    );

    if (createError) {
      setError(createError);
      return;
    }

    const extendedLookup = new Map(memberLookup);
    const member = members.find((item) => item.id === entry.memberId);
    if (member) extendedLookup.set(member.id, member);

    const newChat = buildThreadView(data || {}, null, extendedLookup);
    setChats((previousChats) => [newChat, ...previousChats.filter((chat) => chat.id !== newChat.id)]);

    openChat(newChat.id);
  };

  const memberMatchesFilters = useCallback(
    (member, query = "") => {
      if (identityFilter !== "all" && member.roleKey !== identityFilter) return false;
      if (hallFilter !== "all" && normalizeKey(member.hall) !== hallFilter) return false;
      if (courseFilter !== "all" && normalizeKey(member.course) !== courseFilter) return false;
      if (levelFilter !== "all" && normalizeKey(member.level) !== levelFilter) return false;

      const normalizedQuery = normalizeKey(query);
      if (!normalizedQuery) return true;

      const haystack = [
        member.name,
        member.roleLabel,
        member.hall,
        member.course,
        member.level,
        member.subtitle
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    },
    [identityFilter, hallFilter, courseFilter, levelFilter]
  );

  const chatByMember = useMemo(() => {
    const map = new Map();
    chats.forEach((chat) => {
      if (!chat.peerId) return;
      const existing = map.get(chat.peerId);
      if (!existing || toMs(chat.lastMessageTime) > toMs(existing.lastMessageTime)) {
        map.set(chat.peerId, chat);
      }
    });
    return map;
  }, [chats]);

  const courseOptions = useMemo(() => {
    const candidates = members
      .filter((member) => identityFilter === "all" || member.roleKey === identityFilter)
      .filter((member) => hallFilter === "all" || normalizeKey(member.hall) === hallFilter)
      .map((member) => member.course);

    return buildSelectOptions(candidates, "All Courses");
  }, [members, identityFilter, hallFilter]);

  const levelOptions = useMemo(() => {
    const candidates = members
      .filter((member) => identityFilter === "all" || member.roleKey === identityFilter)
      .filter((member) => hallFilter === "all" || normalizeKey(member.hall) === hallFilter)
      .filter((member) => courseFilter === "all" || normalizeKey(member.course) === courseFilter)
      .map((member) => member.level);

    return buildSelectOptions(candidates, "All Levels");
  }, [members, identityFilter, hallFilter, courseFilter]);

  useEffect(() => {
    if (!courseOptions.some((item) => item.value === courseFilter)) {
      setCourseFilter("all");
    }
  }, [courseFilter, courseOptions]);

  useEffect(() => {
    if (!levelOptions.some((item) => item.value === levelFilter)) {
      setLevelFilter("all");
    }
  }, [levelFilter, levelOptions]);

  const directoryEntries = useMemo(() => {
    const query = searchQuery;

    return members
      .filter((member) => memberMatchesFilters(member, query))
      .map((member) => {
        const existing = chatByMember.get(member.id) || null;

        return {
          memberId: member.id,
          name: member.name,
          roleKey: member.roleKey,
          roleLabel: member.roleLabel,
          status: member.status,
          hall: member.hall,
          course: member.course,
          level: member.level,
          chatId: existing?.id || null,
          lastMessage: existing?.lastMessage || "",
          lastMessageTime: existing?.lastMessageTime || 0,
          unreadCount: existing?.unreadCount || 0,
          subtitle: member.subtitle
        };
      })
      .sort((left, right) => {
        const leftScore = left.chatId ? 1 : 0;
        const rightScore = right.chatId ? 1 : 0;
        if (leftScore !== rightScore) return rightScore - leftScore;
        if (rightScore === 1) return toMs(right.lastMessageTime) - toMs(left.lastMessageTime);
        return left.name.localeCompare(right.name);
      });
  }, [members, chatByMember, memberMatchesFilters, searchQuery]);

  const recentConversationEntries = useMemo(() => {
    const query = normalizeKey(searchQuery);

    return chats
      .filter((chat) => chat.peerId)
      .map((chat) => {
        const peer = chat.peerId ? memberLookup.get(chat.peerId) : null;
        const roleKey = peer?.roleKey || chat.roleKey || "student";

        return {
          memberId: chat.peerId,
          name: peer?.name || chat.name || "Conversation",
          roleKey,
          roleLabel: peer?.roleLabel || chat.roleLabel || roleLabelFromKey(roleKey),
          status: peer?.status || chat.status || "offline",
          hall: peer?.hall || "",
          course: peer?.course || "",
          level: peer?.level || "",
          chatId: chat.id,
          lastMessage: chat.lastMessage || "",
          lastMessageTime: chat.lastMessageTime || 0,
          unreadCount: chat.unreadCount || 0,
          subtitle: peer?.subtitle || ""
        };
      })
      .filter((item) => {
        if (recentCategory !== "all" && item.roleKey !== recentCategory) return false;
        if (!query) return true;

        const haystack = [item.name, item.roleLabel, item.lastMessage, item.hall, item.course, item.level]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(query);
      })
      .sort((left, right) => toMs(right.lastMessageTime) - toMs(left.lastMessageTime));
  }, [chats, memberLookup, searchQuery, recentCategory]);

  const activeChat = chats.find((chat) => chat.id === activeChatId) || null;
  const showJoinedMobileDirectory = isMobile && (filtersOpen || Boolean(searchQuery.trim()));
  const portalTarget = typeof document !== "undefined" ? document.body : null;

  return (
    <main className={`main members-chat${isMobileChatRoute ? " chat-page-active" : ""}`}>
      <Helmet>
        <title>Members Chat | Howfar</title>
      </Helmet>

      {!isMobileChatRoute ? (
        <>
          <h1 className="page-head">Members Chat</h1>
          <div className="greeting">
            <span>Find people quickly, switch to recent threads, and chat in a focused interface.</span>
            {error ? <span className="chat-error-text">{error}</span> : null}
          </div>

          <hr />

          {isMobile ? (
            <section className="mobile-chat-layout">
              <section className={`mobile-search-directory${showJoinedMobileDirectory ? " joined" : ""}`}>
                <SearchSection
                  searchQuery={searchQuery}
                  onSearch={setSearchQuery}
                  onSearchFocus={() => setFiltersOpen(true)}
                  showFilters={filtersOpen}
                  dismissOnOutsideClick
                  onRequestHide={() => setFiltersOpen(false)}
                  identityFilter={identityFilter}
                  onIdentityChange={setIdentityFilter}
                  identityOptions={IDENTITY_OPTIONS}
                  hallFilter={hallFilter}
                  onHallChange={setHallFilter}
                  hallOptions={HALL_FILTER_OPTIONS}
                  courseFilter={courseFilter}
                  onCourseChange={setCourseFilter}
                  courseOptions={courseOptions}
                  levelFilter={levelFilter}
                  onLevelChange={setLevelFilter}
                  levelOptions={levelOptions}
                  filtersTitle="Filters"
                />

                {showJoinedMobileDirectory ? (
                  <div className="joined-directory-results">
                    <div className="pane-header">
                      <h2>Members</h2>
                      <span className="pane-count">{isLoading ? "..." : directoryEntries.length}</span>
                    </div>
                    <div className="pane-scroll">
                      <ChatList
                        entries={directoryEntries}
                        activeChatId={activeChatId}
                        onSelectEntry={handleSelectEntry}
                        isLoading={isLoading}
                        emptyTitle="No matching members"
                        emptyMessage="Try another search or filter."
                      />
                    </div>
                  </div>
                ) : null}
              </section>

              <section className="pane-card recent-pane-card">
                <div className="pane-header">
                  <h2>Recent Conversations</h2>
                  <span className="pane-count">{isLoading ? "..." : recentConversationEntries.length}</span>
                </div>

                <div className="recent-category-tabs">
                  {RECENT_CATEGORY_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`recent-category-tab${recentCategory === option.id ? " active" : ""}`}
                      onClick={() => setRecentCategory(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div className="pane-scroll">
                  <ChatList
                    entries={recentConversationEntries}
                    activeChatId={activeChatId}
                    onSelectEntry={handleSelectEntry}
                    isLoading={isLoading}
                    emptyTitle="No recent conversations"
                    emptyMessage="Start from members to begin chatting."
                  />
                </div>
              </section>

              {!showJoinedMobileDirectory ? (
                <section className="pane-card members-pane-card">
                  <div className="pane-header">
                    <h2>All Members</h2>
                    <span className="pane-count">{isLoading ? "..." : directoryEntries.length}</span>
                  </div>
                  <div className="pane-scroll">
                    <ChatList
                      entries={directoryEntries}
                      activeChatId={activeChatId}
                      onSelectEntry={handleSelectEntry}
                      isLoading={isLoading}
                      emptyTitle="No matching members"
                      emptyMessage="Try another search or filter."
                    />
                  </div>
                </section>
              ) : null}
            </section>
          ) : (
            <section className="members-chat-grid">
              <section className="pane-card members-pane-card">
                <div className="pane-header">
                  <h2>People Directory</h2>
                  <span className="pane-count">{isLoading ? "..." : directoryEntries.length}</span>
                </div>

                <SearchSection
                  searchQuery={searchQuery}
                  onSearch={setSearchQuery}
                  onSearchFocus={() => setFiltersOpen(true)}
                  showFilters={filtersOpen}
                  dismissOnOutsideClick
                  onRequestHide={() => setFiltersOpen(false)}
                  identityFilter={identityFilter}
                  onIdentityChange={setIdentityFilter}
                  identityOptions={IDENTITY_OPTIONS}
                  hallFilter={hallFilter}
                  onHallChange={setHallFilter}
                  hallOptions={HALL_FILTER_OPTIONS}
                  courseFilter={courseFilter}
                  onCourseChange={setCourseFilter}
                  courseOptions={courseOptions}
                  levelFilter={levelFilter}
                  onLevelChange={setLevelFilter}
                  levelOptions={levelOptions}
                  filtersTitle="Filters"
                />

                <div className="pane-scroll">
                  <ChatList
                    entries={directoryEntries}
                    activeChatId={activeChatId}
                    onSelectEntry={handleSelectEntry}
                    isLoading={isLoading}
                    emptyTitle="No matching members"
                    emptyMessage="Try another search or filter."
                  />
                </div>
              </section>

              <section className="pane-card recent-pane-card">
                <div className="pane-header">
                  <h2>Recent Conversations</h2>
                  <span className="pane-count">{isLoading ? "..." : recentConversationEntries.length}</span>
                </div>

                <div className="recent-category-tabs">
                  {RECENT_CATEGORY_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className={`recent-category-tab${recentCategory === option.id ? " active" : ""}`}
                      onClick={() => setRecentCategory(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div className="pane-scroll">
                  <ChatList
                    entries={recentConversationEntries}
                    activeChatId={activeChatId}
                    onSelectEntry={handleSelectEntry}
                    isLoading={isLoading}
                    emptyTitle="No recent conversations"
                    emptyMessage="Start from members to begin chatting."
                  />
                </div>
              </section>
            </section>
          )}

          {!isMobile && activeChat && portalTarget
            ? createPortal(
                <div className="desktop-chat-modal-overlay" onClick={handleCloseChat}>
                  <div className="desktop-chat-modal" onClick={(event) => event.stopPropagation()}>
                    <ChatInterface
                      chat={activeChat}
                      onSendMessage={handleSendMessage}
                      onClose={handleCloseChat}
                      onRefreshMessages={() => loadMessages(activeChat.id, false)}
                      isLoading={isLoading}
                    />
                  </div>
                </div>,
                portalTarget
              )
            : null}
        </>
      ) : null}

      {isMobileChatRoute ? (
        <section className="mobile-chat-page">
          <ChatInterface
            chat={activeChat}
            onSendMessage={handleSendMessage}
            onRefreshMessages={() => loadMessages(routeChatId, false)}
            onBack={handleCloseChat}
            showBack
            isLoading={isLoading}
          />
        </section>
      ) : null}
    </main>
  );
}
