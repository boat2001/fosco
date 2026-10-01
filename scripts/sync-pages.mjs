import { readFile } from 'node:fs/promises';
import { syncPages } from '../server/src/page-content.js';
import { db } from '../server/src/db.js';

const pages = JSON.parse(await readFile(new URL('../client/src/data/pages.json', import.meta.url), 'utf8'));
console.log(`Updated ${syncPages(pages)} content pages.`);
db.close();
