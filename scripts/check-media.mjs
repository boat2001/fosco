// Integrity check: every /media/ reference stored in the database must exist on disk.
// Usage: node scripts/check-media.mjs
import { existsSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const ROOT = process.cwd();
const MEDIA = path.join(ROOT, 'client', 'public', 'media');
// DATABASE_URL lives in server/.env; it has to be loaded before db.js is imported.
dotenv.config({ path: path.join(ROOT, 'server', '.env') });
const { all, pool } = await import('../server/src/db.js');

const refs = new Map(); // url -> [where]
const note = (url, where) => {
  if (!url || !url.startsWith('/media/')) return;
  if (!refs.has(url)) refs.set(url, []);
  refs.get(url).push(where);
};

for (const p of await all('SELECT slug, hero_image, blocks FROM pages')) {
  note(p.hero_image, `page:${p.slug}:hero`);
  for (const b of JSON.parse(p.blocks || '[]')) {
    note(b.src, `page:${p.slug}`);
    note(b.image, `page:${p.slug}`);
  }
}

for (const n of await all('SELECT slug, image, gallery FROM news')) {
  note(n.image, `news:${n.slug}`);
  for (const g of JSON.parse(n.gallery || '[]')) note(g, `news:${n.slug}`);
}

for (const g of await all('SELECT src FROM gallery')) note(g.src, 'gallery');
await pool.end();

let missing = 0;
for (const [url, where] of refs) {
  const file = path.join(MEDIA, decodeURIComponent(url.replace('/media/', '')));
  if (!existsSync(file)) {
    missing++;
    console.log(`MISSING ${url}\n        referenced by: ${[...new Set(where)].join(', ')}`);
  }
}

console.log(`\nchecked ${refs.size} distinct media references — ${missing} missing`);
process.exit(missing ? 1 : 0);
