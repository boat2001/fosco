import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { api, safeRequest, getStoredTokens, setStoredTokens, clearStoredTokens } from './api';
import { useAuth } from './AuthContext';
import { rolesTitles as roleLabels } from './Utils';

const DataContext = createContext();

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

const CACHE_PREFIX = 'howfar_cache_';
const NOTIFICATION_POLL_MS = 25000;
const ANNOUNCEMENT_REMINDER_NOTIFICATION_ID = "__announcement_unread_summary__";
const AUTH_ERROR_PATTERNS = [
  'missing access token',
  'invalid or expired token',
  'session expired',
  'refresh token revoked'
];
const ISSUE_REPORT_REFERENCE_PREFIX = "RPT";

const loadCachedValue = (key, fallback) => {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore cache issues
  }
  return fallback;
};

const persistCachedValue = (key, value) => {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value ?? null));
  } catch {
    // ignore cache issues
  }
};

const buildAvailableRoles = (user) => {
  if (!user) return [];
  const roles = new Set();
  if (user.mainRole) roles.add(user.mainRole);
  if (user.activeRole) roles.add(user.activeRole);
  if (Array.isArray(user.leadershipRoles)) {
    user.leadershipRoles.forEach((role) => roles.add(role));
  }
  const staffType = (user.staffType || "").toLowerCase();
  if (user.isLecturer || staffType === "lecturer" || staffType === "dual") {
    roles.add("lecturer");
  }
  return Array.from(roles);
};

const formatAnnouncements = (items = []) =>
  items.map((item) => {
    const sourceDate =
      item.time ||
      item.createdAt ||
      item.publishedAt ||
      item.updatedAt ||
      item.timeAgo;
    const parsedDate = sourceDate ? new Date(sourceDate) : null;
    const isValidDate = parsedDate && !Number.isNaN(parsedDate.getTime());
    const timestamp = isValidDate
      ? parsedDate.toLocaleString("en-GB", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit"
        })
      : sourceDate || "";
    return {
      id: item.id || item._id,
      source: item.source || item.author || 'College',
      text: item.summary || item.title || 'Announcement',
      time: item.timeAgo || item.time || '',
      timestamp,
      type: item.type || 'general',
      priority: item.priority || 'medium',
      read: Boolean(item.readAt || item.isRead)
    };
  });

const deriveFeeStatus = ({ total, paid, remaining }) => {
  const totalAmount = Math.max(Number(total || 0), 0);
  const paidAmount = Math.max(Number(paid || 0), 0);
  const balanceAmount = Math.max(Number(remaining || 0), 0);

  if (totalAmount <= 0) return paidAmount > 0 ? "Fully Paid" : "Not Paid";
  if (paidAmount <= 0) return "Not Paid";
  if (balanceAmount <= 0 || paidAmount >= totalAmount) return "Fully Paid";
  return "Paying";
};

const formatFees = (fees) => {
  if (!fees) return null;
  const paid = fees.amountPaidVerified ?? fees.paidAmount ?? fees.paid ?? 0;
  const total = fees.totalAmount ?? fees.totalFees ?? 0;
  const remaining = fees.officialOutstanding ?? fees.balance ?? fees.arrears ?? 0;
  const resolvedStatus =
    fees.paymentStateLabel || fees.status || deriveFeeStatus({ total, paid, remaining });

  return {
    paid,
    remaining,
    total,
    status: resolvedStatus,
    pendingReview: fees.amountPendingReview ?? fees.pendingReview ?? 0,
    dueDate: fees.dueDate || '',
    currency: fees.currency || 'GHS',
    breakdown: fees.breakdown || []
  };
};

const formatSchedule = (schedule) => {
  if (!schedule) return null;
  return Array.isArray(schedule) ? schedule : schedule.lectures || [];
};

const isOtpNotification = (item) => String(item?.type || '').toLowerCase() === 'auth_otp';
const sanitizeNotifications = (items) =>
  (Array.isArray(items) ? items : []).filter((item) => !isOtpNotification(item));

const isAuthError = (value) => {
  const message = String(value || '').toLowerCase();
  return AUTH_ERROR_PATTERNS.some((pattern) => message.includes(pattern));
};

const buildUserDisplayName = (user) => {
  if (!user) return "Student";
  const explicitName = String(
    user.ownerName || user.submittedByName || user.reporterName || ""
  ).trim();
  if (explicitName) return explicitName;
  const fullName = String(user.fullName || "").trim();
  if (fullName) return fullName;
  const combined = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  if (combined) return combined;
  return String(user.username || user.studentId || "Student").trim();
};

const buildUserLevel = (user) =>
  String(user?.ownerLevel || user?.level || user?.year || "").trim();

const buildUserProgram = (user) =>
  String(user?.ownerProgram || user?.program || user?.department || "").trim();

const buildUserHall = (user) =>
  String(user?.ownerHall || user?.hall || user?.residence || "").trim();

const buildIssueReference = (createdAt, existingCount = 0) => {
  const date = new Date(createdAt);
  const yearFragment = String(date.getFullYear()).slice(-2);
  const dayOfYear = Math.max(
    1,
    Math.ceil((date - new Date(date.getFullYear(), 0, 0)) / 86400000)
  );
  return `${ISSUE_REPORT_REFERENCE_PREFIX}-${yearFragment}${String(dayOfYear).padStart(3, "0")}-${String(existingCount + 1).padStart(2, "0")}`;
};

const normalizeIssueStatus = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "resolved") return "resolved";
  if (normalized === "resolving") return "resolving";
  if (normalized === "under_review" || normalized === "in_review" || normalized === "review") {
    return "under_review";
  }
  return "received";
};

const sanitizeOfficeDestinations = (value) => {
  const list = Array.isArray(value)
    ? value
    : value
      ? [value]
      : [];

  return list
    .map((item) => String(item || "").trim())
    .filter(Boolean);
};

const sanitizeIssueReports = (items) =>
  (Array.isArray(items) ? items : [])
    .filter(Boolean)
    .map((item, index) => {
      const createdAt = item.createdAt || item.updatedAt || new Date().toISOString();
      const visibility = String(item.visibility || (item.public ? "public" : "private")).toLowerCase() === "public"
        ? "public"
        : "private";
      const supportedByIds = Array.isArray(item.supportedByIds)
        ? item.supportedByIds.map((value) => String(value || "").trim()).filter(Boolean)
        : [];
      const officeDestinations = sanitizeOfficeDestinations(
        item.officeDestinations || item.destinations || item.officeDestination
      );

      return {
        id: item.id || item._id || `issue-report-${index + 1}`,
        reference: item.reference || buildIssueReference(createdAt, index),
        ownerId: String(item.ownerId || item.userId || item.submittedById || "student"),
        ownerName: buildUserDisplayName(item),
        ownerLevel: buildUserLevel(item),
        ownerProgram: buildUserProgram(item),
        ownerHall: buildUserHall(item),
        title: String(item.title || item.subject || "Untitled issue").trim(),
        category: String(item.category || "General").trim(),
        location: String(item.location || "Campus").trim(),
        priority: String(item.priority || "medium").toLowerCase(),
        status: normalizeIssueStatus(item.status),
        visibility,
        public: visibility === "public",
        description: String(item.description || item.details || "").trim(),
        officeDestinations,
        createdAt,
        updatedAt: item.updatedAt || createdAt,
        supporters: Math.max(Number(item.supporters || item.watchers || 0), supportedByIds.length, 0),
        supportedByIds,
        responses: Math.max(Number(item.responses || item.comments || 0), 0)
      };
    });

const createSeedIssueReports = (user) => {
  const ownerId = String(user?.id || user?.studentId || "student-user");
  const ownerName = buildUserDisplayName(user);

  return sanitizeIssueReports([
    {
      id: "issue-seed-fan",
      ownerId,
      ownerName,
      title: "Broken fan in Lecture Hall 2",
      category: "Facilities",
      location: "Lecture Hall 2",
      priority: "high",
      status: "under_review",
      visibility: "private",
      officeDestinations: ["Estate & Facilities Office", "Dean of Students Office"],
      description:
        "The ceiling fan near the front row has stopped working, and afternoon lectures become very hot before class ends.",
      createdAt: "2026-03-24T10:15:00Z",
      updatedAt: "2026-03-25T14:10:00Z",
      responses: 2
    },
    {
      id: "issue-seed-receipt",
      ownerId,
      ownerName,
      title: "Portal payment receipt not showing",
      category: "Fees",
      location: "Student portal",
      priority: "medium",
      status: "received",
      visibility: "public",
      officeDestinations: ["Accounts Office", "ICT Support Office"],
      description:
        "My payment went through, but the receipt has not appeared on the portal after several hours, so I cannot complete my registration.",
      createdAt: "2026-03-21T08:25:00Z",
      updatedAt: "2026-03-21T08:25:00Z",
      supporters: 11,
      responses: 4
    },
    {
      id: "issue-seed-walkway",
      ownerId: "student-ama-baidoo",
      ownerName: "Ama Baidoo",
      ownerLevel: "Level 300",
      ownerProgram: "JHS Education",
      ownerHall: "Hall B",
      title: "Walkway lights are off near Hall B",
      category: "Security",
      location: "Hall B walkway",
      priority: "high",
      status: "under_review",
      visibility: "public",
      officeDestinations: ["Security Office", "Estate & Facilities Office"],
      description:
        "The stretch between Hall B and the old lecture block is dark at night, which makes it unsafe for students returning from evening studies.",
      createdAt: "2026-03-23T19:05:00Z",
      updatedAt: "2026-03-24T06:55:00Z",
      supporters: 18,
      responses: 5
    },
    {
      id: "issue-seed-wifi",
      ownerId: "student-kojo-adjei",
      ownerName: "Kojo Adjei",
      ownerLevel: "Level 200",
      ownerProgram: "BSc Information Technology",
      ownerHall: "Aboabo Hall",
      title: "Library Wi-Fi keeps disconnecting",
      category: "IT Support",
      location: "Main library",
      priority: "medium",
      status: "resolving",
      visibility: "public",
      officeDestinations: ["ICT Support Office", "Library Office"],
      description:
        "The Wi-Fi in the reading section drops every few minutes, which makes it difficult to upload assignments or join online classes.",
      createdAt: "2026-03-20T12:40:00Z",
      updatedAt: "2026-03-22T09:10:00Z",
      supporters: 24,
      responses: 6
    },
    {
      id: "issue-seed-timetable",
      ownerId: "student-efua-owusu",
      ownerName: "Efua Owusu",
      ownerLevel: "Level 300",
      ownerProgram: "Primary Education",
      ownerHall: "Essah Hall",
      title: "Timetable shows two classes at the same time",
      category: "Academics",
      location: "Level 300 timetable",
      priority: "medium",
      status: "resolved",
      visibility: "public",
      officeDestinations: ["Academic Affairs Office", "Department Office"],
      description:
        "Two compulsory courses were listed for the same slot on Wednesday morning. The timetable was corrected after students raised it.",
      createdAt: "2026-03-16T09:00:00Z",
      updatedAt: "2026-03-18T11:35:00Z",
      supporters: 9,
      responses: 3
    }
  ]);
};

export const DataProvider = ({ children }) => {
  const { user } = useAuth();
  const cachedUser = loadCachedValue("user", null);
  const cachedNotifications = sanitizeNotifications(loadCachedValue("notifications", []));
  const cachedFees = loadCachedValue("fees", null);
  const cachedCourses = loadCachedValue("courses", []);
  const cachedCollege = loadCachedValue("collegeInfo", null);
  const cachedAnnouncements = loadCachedValue("announcements", []);
  const cachedSchedule = loadCachedValue("schedule", []);
  const cachedRoles = loadCachedValue("availableRoles", null);
  const cachedIssueReports = sanitizeIssueReports(loadCachedValue("issueReports", []));

  const initialRoles =
    (Array.isArray(cachedRoles) && cachedRoles.length > 0)
      ? cachedRoles
      : buildAvailableRoles(cachedUser);

  const [currentUser, setCurrentUser] = useState(cachedUser);
  const [userNotifications, setUserNotifications] = useState(cachedNotifications);
  const [userFees, setUserFees] = useState(cachedFees);
  const [userCourses, setUserCourses] = useState(cachedCourses);
  const [collegeInfo, setCollegeInfo] = useState(cachedCollege);
  const [availableRoles, setAvailableRoles] = useState(initialRoles);
  const [announcements, setAnnouncements] = useState(cachedAnnouncements);
  const [schedule, setSchedule] = useState(cachedSchedule);
  const [issueReports, setIssueReports] = useState(cachedIssueReports);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState(null);

  const unreadAnnouncements = useMemo(
    () =>
      (Array.isArray(announcements) ? announcements : []).filter(
        (item) => !(item?.read || item?.isRead || item?.readAt)
      ),
    [announcements]
  );

  const userNotificationsWithAnnouncementReminder = useMemo(() => {
    const base = Array.isArray(userNotifications) ? userNotifications : [];
    const notificationsWithoutSummary = base.filter((notification) => {
      const id = String(notification?.id || notification?._id || "");
      return id !== ANNOUNCEMENT_REMINDER_NOTIFICATION_ID;
    });

    if (unreadAnnouncements.length === 0) {
      return notificationsWithoutSummary;
    }

    const latestUnread = unreadAnnouncements[0] || {};
    const latestUnreadId = latestUnread?.id || latestUnread?._id;
    const announcementLabel = unreadAnnouncements.length === 1 ? "announcement" : "announcements";

    return [
      {
        id: ANNOUNCEMENT_REMINDER_NOTIFICATION_ID,
        reference: ANNOUNCEMENT_REMINDER_NOTIFICATION_ID,
        title: "Announcements",
        message: `You have ${unreadAnnouncements.length} new ${announcementLabel} unread.`,
        description: "Open announcements to read the latest update.",
        type: "info",
        priority: "high",
        module: "Announcements",
        category: "Announcements",
        actionUrl: latestUnreadId
          ? `/announcements#announcement-${latestUnreadId}`
          : "/announcements",
        createdAt: latestUnread?.time || latestUnread?.timestamp || "",
        read: false,
        isAnnouncementReminder: true,
        isVirtual: true
      },
      ...notificationsWithoutSummary
    ];
  }, [userNotifications, unreadAnnouncements]);

  const loadUserData = useCallback(async () => {
    setIsLoading(true);

    const [profileRes, notificationsRes, feesRes, announcementsRes, scheduleRes] =
      await Promise.all([
        safeRequest(() => api.get('/users/me')),
        safeRequest(() => api.get('/notifications')),
        safeRequest(() => api.get('/fees/summary')),
        safeRequest(() => api.get('/announcements/feed')),
        safeRequest(() => api.get('/academics/schedule'))
      ]);

    const requestErrors = [
      profileRes.error,
      notificationsRes.error,
      feesRes.error,
      announcementsRes.error,
      scheduleRes.error
    ].filter(Boolean);
    const hasAuthFailure = requestErrors.some((error) => isAuthError(error));
    if (hasAuthFailure && !profileRes.data) {
      clearStoredTokens();
      try {
        localStorage.removeItem("howfar_user");
      } catch {
        // ignore storage errors
      }
      setIsLoading(false);
      if (typeof window !== 'undefined') {
        window.location.replace(`${import.meta.env.BASE_URL}login`);
      }
      return;
    }

    if (profileRes.data) {
      const user = profileRes.data.user || profileRes.data;
      setCurrentUser(user);
      persistCachedValue("user", user);

      const collegePayload = user?.college || user?.collegeInfo || null;
      setCollegeInfo(collegePayload);
      persistCachedValue("collegeInfo", collegePayload);

      const rolesList = buildAvailableRoles(user);
      setAvailableRoles(rolesList);
      persistCachedValue("availableRoles", rolesList);

      const coursesPayload = user?.courses || [];
      setUserCourses(coursesPayload);
      persistCachedValue("courses", coursesPayload);
    }

    if (notificationsRes.data) {
      const notificationsList = sanitizeNotifications(Array.isArray(notificationsRes.data)
        ? notificationsRes.data
        : notificationsRes.data.items || []);
      setUserNotifications(notificationsList);
      persistCachedValue("notifications", notificationsList);
    }

    if (feesRes.data) {
      const formattedFees = formatFees(feesRes.data.fees || feesRes.data);
      setUserFees(formattedFees);
      persistCachedValue("fees", formattedFees);
    }

    if (announcementsRes.data) {
      const list = Array.isArray(announcementsRes.data)
        ? announcementsRes.data
        : announcementsRes.data.items || [];
      const formatted = formatAnnouncements(list);
      setAnnouncements(formatted);
      persistCachedValue("announcements", formatted);
    }

    if (scheduleRes.data) {
      const formattedSchedule = formatSchedule(scheduleRes.data.schedule || scheduleRes.data);
      setSchedule(formattedSchedule);
      persistCachedValue("schedule", formattedSchedule);
    }

    setIsLoading(false);
    setLastSync(new Date());
  }, []);

  useEffect(() => {
    if (!user) {
      setCurrentUser(null);
      setUserNotifications([]);
      setUserFees(null);
      setUserCourses([]);
      setCollegeInfo(null);
      setAvailableRoles([]);
      setAnnouncements([]);
      setSchedule([]);
      setIssueReports([]);
      setIsLoading(false);
      setLastSync(null);
      return;
    }
    loadUserData();
  }, [loadUserData, user]);

  useEffect(() => {
    const resolvedUser = currentUser || user;
    if (!resolvedUser) return;

    setIssueReports((prev) => {
      const sanitized = sanitizeIssueReports(prev);
      if (sanitized.length > 0) {
        persistCachedValue("issueReports", sanitized);
        return sanitized;
      }

      const seeded = createSeedIssueReports(resolvedUser);
      persistCachedValue("issueReports", seeded);
      return seeded;
    });
  }, [currentUser, user]);

  const switchUserRole = async (newRole) => {
    const { data, error } = await safeRequest(() =>
      api.post('/users/me/switch-role', { newRole })
    );
    if (error) {
      return { success: false, error };
    }
    if (data?.accessToken || data?.refreshToken) {
      setStoredTokens({
        ...(getStoredTokens() || {}),
        accessToken: data.accessToken,
        refreshToken: data.refreshToken
      });
    }
    if (data?.user || data) {
      const updatedUser = data.user || data;
      setCurrentUser(updatedUser);
      setAvailableRoles(buildAvailableRoles(updatedUser));
    }
    return { success: true };
  };

  const updateUserProfile = async (updates) => {
    const { data, error } = await safeRequest(() =>
      api.patch('/users/me', updates)
    );
    if (error) {
      return { success: false, error };
    }
    const updatedUser = data?.user || data;
    setCurrentUser((prev) => {
      const next = prev ? { ...prev, ...updates, ...updatedUser } : updatedUser;
      persistCachedValue("user", next);
      return next;
    });
    const collegePayload = updatedUser?.college || updatedUser?.collegeInfo || collegeInfo;
    setCollegeInfo(collegePayload);
    persistCachedValue("collegeInfo", collegePayload);
    const rolesList = buildAvailableRoles(updatedUser);
    setAvailableRoles(rolesList);
    persistCachedValue("availableRoles", rolesList);
    const updatedCourses = updatedUser?.courses || userCourses;
    setUserCourses(updatedCourses);
    persistCachedValue("courses", updatedCourses);
    return { success: true };
  };

  const markNotificationAsRead = async (notificationId) => {
    if (String(notificationId || "") === ANNOUNCEMENT_REMINDER_NOTIFICATION_ID) {
      return { success: true };
    }

    const { error } = await safeRequest(() =>
      api.patch(`/notifications/${notificationId}`, { read: true })
    );
    if (error) return { success: false };

    setUserNotifications((prev) => {
      const next = sanitizeNotifications(prev.map((notif) =>
        notif.id === notificationId || notif._id === notificationId
          ? { ...notif, read: true }
          : notif
      ));
      persistCachedValue("notifications", next);
      return next;
    });
    return { success: true };
  };

  const markAnnouncementAsRead = async (announcementId) => {
    if (!announcementId) return { success: false, error: "Missing announcement id" };

    const { error } = await safeRequest(() => api.post(`/announcements/${announcementId}/read`));
    if (error) {
      return { success: false, error };
    }

    setAnnouncements((prev) => {
      const next = (Array.isArray(prev) ? prev : []).map((item) => {
        const itemId = item?.id || item?._id;
        if (String(itemId) !== String(announcementId)) return item;
        return {
          ...item,
          read: true,
          isRead: true
        };
      });
      persistCachedValue("announcements", next);
      return next;
    });

    return { success: true };
  };

  const refreshNotifications = useCallback(async () => {
    const { data } = await safeRequest(() => api.get('/notifications'));
    if (!data) return;

    const notificationsList = sanitizeNotifications(Array.isArray(data)
      ? data
      : data.items || []);

    setUserNotifications(notificationsList);
    persistCachedValue("notifications", notificationsList);
  }, []);

  const refreshAnnouncements = useCallback(async () => {
    const { data } = await safeRequest(() => api.get('/announcements/feed'));
    if (!data) return;

    const list = Array.isArray(data) ? data : data.items || [];
    const formatted = formatAnnouncements(list);
    setAnnouncements(formatted);
    persistCachedValue("announcements", formatted);
  }, []);

  const syncData = async () => {
    await loadUserData();
  };

  const submitIssueReport = async (payload = {}) => {
    const resolvedUser = currentUser || user;
    if (!resolvedUser) {
      return { success: false, error: "You need to be signed in to submit a report." };
    }

    const now = new Date().toISOString();
    const visibility = String(payload.visibility || "private").toLowerCase() === "public"
      ? "public"
      : "private";

    const nextReport = sanitizeIssueReports([
      {
        id: `issue-report-${Date.now()}`,
        ownerId: String(resolvedUser.id || resolvedUser.studentId || "student"),
        ownerName: buildUserDisplayName(resolvedUser),
        ownerLevel: buildUserLevel(resolvedUser),
        ownerProgram: buildUserProgram(resolvedUser),
        ownerHall: buildUserHall(resolvedUser),
        title: payload.title,
        category: payload.category,
        location: payload.location,
        priority: payload.priority || "medium",
        status: "received",
        visibility,
        public: visibility === "public",
        description: payload.description,
        officeDestinations: sanitizeOfficeDestinations(payload.officeDestinations),
        createdAt: now,
        updatedAt: now,
        supporters: 0,
        supportedByIds: [],
        responses: 0
      }
    ])[0];

    setIssueReports((prev) => {
      const existing = sanitizeIssueReports(prev);
      const enrichedReport = {
        ...nextReport,
        reference: buildIssueReference(now, existing.length)
      };
      const next = [enrichedReport, ...existing];
      persistCachedValue("issueReports", next);
      return next;
    });

    return {
      success: true,
      data: {
        ...nextReport,
        reference: buildIssueReference(now, sanitizeIssueReports(issueReports).length)
      }
    };
  };

  const toggleIssueSupport = async (issueId) => {
    const resolvedUser = currentUser || user;
    const resolvedUserId = String(resolvedUser?.id || resolvedUser?.studentId || "");
    if (!resolvedUserId) {
      return { success: false, error: "You need to be signed in to support a report." };
    }

    let updatedReport = null;

    setIssueReports((prev) => {
      const next = sanitizeIssueReports(prev).map((report) => {
        if (String(report.id) !== String(issueId)) return report;
        if (report.visibility !== "public" || String(report.ownerId) === resolvedUserId) {
          updatedReport = report;
          return report;
        }

        const hasSupported = report.supportedByIds.includes(resolvedUserId);
        const baselineSupporters = Math.max(report.supporters, report.supportedByIds.length);
        const supportedByIds = hasSupported
          ? report.supportedByIds.filter((value) => value !== resolvedUserId)
          : [...report.supportedByIds, resolvedUserId];

        updatedReport = {
          ...report,
          supportedByIds,
          supporters: hasSupported
            ? Math.max(baselineSupporters - 1, 0)
            : baselineSupporters + 1
        };

        return updatedReport;
      });

      persistCachedValue("issueReports", next);
      return next;
    });

    return { success: true, data: updatedReport };
  };

  const unreadNotificationCount = userNotificationsWithAnnouncementReminder.filter((n) => !n.read).length;

  const getUserDisplayRole = () => {
    if (!currentUser?.activeRole) return 'User';
    if (currentUser.activeRole === 'lecturer') {
      return `${roleLabels[currentUser.mainRole] || 'Staff'} (Lecturer Mode)`;
    }
    return roleLabels[currentUser.activeRole] || currentUser.activeRole;
  };

  const value = {
    currentUser,
    userNotifications: userNotificationsWithAnnouncementReminder,
    userFees,
    fees: userFees,
    userCourses,
    collegeInfo,
    availableRoles,
    announcements,
    schedule,
    issueReports,
    isLoading,
    lastSync,
    unreadNotificationCount,
    userDisplayRole: getUserDisplayRole(),
    switchUserRole,
    updateUserProfile,
    markNotificationAsRead,
    markAnnouncementAsRead,
    submitIssueReport,
    toggleIssueSupport,
    syncData,
    getRoleDescription: (role) => roleLabels[role] || role
  };

  useEffect(() => {
    if (!user) return undefined;
    const interval = window.setInterval(() => {
      refreshNotifications();
      refreshAnnouncements();
    }, NOTIFICATION_POLL_MS);
    return () => window.clearInterval(interval);
  }, [user, refreshNotifications, refreshAnnouncements]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
