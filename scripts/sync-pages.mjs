import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

// DATABASE_URL lives in server/.env; it has to be loaded before db.js is imported.
dotenv.config({ path: fileURLToPath(new URL('../server/.env', import.meta.url)) });
const { syncPages } = await import('../server/src/page-content.js');
const { pool } = await import('../server/src/db.js');

const pages = JSON.parse(await readFile(new URL('../client/src/data/pages.json', import.meta.url), 'utf8'));
console.log(`Updated ${await syncPages(pages)} content pages.`);
await pool.end();
