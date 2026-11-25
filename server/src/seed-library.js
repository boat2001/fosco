// Creates the library tables, loads the starting content and a librarian account.
// Usage: npm run seed:library            (safe to re-run: only empty tables are filled)
//        npm run seed:library -- --demo  (also adds sample catalogue records, for development)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { one, query, transaction, pool } from './db.js';
import { createLibrarySchema } from './library-db.js';
import { SPEC, insert, pick, uniqueSlug } from './routes/library.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED = path.join(__dirname, '..', '..', 'client', 'src', 'library', 'seed.json');
const PRODUCTION = process.env.NODE_ENV === 'production';
const DEMO = process.argv.includes('--demo') && !PRODUCTION;

const isEmpty = async (table) => (await one(`SELECT COUNT(*)::int c FROM ${table}`)).c === 0;

async function fill(name, rows) {
  const spec = SPEC[name];
  if (!(await isEmpty(spec.table))) return 0;
  await transaction(async (client) => {
    for (const [i, row] of rows.entries()) {
      const values = pick(spec, { sort: i, ...row });
      if (name === 'posts') values.slug = await uniqueSlug(values.title);
      if (name === 'books' && values.available === undefined) values.available = values.copies ?? 1;
      await insert(spec, values, client);
    }
  });
  return rows.length;
}

async function seedSettings(settings) {
  let added = 0;
  for (const [key, value] of Object.entries(settings)) {
    const { rowCount } = await query(
      'INSERT INTO library_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING',
      [key, JSON.stringify(value)]
    );
    added += rowCount;
  }
  return added;
}

/** One librarian account. Live, its password must come from the environment. */
async function seedLibrarian() {
  const username = process.env.LIBRARIAN_USER || 'librarian';
  const password = process.env.LIBRARIAN_PASSWORD || (PRODUCTION ? '' : 'fosco-librarian');
  if (await one('SELECT 1 FROM users WHERE username = ?', [username])) return { username, created: false };
  if (!password) return { username, created: false, skipped: true };
  await query('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [username, bcrypt.hashSync(password, 10), 'librarian']);
  return { username, password, created: true };
}

const seed = JSON.parse(await readFile(SEED, 'utf8'));
await createLibrarySchema();

// Demo records are spread over the past few weeks so "New arrivals" has an order.
const demo = DEMO
  ? seed.demoBooks.map((b, i) => ({ ...b, tags: 'sample', added_on: new Date(Date.now() - i * 3 * 86400000).toISOString().slice(0, 10) }))
  : [];

const counts = {
  settings: await seedSettings(seed.settings),
  resources: await fill('resources', seed.resources),
  faqs: await fill('faqs', seed.faqs),
  staff: await fill('staff', seed.staff),
  posts: await fill('posts', seed.posts),
  books: demo.length ? await fill('books', demo) : 0,
  'past-questions': DEMO ? await fill('past-questions', seed.demoPastQuestions) : 0,
  projects: DEMO ? await fill('projects', seed.demoProjects) : 0,
};
const librarian = await seedLibrarian();

console.log('library seeded:', Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', '));
if (librarian.created) console.log(`librarian account created: ${librarian.username}${PRODUCTION ? '' : ` / ${librarian.password}  (change this before deploying)`}`);
else if (librarian.skipped) console.log('no librarian account created: set LIBRARIAN_PASSWORD to create one.');
else console.log(`librarian account already present: ${librarian.username}`);

await pool.end();
