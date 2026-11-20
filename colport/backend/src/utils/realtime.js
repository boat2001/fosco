const emitRealtime = (req, { collegeId, event, payload, userIds = [], rooms = [] }) => {
  const io = req.app?.get('io');
  if (!io || !collegeId || !event) return;

  const enriched = {
    ...(payload || {}),
    collegeId,
    emittedAt: new Date().toISOString()
  };

  io.to(`college:${collegeId}`).emit(event, enriched);
  rooms.forEach((room) => io.to(room).emit(event, enriched));
  userIds.filter(Boolean).forEach((userId) => {
    io.to(`user:${userId}`).emit(event, enriched);
  });
};

module.exports = { emitRealtime };
