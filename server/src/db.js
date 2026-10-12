import pg from 'pg';

/*
 * Neon Postgres. On Vercel each function instance keeps a small pool; Neon's
 * pooled connection string (the `-pooler` host) absorbs the fan-out.
 */
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL must be set (a Neon Postgres connection string).');

export const pool = new pg.Pool({ connectionString, max: 3 });

/** `?` placeholders, as the routes were written for, become Postgres's `$1, $2…`. */
const numbered = (sql) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

/** Runs a statement and returns its rows (and rowCount, for writes). */
export async function query(sql, params = [], client = pool) {
  const result = await client.query(numbered(sql), params);
  return { rows: result.rows, rowCount: result.rowCount };
}

export const all = async (sql, params, client) => (await query(sql, params, client)).rows;
export const one = async (sql, params, client) => (await query(sql, params, client)).rows[0];

/** Runs `fn` inside a transaction, handing it a client to pass to `query`. */
export async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/*
 * Timestamps stay as "YYYY-MM-DD HH:MM:SS" UTC text, the shape the client
 * already parses and the notices compare against.
 */
export const NOW = `to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD HH24:MI:SS')`;
export const YESTERDAY = `to_char((now() AT TIME ZONE 'utc') - interval '1 day', 'YYYY-MM-DD')`;

/** Creates the tables on a fresh database. Run by `npm run db:setup`, not on each request. */
export async function createSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pages (
      slug        TEXT PRIMARY KEY,
      path        TEXT NOT NULL UNIQUE,
      title       TEXT NOT NULL,
      description TEXT DEFAULT '',
      hero_title  TEXT DEFAULT '',
      hero_image  TEXT DEFAULT '',
      blocks      TEXT NOT NULL DEFAULT '[]',
      updated_at  TEXT NOT NULL DEFAULT ${NOW}
    );

    CREATE TABLE IF NOT EXISTS news (
      id         SERIAL PRIMARY KEY,
      slug       TEXT NOT NULL UNIQUE,
      title      TEXT NOT NULL,
      date       TEXT NOT NULL DEFAULT '',
      categories TEXT NOT NULL DEFAULT '[]',
      image      TEXT DEFAULT '',
      excerpt    TEXT DEFAULT '',
      body       TEXT NOT NULL DEFAULT '[]',
      gallery    TEXT NOT NULL DEFAULT '[]',
      published  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_news_date ON news(published, date DESC);

    CREATE TABLE IF NOT EXISTS events (
      id          SERIAL PRIMARY KEY,
      slug        TEXT NOT NULL UNIQUE,
      title       TEXT NOT NULL,
      starts_at   TEXT NOT NULL DEFAULT '',
      ends_at     TEXT DEFAULT '',
      location    TEXT DEFAULT '',
      description TEXT DEFAULT '',
      image       TEXT DEFAULT '',
      published   INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT ${NOW},
      updated_at  TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_events_start ON events(published, starts_at DESC);

    CREATE TABLE IF NOT EXISTS gallery (
      id       SERIAL PRIMARY KEY,
      src      TEXT NOT NULL UNIQUE,
      alt      TEXT DEFAULT '',
      album    TEXT DEFAULT 'Campus',
      sort     INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      username      TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'editor',
      created_at    TEXT NOT NULL DEFAULT ${NOW}
    );

    /*
     * The daily noticeboard. This is the one table the college actually reads
     * every morning, so it carries everything the portal feed needs in a single row:
     * who posted it, who it is for, and when it stops being relevant.
     */
    CREATE TABLE IF NOT EXISTS notices (
      id         SERIAL PRIMARY KEY,
      title      TEXT NOT NULL,
      body       TEXT NOT NULL DEFAULT '',
      category   TEXT NOT NULL DEFAULT 'General',
      source     TEXT NOT NULL DEFAULT '',
      audience   TEXT NOT NULL DEFAULT 'Everyone',
      pinned     INTEGER NOT NULL DEFAULT 0,
      urgent     INTEGER NOT NULL DEFAULT 0,
      -- Set for deadlines and dated items; drives the countdown in the portal feed.
      due_at     TEXT DEFAULT '',
      -- Once passed, the notice drops off the portal but stays in the archive.
      expires_at TEXT DEFAULT '',
      author     TEXT NOT NULL DEFAULT '',
      published  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_notices_feed ON notices(published, pinned DESC, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_notices_due ON notices(published, due_at);

    CREATE TABLE IF NOT EXISTS messages (
      id         SERIAL PRIMARY KEY,
      name       TEXT NOT NULL,
      email      TEXT NOT NULL,
      phone      TEXT DEFAULT '',
      subject    TEXT DEFAULT '',
      message    TEXT NOT NULL,
      handled    INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT ${NOW}
    );
  `);
}

/** Columns stored as JSON text; parsed on the way out, stringified on the way in. */
const JSON_FIELDS = {
  pages: ['blocks'],
  news: ['categories', 'body', 'gallery'],
};

export function hydrate(table, row) {
  if (!row) return row;
  const out = { ...row };
  for (const f of JSON_FIELDS[table] || []) {
    try {
      out[f] = JSON.parse(out[f] ?? '[]');
    } catch {
      out[f] = [];
    }
  }
  if ('published' in out) out.published = !!out.published;
  return out;
}

export const hydrateAll = (table, rows) => rows.map((r) => hydrate(table, r));
