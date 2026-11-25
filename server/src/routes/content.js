import { Router } from 'express';
import { all, one, query, hydrate, hydrateAll, NOW, YESTERDAY } from '../db.js';
import { handle } from './handle.js';

export const router = Router();

// ---- Pages -----------------------------------------------------------------

router.get('/pages', handle(async (req, res) => {
  res.json(await all('SELECT slug, path, title, description FROM pages ORDER BY slug'));
}));

router.get('/pages/:slug', handle(async (req, res) => {
  const row = await one('SELECT * FROM pages WHERE slug = ?', [req.params.slug]);
  if (!row) return res.status(404).json({ error: 'Page not found' });
  res.json(hydrate('pages', row));
}));

// ---- News ------------------------------------------------------------------

router.get('/news', handle(async (req, res) => {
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

  const rows = hydrateAll('news', await all(sql, params));
  const { c: total } = await one('SELECT COUNT(*)::int c FROM news WHERE published = 1');
  res.json({ total, items: rows });
}));

router.get('/news/:slug', handle(async (req, res) => {
  const row = await one('SELECT * FROM news WHERE slug = ? AND published = 1', [req.params.slug]);
  if (!row) return res.status(404).json({ error: 'Article not found' });
  res.json(hydrate('news', row));
}));

// ---- Events ----------------------------------------------------------------

router.get('/events', handle(async (req, res) => {
  res.json(await all('SELECT * FROM events WHERE published = 1 ORDER BY starts_at DESC, id DESC'));
}));

// ---- Gallery ---------------------------------------------------------------

router.get('/gallery', handle(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 200, 500);
  const rows = await all('SELECT id, src, alt, album FROM gallery ORDER BY sort LIMIT ?', [limit]);
  const albums = await all('SELECT album, COUNT(*)::int c FROM gallery GROUP BY album ORDER BY album DESC');
  res.json({ albums, items: rows });
}));

// ---- Notices & the portal feed --------------------------------------------

/** Notices carry three integer flags that are far more useful to the client as booleans. */
const asNotice = (row) =>
  row && { ...row, pinned: !!row.pinned, urgent: !!row.urgent, published: !!row.published };

/** A notice is live when it is published and has not passed its expiry. */
const LIVE = `published = 1 AND (expires_at = '' OR expires_at >= ${NOW})`;

router.get('/notices', handle(async (req, res) => {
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

  const items = (await all(sql, params)).map(asNotice);
  const { c: total } = await one(`SELECT COUNT(*)::int c FROM notices WHERE ${LIVE}`);
  const categories = await all(
    `SELECT category, COUNT(*)::int c FROM notices WHERE ${LIVE} GROUP BY category ORDER BY c DESC`
  );

  res.json({ total, categories, items });
}));

/*
 * Everything the daily view needs, in one request. The portal is the most
 * frequently loaded screen on the site and often opens on mobile data, so it
 * deliberately costs a single round trip rather than five.
 */
router.get('/today', handle(async (req, res) => {
  const [pinned, notices, deadlines, events, news, photos] = await Promise.all([
    all(`SELECT * FROM notices WHERE ${LIVE} AND pinned = 1 ORDER BY urgent DESC, created_at DESC LIMIT 4`),
    all(`SELECT * FROM notices WHERE ${LIVE} AND pinned = 0 ORDER BY created_at DESC, id DESC LIMIT 12`),
    // Anything with a future due date, soonest first — this drives the countdowns.
    all(
      `SELECT id, title, category, source, due_at FROM notices
       WHERE ${LIVE} AND due_at != '' AND due_at >= ${NOW}
       ORDER BY due_at ASC LIMIT 5`
    ),
    all(
      `SELECT id, slug, title, starts_at, ends_at, location, image FROM events
       WHERE published = 1 AND starts_at >= ${YESTERDAY}
       ORDER BY starts_at ASC LIMIT 5`
    ),
    all('SELECT slug, title, date, image, excerpt FROM news WHERE published = 1 ORDER BY date DESC, id DESC LIMIT 3'),
    all('SELECT id, src, alt, album FROM gallery ORDER BY sort LIMIT 6'),
  ]);

  res.json({
    // Sent so the client can render "as of" honestly instead of trusting the device clock.
    now: new Date().toISOString(),
    pinned: pinned.map(asNotice),
    notices: notices.map(asNotice),
    deadlines,
    events,
    news,
    photos,
  });
}));

// ---- Contact ---------------------------------------------------------------

router.post('/contact', handle(async (req, res) => {
  const { name, email, phone = '', subject = '', message } = req.body || {};
  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  await query(
    'INSERT INTO messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
    [name.trim(), email.trim(), String(phone).trim(), String(subject).trim(), message.trim()]
  );

  res.status(201).json({ ok: true, message: 'Thank you — your message has been received.' });
}));

router.post('/concerns', handle(async (req, res) => {
  const { type, details, place, date, time, name = '', email = '', phone } = req.body || {};
  if (!type?.trim() || !details?.trim() || !place?.trim() || !date?.trim() || !time?.trim() || !phone?.trim()) {
    return res.status(400).json({ error: 'Concern type, details, place, date, time and phone are required.' });
  }
  if (details.trim().split(/\s+/).length > 300) {
    return res.status(400).json({ error: 'What happened must be 300 words or fewer.' });
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address or leave it blank.' });
  }
  const message = [
    `Where: ${place.trim()}`,
    `When: ${date.trim()} at ${time.trim()}`,
    '',
    details.trim(),
  ].join('\n');
  await query(
    'INSERT INTO messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
    [name.trim() || 'Name withheld', email.trim(), phone.trim(), `Concern: ${type.trim()}`, message]
  );
  res.status(201).json({ ok: true, message: 'Thank you — your concern has been received confidentially.' });
}));
