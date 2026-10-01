import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(path.join(DATA_DIR, 'fosco.db'));

// WAL keeps reads fast while an admin write is in flight.
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS pages (
    slug        TEXT PRIMARY KEY,
    path        TEXT NOT NULL UNIQUE,
    title       TEXT NOT NULL,
    description TEXT DEFAULT '',
    hero_title  TEXT DEFAULT '',
    hero_image  TEXT DEFAULT '',
    blocks      TEXT NOT NULL DEFAULT '[]',
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS news (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    slug       TEXT NOT NULL UNIQUE,
    title      TEXT NOT NULL,
    date       TEXT NOT NULL DEFAULT '',
    categories TEXT NOT NULL DEFAULT '[]',
    image      TEXT DEFAULT '',
    excerpt    TEXT DEFAULT '',
    body       TEXT NOT NULL DEFAULT '[]',
    gallery    TEXT NOT NULL DEFAULT '[]',
    published  INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_news_date ON news(published, date DESC);

  CREATE TABLE IF NOT EXISTS events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    slug        TEXT NOT NULL UNIQUE,
    title       TEXT NOT NULL,
    starts_at   TEXT NOT NULL DEFAULT '',
    ends_at     TEXT DEFAULT '',
    location    TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image       TEXT DEFAULT '',
    published   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_events_start ON events(published, starts_at DESC);

  CREATE TABLE IF NOT EXISTS gallery (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    src      TEXT NOT NULL UNIQUE,
    alt      TEXT DEFAULT '',
    album    TEXT DEFAULT 'Campus',
    sort     INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'editor',
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );


  /*
   * The daily noticeboard. This is the one table the college actually reads
   * every morning, so it carries everything the portal feed needs in a single row:
   * who posted it, who it is for, and when it stops being relevant.
   */
  CREATE TABLE IF NOT EXISTS notices (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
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
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_notices_feed ON notices(published, pinned DESC, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_notices_due ON notices(published, due_at);

  CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    phone      TEXT DEFAULT '',
    subject    TEXT DEFAULT '',
    message    TEXT NOT NULL,
    handled    INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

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
