import express from 'express';
import colportApp from '../../colport/backend/src/app.js';
import compression from 'compression';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { router as contentRouter } from './routes/content.js';
import { router as adminRouter } from './routes/admin.js';
import { router as libraryRouter, admin as libraryAdminRouter } from './routes/library.js';
import { MEDIA_DIR, UPLOAD_DIR } from './paths.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', '..');
const CLIENT_DIST = path.join(ROOT, 'client', 'dist');


const app = express();

// Behind Vercel's proxy; needed for secure cookies and per-client rate limits.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://translate.google.com', 'https://translate.googleapis.com'],
        // React writes element styles through CSSOM, but the page still carries a
        // handful of style attributes that need this.
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://www.gstatic.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        // Catalogue covers are looked up by ISBN from Open Library.
        imgSrc: ["'self'", 'data:', 'https://covers.openlibrary.org', 'https://i.ytimg.com', 'https://www.google.com/images/cleardot.gif', 'https://www.gstatic.com', 'https://translate.google.com', 'https://translate.googleapis.com'],
        connectSrc: ["'self'", 'https://translate.googleapis.com', 'https://translate-pa.googleapis.com', 'https://translate.google.com'],
        // The contact page embeds an OpenStreetMap view; the library home embeds YouTube videos.
        frameSrc: ["'self'", 'https://www.openstreetmap.org', 'https://translate.google.com', 'https://www.youtube-nocookie.com'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    crossOriginResourcePolicy: { policy: 'same-site' },
  })
);
app.use(compression());
// Mount before website body parsing: payment webhooks require their raw body.
app.use('/api/colport', colportApp);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ---- API -------------------------------------------------------------------

app.get('/api/health', (req, res) => res.json({ ok: true }));
// The library site (library.fosco.edu.gh) shares this API and its sign-in.
app.use('/api/library/admin', libraryAdminRouter);
app.use('/api/library', libraryRouter);
app.use('/api', contentRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown endpoint' }));

// ---- Static assets ---------------------------------------------------------

const YEAR = '31536000';

// Archive media and staff uploads are content-addressed by path and effectively immutable.
app.use(
  '/media',
  express.static(MEDIA_DIR, { maxAge: YEAR * 1000, immutable: true, fallthrough: true })
);
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: 86400000 }));

// Lekcha was folded into Howfar and Adboard; old links go to the portal sign-in.
app.get(['/lekcha', '/lekcha/*'], (req, res) => res.redirect(301, '/portal'));

// All three frontends share one build artifact and one origin.
for (const name of ['howfar', 'adboard']) {
  const dist = path.join(CLIENT_DIST, name);
  app.use('/' + name, express.static(dist, { index: false }));
  app.get(['/' + name, '/' + name + '/*'], (req, res) => {
    if (!existsSync(path.join(dist, 'index.html'))) return res.status(503).send('Run npm run build first.');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(dist, 'index.html'));
  });
}

// The website is the final SPA fallback.
if (existsSync(CLIENT_DIST)) {
  app.use(
    express.static(CLIENT_DIST, {
      maxAge: YEAR * 1000,
      index: false,
      setHeaders(res, filePath) {
        // Hashed bundles cache forever; the HTML shell must always revalidate.
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    })
  );
  app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(CLIENT_DIST, 'index.html'));
  });
} else {
  app.get('*', (req, res) =>
    res.status(200).type('text').send('FOSCO API is running. Start the client with `npm run dev` and open http://localhost:5173')
  );
}

// ---- Errors ----------------------------------------------------------------

app.use((err, req, res, next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File is larger than 4 MB.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

export default app;
