import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createHmac } from 'node:crypto';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Never connect to an existing database or use real payment credentials.
process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test';
process.env.COLPORT_DATABASE_URL = process.env.DATABASE_URL;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration-website-secret';
process.env.JWT_ACCESS_SECRET = 'integration-access-secret';
process.env.JWT_REFRESH_SECRET = 'integration-refresh-secret';
process.env.PAYSTACK_WEBHOOK_SECRET = 'integration-webhook-secret';
process.env.CORS_ORIGINS = 'http://localhost:5173';
const { default: app } = await import('../server/src/app.js');
const { default: colport } = await import('../colport/backend/src/app.js');
const { attachRuntime } = await import('../colport/backend/src/runtime.js');
const { closeAllConnections } = await import('../colport/backend/src/config/db.js');
const { pool } = await import('../server/src/db.js');
const server = createServer(app);
const { io, stopSchedulers } = attachRuntime(server, colport, { corsOrigins: ['http://localhost:5173'] });
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const backend = 'http://127.0.0.1:' + server.address().port;
let checks = 0;
async function request(base, route, status, match, options) {
  console.log('Checking ' + route);
  const response = await fetch(base + route, { ...options, signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, status, route);
  const body = await response.text();
  if (match) assert.match(body, match, route);
  checks++;
  return body;
}
let frontend;
try {
  for (const [route, match] of [['/', /Foso/i], ['/howfar/login', /Howfar/], ['/howfar/handoff', /Howfar/], ['/adboard/', /Adboard/], ['/adboard/handoff', /Adboard/], ['/lekcha/', /Lekcha/], ['/lekcha/handoff', /Lekcha/]]) {
    const html = await request(backend, route, 200, match);
    for (const asset of html.matchAll(/(?:src|href)="([^" ]+\.(?:js|css|png))"/g)) {
      if (asset[1].startsWith('/')) await request(backend, asset[1], 200);
    }
  }
  await request(backend, '/api/health', 200, /"ok":true/);
  await request(backend, '/api/colport/health', 200, /"status":"ok"/);
  await request(backend, '/api/colport/api/users/me', 401);
  await request(backend, '/api/admin/me', 401);
  await request(backend, '/api/colport/api/not-a-route', 404, /Route not found/);
  await request(backend, '/api/not-a-route', 404, /Unknown endpoint/);
  const body = '{ "event": "integration.ignored", "data": {} }';
  const signature = createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET).update(body).digest('hex');
  await request(backend, '/api/colport/api/payments/webhook', 200, /"received":true/, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': signature }, body });
  await request(backend, '/api/colport/api/payments/webhook', 401, /Invalid signature/, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': 'invalid' }, body });
  await request(backend, '/socket.io/?EIO=4&transport=polling', 200, /"sid"/);
  console.log('Production routes, raw webhook signatures and Socket.IO passed. Starting frontend...');
  frontend = spawn(process.execPath, ['scripts/dev-frontend.mjs'], { cwd: root, env: { ...process.env, FRONTEND_PORT: '0', BACKEND_URL: backend }, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  frontend.stdout.on('data', chunk => { output += chunk; });
  frontend.stderr.on('data', chunk => { output += chunk; });
  const deadline = Date.now() + 45000;
  while (!/FOSCO frontend: http:\/\/localhost:\d+/.test(output)) {
    if (frontend.exitCode !== null || Date.now() > deadline) throw Error('Frontend failed to start: ' + output);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  console.log('Shared frontend started.');
  const origin = output.match(/FOSCO frontend: (http:\/\/localhost:\d+)/)[1].replace('localhost', '127.0.0.1');
  for (const [route, match] of [['/', /Foso/i], ['/howfar/login', /Howfar/], ['/adboard/handoff', /Adboard/], ['/howfar/src/main.jsx', /react/], ['/adboard/src/main.jsx', /react/], ['/lekcha/login', /Lekcha/], ['/lekcha/src/main.jsx', /react/], ['/howfar/fosco.png', null], ['/adboard/fosco.png', null], ['/lekcha/fosco.png', null]]) await request(origin, route, 200, match);
  await request(origin, '/api/health', 200, /"ok":true/);
  await request(origin, '/api/colport/health', 200, /"status":"ok"/);
  await request(origin, '/socket.io/?EIO=4&transport=polling', 200, /"sid"/);
  console.log(checks + ' unified frontend/backend integration checks passed.');
} finally {
  if (frontend && frontend.exitCode === null) { const stopped = once(frontend, 'exit'); frontend.kill(); await stopped; }
  stopSchedulers();
  await new Promise(resolve => io.close(resolve));
  if (server.listening) await new Promise(resolve => server.close(resolve));
  await Promise.all([closeAllConnections(), pool.end()]);
}
