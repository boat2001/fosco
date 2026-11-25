import { pool, NOW } from './db.js';

/*
 * The library site's tables. Everything is prefixed `library_` so it sits beside
 * the website's own tables in the same Neon database without collisions.
 * Created by `npm run seed` and `npm run seed:library`, never on a request.
 */
export async function createLibrarySchema() {
  await pool.query(`
    -- The catalogue. One row per title; copies/available track the shelf count.
    CREATE TABLE IF NOT EXISTS library_books (
      id          SERIAL PRIMARY KEY,
      title       TEXT NOT NULL,
      subtitle    TEXT NOT NULL DEFAULT '',
      authors     TEXT NOT NULL DEFAULT '',
      isbn        TEXT NOT NULL DEFAULT '',
      publisher   TEXT NOT NULL DEFAULT '',
      year        TEXT NOT NULL DEFAULT '',
      edition     TEXT NOT NULL DEFAULT '',
      subject     TEXT NOT NULL DEFAULT '',
      call_number TEXT NOT NULL DEFAULT '',
      format      TEXT NOT NULL DEFAULT 'Book',
      collection  TEXT NOT NULL DEFAULT 'General Shelf',
      copies      INTEGER NOT NULL DEFAULT 1,
      available   INTEGER NOT NULL DEFAULT 1,
      location    TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      cover       TEXT NOT NULL DEFAULT '',
      url         TEXT NOT NULL DEFAULT '',
      tags        TEXT NOT NULL DEFAULT '',
      featured    INTEGER NOT NULL DEFAULT 0,
      published   INTEGER NOT NULL DEFAULT 1,
      -- When the title joined the collection; drives "New arrivals".
      added_on    TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD'),
      created_at  TEXT NOT NULL DEFAULT ${NOW},
      updated_at  TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_library_books_added ON library_books(published, added_on DESC);

    CREATE TABLE IF NOT EXISTS library_resources (
      id          SERIAL PRIMARY KEY,
      name        TEXT NOT NULL,
      category    TEXT NOT NULL DEFAULT 'Databases & journals',
      subject     TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      url         TEXT NOT NULL DEFAULT '',
      access      TEXT NOT NULL DEFAULT 'Open access',
      access_note TEXT NOT NULL DEFAULT '',
      featured    INTEGER NOT NULL DEFAULT 0,
      published   INTEGER NOT NULL DEFAULT 1,
      sort        INTEGER NOT NULL DEFAULT 0,
      created_at  TEXT NOT NULL DEFAULT ${NOW},
      updated_at  TEXT NOT NULL DEFAULT ${NOW}
    );

    CREATE TABLE IF NOT EXISTS library_posts (
      id         SERIAL PRIMARY KEY,
      slug       TEXT NOT NULL UNIQUE,
      title      TEXT NOT NULL,
      category   TEXT NOT NULL DEFAULT 'Announcement',
      date       TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD'),
      excerpt    TEXT NOT NULL DEFAULT '',
      body       TEXT NOT NULL DEFAULT '',
      image      TEXT NOT NULL DEFAULT '',
      pinned     INTEGER NOT NULL DEFAULT 0,
      published  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );

    CREATE TABLE IF NOT EXISTS library_faqs (
      id         SERIAL PRIMARY KEY,
      question   TEXT NOT NULL,
      answer     TEXT NOT NULL DEFAULT '',
      category   TEXT NOT NULL DEFAULT 'General',
      sort       INTEGER NOT NULL DEFAULT 0,
      published  INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );

    CREATE TABLE IF NOT EXISTS library_staff (
      id             SERIAL PRIMARY KEY,
      name           TEXT NOT NULL,
      title          TEXT NOT NULL DEFAULT '',
      qualifications TEXT NOT NULL DEFAULT '',
      email          TEXT NOT NULL DEFAULT '',
      phone          TEXT NOT NULL DEFAULT '',
      photo          TEXT NOT NULL DEFAULT '',
      bio            TEXT NOT NULL DEFAULT '',
      sort           INTEGER NOT NULL DEFAULT 0,
      published      INTEGER NOT NULL DEFAULT 1,
      created_at     TEXT NOT NULL DEFAULT ${NOW},
      updated_at     TEXT NOT NULL DEFAULT ${NOW}
    );

    /*
     * Everything a patron sends through Ask a Librarian: questions, literature
     * search requests, purchase suggestions and room requests. Type-specific
     * fields (a book's author, a booking's date) live in the JSON \`details\`.
     */
    CREATE TABLE IF NOT EXISTS library_requests (
      id         SERIAL PRIMARY KEY,
      type       TEXT NOT NULL DEFAULT 'question',
      name       TEXT NOT NULL,
      email      TEXT NOT NULL DEFAULT '',
      phone      TEXT NOT NULL DEFAULT '',
      patron     TEXT NOT NULL DEFAULT '',
      id_number  TEXT NOT NULL DEFAULT '',
      subject    TEXT NOT NULL DEFAULT '',
      message    TEXT NOT NULL DEFAULT '',
      details    TEXT NOT NULL DEFAULT '{}',
      status     TEXT NOT NULL DEFAULT 'new',
      notes      TEXT NOT NULL DEFAULT '',
      handled_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ${NOW},
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_library_requests_status ON library_requests(status, created_at DESC);

    -- Past examination papers, filed by course so students can find them by code.
    CREATE TABLE IF NOT EXISTS library_past_questions (
      id           SERIAL PRIMARY KEY,
      course_code  TEXT NOT NULL DEFAULT '',
      course_title TEXT NOT NULL,
      programme    TEXT NOT NULL DEFAULT '',
      level        TEXT NOT NULL DEFAULT '',
      semester     TEXT NOT NULL DEFAULT '',
      year         TEXT NOT NULL DEFAULT '',
      exam_type    TEXT NOT NULL DEFAULT 'End of semester',
      file         TEXT NOT NULL DEFAULT '',
      published    INTEGER NOT NULL DEFAULT 1,
      created_at   TEXT NOT NULL DEFAULT ${NOW},
      updated_at   TEXT NOT NULL DEFAULT ${NOW}
    );

    -- Students' project works (long essays). Full text is optional: many are read in the library only.
    CREATE TABLE IF NOT EXISTS library_projects (
      id          SERIAL PRIMARY KEY,
      title       TEXT NOT NULL,
      authors     TEXT NOT NULL DEFAULT '',
      supervisor  TEXT NOT NULL DEFAULT '',
      department  TEXT NOT NULL DEFAULT '',
      programme   TEXT NOT NULL DEFAULT '',
      year        TEXT NOT NULL DEFAULT '',
      abstract    TEXT NOT NULL DEFAULT '',
      keywords    TEXT NOT NULL DEFAULT '',
      call_number TEXT NOT NULL DEFAULT '',
      file        TEXT NOT NULL DEFAULT '',
      published   INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT ${NOW},
      updated_at  TEXT NOT NULL DEFAULT ${NOW}
    );

    /*
     * Online borrowing. A patron requests a book here and collects it at the desk:
     * pending -> ready (set aside: one copy leaves "available") -> collected (on loan)
     * -> returned (the copy is back). A request can be cancelled or declined on the way.
     */
    CREATE TABLE IF NOT EXISTS library_holds (
      id           SERIAL PRIMARY KEY,
      book_id      INTEGER NOT NULL REFERENCES library_books(id) ON DELETE CASCADE,
      name         TEXT NOT NULL,
      patron       TEXT NOT NULL DEFAULT 'Student',
      id_number    TEXT NOT NULL,
      email        TEXT NOT NULL DEFAULT '',
      phone        TEXT NOT NULL DEFAULT '',
      note         TEXT NOT NULL DEFAULT '',
      status       TEXT NOT NULL DEFAULT 'pending',
      pickup_by    TEXT NOT NULL DEFAULT '',
      due_at       TEXT NOT NULL DEFAULT '',
      staff_notes  TEXT NOT NULL DEFAULT '',
      handled_by   TEXT NOT NULL DEFAULT '',
      created_at   TEXT NOT NULL DEFAULT ${NOW},
      updated_at   TEXT NOT NULL DEFAULT ${NOW}
    );
    CREATE INDEX IF NOT EXISTS idx_library_holds_status ON library_holds(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_library_holds_patron ON library_holds(id_number, status);

    -- Added after the first release: each online resource shows its own logo.
    ALTER TABLE library_resources ADD COLUMN IF NOT EXISTS logo TEXT NOT NULL DEFAULT '';

    -- Hours, the alert banner and contact details, one JSON document per key.
    CREATE TABLE IF NOT EXISTS library_settings (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT ${NOW}
    );
  `);
}
