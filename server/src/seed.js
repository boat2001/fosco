// Loads the extracted archive content into SQLite and creates the initial admin user.
// Usage: npm run seed   (from repo root: npm run seed)
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { db } from './db.js';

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

async function seedPages(mediaIndex) {
  const pages = await readJson(path.join(CONTENT, 'pages.json'), []);
  const stmt = db.prepare(`
    INSERT INTO pages (slug, path, title, description, hero_title, hero_image, blocks, updated_at)
    VALUES (@slug, @path, @title, @description, @hero_title, @hero_image, @blocks, datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET
      path=excluded.path, title=excluded.title, description=excluded.description,
      hero_title=excluded.hero_title, hero_image=excluded.hero_image,
      blocks=excluded.blocks, updated_at=datetime('now')
  `);

  const run = db.transaction((rows) => {
    for (const p of rows) {
      // Strip the theme's decorative blobs; they carry no meaning without the old CSS.
      const blocks = (p.blocks || [])
        .map((b) => {
          const next = { ...b };
          if (next.src) next.src = resolveMedia(next.src, mediaIndex);
          if (next.image) next.image = resolveMedia(next.image, mediaIndex);
          return next;
        })
        // Drop image blocks that are decorative or whose file could not be resolved.
        .filter((b) => !(b.type === 'image' && (!b.src || isDecorative(b.src))));
      stmt.run({
        slug: p.slug,
        path: p.path,
        title: p.title || p.slug,
        description: p.description || '',
        hero_title: p.hero?.title || p.title || '',
        hero_image: p.hero?.image && !isDecorative(p.hero.image) ? resolveMedia(p.hero.image, mediaIndex) : '',
        blocks: JSON.stringify(blocks),
      });
    }
  });
  run(pages);
  return pages.length;
}

async function seedNews(mediaIndex) {
  const posts = await readJson(path.join(CONTENT, 'news.json'), []);
  const stmt = db.prepare(`
    INSERT INTO news (slug, title, date, categories, image, excerpt, body, gallery, published, updated_at)
    VALUES (@slug, @title, @date, @categories, @image, @excerpt, @body, @gallery, 1, datetime('now'))
    ON CONFLICT(slug) DO UPDATE SET
      title=excluded.title, date=excluded.date, categories=excluded.categories,
      image=excluded.image, excerpt=excluded.excerpt, body=excluded.body,
      gallery=excluded.gallery, updated_at=datetime('now')
  `);

  const run = db.transaction((rows) => {
    for (const p of rows) {
      const gallery = (p.gallery || [])
        .map((g) => resolveMedia(g, mediaIndex))
        .filter((g) => g && !isDecorative(g));

      stmt.run({
        slug: p.slug,
        title: p.title,
        date: p.date || '',
        categories: JSON.stringify(p.categories || []),
        image: resolveMedia(p.image || '', mediaIndex) || gallery[0] || '',
        excerpt: p.excerpt || '',
        body: JSON.stringify(p.body || []),
        gallery: JSON.stringify([...new Set(gallery)]),
      });
    }
  });
  run(posts);
  return posts.length;
}

/**
 * Seeds the gallery from the College's own curation on the archived /gallery/ page
 * (albums and image order included) rather than from every file in the media
 * library, which also holds theme stock art and one-off page graphics.
 */
async function seedGallery() {
  const curated = (await readJson(path.join(CONTENT, 'gallery.json'), [])).filter((g) =>
    existsSync(path.join(MEDIA_ROOT, g.src.replace('/media/', '')))
  );

  // Replace wholesale so images dropped from the curation do not linger.
  const stmt = db.prepare('INSERT INTO gallery (src, alt, album, sort) VALUES (?, ?, ?, ?)');
  const run = db.transaction((rows) => {
    db.prepare('DELETE FROM gallery').run();
    rows.forEach((g, i) => {
      stmt.run(g.src, g.alt || 'Foso College of Education', g.album || 'Campus', g.sort ?? i);
    });
  });
  run(curated);
  return curated.length;
}

async function seedAdmin() {
  const username = process.env.ADMIN_USER || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'fosco-admin';
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existing) return { username, created: false };
  db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
    .run(username, bcrypt.hashSync(password, 10), 'admin');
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

function seedPosters() {
  const insert = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)');
  let created = 0;
  for (const p of POSTERS) {
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(p.username)) continue;
    insert.run(p.username, bcrypt.hashSync(`fosco-${p.username}`, 10), p.role);
    created++;
  }
  return created;
}

/*
 * Example notices, so the noticeboard is legible on a fresh install rather than
 * an empty page. Dates are relative to seed time — a demo with last term's
 * deadlines on it convinces nobody.
 */
const day = (n) => {
  const d = new Date(Date.now() + n * 86400000);
  return d.toISOString().slice(0, 19).replace('T', ' ');
};

const SAMPLE_NOTICES = [
  {
    title: 'Second semester registration closes Friday',
    body: 'All continuing students must complete online registration before 5:00 pm on Friday. Late registration attracts a penalty and you will not appear on lecture attendance lists until it is cleared.',
    category: 'Academic', source: 'Academic Office', audience: 'Students',
    pinned: 1, urgent: 1, due_at: day(4), author: 'academic',
  },
  {
    title: 'Second fees instalment now due',
    body: 'The second instalment of academic user fees is due this month. Payment is by bank transfer or at the Finance Office between 9:00 am and 3:00 pm.',
    category: 'Fees', source: 'Finance Office', audience: 'Students',
    pinned: 1, urgent: 0, due_at: day(11), author: 'finance',
  },
  {
    title: 'End of semester examination timetable published',
    body: 'The provisional timetable is on the noticeboard outside the Examinations Office. Report any clashes to your Head of Department before the end of next week.',
    category: 'Examinations', source: 'Registry', audience: 'Students',
    pinned: 0, urgent: 0, due_at: day(9), author: 'registry',
  },
  {
    title: 'Water supply interruption — Wednesday morning',
    body: 'Ghana Water will be working on the Assin Fosu main on Wednesday between 6:00 am and 12:00 noon. Halls of residence should store water on Tuesday evening.',
    category: 'Hostel', source: 'Estates', audience: 'Everyone',
    pinned: 0, urgent: 1, expires_at: day(3), author: 'registry',
  },
  {
    title: 'Staff durbar — Thursday, 10:00 am, Assembly Hall',
    body: 'All teaching and non-teaching staff are expected. The agenda covers the academic calendar, the affiliation review and staff development plans for the year.',
    category: 'General', source: "Principal's Office", audience: 'Staff',
    pinned: 0, urgent: 0, due_at: day(2), author: 'registry',
  },
  {
    title: 'SRC general meeting and executive handover',
    body: 'The outgoing executive will present accounts before the handover. All students are invited to attend and ask questions.',
    category: 'SRC', source: 'SRC', audience: 'Students',
    pinned: 0, urgent: 0, due_at: day(6), author: 'src',
  },
  {
    title: 'Inter-departmental football: Science 2 – 1 Languages',
    body: 'Science Department go top of the table after Saturday’s win at the college park. Next fixture: Mathematics against Social Sciences on Saturday at 3:30 pm.',
    category: 'Sports', source: 'Sports Directorate', audience: 'Everyone',
    pinned: 0, urgent: 0, author: 'sports',
  },
  {
    title: 'Free medical screening at the college clinic',
    body: 'The clinic is offering free blood pressure and malaria screening to students and staff all week, 8:00 am to 4:00 pm. No appointment needed.',
    category: 'Health', source: 'College Clinic', audience: 'Everyone',
    pinned: 0, urgent: 0, expires_at: day(5), author: 'registry',
  },
  {
    title: 'Library opening hours extended for revision',
    body: 'From Monday the library and e-learning centre will stay open until 10:00 pm on weekdays through to the end of examinations.',
    category: 'Academic', source: 'College Library', audience: 'Students',
    pinned: 0, urgent: 0, author: 'academic',
  },
  {
    title: 'Teaching practice placement lists are out',
    body: 'Level 300 students should check their placement school and reporting date with their department secretary. Travel allowances will be paid on reporting.',
    category: 'Academic', source: 'Academic Office', audience: 'Level 300',
    pinned: 0, urgent: 0, due_at: day(14), author: 'academic',
  },
];

function seedNotices() {
  // Only seeds an empty table, so a real noticeboard is never overwritten.
  if (db.prepare('SELECT COUNT(*) c FROM notices').get().c > 0) return 0;

  const stmt = db.prepare(`
    INSERT INTO notices (title, body, category, source, audience, pinned, urgent, due_at, expires_at, author, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const run = db.transaction((rows) => {
    rows.forEach((n, i) => {
      stmt.run(
        n.title, n.body, n.category, n.source, n.audience,
        n.pinned || 0, n.urgent || 0, n.due_at || '', n.expires_at || '', n.author,
        // Staggered back over a few days so relative times read naturally.
        day(-i * 0.4)
      );
    });
  });
  run(SAMPLE_NOTICES);
  return SAMPLE_NOTICES.length;
}

const mediaIndex = await buildMediaIndex();
const pages = await seedPages(mediaIndex);
const news = await seedNews(mediaIndex);
const gallery = await seedGallery();
const admin = await seedAdmin();
const posters = seedPosters();
const notices = seedNotices();

console.log(`seeded: ${pages} pages, ${news} news posts, ${gallery} gallery images, ${notices} notices`);
console.log(
  admin.created
    ? `admin user created: ${admin.username} / ${admin.password}  (change this before deploying)`
    : `admin user already present: ${admin.username}`
);
if (posters) {
  console.log(
    `${posters} notice posters created: ${POSTERS.map((p) => p.username).join(', ')}` +
    ` — each with the password fosco-<username>. Change these before deploying.`
  );
}
