const { prisma } = require('../config/db');
const { getUserModel } = require('../utils/userModel');
const { trackEvent } = require('../utils/trackEvent');

const stripSensitive = (user) => {
  if (!user) return user;
  const { passwordHash, ...safe } = user;
  return safe;
};

const attachCollege = async (user) => {
  if (!user?.collegeId) return user;
  if (!prisma?.college?.findUnique) return user;
  const college = await prisma.college.findUnique({ where: { code: user.collegeId } });
  return { ...user, college };
};

const getMe = async (req, res) => {
  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  await trackEvent(req, {
    module: 'users',
    action: 'profile_viewed',
    entity: req.user?.userType,
    entityId: user.id,
    status: 'success'
  });
  const safeUser = stripSensitive(user);
  const hydratedUser = await attachCollege(safeUser);
  return res.json(hydratedUser);
};

const updateMe = async (req, res) => {
  const updates = req.body || {};
  const allowedByType = {
    admin: ['firstName', 'lastName', 'title', 'phone', 'department', 'bio', 'staffType'],
    student: [
      'firstName',
      'lastName',
      'title',
      'phone',
      'department',
      'program',
      'programme',
      'level',
      'indexNo',
      'applicationNumber',
      'year',
      'gender',
      'hall',
      'cohortYear',
      'admissionStatus',
      'bio'
    ]
  };
  const allowed = allowedByType[req.user?.userType] || [];
  const payload = {};
  allowed.forEach((key) => {
    if (updates[key] !== undefined) payload[key] = updates[key];
  });

  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.update({
    where: { id: req.user.id },
    data: payload
  });

  await trackEvent(req, {
    module: 'users',
    action: 'profile_updated',
    entity: req.user?.userType,
    entityId: user.id,
    status: 'success',
    metadata: payload
  });

  const safeUser = stripSensitive(user);
  const hydratedUser = await attachCollege(safeUser);
  return res.json(hydratedUser);
};

const buildSettingsPayload = (user) => {
  const settings = user.settings || {};
  return {
    ...settings,
    profile: settings.profile || {
      fullName: `${user.title ? `${user.title} ` : ''}${user.firstName || ''} ${user.lastName || ''}`.trim(),
      email: user.email,
      phone: user.phone || '',
      department: user.department || ''
    },
    sessions: settings.sessions || []
  };
};

const getSettings = async (req, res) => {
  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  await trackEvent(req, {
    module: 'settings',
    action: 'settings_viewed',
    entity: req.user?.userType,
    entityId: user.id,
    status: 'success'
  });
  return res.json(buildSettingsPayload(stripSensitive(user)));
};

const updateSettings = async (req, res) => {
  const updates = req.body || {};
  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  const updated = await Model.update({
    where: { id: req.user.id },
    data: { settings: { ...(user.settings || {}), ...(updates || {}) } }
  });
  await trackEvent(req, {
    module: 'settings',
    action: 'settings_updated',
    entity: req.user?.userType,
    entityId: updated.id,
    status: 'success'
  });
  return res.json(buildSettingsPayload(updated));
};

const getSessions = async (req, res) => {
  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  await trackEvent(req, {
    module: 'security',
    action: 'sessions_viewed',
    entity: req.user?.userType,
    entityId: user.id,
    status: 'success'
  });
  return res.json(user.settings?.sessions || []);
};

const revokeSession = async (req, res) => {
  const { id } = req.params;
  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  const sessions = user.settings?.sessions || [];
  await Model.update({
    where: { id: req.user.id },
    data: {
      settings: {
        ...(user.settings || {}),
        sessions: sessions.filter((session) => session.id !== id)
      }
    }
  });
  await trackEvent(req, {
    module: 'security',
    action: 'session_revoked',
    entity: req.user?.userType,
    entityId: req.user.id,
    status: 'success',
    metadata: { sessionId: id }
  });
  return res.json({ success: true });
};

const deleteMe = async (req, res) => {
  const Model = getUserModel(req.user?.userType);
  if (!Model) return res.status(400).json({ message: 'Invalid user type' });
  const user = await Model.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ message: 'User not found' });
  await Model.update({
    where: { id: req.user.id },
    data: { status: 'deleted', deletedAt: new Date() }
  });
  await trackEvent(req, {
    module: 'users',
    action: 'account_deleted',
    entity: req.user?.userType,
    entityId: req.user.id,
    status: 'deleted'
  });
  return res.json({ success: true });
};

module.exports = {
  getMe,
  updateMe,
  getSettings,
  updateSettings,
  getSessions,
  revokeSession,
  deleteMe
};
