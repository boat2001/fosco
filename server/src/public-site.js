import express from 'express';
import { fileURLToPath } from 'node:url';
import { accessSync } from 'node:fs';

const root = fileURLToPath(new URL('../../client/dist/', import.meta.url));
accessSync(root + 'index.html');
const app = express();
app.disable('x-powered-by');
app.get('/api/health', (_req, res) => res.json({ ok: true, mode: 'public-site' }));
app.use('/api', (_req, res) => res.status(503).json({ error: 'Online services are temporarily unavailable.' }));
// Keep bookmarks on the current library until the replacement is approved.
app.get(['/library', '/library/*', '/library-policy'], (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.redirect(302, process.env.VITE_LIBRARY_URL || 'https://library.fosco.edu.gh/');
});
app.use(express.static(root));
app.get('*', (req, res) => {
  if (!req.accepts('html') || /^\/(assets|media|fonts|uploads)\//.test(req.path)) {
    return res.sendStatus(404);
  }
  res.sendFile('index.html', { root });
});
app.listen(Number(process.env.PORT || 4000), '0.0.0.0');
