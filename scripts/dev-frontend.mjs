import express from 'express';
import { createServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
const server = createServer(app);
const instances = [];
// Forward APIs and websocket upgrades to the single backend.
const { createProxyMiddleware } = await import('http-proxy-middleware');
// pathFilter matters: with `ws: true` the proxy subscribes to *every* websocket
// upgrade on the server after its first request. Unfiltered, it would also grab
// Vite's /hmr sockets and send them to the backend, which drops them, and Vite
// then reloads the page in an endless loop.
const proxy = createProxyMiddleware({
  target: process.env.BACKEND_URL || 'http://localhost:4001',
  ws: true,
  pathFilter: ['/api', '/uploads', '/socket.io'],
});
app.use((req, res, next) => /^\/(api|uploads|socket\.io)(\/|$)/.test(req.url) ? proxy(req, res, next) : next());
server.on('upgrade', (req, socket, head) => { if (req.url.startsWith('/socket.io')) proxy.upgrade(req, socket, head); });
for (const [dir, name] of [['colport/howfar', 'howfar'], ['colport/adboard', 'adboard'], ['colport/lekcha', 'lekcha'], ['client', '']]) {
  const vite = await createViteServer({
    root: path.join(root, dir),
    configFile: path.join(root, dir, 'vite.config.js'),
    server: { middlewareMode: true, hmr: { server, path: name ? '/' + name + '/hmr' : '/hmr' } },
    define: name ? { 'import.meta.env.VITE_API_BASE_URL': JSON.stringify('/api/colport/api'), 'import.meta.env.VITE_COLLEGE_NAME': JSON.stringify('Foso College of Education'), 'import.meta.env.VITE_COLLEGE_LOGO': JSON.stringify('/' + name + '/fosco.png') } : {
      'import.meta.env.VITE_COLPORT_API_URL': JSON.stringify('/api/colport/api'),
      'import.meta.env.VITE_HOWFAR_URL': JSON.stringify('/howfar'),
      'import.meta.env.VITE_ADBOARD_URL': JSON.stringify('/adboard'),
      'import.meta.env.VITE_LEKCHA_URL': JSON.stringify('/lekcha'),
    },
  });
  instances.push(vite);
  app.use((req, res, next) => {
    const pathname = req.url.split('?')[0];
    if (name && pathname === '/' + name) return res.redirect(307, '/' + name + '/');
    if (name && !pathname.startsWith('/' + name + '/')) return next();
    vite.middlewares(req, res, next);
  });
}
server.listen(Number(process.env.FRONTEND_PORT ?? 4000), '0.0.0.0', () => {
  const port = server.address().port;
  console.log(`FOSCO frontend: http://localhost:${port}`);
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter(address => address && !address.internal && (address.family === 'IPv4' || address.family === 4));
  for (const { address } of addresses) console.log(`Phone preview: http://${address}:${port}`);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
  await Promise.all(instances.map(vite => vite.close()));
  server.close();
});
