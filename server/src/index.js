import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
// One environment file for both backend modules; platform variables take priority.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
dotenv.config();
const { loadEnv } = await import('../../colport/backend/src/config/env.js');
const env = loadEnv();
const { default: app } = await import('./app.js');
const { default: colportApp } = await import('../../colport/backend/src/app.js');
const { connectDb, closeAllConnections } = await import('../../colport/backend/src/config/db.js');
const { attachRuntime } = await import('../../colport/backend/src/runtime.js');
const { pool } = await import('./db.js');
await connectDb();
const server = createServer(app);
const { io, stopSchedulers } = attachRuntime(server, colportApp, env);
let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  stopSchedulers();
  await new Promise(resolve => io.close(resolve));
  if (server.listening) await new Promise(resolve => server.close(resolve));
  await Promise.all([closeAllConnections(), pool.end()]);
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => shutdown().catch(console.error));
server.on('error', async error => { console.error(error); await shutdown(); process.exitCode = 1; });
server.listen(env.port, () => console.log('FOSCO backend listening on http://localhost:' + env.port));
