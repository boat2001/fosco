import express from 'express';
import { createServer } from 'node:http';
import { createServer as createViteServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
const server = createServer(app);
const instances = [];
// Forward APIs and websocket upgrades to the single backend.
const { createProxyMiddleware } = await import('http-proxy-middleware');
const proxy = createProxyMiddleware({ target: process.env.BACKEND_URL || 'http://localhost:4000', ws: true });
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
server.listen(Number(process.env.FRONTEND_PORT ?? 5173), '127.0.0.1', () => console.log('FOSCO frontend: http://localhost:' + server.address().port + ' (/, /howfar, /adboard, /lekcha)'));
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
  await Promise.all(instances.map(vite => vite.close()));
  server.close();
});
