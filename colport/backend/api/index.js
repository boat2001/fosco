/*
 * Vercel serverless entry: every request is rewritten here (see vercel.json).
 * Locally, src/server.js runs the same app with socket.io and the scheduler;
 * neither is needed here — realtime emits are skipped when no socket server is
 * attached, and due announcements are published when they are next listed.
 */
const { loadEnv } = require('../src/config/env');

loadEnv();

module.exports = require('../src/app');
