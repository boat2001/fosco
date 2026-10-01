import { Router } from 'express';
import { db, hydrate, hydrateAll } from '../db.js';

export const router = Router();

// ---- Pages -----------------------------------------------------------------

router.get('/pages', (req, res) => {
  const rows = db.prepare('SELECT slug, path, title, description FROM pages ORDER BY slug').all();
  res.json(rows);
});

router.get('/pages/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM pages WHERE slug = ?').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Page not found' });
  res.json(hydrate('pages', row));
});

// ---- News ------------------------------------------------------------------

router.get('/news', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const offset = Number(req.query.offset) || 0;
  const category = req.query.category;

  let sql = 'SELECT * FROM news WHERE published = 1';
  const params = [];
  if (category) {
    sql += ' AND categories LIKE ?';
    params.push(`%"${category}"%`);
  }
  sql += ' ORDER BY date DESC, id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const rows = hydrateAll('news', db.prepare(sql).all(...params));
  const total = db.prepare('SELECT COUNT(*) c FROM news WHERE published = 1').get().c;
  res.json({ total, items: rows });
});

router.get('/news/:slug', (req, res) => {
  const row = db.prepare('SELECT * FROM news WHERE slug = ? AND published = 1').get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Article not found' });
  res.json(hydrate('news', row));
});

// ---- Events ----------------------------------------------------------------

router.get('/events', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM events WHERE published = 1 ORDER BY starts_at DESC, id DESC')
    .all();
  res.json(rows);
});

// ---- Gallery ---------------------------------------------------------------

router.get('/gallery', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 200, 500);
  const rows = db.prepare('SELECT id, src, alt, album FROM gallery ORDER BY sort LIMIT ?').all(limit);
  const albums = db.prepare('SELECT album, COUNT(*) c FROM gallery GROUP BY album ORDER BY album DESC').all();
  res.json({ albums, items: rows });
});

// ---- Notices & the portal feed --------------------------------------------

/** Notices carry three integer flags that are far more useful to the client as booleans. */
const asNotice = (row) =>
  row && { ...row, pinned: !!row.pinned, urgent: !!row.urgent, published: !!row.published };

/** A notice is live when it is published and has not passed its expiry. */
const LIVE = `published = 1 AND (expires_at = '' OR expires_at >= datetime('now'))`;

router.get('/notices', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 40, 100);
  const offset = Number(req.query.offset) || 0;
  const { category, audience } = req.query;

  let sql = `SELECT * FROM notices WHERE ${LIVE}`;
  const params = [];
  if (category && category !== 'All') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (audience && audience !== 'Everyone') {
    sql += ' AND audience IN (?, ?)';
    params.push(audience, 'Everyone');
  }
  sql += ' ORDER BY pinned DESC, created_at DESC, id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  const items = db.prepare(sql).all(...params).map(asNotice);
  const total = db.prepare(`SELECT COUNT(*) c FROM notices WHERE ${LIVE}`).get().c;
  const categories = db
    .prepare(`SELECT category, COUNT(*) c FROM notices WHERE ${LIVE} GROUP BY category ORDER BY c DESC`)
    .all();

  res.json({ total, categories, items });
});

/*
 * Everything the daily view needs, in one request. The portal is the most
 * frequently loaded screen on the site and often opens on mobile data, so it
 * deliberately costs a single round trip rather than five.
 */
router.get('/today', (req, res) => {
  const pinned = db
    .prepare(`SELECT * FROM notices WHERE ${LIVE} AND pinned = 1 ORDER BY urgent DESC, created_at DESC LIMIT 4`)
    .all()
    .map(asNotice);

  const notices = db
    .prepare(`SELECT * FROM notices WHERE ${LIVE} AND pinned = 0 ORDER BY created_at DESC, id DESC LIMIT 12`)
    .all()
    .map(asNotice);

  // Anything with a future due date, soonest first — this drives the countdowns.
  const deadlines = db
    .prepare(
      `SELECT id, title, category, source, due_at FROM notices
       WHERE ${LIVE} AND due_at != '' AND due_at >= datetime('now')
       ORDER BY due_at ASC LIMIT 5`
    )
    .all();

  const events = db
    .prepare(
      `SELECT id, slug, title, starts_at, ends_at, location, image FROM events
       WHERE published = 1 AND starts_at >= date('now', '-1 day')
       ORDER BY starts_at ASC LIMIT 5`
    )
    .all();

  const news = db
    .prepare(`SELECT slug, title, date, image, excerpt FROM news WHERE published = 1 ORDER BY date DESC, id DESC LIMIT 3`)
    .all();

  const photos = db.prepare('SELECT id, src, alt, album FROM gallery ORDER BY sort LIMIT 6').all();

  res.json({
    // Sent so the client can render "as of" honestly instead of trusting the device clock.
    now: new Date().toISOString(),
    pinned,
    notices,
    deadlines,
    events,
    news,
    photos,
  });
});

// ---- Contact ---------------------------------------------------------------

router.post('/contact', (req, res) => {
  const { name, email, phone = '', subject = '', message } = req.body || {};
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  db.prepare(
    'INSERT INTO messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)'
  ).run(name.trim(), email.trim(), String(phone).trim(), String(subject).trim(), message.trim());

  res.status(201).json({ ok: true, message: 'Thank you — your message has been received.' });
});
