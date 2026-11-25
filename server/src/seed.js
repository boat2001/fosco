// Creates the tables, loads the archive content into Postgres and creates the initial admin user.
// Usage: npm run seed   (from repo root: npm run seed). Safe to re-run.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { query, one, transaction, createSchema, pool, NOW } from './db.js';
import { syncPages } from './page-content.js';
import { replaceSampleNotices } from './sample-notices.js';
import { createLibrarySchema } from './library-db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..', '..');
const CONTENT = path.join(ROOT, '.scrape', 'content');
const MEDIA_ROOT = path.join(ROOT, 'client', 'public', 'media');

const readJson = async (p, fallback) => (existsSync(p) ? JSON.parse(await readFile(p, 'utf8')) : fallback);

/** Decorative theme furniture that should never reach the rebuilt site. */
const isDecorative = (src = '') =>
  /shape_\d+|pagetitle|logo|site-icon|favicon|dummy|placeholder|ajax-loader|avatar|pattern/i.test(src);

/** Index of every downloaded image, keyed by filename, for resolving stale references. */
async function buildMediaIndex(dir = MEDIA_ROOT, prefix = '') {
  const index = new Map();
  if (!existsSync(dir)) return index;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      for (const [k, v] of await buildMediaIndex(path.join(dir, entry.name), rel)) index.set(k, v);
    } else {
      index.set(entry.name.toLowerCase(), `/media/${rel}`);
    }
  }
  return index;
}

/**
 * Elementor caches cropped copies under /elementor/thumbs/<original>-<hash>.<ext>.
 * Those crops were never archived, but the source image was — strip the hash and
 * point at the original so the reference still resolves.
 */
function resolveMedia(src = '', index) {
  if (!src.startsWith('/media/elementor/thumbs/')) return src;
  const file = decodeURIComponent(path.posix.basename(src));
  const ext = path.posix.extname(file);
  const stem = file.slice(0, -ext.length);

  // The cache-busting hash is the final dash-separated segment.
  const original = stem.replace(/-[a-z0-9]{25,}$/i, '') + ext;
  return index.get(original.toLowerCase()) || '';
}

async function seedPages() {
  const pages = await readJson(path.join(ROOT, 'client/src/data/pages.json'), []);
  if (!pages.length) throw new Error('Portable page content is missing. Run npm run recover:pages first.');
  return syncPages(pages);
}

async function seedNews(mediaIndex) {
  const snapshot = await readJson(path.join(ROOT, 'client/src/data/public-content.json'), { news: [] });
  const posts = await readJson(path.join(CONTENT, 'news.json'), snapshot.news);
  await transaction(async (client) => {
    for (const p of posts) {
      const gallery = (p.gallery || [])
        .map((g) => resolveMedia(g, mediaIndex))
        .filter((g) => g && !isDecorative(g));

      await query(`
        INSERT INTO news (slug, title, date, categories, image, excerpt, body, gallery, published, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ${NOW})
        ON CONFLICT(slug) DO UPDATE SET
          title=excluded.title, date=excluded.date, categories=excluded.categories,
          image=excluded.image, excerpt=excluded.excerpt, body=excluded.body,
          gallery=excluded.gallery, updated_at=${NOW}
      `, [
        p.slug,
        p.title,
        p.date || '',
        JSON.stringify(p.categories || []),
        resolveMedia(p.image || '', mediaIndex) || gallery[0] || '',
        p.excerpt || '',
        JSON.stringify(p.body || []),
        JSON.stringify([...new Set(gallery)]),
      ], client);
    }
  });
  return posts.length;
}

/**
 * Seeds the gallery from the College's own curation on the archived /gallery/ page
 * (albums and image order included) rather than from every file in the media
 * library, which also holds theme stock art and one-off page graphics.
 */
async function seedGallery() {
  const snapshot = await readJson(path.join(ROOT, 'client/src/data/public-content.json'), { gallery: [] });
  const curated = (await readJson(path.join(CONTENT, 'gallery.json'), snapshot.gallery)).filter((g) =>
    existsSync(path.join(MEDIA_ROOT, g.src.replace('/media/', '')))
  );

  // Replace wholesale so images dropped from the curation do not linger.
  await transaction(async (client) => {
    await query('DELETE FROM gallery', [], client);
    for (const [i, g] of curated.entries()) {
      await query(
        'INSERT INTO gallery (src, alt, album, sort) VALUES (?, ?, ?, ?)',
        [g.src, g.alt || 'Foso College of Education', g.album || 'Campus', g.sort ?? i],
        client
      );
    }
  });
  return curated.length;
}

// Live, nothing is created with a guessable password and no demo notices go up.
const PRODUCTION = process.env.NODE_ENV === 'production';

async function seedAdmin() {
  const username = process.env.ADMIN_USER || 'admin';
  const password = process.env.ADMIN_PASSWORD || (PRODUCTION ? '' : 'fosco-admin');
  if (await one('SELECT id FROM users WHERE username = ?', [username])) return { username, created: false };
  if (!password) throw new Error('Set ADMIN_PASSWORD before seeding a production database.');
  await query('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [
    username, bcrypt.hashSync(password, 10), 'admin',
  ]);
  return { username, password, created: true };
}

/*
 * Notices come from several offices rather than one webmaster, so each gets its
 * own account. Passwords here are first-run defaults and must be changed before
 * deploying — see the note printed at the end of this script.
 */
const POSTERS = [
  { username: 'registry', role: 'editor', source: 'Registry' },
  { username: 'academic', role: 'editor', source: 'Academic Office' },
  { username: 'finance', role: 'editor', source: 'Finance Office' },
  { username: 'src', role: 'editor', source: 'SRC' },
  { username: 'sports', role: 'editor', source: 'Sports Directorate' },
];

async function seedPosters() {
  let created = 0;
  for (const p of POSTERS) {
    if (await one('SELECT 1 FROM users WHERE username = ?', [p.username])) continue;
    await query('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [
      p.username, bcrypt.hashSync(`fosco-${p.username}`, 10), p.role,
    ]);
    created++;
  }
  return created;
}

async function seedNotices() {
  // Only seeds an empty table, so a real noticeboard is never overwritten.
  if ((await one('SELECT COUNT(*)::int c FROM notices')).c > 0) return 0;
  return (await replaceSampleNotices()).added;
}

await createSchema();
// The library site keeps its own tables; npm run seed:library fills them.
await createLibrarySchema();
const mediaIndex = await buildMediaIndex();
const pages = await seedPages();
const news = await seedNews(mediaIndex);
const gallery = await seedGallery();
const admin = await seedAdmin();
const posters = PRODUCTION ? 0 : await seedPosters();
const notices = PRODUCTION ? 0 : await seedNotices();

console.log(`seeded: ${pages} pages, ${news} news posts, ${gallery} gallery images, ${notices} notices`);
console.log(
  admin.created
    ? `admin user created: ${admin.username}${PRODUCTION ? '' : ` / ${admin.password}  (change this before deploying)`}`
    : `admin user already present: ${admin.username}`
);
if (posters) {
  console.log(
    `${posters} notice posters created: ${POSTERS.map((p) => p.username).join(', ')}` +
    ` — each with the password fosco-<username>. Change these before deploying.`
  );
}

await pool.end();
