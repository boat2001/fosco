const { Server } = require('socket.io');
const { verifyAccessToken } = require('./utils/tokens');
const { getUserModel } = require('./utils/userModel');
const { startSchedulers } = require('./services/scheduler');
const isSocketSessionActive = async (payload) => {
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

const attachRuntime = (server, app, env) => {
  const io = new Server(server, {
    cors: {
      origin:
        env.corsOrigins && env.corsOrigins.length > 0
          ? env.corsOrigins
          : process.env.NODE_ENV === 'production'
            ? []
            : '*'
    }
  });

  io.on('connection', (socket) => {
    socket.on('bind-session', async (token) => {
      if (!token || typeof token !== 'string') return;
      try {
        const payload = verifyAccessToken(token);
        const active = await isSocketSessionActive(payload);
        if (!active) return;
        if (payload?.collegeId) socket.join(`college:${payload.collegeId}`);
        if (payload?.id) socket.join(`user:${payload.id}`);
      } catch (error) {
        // ignore invalid tokens
      }
    });

    socket.on('join', (room) => {
      if (!room || typeof room !== 'string') return;
      if (room.startsWith('college:') || room.startsWith('user:')) {
        socket.join(room);
      }
    });
  });


  app.set('io', io);
  const stopSchedulers = startSchedulers(app);
  return { io, stopSchedulers };
};
module.exports = { attachRuntime };
