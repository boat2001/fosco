import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import rateLimit from 'express-rate-limit';
import { put } from '@vercel/blob';
import { all, one, query, hydrate, hydrateAll, NOW } from '../db.js';
import { login, requireAuth, cookieOptions, COOKIE_NAME } from '../auth.js';
import { UPLOAD_DIR } from '../paths.js';
import { handle } from './handle.js';

export const router = Router();

const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 90);

// ---- Session ---------------------------------------------------------------

// Brute-force protection on the only unauthenticated write endpoint.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

router.post('/login', loginLimiter, handle(async (req, res) => {
  const { username, password } = req.body || {};
  const result = await login(String(username || ''), String(password || ''));
  if (!result) return res.status(401).json({ error: 'Incorrect username or password.' });
  res.cookie(COOKIE_NAME, result.token, cookieOptions);
  res.json({ user: result.user });
}));

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: { username: req.user.username, role: req.user.role } });
});

// Everything below requires a valid session.
router.use(requireAuth);

// Librarian accounts manage the library site only, though they share image uploads.
router.use((req, res, next) =>
  req.user.role === 'librarian' && req.path !== '/upload'
    ? res.status(403).json({ error: 'Library accounts can only manage the library site.' })
    : next()
);

const toParagraphs = (body) =>
  JSON.stringify(Array.isArray(body) ? body : String(body).split(/\n{2,}/).filter(Boolean));

// ---- News management -------------------------------------------------------

router.get('/news', handle(async (req, res) => {
  res.json(hydrateAll('news', await all('SELECT * FROM news ORDER BY date DESC, id DESC')));
}));

router.post('/news', handle(async (req, res) => {
  const { title, date = '', excerpt = '', image = '', categories = [], body = [], published = true } = req.body || {};
  if (!title?.trim()) return res.status(400).json({ error: 'Title is required.' });

  let slug = slugify(req.body.slug || title);
  // Guarantee uniqueness rather than failing on the UNIQUE constraint.
  if (await one('SELECT 1 FROM news WHERE slug = ?', [slug])) slug = `${slug}-${Date.now().toString(36)}`;

  const row = await one(`
    INSERT INTO news (slug, title, date, categories, image, excerpt, body, gallery, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?)
    RETURNING *
  `, [slug, title.trim(), date, JSON.stringify(categories), image, excerpt, toParagraphs(body), published ? 1 : 0]);

  res.status(201).json(hydrate('news', row));
}));

router.put('/news/:id', handle(async (req, res) => {
  const existing = await one('SELECT * FROM news WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Article not found' });

  const b = req.body || {};
  const row = await one(`
    UPDATE news SET title=?, date=?, categories=?, image=?, excerpt=?, body=?, published=?, updated_at=${NOW}
    WHERE id=?
    RETURNING *
  `, [
    b.title ?? existing.title,
    b.date ?? existing.date,
    b.categories === undefined ? existing.categories : JSON.stringify(b.categories),
    b.image ?? existing.image,
    b.excerpt ?? existing.excerpt,
    b.body === undefined ? existing.body : toParagraphs(b.body),
    b.published === undefined ? existing.published : (b.published ? 1 : 0),
    req.params.id,
  ]);

  res.json(hydrate('news', row));
}));

router.delete('/news/:id', handle(async (req, res) => {
  const { rowCount } = await query('DELETE FROM news WHERE id = ?', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Article not found' });
  res.json({ ok: true });
}));

// ---- Events management -----------------------------------------------------

router.get('/events', handle(async (req, res) => {
  res.json(await all('SELECT * FROM events ORDER BY starts_at DESC, id DESC'));
}));

router.post('/events', handle(async (req, res) => {
  const { title, starts_at = '', ends_at = '', location = '', description = '', image = '', published = true } = req.body || {};
  if (!title?.trim()) return res.status(400).json({ error: 'Title is required.' });

  let slug = slugify(req.body.slug || title);
  if (await one('SELECT 1 FROM events WHERE slug = ?', [slug])) slug = `${slug}-${Date.now().toString(36)}`;

  const row = await one(`
    INSERT INTO events (slug, title, starts_at, ends_at, location, description, image, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING *
  `, [slug, title.trim(), starts_at, ends_at, location, description, image, published ? 1 : 0]);

  res.status(201).json(row);
}));

router.put('/events/:id', handle(async (req, res) => {
  const e = await one('SELECT * FROM events WHERE id = ?', [req.params.id]);
  if (!e) return res.status(404).json({ error: 'Event not found' });
  const b = req.body || {};
  const row = await one(`
    UPDATE events SET title=?, starts_at=?, ends_at=?, location=?, description=?, image=?, published=?, updated_at=${NOW}
    WHERE id=?
    RETURNING *
  `, [
    b.title ?? e.title, b.starts_at ?? e.starts_at, b.ends_at ?? e.ends_at,
    b.location ?? e.location, b.description ?? e.description, b.image ?? e.image,
    b.published === undefined ? e.published : (b.published ? 1 : 0),
    req.params.id,
  ]);
  res.json(row);
}));

router.delete('/events/:id', handle(async (req, res) => {
  const { rowCount } = await query('DELETE FROM events WHERE id = ?', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Event not found' });
  res.json({ ok: true });
}));

// ---- Notices management ----------------------------------------------------

/*
 * Notices are posted by several offices — the registry, each department and the
 * SRC — so anyone with a session may post, but only the notice's own author (or
 * an admin) may change it afterwards.
 */
export const NOTICE_CATEGORIES = [
  'Academic', 'Examinations', 'Fees', 'Health', 'Hostel', 'SRC', 'Sports', 'General',
];
export const NOTICE_AUDIENCES = [
  'Everyone', 'Students', 'Staff', 'Level 100', 'Level 200', 'Level 300', 'Level 400',
];

const oneOf = (list, value, fallback) => (list.includes(String(value)) ? String(value) : fallback);

/*
 * Times are stored as text and compared as plain strings, so they have to be in
 * the same shape as the database's NOW ("2026-09-14 17:00:00"). A datetime-local
 * input gives "2026-09-14T17:00"; this normalises it.
 */
const toSqlTime = (value) => {
  const s = String(value || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(:\d{2})?)?/);
  if (!m) return '';
  return `${m[1]} ${m[2] || '00:00'}${m[3] || ':00'}`;
};

const canEdit = (user, notice) => user.role === 'admin' || notice.author === user.username;

const asNotice = (r) => r && { ...r, pinned: !!r.pinned, urgent: !!r.urgent, published: !!r.published };

router.get('/notices', handle(async (req, res) => {
  res.json((await all('SELECT * FROM notices ORDER BY pinned DESC, created_at DESC, id DESC')).map(asNotice));
}));

router.post('/notices', handle(async (req, res) => {
  const b = req.body || {};
  if (!b.title?.trim()) return res.status(400).json({ error: 'A notice needs a title.' });

  const row = await one(`
    INSERT INTO notices (title, body, category, source, audience, pinned, urgent, due_at, expires_at, author, published)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING *
  `, [
    b.title.trim().slice(0, 200),
    String(b.body || '').trim(),
    oneOf(NOTICE_CATEGORIES, b.category, 'General'),
    // Falls back to the poster's own name so the source is never blank.
    String(b.source || req.user.username).trim().slice(0, 80),
    oneOf(NOTICE_AUDIENCES, b.audience, 'Everyone'),
    b.pinned ? 1 : 0,
    b.urgent ? 1 : 0,
    toSqlTime(b.due_at),
    toSqlTime(b.expires_at),
    req.user.username,
    b.published === false ? 0 : 1,
  ]);

  res.status(201).json(row);
}));

router.put('/notices/:id', handle(async (req, res) => {
  const n = await one('SELECT * FROM notices WHERE id = ?', [req.params.id]);
  if (!n) return res.status(404).json({ error: 'Notice not found' });
  if (!canEdit(req.user, n)) return res.status(403).json({ error: 'This notice was posted by someone else.' });

  const b = req.body || {};
  const row = await one(`
    UPDATE notices SET title=?, body=?, category=?, source=?, audience=?, pinned=?, urgent=?,
      due_at=?, expires_at=?, published=?, updated_at=${NOW}
    WHERE id=?
    RETURNING *
  `, [
    b.title?.trim() || n.title,
    b.body === undefined ? n.body : String(b.body).trim(),
    b.category === undefined ? n.category : oneOf(NOTICE_CATEGORIES, b.category, n.category),
    b.source === undefined ? n.source : String(b.source).trim().slice(0, 80),
    b.audience === undefined ? n.audience : oneOf(NOTICE_AUDIENCES, b.audience, n.audience),
    b.pinned === undefined ? n.pinned : (b.pinned ? 1 : 0),
    b.urgent === undefined ? n.urgent : (b.urgent ? 1 : 0),
    b.due_at === undefined ? n.due_at : toSqlTime(b.due_at),
    b.expires_at === undefined ? n.expires_at : toSqlTime(b.expires_at),
    b.published === undefined ? n.published : (b.published ? 1 : 0),
    req.params.id,
  ]);

  res.json(row);
}));

router.delete('/notices/:id', handle(async (req, res) => {
  const n = await one('SELECT * FROM notices WHERE id = ?', [req.params.id]);
  if (!n) return res.status(404).json({ error: 'Notice not found' });
  if (!canEdit(req.user, n)) return res.status(403).json({ error: 'This notice was posted by someone else.' });
  await query('DELETE FROM notices WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

// ---- Contact messages ------------------------------------------------------

router.get('/messages', handle(async (req, res) => {
  res.json(await all('SELECT * FROM messages ORDER BY created_at DESC'));
}));

router.put('/messages/:id', handle(async (req, res) => {
  await query('UPDATE messages SET handled = ? WHERE id = ?', [req.body?.handled ? 1 : 0, req.params.id]);
  res.json({ ok: true });
}));

// ---- Image upload ----------------------------------------------------------

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

// Vercel caps a function's request body at 4.5 MB, so uploads stop just under it.
const MAX_UPLOAD = 4 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD, files: 1 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED.has(file.mimetype)),
});

/*
 * Live, images go to Vercel Blob (a function's own disk is read-only and
 * short-lived). Without a Blob token — local development — they land in
 * client/public/uploads, which Vite serves.
 */
router.post('/upload', upload.single('image'), handle(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please attach a JPEG, PNG, WebP or GIF under 4 MB.' });

  const now = new Date();
  const folder = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const ext = path.extname(req.file.originalname).toLowerCase().slice(0, 5);
  const stem = slugify(path.basename(req.file.originalname, path.extname(req.file.originalname))) || 'image';
  const name = `${stem}-${Date.now().toString(36)}${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${folder}/${name}`, req.file.buffer, {
      access: 'public',
      contentType: req.file.mimetype,
    });
    return res.status(201).json({ url: blob.url });
  }

  await mkdir(path.join(UPLOAD_DIR, folder), { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, folder, name), req.file.buffer);
  res.status(201).json({ url: `/uploads/${folder}/${name}` });
}));
