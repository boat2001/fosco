const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const { emitRealtime } = require('../utils/realtime');
const { createAuditLog } = require('../utils/auditLog');

const MAX_ANNOUNCEMENT_ATTACHMENTS = 6;
const MAX_ANNOUNCEMENT_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const MAX_ANNOUNCEMENT_ATTACHMENT_NAME_LENGTH = 160;
const DATA_URL_PREFIX = /^data:([\w.+-]+\/[\w.+-]+);base64,/i;

const toCleanString = (value) => String(value || '').trim();
const clampName = (value, fallback) =>
  toCleanString(value || fallback).slice(0, MAX_ANNOUNCEMENT_ATTACHMENT_NAME_LENGTH);

const estimateDataUrlBytes = (dataUrl) => {
  if (!toCleanString(dataUrl)) return 0;
  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) return 0;
  const base64 = dataUrl.slice(commaIndex + 1).replace(/\s+/g, '');
  if (!base64) return 0;
  const padding = (base64.match(/=+$/) || [''])[0].length;
  return Math.floor((base64.length * 3) / 4) - padding;
};

const normalizeAttachmentKind = ({ kind, mimeType }) => {
  const normalizedKind = toCleanString(kind).toLowerCase();
  if (normalizedKind === 'image') return 'image';
  if (normalizedKind === 'file') return 'file';
  return String(mimeType || '').toLowerCase().startsWith('image/') ? 'image' : 'file';
};

const sanitizeAnnouncementAttachments = (rawAttachments) => {
  if (rawAttachments === undefined || rawAttachments === null || rawAttachments === '') {
    return [];
  }

  if (!Array.isArray(rawAttachments)) {
    return [];
  }

  if (rawAttachments.length > MAX_ANNOUNCEMENT_ATTACHMENTS) {
    throw new Error(`You can attach up to ${MAX_ANNOUNCEMENT_ATTACHMENTS} files per announcement.`);
  }

  return rawAttachments.map((item, index) => {
    if (!item || typeof item !== 'object') {
      throw new Error('Invalid attachment payload.');
    }

    const dataUrl = toCleanString(item.dataUrl || item.url);
    if (!DATA_URL_PREFIX.test(dataUrl)) {
      throw new Error('Attachment data is invalid. Please reselect the file and try again.');
    }

    const mimeMatch = dataUrl.match(DATA_URL_PREFIX);
    const mimeType = toCleanString(item.mimeType || mimeMatch?.[1] || 'application/octet-stream');
    const estimatedBytes = estimateDataUrlBytes(dataUrl);
    const declaredBytes = Number(item.size);
    const size = Number.isFinite(declaredBytes) && declaredBytes > 0
      ? Math.floor(declaredBytes)
      : estimatedBytes;

    if (!size || size > MAX_ANNOUNCEMENT_ATTACHMENT_BYTES) {
      const maxMb = Math.floor(MAX_ANNOUNCEMENT_ATTACHMENT_BYTES / (1024 * 1024));
      throw new Error(`Each attachment must be ${maxMb}MB or smaller.`);
    }

    return {
      id: toCleanString(item.id) || `att_${Date.now()}_${index + 1}`,
      name: clampName(item.name, `Attachment ${index + 1}`),
      mimeType,
      kind: normalizeAttachmentKind({ kind: item.kind, mimeType }),
      size,
      dataUrl,
      uploadedAt: item.uploadedAt || new Date().toISOString()
    };
  });
};

const resolveLegacyAttachmentCount = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
};

const toStoredAttachmentList = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === 'object')
    .map((item, index) => {
      const dataUrl = toCleanString(item.dataUrl || item.url);
      const mimeType = toCleanString(item.mimeType || 'application/octet-stream');
      const kind = normalizeAttachmentKind({ kind: item.kind, mimeType });
      const size = resolveLegacyAttachmentCount(item.size);
      return {
        id: toCleanString(item.id) || `att_${index + 1}`,
        name: clampName(item.name, `Attachment ${index + 1}`),
        mimeType,
        kind,
        size,
        dataUrl,
        uploadedAt: item.uploadedAt || null
      };
    })
    .filter((item) => DATA_URL_PREFIX.test(item.dataUrl));
};

const toAttachmentMetaList = (value) =>
  toStoredAttachmentList(value).map(({ dataUrl, ...rest }) => rest);

const toAnnouncementResponse = (announcement) => {
  if (!announcement || typeof announcement !== 'object') return announcement;
  const attachmentMeta = toAttachmentMetaList(announcement.attachments);
  const attachmentsCount = attachmentMeta.length || resolveLegacyAttachmentCount(announcement.attachmentsCount);
  return {
    ...announcement,
    attachments: attachmentMeta,
    attachmentsCount
  };
};

const normalizeAudience = (audience) => {
  if (!audience) {
    return { scope: 'all', filters: {} };
  }
  if (typeof audience === 'string') {
    const lower = audience.toLowerCase();
    const scope = lower.includes('student')
      ? 'students'
      : lower.includes('staff') || lower.includes('office')
        ? 'staff'
        : 'all';
    return { scope, filters: {}, label: audience };
  }
  if (typeof audience === 'object') {
    return {
      scope: audience.scope || 'all',
      filters: audience.filters || {},
      label: audience.label
    };
  }
  return { scope: 'all', filters: {} };
};

const matchesAudience = ({ audience, viewer }) => {
  if (!audience) return true;
  const normalized = normalizeAudience(audience);
  const scope = normalized.scope || 'all';

  if (scope === 'students' && viewer?.userType !== 'student') return false;
  if (scope === 'staff' && viewer?.userType !== 'admin') return false;

  const filters = normalized.filters || {};
  if (viewer?.userType === 'student') {
    if (filters.departments?.length && !filters.departments.includes(viewer.department)) return false;
    if (filters.levels?.length && !filters.levels.includes(viewer.level)) return false;
    if (filters.halls?.length && !filters.halls.includes(viewer.hall)) return false;
    if (filters.genders?.length && !filters.genders.includes(viewer.gender)) return false;
  }
  if (viewer?.userType === 'admin') {
    if (filters.departments?.length && !filters.departments.includes(viewer.department)) return false;
    if (filters.staffTypes?.length) {
      const staffType = viewer.staffType
        ? String(viewer.staffType).toLowerCase()
        : viewer.isLecturer
          ? 'lecturer'
          : 'administrator';
      const matches =
        filters.staffTypes.includes(staffType) ||
        (staffType === 'dual' &&
          (filters.staffTypes.includes('administrator') || filters.staffTypes.includes('lecturer')));
      if (!matches) return false;
    }
    if (filters.roles?.length) {
      const roles = new Set(
        [viewer.activeRole, viewer.mainRole, ...(viewer.roles || [])].filter(Boolean)
      );
      const matches = filters.roles.some((role) => roles.has(role));
      if (!matches) return false;
    }
  }

  return true;
};

const getAnnouncementIdFromMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object') return '';

  const directId =
    metadata.announcementId ||
    metadata.announcementID ||
    metadata.announcement_id;

  if (directId) return String(directId);

  const nestedId = metadata.announcement?.id;
  if (nestedId) return String(nestedId);

  return '';
};

const buildAnnouncementReadMap = async ({ collegeId, userId }) => {
  if (!collegeId || !userId) return new Map();

  const notificationItems = await prisma.notification.findMany({
    where: {
      collegeId,
      userId,
      type: { in: ['announcements', 'announcement_state'] }
    },
    select: {
      read: true,
      updatedAt: true,
      createdAt: true,
      metadata: true
    }
  });

  const readMap = new Map();

  notificationItems.forEach((notification) => {
    const announcementId = getAnnouncementIdFromMetadata(notification.metadata);
    if (!announcementId) return;

    const candidate = {
      isRead: Boolean(notification.read),
      readAt: notification.read ? notification.updatedAt || notification.createdAt || null : null
    };
    const current = readMap.get(announcementId);

    if (!current) {
      readMap.set(announcementId, candidate);
      return;
    }

    if (candidate.isRead && !current.isRead) {
      readMap.set(announcementId, candidate);
      return;
    }

    if (candidate.isRead && current.isRead) {
      const candidateMs = candidate.readAt ? new Date(candidate.readAt).getTime() : 0;
      const currentMs = current.readAt ? new Date(current.readAt).getTime() : 0;
      if (candidateMs > currentMs) {
        readMap.set(announcementId, candidate);
      }
    }
  });

  return readMap;
};

const listAnnouncements = async (req, res) => {
  const collegeId = req.collegeId;
  const items = await prisma.announcement.findMany({
    where: { collegeId },
    orderBy: { createdAt: 'desc' }
  });

  const viewerRecord = await prisma.admin.findFirst({
    where: { id: req.user?.id, collegeId }
  });
  const viewer = viewerRecord ? { ...viewerRecord, userType: 'admin' } : null;
  const filtered = viewer
    ? items.filter((item) => matchesAudience({ audience: item.audience, viewer }))
    : items;
  const responseItems = filtered.map((item) => toAnnouncementResponse(item));

  await trackEvent(req, {
    module: 'announcements',
    action: 'list_viewed',
    entity: 'announcement',
    status: 'success',
    metadata: { count: responseItems.length }
  });
  return res.json(responseItems);
};

const notifyAudience = async ({ collegeId, announcement }) => {
  const normalizedAnnouncement = toAnnouncementResponse(announcement);
  const normalizedAudience = normalizeAudience(announcement?.audience);
  const [students, admins] = await Promise.all([
    prisma.student.findMany({
      where: { collegeId, status: 'active' },
      select: { id: true, department: true, level: true, hall: true, gender: true }
    }),
    prisma.admin.findMany({
      where: { collegeId, status: 'active' },
      select: {
        id: true,
        department: true,
        staffType: true,
        isLecturer: true,
        activeRole: true,
        mainRole: true,
        roles: true
      }
    })
  ]);

  const recipients = [
    ...students
      .filter((student) =>
        matchesAudience({
          audience: normalizedAudience,
          viewer: { ...student, userType: 'student' }
        })
      )
      .map((student) => ({ id: student.id, userType: 'student' })),
    ...admins
      .filter((admin) =>
        matchesAudience({
          audience: normalizedAudience,
          viewer: { ...admin, userType: 'admin' }
        })
      )
      .map((admin) => ({ id: admin.id, userType: 'admin' }))
  ];

  const userIds = recipients.map((item) => item.id);
  if (!userIds.length) return [];

  const roleTargets = Array.isArray(normalizedAudience?.filters?.roles)
    ? normalizedAudience.filters.roles.filter(Boolean)
    : [];

  await prisma.notification.createMany({
    data: recipients.map((recipient) => ({
      collegeId,
      userId: recipient.id,
      title: announcement.title,
      message: announcement.summary || 'New announcement',
      type: 'announcements',
      metadata: {
        announcementId: announcement.id,
        status: announcement.status,
        attachmentsCount: Number(normalizedAnnouncement?.attachmentsCount || 0),
        hasAttachments: Number(normalizedAnnouncement?.attachmentsCount || 0) > 0,
        audience: normalizedAudience,
        audienceScope: normalizedAudience.scope || 'all',
        recipientType: recipient.userType,
        ...(roleTargets.length ? { targetRoles: roleTargets } : {})
      }
    }))
  });
  return userIds;
};

const createAnnouncement = async (req, res) => {
  const collegeId = req.collegeId;
  const { title, summary, audience, scheduleAt, attachments } = req.body;
  if (!title) return res.status(400).json({ message: 'Title is required' });

  let normalizedAttachments = [];
  try {
    normalizedAttachments = sanitizeAnnouncementAttachments(attachments);
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }

  const attachmentsCount = normalizedAttachments.length
    ? normalizedAttachments.length
    : resolveLegacyAttachmentCount(attachments);
  const normalizedAudience = normalizeAudience(audience);
  const nextStatus = scheduleAt ? 'scheduled' : 'draft';

  const announcement = await prisma.announcement.create({
    data: {
      collegeId,
      title,
      summary,
      audience: normalizedAudience,
      status: nextStatus,
      scheduleAt,
      attachmentsCount,
      attachments: normalizedAttachments,
      lastEditedAt: new Date(),
      edits: 0
    }
  });

  await trackEvent(req, {
    module: 'announcements',
    action: 'create',
    entity: 'announcement',
    entityId: announcement.id,
    status: announcement.status || 'draft',
    metadata: { audience: announcement.audience }
  });
  await createAuditLog(req, {
    action: 'ANNOUNCEMENT_CREATED',
    entity: 'announcement',
    entityId: announcement.id,
    metadata: { status: announcement.status, audience: announcement.audience }
  });
  emitRealtime(req, {
    collegeId,
    event: 'announcements:created',
    payload: {
      id: announcement.id,
      title: announcement.title,
      status: announcement.status,
      scheduleAt: announcement.scheduleAt,
      attachmentsCount: announcement.attachmentsCount
    }
  });

  if (announcement.status === 'published') {
    const userIds = await notifyAudience({ collegeId, announcement });
    emitRealtime(req, {
      collegeId,
      event: 'announcements:published',
      payload: { id: announcement.id, title: announcement.title, status: announcement.status },
      userIds
    });
  }

  return res.status(201).json(toAnnouncementResponse(announcement));
};

const updateAnnouncement = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;
  const updates = req.body || {};
  const allowed = [
    'title',
    'summary',
    'audience',
    'status',
    'pinned',
    'publishedAt',
    'scheduleAt',
    'attachmentsCount',
    'attachments',
    'lastEditedAt'
  ];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });

  if (updates.attachments !== undefined) {
    try {
      const normalizedAttachments = sanitizeAnnouncementAttachments(updates.attachments);
      payload.attachments = normalizedAttachments;
      payload.attachmentsCount = normalizedAttachments.length;
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  } else if (updates.attachmentsCount !== undefined) {
    payload.attachmentsCount = resolveLegacyAttachmentCount(updates.attachmentsCount);
  }

  if (payload.audience) {
    payload.audience = normalizeAudience(payload.audience);
  }
  if (Object.keys(payload).length > 0 && updates.edits !== undefined) {
    payload.edits = updates.edits;
  }

  const existing = await prisma.announcement.findFirst({ where: { id, collegeId } });
  if (!existing) return res.status(404).json({ message: 'Announcement not found' });
  const announcement = await prisma.announcement.update({
    where: { id },
    data: payload
  });

  await trackEvent(req, {
    module: 'announcements',
    action: 'update',
    entity: 'announcement',
    entityId: announcement.id,
    status: announcement.status || 'draft'
  });
  await createAuditLog(req, {
    action: 'ANNOUNCEMENT_UPDATED',
    entity: 'announcement',
    entityId: announcement.id,
    metadata: { status: announcement.status }
  });
  emitRealtime(req, {
    collegeId,
    event: 'announcements:updated',
    payload: {
      id: announcement.id,
      title: announcement.title,
      status: announcement.status,
      pinned: announcement.pinned,
      attachmentsCount: announcement.attachmentsCount
    }
  });
  if (announcement.status === 'published') {
    const userIds = await notifyAudience({ collegeId, announcement });
    emitRealtime(req, {
      collegeId,
      event: 'announcements:published',
      payload: { id: announcement.id, title: announcement.title, status: announcement.status },
      userIds
    });
  }

  return res.json(toAnnouncementResponse(announcement));
};

const feedAnnouncements = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const now = new Date();
  const scheduled = await prisma.announcement.findMany({
    where: { collegeId, status: 'scheduled', scheduleAt: { lte: now } }
  });
  await prisma.announcement.updateMany({
    where: { collegeId, status: 'scheduled', scheduleAt: { lte: now } },
    data: { status: 'published', publishedAt: now }
  });
  if (scheduled.length) {
    for (const announcement of scheduled) {
      const published = { ...announcement, status: 'published' };
      const userIds = await notifyAudience({ collegeId, announcement: published });
      emitRealtime(req, {
        collegeId,
        event: 'announcements:published',
        payload: { id: announcement.id, title: announcement.title, status: 'published' },
        userIds
      });
    }
  }

  const items = await prisma.announcement.findMany({
    where: { collegeId, status: 'published' },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }]
  });

  let viewer = null;
  if (req.user?.userType === 'student') {
    viewer = await prisma.student.findFirst({ where: { id: req.user.id, collegeId } });
  } else if (req.user?.userType === 'admin') {
    viewer = await prisma.admin.findFirst({ where: { id: req.user.id, collegeId } });
  }

  const filtered = items.filter((item) => matchesAudience({ audience: item.audience, viewer }));
  const readMap = await buildAnnouncementReadMap({ collegeId, userId });
  const enriched = filtered.map((item) => {
    const responseItem = toAnnouncementResponse(item);
    const state = readMap.get(String(item.id));
    return {
      ...responseItem,
      isRead: Boolean(state?.isRead),
      readAt: state?.readAt || null
    };
  });
  await trackEvent(req, {
    module: 'announcements',
    action: 'feed_viewed',
    entity: 'announcement',
    status: 'success',
    metadata: {
      count: enriched.length,
      unreadCount: enriched.filter((item) => !item.isRead).length
    }
  });
  return res.json(enriched);
};

const getAnnouncementAttachments = async (req, res) => {
  const collegeId = req.collegeId;
  const { id } = req.params;

  const announcement = await prisma.announcement.findFirst({
    where: { id, collegeId }
  });
  if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

  let viewer = null;
  if (req.user?.userType === 'student') {
    viewer = await prisma.student.findFirst({ where: { id: req.user.id, collegeId } });
    if (announcement.status !== 'published') {
      return res.status(403).json({ message: 'Announcement attachments are unavailable.' });
    }
  } else if (req.user?.userType === 'admin') {
    viewer = await prisma.admin.findFirst({ where: { id: req.user.id, collegeId } });
  }

  if (!matchesAudience({ audience: announcement.audience, viewer })) {
    return res.status(403).json({ message: 'You do not have access to this announcement.' });
  }

  const attachments = toStoredAttachmentList(announcement.attachments);
  await trackEvent(req, {
    module: 'announcements',
    action: 'attachments_viewed',
    entity: 'announcement',
    entityId: announcement.id,
    status: 'success',
    metadata: { count: attachments.length }
  });

  return res.json({
    id: announcement.id,
    attachmentsCount: attachments.length,
    attachments
  });
};

const markRead = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const { id } = req.params;
  const announcement = await prisma.announcement.findFirst({ where: { id, collegeId } });
  if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

  const announcementNotifications = await prisma.notification.findMany({
    where: {
      collegeId,
      userId,
      type: { in: ['announcements', 'announcement_state'] }
    }
  });

  const matchingNotificationIds = announcementNotifications
    .filter((notification) => String(getAnnouncementIdFromMetadata(notification.metadata)) === String(id))
    .map((notification) => notification.id);
  const alreadyRead = announcementNotifications.some(
    (notification) =>
      String(getAnnouncementIdFromMetadata(notification.metadata)) === String(id) &&
      Boolean(notification.read)
  );

  const updatePayload = {
    views: (announcement.views || 0) + 1
  };
  if (!alreadyRead) {
    updatePayload.reads = (announcement.reads || 0) + 1;
  }

  await prisma.announcement.update({
    where: { id },
    data: updatePayload
  });

  if (matchingNotificationIds.length > 0) {
    await prisma.notification.updateMany({
      where: {
        id: { in: matchingNotificationIds },
        collegeId,
        userId
      },
      data: { read: true }
    });
  } else if (userId) {
    // Backfill per-user read state for announcements that predate notification records.
    await prisma.notification.create({
      data: {
        collegeId,
        userId,
        title: null,
        message: null,
        type: 'announcement_state',
        read: true,
        metadata: {
          announcementId: announcement.id,
          synthetic: true
        }
      }
    });
  }

  await trackEvent(req, {
    module: 'announcements',
    action: 'read',
    entity: 'announcement',
    entityId: announcement.id,
    status: 'success'
  });
  await createAuditLog(req, {
    action: 'ANNOUNCEMENT_READ',
    entity: 'announcement',
    entityId: announcement.id,
    metadata: { readerId: req.user?.id }
  });
  emitRealtime(req, {
    collegeId,
    event: 'announcements:read',
    payload: { id: announcement.id, userId: req.user?.id }
  });
  return res.json({ success: true });
};

module.exports = {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  feedAnnouncements,
  getAnnouncementAttachments,
  markRead
};
