const { prisma } = require('../config/db');
const { trackEvent } = require('../utils/trackEvent');
const { emitRealtime } = require('../utils/realtime');

const LECTURER_STAFF_TYPES = new Set(['lecturer', 'dual']);

const normalizePresenceStatus = (status) => {
  const value = String(status || '').toLowerCase();
  if (value === 'online' || value === 'active') return 'online';
  if (value === 'away' || value === 'busy') return 'away';
  return 'offline';
};

const normalizeThreadType = (type, participantsCount) => {
  const value = String(type || '').toLowerCase();
  if (value === 'feedback') return 'feedback';
  if (value === 'group') return 'group';
  if (value === 'direct') return 'direct';
  return participantsCount > 2 ? 'group' : 'direct';
};

const sameParticipants = (threadParticipants = [], targetParticipants = []) => {
  const left = Array.from(new Set(threadParticipants));
  const right = Array.from(new Set(targetParticipants));
  if (left.length !== right.length) return false;
  return right.every((item) => left.includes(item));
};

const mapThreadPayload = (thread) => ({
  ...thread,
  mode: thread.type === 'feedback' ? 'feedback' : 'chat'
});

const toDisplayName = (record, fallback = 'Member') =>
  `${record?.firstName || ''} ${record?.lastName || ''}`.trim() || record?.email || fallback;

const resolveParticipantDirectory = async ({ collegeId, participantIds = [] }) => {
  const ids = Array.from(new Set(participantIds.filter(Boolean)));
  if (!ids.length) return new Map();

  const [students, admins] = await Promise.all([
    prisma.student.findMany({
      where: { collegeId, id: { in: ids } },
      select: { id: true, firstName: true, lastName: true, email: true }
    }),
    prisma.admin.findMany({
      where: { collegeId, id: { in: ids } },
      select: { id: true, firstName: true, lastName: true, email: true }
    })
  ]);

  return new Map(
    [...students, ...admins].map((record) => [
      record.id,
      { id: record.id, name: toDisplayName(record) }
    ])
  );
};

const resolveAdminRole = (admin) => {
  const isLecturer =
    Boolean(admin.isLecturer) ||
    LECTURER_STAFF_TYPES.has(String(admin.staffType || '').toLowerCase()) ||
    String(admin.activeRole || '').toLowerCase() === 'lecturer';

  if (isLecturer) {
    return {
      role: 'Lecturer',
      roleKey: 'lecturer',
      channelType: 'chat'
    };
  }

  return {
    role: 'Admin',
    roleKey: 'admin',
    channelType: 'feedback'
  };
};

const listThreads = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const where = { collegeId };
  if (userId) where.participants = { has: userId };

  const items = await prisma.chatThread.findMany({
    where,
    orderBy: { updatedAt: 'desc' }
  });

  await trackEvent(req, {
    module: 'chat',
    action: 'threads_viewed',
    entity: 'chat_thread',
    status: 'success',
    metadata: { count: items.length }
  });

  return res.json(items.map(mapThreadPayload));
};

const createThread = async (req, res) => {
  const collegeId = req.collegeId;
  const currentUserId = req.user?.id;
  const { participantId, participantIds, name, type } = req.body;

  if (!currentUserId) {
    return res.status(400).json({ message: 'User not found' });
  }

  const requestedParticipants = Array.isArray(participantIds)
    ? participantIds.filter(Boolean)
    : participantId
      ? [participantId]
      : [];

  if (!requestedParticipants.length && !name) {
    return res.status(400).json({ message: 'participantId or name required' });
  }

  const participants = Array.from(new Set([currentUserId, ...requestedParticipants]));
  const threadType = normalizeThreadType(type, participants.length);
  const participantDirectory = await resolveParticipantDirectory({
    collegeId,
    participantIds: requestedParticipants
  });

  if (participantDirectory.size !== requestedParticipants.length) {
    return res.status(400).json({ message: 'One or more recipients could not be found.' });
  }

  if ((threadType === 'direct' || threadType === 'feedback') && participants.length !== 2) {
    return res.status(400).json({ message: 'Direct/feedback thread requires exactly one recipient' });
  }

  if (participants.length < 1) {
    return res.status(400).json({ message: 'At least one participant required' });
  }

  if (threadType === 'direct' || threadType === 'feedback') {
    const existingCandidates = await prisma.chatThread.findMany({
      where: {
        collegeId,
        type: threadType,
        participants: { hasEvery: participants }
      },
      orderBy: { updatedAt: 'desc' },
      take: 10
    });

    const existing = existingCandidates.find((item) =>
      sameParticipants(item.participants, participants)
    );

    if (existing) {
      await trackEvent(req, {
        module: 'chat',
        action: 'thread_reused',
        entity: 'chat_thread',
        entityId: existing.id,
        status: existing.type
      });
      return res.json(mapThreadPayload(existing));
    }
  }

  const thread = await prisma.chatThread.create({
    data: {
      collegeId,
      name:
        name ||
        (threadType === 'feedback'
          ? `Feedback - ${participantDirectory.get(requestedParticipants[0])?.name || 'Conversation'}`
          : threadType === 'group'
            ? 'Group'
            : participantDirectory.get(requestedParticipants[0])?.name || 'Conversation'),
      type: threadType,
      participants
    }
  });

  await trackEvent(req, {
    module: 'chat',
    action: 'thread_created',
    entity: 'chat_thread',
    entityId: thread.id,
    status: thread.type
  });

  return res.status(201).json(mapThreadPayload(thread));
};

const listMessages = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const { id } = req.params;

  const thread = await prisma.chatThread.findFirst({ where: { id, collegeId } });
  if (!thread) return res.status(404).json({ message: 'Thread not found' });
  if (userId && !thread.participants?.includes(userId)) {
    return res.status(403).json({ message: 'Thread access denied' });
  }

  const messages = await prisma.chatMessage.findMany({
    where: { collegeId, threadId: id },
    orderBy: { createdAt: 'asc' }
  });

  await trackEvent(req, {
    module: 'chat',
    action: 'messages_viewed',
    entity: 'chat_message',
    entityId: id,
    status: 'success',
    metadata: { count: messages.length }
  });

  return res.json(messages);
};

const sendMessage = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const { id } = req.params;
  const { text } = req.body;

  if (!text || !String(text).trim()) {
    return res.status(400).json({ message: 'Message text required' });
  }

  const thread = await prisma.chatThread.findFirst({ where: { id, collegeId } });
  if (!thread) return res.status(404).json({ message: 'Thread not found' });
  if (userId && !thread.participants?.includes(userId)) {
    return res.status(403).json({ message: 'Thread access denied' });
  }

  const cleanText = String(text).trim();
  const message = await prisma.chatMessage.create({
    data: {
      collegeId,
      threadId: id,
      senderId: userId || 'user',
      text: cleanText
    }
  });

  await prisma.chatThread.update({
    where: { id },
    data: {
      lastMessage: {
        text: cleanText,
        createdAt: message.createdAt,
        senderId: message.senderId
      }
    }
  });

  await trackEvent(req, {
    module: 'chat',
    action: 'message_sent',
    entity: 'chat_message',
    entityId: message.id,
    status: 'sent',
    metadata: { threadId: id, threadType: thread.type }
  });

  emitRealtime(req, {
    collegeId,
    event: 'chat:message_sent',
    payload: {
      threadId: id,
      threadType: thread.type,
      message: {
        id: message.id,
        senderId: message.senderId,
        text: message.text,
        createdAt: message.createdAt
      }
    },
    userIds: thread.participants || []
  });

  return res.status(201).json(message);
};

const listGroups = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const groups = await prisma.chatThread.findMany({
    where: { collegeId, type: 'group' },
    orderBy: { updatedAt: 'desc' }
  });

  await trackEvent(req, {
    module: 'chat',
    action: 'groups_viewed',
    entity: 'chat_thread',
    status: 'success',
    metadata: { count: groups.length }
  });

  const payload = groups.map((group) => ({
    id: group.id,
    name: group.name,
    members: group.participants?.length || 0,
    joined: userId ? group.participants?.includes(userId) : false,
    lastMessage: group.lastMessage?.text || ''
  }));

  return res.json(payload);
};

const listMembers = async (req, res) => {
  const collegeId = req.collegeId;
  const currentUserId = req.user?.id;

  const [students, admins] = await Promise.all([
    prisma.student.findMany({
      where: { collegeId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        department: true,
        program: true,
        level: true,
        hall: true
      }
    }),
    prisma.admin.findMany({
      where: { collegeId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        department: true,
        title: true,
        isLecturer: true,
        staffType: true,
        activeRole: true
      }
    })
  ]);

  const studentMembers = students.map((student) => ({
    id: student.id,
    name: `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email,
    role: 'Student',
    roleKey: 'student',
    userType: 'student',
    channelType: 'chat',
    status: normalizePresenceStatus(student.status),
    hall: student.hall || '',
    course: student.program || student.department || '',
    level: student.level || '',
    department: student.department || student.program || '',
    subtitle: [student.program || student.department, student.level].filter(Boolean).join(' - ')
  }));

  const adminMembers = admins.map((admin) => {
    const meta = resolveAdminRole(admin);
    return {
      id: admin.id,
      name: `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || admin.email,
      role: meta.role,
      roleKey: meta.roleKey,
      userType: 'admin',
      channelType: meta.channelType,
      status: normalizePresenceStatus(admin.status),
      hall: '',
      course: admin.department || '',
      level: '',
      department: admin.department || '',
      subtitle: admin.title || meta.role
    };
  });

  const members = [...studentMembers, ...adminMembers]
    .filter((member) => member.id !== currentUserId)
    .sort((left, right) => left.name.localeCompare(right.name));

  await trackEvent(req, {
    module: 'chat',
    action: 'members_viewed',
    entity: 'chat_member',
    status: 'success',
    metadata: { count: members.length }
  });

  return res.json(members);
};

const toggleGroupMembership = async (req, res) => {
  const collegeId = req.collegeId;
  const userId = req.user?.id;
  const { id } = req.params;
  const { join } = req.body;
  if (!userId) return res.status(400).json({ message: 'User not found' });

  const group = await prisma.chatThread.findFirst({ where: { id, collegeId, type: 'group' } });
  if (!group) return res.status(404).json({ message: 'Group not found' });

  const isMember = group.participants?.includes(userId);
  let participants = group.participants || [];
  if (join && !isMember) {
    participants = Array.from(new Set([...participants, userId]));
  }
  if (!join && isMember) {
    participants = participants.filter((member) => member !== userId);
  }

  await prisma.chatThread.update({
    where: { id },
    data: { participants }
  });

  await trackEvent(req, {
    module: 'chat',
    action: join ? 'group_joined' : 'group_left',
    entity: 'chat_thread',
    entityId: group.id,
    status: join ? 'joined' : 'left'
  });

  return res.json({ success: true, joined: join });
};

module.exports = {
  listThreads,
  createThread,
  listMessages,
  sendMessage,
  listGroups,
  listMembers,
  toggleGroupMembership
};
