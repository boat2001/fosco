const { verifyAccessToken } = require('../utils/tokens');
const { getUserModel } = require('../utils/userModel');

const getToken = (req) => {
  const header = req.header('Authorization') || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
};

const isSessionActive = async (payload) => {
  if (!payload?.id || !payload?.userType || !payload?.sessionId) {
    return false;
  }

  const Model = getUserModel(payload.userType);
  if (!Model) return false;

  const user = await Model.findUnique({
    where: { id: payload.id },
    select: { settings: true }
  });
  if (!user) return false;

  const sessions = Array.isArray(user.settings?.sessions) ? user.settings.sessions : [];
  return sessions.some((session) => session?.id === payload.sessionId);
};

const requireAuth = async (req, res, next) => {
  const token = getToken(req);
  if (!token) {
    return res.status(401).json({ message: 'Missing access token' });
  }
  try {
    const payload = verifyAccessToken(token);
    const active = await isSessionActive(payload);
    if (!active) {
      return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    }
    req.user = payload;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const optionalAuth = async (req, res, next) => {
  const token = getToken(req);
  if (!token) return next();
  try {
    const payload = verifyAccessToken(token);
    const active = await isSessionActive(payload);
    if (active) {
      req.user = payload;
    }
  } catch (error) {
    // ignore
  }
  return next();
};

module.exports = { requireAuth, optionalAuth };
