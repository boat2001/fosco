// Puts a fresh set of sample notices on the noticeboard, replacing earlier ones.
// Usage: npm run seed:notices   (uses DATABASE_URL; set it inline to target another database)
import { createSchema, pool } from './db.js';
import { replaceSampleNotices } from './sample-notices.js';

try {
  await createSchema();
  const { removed, added } = await replaceSampleNotices();
  const host = new URL(process.env.DATABASE_URL || 'postgres://unknown').host;
  console.log(`${host}: removed ${removed} old sample notices, added ${added}. Admins can delete them from /admin.`);
} finally {
  await pool.end();
}
