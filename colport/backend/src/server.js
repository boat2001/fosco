const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const nodeEnv = process.env.NODE_ENV || 'development';
for (const envPath of [process.env.DOTENV_PATH, path.resolve(__dirname, '../.env.' + nodeEnv), path.resolve(__dirname, '../.env')].filter(Boolean)) {
  if (fs.existsSync(envPath)) dotenv.config({ path: envPath });
}
const { createServer } = require('http');
const { loadEnv } = require('./config/env');
const { connectDb, closeAllConnections } = require('./config/db');
const { attachRuntime } = require('./runtime');
async function start() {
  const env = loadEnv();
  await connectDb();
  const app = require('./app');
  const server = createServer(app);
  const { io, stopSchedulers } = attachRuntime(server, app, env);
  let closing = false;
  async function shutdown() {
    if (closing) return;
    closing = true;
    stopSchedulers();
    await new Promise(resolve => io.close(resolve));
    if (server.listening) await new Promise(resolve => server.close(resolve));
    await closeAllConnections();
  }
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => shutdown().catch(console.error));
  server.on('error', async error => { console.error(error); await shutdown(); process.exitCode = 1; });
  server.listen(env.port, () => console.log('Standalone Colport backend on port ' + env.port + '. Use root npm start for the unified backend.'));
}
start().catch(error => { console.error('Failed to start server', error); process.exitCode = 1; });
