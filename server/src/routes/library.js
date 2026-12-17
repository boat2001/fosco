import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { put } from '@vercel/blob';
import { UPLOAD_DIR } from '../paths.js';
import { all, one, query, transaction, NOW } from '../db.js';
import { requireAuth } from '../auth.js';
import { handle } from './handle.js';

/*
 * The library site's API (/api/library). Public reads, one public write (Ask a
 * Librarian) and the librarians' dashboard under /api/library/admin.
 */
export const router = Router();

// ---- Shared vocabulary -----------------------------------------------------

// Past questions and project works have collections of their own, so they are not catalogue formats.
export const FORMATS = ['Book', 'E-book', 'Reference', 'Periodical', 'DVD / CD', 'Map / chart'];
export const COLLECTIONS = ['General Shelf', 'Reserve Shelf', 'Reference', 'Rare Collection', 'Periodicals', 'Audio-visual', 'Online'];
export const RESOURCE_CATEGORIES = ['Databases & journals', 'E-books', 'Teaching resources', 'Repositories & theses', 'Research tools'];
export const RESOURCE_ACCESS = ['Open access', 'Free account', 'On campus only', 'Login from the library'];
export const POST_CATEGORIES = ['Announcement', 'News', 'Event', 'New service', 'Closure'];
export const REQUEST_TYPES = ['question', 'literature-search', 'suggest-purchase', 'room-booking', 'renewal'];
export const REQUEST_STATUSES = ['new', 'in-progress', 'resolved', 'declined'];
export const PROGRAMMES = ['Primary Education', 'JHS Education'];
export const LEVELS = ['100', '200', '300', '400'];
export const SEMESTERS = ['First semester', 'Second semester'];
export const EXAM_TYPES = ['End of semester', 'Mid-semester', 'Resit'];
export const DEPARTMENTS = [
  'Education Studies', 'Languages', 'Creative Arts', 'Social Sciences', 'Mathematics & ICT', 'Science', 'Vocational Skills',
];
export const SETTING_KEYS = ['schedule', 'hours', 'closures', 'alert', 'contact', 'catalogueNote', 'elibrary', 'heroQuotes',
  // Home page sections the librarians fill in from the dashboard.
  'librarian', 'stats', 'youtube', 'gallery'];

const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').slice(0, 90) || 'post';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/*
 * Each managed collection is described once: its table, its editable columns
 * and their kinds. The public reads and the dashboard's CRUD are generated from it.
 */
const SPEC = {
  books: {
    table: 'library_books',
    order: 'added_on DESC, id DESC',
    fields: {
      title: 'text', subtitle: 'text', authors: 'text', isbn: 'text', publisher: 'text', year: 'text', edition: 'text',
      subject: 'text', call_number: 'text', format: 'text', collection: 'text', copies: 'int', available: 'int',
      location: 'text', description: 'text', cover: 'text', url: 'text', tags: 'text', featured: 'bool',
      published: 'bool', added_on: 'date',
    },
    required: 'title',
  },
  resources: {
    table: 'library_resources',
    order: 'sort ASC, name ASC',
    fields: {
      name: 'text', logo: 'text', category: 'text', subject: 'text', description: 'text', url: 'url', access: 'text',
      access_note: 'text', featured: 'bool', published: 'bool', sort: 'int',
    },
    required: 'name',
  },
  posts: {
    table: 'library_posts',
    order: 'pinned DESC, date DESC, id DESC',
    fields: {
      title: 'text', category: 'text', date: 'date', excerpt: 'text', body: 'text', image: 'text', pinned: 'bool', published: 'bool',
    },
    required: 'title',
  },
  faqs: {
    table: 'library_faqs',
    order: 'category ASC, sort ASC, id ASC',
    fields: { question: 'text', answer: 'text', category: 'text', sort: 'int', published: 'bool' },
    required: 'question',
  },
  'past-questions': {
    table: 'library_past_questions',
    order: 'course_code ASC, year DESC, id DESC',
    fields: {
      course_code: 'text', course_title: 'text', programme: 'text', level: 'text', semester: 'text', year: 'text',
      exam_type: 'text', file: 'text', published: 'bool',
    },
    required: 'course_title',
  },
  projects: {
    table: 'library_projects',
    order: 'year DESC, title ASC',
    fields: {
      title: 'text', authors: 'text', supervisor: 'text', department: 'text', programme: 'text', year: 'text',
      abstract: 'text', keywords: 'text', call_number: 'text', file: 'text', published: 'bool',
    },
    required: 'title',
  },
  staff: {
    table: 'library_staff',
    order: 'sort ASC, id ASC',
    fields: {
      name: 'text', title: 'text', qualifications: 'text', email: 'text', phone: 'text', photo: 'text', bio: 'text',
      sort: 'int', published: 'bool',
    },
    required: 'name',
  },
};

const BOOLS = (spec) => Object.entries(spec.fields).filter(([, k]) => k === 'bool').map(([f]) => f);

/** Integer flags become booleans on the way out. */
const shape = (spec, row) => {
  if (!row) return row;
  const out = { ...row };
  for (const f of BOOLS(spec)) out[f] = !!out[f];
  return out;
};

/** Coerces one submitted value to its column's kind. Returns undefined to leave a column alone. */
function coerce(kind, value) {
  if (value === undefined) return undefined;
  switch (kind) {
    case 'int': {
      const n = Math.trunc(Number(value));
      return Number.isFinite(n) ? Math.max(0, Math.min(n, 1_000_000)) : 0;
    }
    case 'bool':
      return value === true || value === 1 || value === '1' || value === 'true' || value === 'yes' ? 1 : 0;
    case 'date': {
      const m = String(value || '').match(/^\d{4}-\d{2}-\d{2}/);
      return m ? m[0] : undefined;
    }
    case 'url': {
      const s = String(value ?? '').trim();
      return !s || /^https?:\/\//i.test(s) ? s.slice(0, 500) : `https://${s}`.slice(0, 500);
    }
    default:
      return String(value ?? '').trim().slice(0, 8000);
  }
}

/** The subset of `body` this collection accepts, coerced. */
function pick(spec, body = {}) {
  const out = {};
  for (const [field, kind] of Object.entries(spec.fields)) {
    const v = coerce(kind, body[field]);
    if (v !== undefined) out[field] = v;
  }
  return out;
}

/** Book availability can never exceed the copies on the shelf. */
function clampBook(values, existing = null) {
  // A new record lists every copy as on the shelf unless told otherwise.
  if (!existing && values.available === undefined) values.available = values.copies ?? 1;
  existing ||= {};
  const copies = values.copies ?? existing.copies;
  if (copies !== undefined && (values.available ?? existing.available) > copies) values.available = copies;
  return values;
}

async function insert(spec, values, client) {
  const cols = Object.keys(values);
  return one(
    `INSERT INTO ${spec.table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')}) RETURNING *`,
    cols.map((c) => values[c]),
    client
  );
}

async function uniqueSlug(title) {
  const base = slugify(title);
  return (await one('SELECT 1 FROM library_posts WHERE slug = ?', [base])) ? `${base}-${Date.now().toString(36)}` : base;
}

// ---- Settings --------------------------------------------------------------

async function readSettings() {
  const rows = await all('SELECT key, value FROM library_settings');
  const out = {};
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      /* a malformed value is skipped so the client falls back to its default */
    }
  }
  return out;
}

// ---- Catalogue search ------------------------------------------------------

const SEARCHABLE = `(title || ' ' || subtitle || ' ' || authors || ' ' || subject || ' ' || isbn || ' ' || call_number || ' ' || tags || ' ' || publisher)`;
const SORTS = {
  relevance: null,
  title: 'title ASC',
  newest: 'added_on DESC, id DESC',
  year: "NULLIF(year, '') DESC NULLS LAST, title ASC",
  author: 'authors ASC, title ASC',
};

/** Builds the WHERE clause for a catalogue query; `skip` leaves one facet out (for its own counts). */
function catalogueWhere(q, skip) {
  const where = ['published = 1'];
  const params = [];
  const terms = String(q.q || '').trim().split(/\s+/).filter(Boolean).slice(0, 8);
  for (const term of terms) {
    where.push(`${SEARCHABLE} ILIKE ?`);
    params.push(`%${term.replace(/[%_\\]/g, (c) => '\\' + c)}%`);
  }
  for (const facet of ['format', 'collection', 'subject']) {
    if (facet !== skip && q[facet]) {
      where.push(`${facet} = ?`);
      params.push(String(q[facet]));
    }
  }
  if (q.available === '1') where.push("(available > 0 OR format = 'E-book' OR url <> '')");
  return { sql: where.join(' AND '), params, terms };
}

router.get('/books', handle(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const { sql, params, terms } = catalogueWhere(req.query);

  // Relevance: a title hit outranks an author hit, which outranks anything else.
  let order = SORTS[req.query.sort] || null;
  const orderParams = [];
  if (!order) {
    if (terms.length) {
      order = 'CASE WHEN title ILIKE ? THEN 0 WHEN authors ILIKE ? THEN 1 ELSE 2 END, title ASC';
      orderParams.push(`%${terms[0]}%`, `%${terms[0]}%`);
    } else {
      order = SORTS.newest;
    }
  }

  const facet = async (name) => {
    const w = catalogueWhere(req.query, name);
    return all(
      `SELECT ${name} AS value, COUNT(*)::int AS count FROM library_books WHERE ${w.sql} AND ${name} <> '' GROUP BY ${name} ORDER BY count DESC, value ASC LIMIT 30`,
      w.params
    );
  };

  const [items, total, formats, collections, subjects] = await Promise.all([
    all(`SELECT * FROM library_books WHERE ${sql} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, ...orderParams, limit, offset]),
    one(`SELECT COUNT(*)::int c FROM library_books WHERE ${sql}`, params),
    facet('format'),
    facet('collection'),
    facet('subject'),
  ]);

  res.json({
    total: total.c,
    items: items.map((r) => shape(SPEC.books, r)),
    facets: { format: formats, collection: collections, subject: subjects },
  });
}));

router.get('/books/:id(\\d+)', handle(async (req, res) => {
  const row = await one('SELECT * FROM library_books WHERE id = ? AND published = 1', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'That title is not in the catalogue.' });
  // A few titles that share the subject, for "More on this subject".
  const related = row.subject
    ? await all('SELECT id, title, authors, isbn, cover, format, year FROM library_books WHERE published = 1 AND subject = ? AND id <> ? ORDER BY added_on DESC LIMIT 6', [row.subject, row.id])
    : [];
  res.json({ ...shape(SPEC.books, row), related });
}));

// ---- Other public reads ----------------------------------------------------

router.get('/home', handle(async (req, res) => {
  const [settings, resources, arrivals, posts, counts, faqs, staff] = await Promise.all([
    readSettings(),
    all('SELECT * FROM library_resources WHERE published = 1 AND featured = 1 ORDER BY sort, name LIMIT 8'),
    all('SELECT * FROM library_books WHERE published = 1 ORDER BY added_on DESC, id DESC LIMIT 10'),
    all('SELECT * FROM library_posts WHERE published = 1 ORDER BY pinned DESC, date DESC, id DESC LIMIT 3'),
    one(`SELECT
      (SELECT COUNT(*)::int FROM library_books WHERE published = 1) AS titles,
      (SELECT COALESCE(SUM(copies), 0)::int FROM library_books WHERE published = 1) AS copies,
      (SELECT COUNT(*)::int FROM library_resources WHERE published = 1) AS resources,
      (SELECT COUNT(*)::int FROM library_past_questions WHERE published = 1) AS "pastQuestions",
      (SELECT COUNT(*)::int FROM library_projects WHERE published = 1) AS projects`),
    all(`SELECT * FROM library_faqs WHERE published = 1 ORDER BY ${SPEC.faqs.order} LIMIT 6`),
    all(`SELECT * FROM library_staff WHERE published = 1 ORDER BY ${SPEC.staff.order} LIMIT 8`),
  ]);
  res.json({
    settings,
    resources: resources.map((r) => shape(SPEC.resources, r)),
    arrivals: arrivals.map((r) => shape(SPEC.books, r)),
    posts: posts.map((r) => shape(SPEC.posts, r)),
    faqs: faqs.map((r) => shape(SPEC.faqs, r)),
    staff: staff.map((r) => shape(SPEC.staff, r)),
    counts,
  });
}));

router.get('/settings', handle(async (req, res) => res.json(await readSettings())));

for (const name of ['resources', 'faqs', 'staff']) {
  const spec = SPEC[name];
  router.get('/' + name, handle(async (req, res) => {
    res.json((await all(`SELECT * FROM ${spec.table} WHERE published = 1 ORDER BY ${spec.order}`)).map((r) => shape(spec, r)));
  }));
}

// ---- Past questions & project works -----------------------------------------

/** Every published paper, without anything heavy: the page filters them in the browser. */
router.get('/past-questions', handle(async (req, res) => {
  const rows = await all(
    `SELECT id, course_code, course_title, programme, level, semester, year, exam_type, file
     FROM library_past_questions WHERE published = 1 ORDER BY course_code ASC, year DESC, id DESC`
  );
  res.json(rows);
}));

/** Project works can run to thousands with long abstracts, so they are searched and paged here. */
router.get('/projects', handle(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const build = (skip) => {
    const where = ['published = 1'];
    const params = [];
    for (const term of String(req.query.q || '').trim().split(/\s+/).filter(Boolean).slice(0, 8)) {
      where.push(`(title || ' ' || authors || ' ' || supervisor || ' ' || keywords || ' ' || abstract) ILIKE ?`);
      params.push(`%${term.replace(/[%_\\]/g, (c) => '\\' + c)}%`);
    }
    for (const f of ['department', 'programme', 'year']) {
      if (f !== skip && req.query[f]) { where.push(`${f} = ?`); params.push(String(req.query[f])); }
    }
    return { sql: where.join(' AND '), params };
  };
  const facet = async (name) => {
    const w = build(name);
    return all(
      `SELECT ${name} AS value, COUNT(*)::int AS count FROM library_projects WHERE ${w.sql} AND ${name} <> '' GROUP BY ${name} ORDER BY ${name === 'year' ? 'value DESC' : 'count DESC, value ASC'}`,
      w.params
    );
  };
  const { sql, params } = build();
  const [items, total, department, programme, year] = await Promise.all([
    all(`SELECT * FROM library_projects WHERE ${sql} ORDER BY year DESC, title ASC LIMIT ? OFFSET ?`, [...params, limit, offset]),
    one(`SELECT COUNT(*)::int c FROM library_projects WHERE ${sql}`, params),
    facet('department'),
    facet('programme'),
    facet('year'),
  ]);
  res.json({ total: total.c, items: items.map((r) => shape(SPEC.projects, r)), facets: { department, programme, year } });
}));

router.get('/posts', handle(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 30, 100);
  const rows = await all('SELECT id, slug, title, category, date, excerpt, image, pinned FROM library_posts WHERE published = 1 ORDER BY pinned DESC, date DESC, id DESC LIMIT ?', [limit]);
  res.json(rows.map((r) => shape(SPEC.posts, r)));
}));

router.get('/posts/:slug', handle(async (req, res) => {
  const row = await one('SELECT * FROM library_posts WHERE slug = ? AND published = 1', [req.params.slug]);
  if (!row) return res.status(404).json({ error: 'That announcement could not be found.' });
  res.json(shape(SPEC.posts, row));
}));

// ---- Ask a Librarian -------------------------------------------------------

const requestLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please try again in a few minutes.' } });

/** The type-specific fields each request type may carry, kept short. */
const DETAIL_FIELDS = {
  'literature-search': ['topic', 'purpose', 'deadline', 'scope'],
  'suggest-purchase': ['title', 'author', 'isbn', 'reason'],
  'room-booking': ['room', 'date', 'start', 'end', 'people'],
  renewal: ['title', 'call_number', 'due'],
  question: [],
};

router.post('/requests', requestLimiter, handle(async (req, res) => {
  const b = req.body || {};
  // Bots fill every field, including this one, which is hidden from people.
  if (b.website) return res.status(201).json({ ok: true });

  const type = REQUEST_TYPES.includes(b.type) ? b.type : 'question';
  const name = String(b.name || '').trim();
  const email = String(b.email || '').trim();
  const phone = String(b.phone || '').trim();
  const message = String(b.message || '').trim();
  if (!name) return res.status(400).json({ error: 'Please tell us your name.' });
  if (!email && !phone) return res.status(400).json({ error: 'Please give an email address or phone number so we can reply.' });
  if (email && !EMAIL.test(email)) return res.status(400).json({ error: 'Please check your email address.' });

  const details = {};
  for (const f of DETAIL_FIELDS[type]) if (b.details?.[f]) details[f] = String(b.details[f]).trim().slice(0, 500);
  if (type === 'question' && !message) return res.status(400).json({ error: 'Please type your question.' });
  if (type === 'literature-search' && !details.topic) return res.status(400).json({ error: 'Please describe your topic.' });
  if (type === 'suggest-purchase' && !details.title) return res.status(400).json({ error: 'Please give the title you would like us to buy.' });
  if (type === 'renewal' && !details.title) return res.status(400).json({ error: 'Please give the title you want to renew.' });
  if (type === 'room-booking' && (!details.date || !details.start)) return res.status(400).json({ error: 'Please choose a date and start time.' });

  const row = await one(
    `INSERT INTO library_requests (type, name, email, phone, patron, id_number, subject, message, details)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [
      type, name.slice(0, 120), email.slice(0, 160), phone.slice(0, 40), String(b.patron || '').slice(0, 40),
      String(b.id_number || '').trim().slice(0, 40), String(b.subject || '').trim().slice(0, 200), message.slice(0, 4000),
      JSON.stringify(details),
    ]
  );
  res.status(201).json({ ok: true, reference: `LIB-${String(row.id).padStart(5, '0')}` });
}));

// ---- Borrow online, collect at the desk -----------------------------------

/** Library Policy 3.1: two books for students, three for staff and visiting scholars. */
export const BORROW_LIMITS = { Student: 2, Lecturer: 3, 'Administrative staff': 3, 'Research fellow': 3 };
export const PICKUP_DAYS = 3;
export const LOAN_DAYS = 7;
export const HOLD_STATUSES = ['pending', 'ready', 'collected', 'returned', 'cancelled', 'declined'];
/** Statuses that count against a patron's limit. */
const ACTIVE = "('pending', 'ready', 'collected')";
/** Collections that are read in the library and never lent. */
const NOT_LENT = ['Reference', 'Rare Collection', 'Periodicals', 'Online'];

const holdRef = (id) => `BRW-${String(id).padStart(5, '0')}`;
const dayFromNow = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const borrowLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Please try again in a few minutes.' } });

router.post('/holds', borrowLimiter, handle(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.status(201).json({ ok: true, reference: 'BRW-00000' });
  const name = String(b.name || '').trim();
  const idNumber = String(b.id_number || '').trim().toUpperCase();
  const phone = String(b.phone || '').trim();
  const email = String(b.email || '').trim();
  const patron = BORROW_LIMITS[b.patron] ? b.patron : 'Student';
  if (!name) return res.status(400).json({ error: 'Please give your full name.' });
  if (!idNumber) return res.status(400).json({ error: 'Please give your index or staff number. You will show your ID when you collect the book.' });
  if (!phone && !email) return res.status(400).json({ error: 'Please give a phone number or email so we can tell you when the book is ready.' });
  if (email && !EMAIL.test(email)) return res.status(400).json({ error: 'Please check your email address.' });

  const book = await one('SELECT * FROM library_books WHERE id = ? AND published = 1', [Number(b.book_id) || 0]);
  if (!book) return res.status(404).json({ error: 'That book is not in the catalogue.' });
  if (NOT_LENT.includes(book.collection) || book.format === 'Reference' || !book.copies) {
    return res.status(400).json({ error: 'This item is for use in the library only, so it cannot be borrowed.' });
  }
  if (book.available < 1) return res.status(409).json({ error: 'All copies are on loan at the moment. Please try again later.' });

  const active = await all(`SELECT book_id FROM library_holds WHERE id_number = ? AND status IN ${ACTIVE}`, [idNumber]);
  if (active.some((h) => h.book_id === book.id)) return res.status(409).json({ error: 'You already have a request or loan for this book.' });
  const limit = BORROW_LIMITS[patron];
  if (active.length >= limit) {
    return res.status(409).json({ error: `You already have ${active.length} books requested or on loan. ${patron === 'Student' ? 'Students' : 'Staff'} may borrow ${limit} at a time.` });
  }

  const row = await one(
    `INSERT INTO library_holds (book_id, name, patron, id_number, email, phone, note) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [book.id, name.slice(0, 120), patron, idNumber.slice(0, 40), email.slice(0, 160), phone.slice(0, 40), String(b.note || '').trim().slice(0, 500)]
  );
  res.status(201).json({ ok: true, reference: holdRef(row.id), title: book.title });
}));

/** A patron checks a request with its reference and their own index number. */
router.get('/holds/status', borrowLimiter, handle(async (req, res) => {
  const id = Number(String(req.query.ref || '').replace(/\D/g, '')) || 0;
  const idNumber = String(req.query.id_number || '').trim().toUpperCase();
  const row = await one(
    `SELECT h.id, h.status, h.pickup_by, h.due_at, h.created_at, b.title, b.call_number
     FROM library_holds h JOIN library_books b ON b.id = h.book_id WHERE h.id = ? AND h.id_number = ?`,
    [id, idNumber]
  );
  if (!row) return res.status(404).json({ error: 'No request matches that reference and index number.' });
  res.json({ ...row, reference: holdRef(row.id) });
}));

// ---- Dashboard -------------------------------------------------------------

export const admin = Router();

/** Librarians manage the library; the site's own admins may too. */
admin.use(requireAuth, (req, res, next) =>
  ['admin', 'librarian'].includes(req.user.role)
    ? next()
    : res.status(403).json({ error: 'Your account does not have access to the library dashboard.' })
);

admin.get('/overview', handle(async (req, res) => {
  const [counts, byStatus, byType, recentRequests, recentBooks, byFormat] = await Promise.all([
    one(`SELECT
      (SELECT COUNT(*)::int FROM library_books) AS titles,
      (SELECT COALESCE(SUM(copies), 0)::int FROM library_books) AS copies,
      (SELECT COALESCE(SUM(available), 0)::int FROM library_books) AS available,
      (SELECT COUNT(*)::int FROM library_books WHERE added_on >= to_char((now() AT TIME ZONE 'utc') - interval '30 days', 'YYYY-MM-DD')) AS added30,
      (SELECT COUNT(*)::int FROM library_resources WHERE published = 1) AS resources,
      (SELECT COUNT(*)::int FROM library_posts WHERE published = 1) AS posts,
      (SELECT COUNT(*)::int FROM library_faqs WHERE published = 1) AS faqs,
      (SELECT COUNT(*)::int FROM library_staff WHERE published = 1) AS staff,
      (SELECT COUNT(*)::int FROM library_past_questions) AS past_questions,
      (SELECT COUNT(*)::int FROM library_projects) AS projects`),
    all('SELECT status, COUNT(*)::int c FROM library_requests GROUP BY status'),
    all("SELECT type, COUNT(*)::int c FROM library_requests WHERE status IN ('new', 'in-progress') GROUP BY type"),
    all('SELECT id, type, name, subject, message, details, status, created_at FROM library_requests ORDER BY created_at DESC LIMIT 6'),
    all('SELECT id, title, authors, added_on, copies, available FROM library_books ORDER BY added_on DESC, id DESC LIMIT 6'),
    all('SELECT format, COUNT(*)::int c FROM library_books GROUP BY format ORDER BY c DESC'),
  ]);
  res.json({
    counts,
    requests: {
      byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.c])),
      openByType: Object.fromEntries(byType.map((r) => [r.type, r.c])),
      recent: recentRequests.map(asRequest),
    },
    recentBooks,
    byFormat,
  });
}));

admin.get('/vocabulary', (req, res) => {
  res.json({
    FORMATS, COLLECTIONS, RESOURCE_CATEGORIES, RESOURCE_ACCESS, POST_CATEGORIES, REQUEST_TYPES, REQUEST_STATUSES,
    PROGRAMMES, LEVELS, SEMESTERS, EXAM_TYPES, DEPARTMENTS,
  });
});

// Generic CRUD for each collection.
for (const [name, spec] of Object.entries(SPEC)) {
  admin.get('/' + name, handle(async (req, res) => {
    res.json((await all(`SELECT * FROM ${spec.table} ORDER BY ${spec.order}`)).map((r) => shape(spec, r)));
  }));

  admin.post('/' + name, handle(async (req, res) => {
    const values = pick(spec, req.body);
    if (!values[spec.required]) return res.status(400).json({ error: `A ${spec.required.replace('_', ' ')} is required.` });
    if (name === 'books') clampBook(values);
    if (name === 'posts') values.slug = await uniqueSlug(values.title);
    res.status(201).json(shape(spec, await insert(spec, values)));
  }));

  admin.put('/' + name + '/:id(\\d+)', handle(async (req, res) => {
    const existing = await one(`SELECT * FROM ${spec.table} WHERE id = ?`, [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    const values = pick(spec, req.body);
    if (spec.required in values && !values[spec.required]) return res.status(400).json({ error: `A ${spec.required} is required.` });
    if (name === 'books') clampBook(values, existing);
    const cols = Object.keys(values);
    if (!cols.length) return res.json(shape(spec, existing));
    const row = await one(
      `UPDATE ${spec.table} SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ${NOW} WHERE id = ? RETURNING *`,
      [...cols.map((c) => values[c]), req.params.id]
    );
    res.json(shape(spec, row));
  }));

  admin.delete('/' + name + '/:id(\\d+)', handle(async (req, res) => {
    const { rowCount } = await query(`DELETE FROM ${spec.table} WHERE id = ?`, [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Not found' });
    res.json({ ok: true });
  }));
}

/** Bulk catalogue import from a spreadsheet the librarian already keeps. */
admin.post('/books/import', handle(async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 5000) : [];
  const valid = rows.map((r) => clampBook(pick(SPEC.books, r))).filter((v) => v.title);
  if (!valid.length) return res.status(400).json({ error: 'No rows with a title were found.' });
  await transaction(async (client) => {
    for (const values of valid) await insert(SPEC.books, values, client);
  });
  res.status(201).json({ imported: valid.length, skipped: rows.length - valid.length });
}));

/** Quick circulation: lend (-1) or return (+1) a copy without opening the editor. */
admin.post('/books/:id(\\d+)/circulate', handle(async (req, res) => {
  const delta = req.body?.action === 'return' ? 1 : -1;
  const row = await one(
    `UPDATE library_books SET available = GREATEST(0, LEAST(copies, available + ?)), updated_at = ${NOW} WHERE id = ? RETURNING *`,
    [delta, req.params.id]
  );
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(shape(SPEC.books, row));
}));

/**
 * Fills a new catalogue record from an ISBN using Open Library's free API, so
 * librarians type one number instead of eight fields.
 */
admin.get('/isbn/:isbn', handle(async (req, res) => {
  const isbn = String(req.params.isbn).replace(/[^0-9Xx]/g, '');
  if (![10, 13].includes(isbn.length)) return res.status(400).json({ error: 'An ISBN has 10 or 13 digits.' });
  let data;
  try {
    const r = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`, { signal: AbortSignal.timeout(8000) });
    data = (await r.json())[`ISBN:${isbn}`];
  } catch {
    return res.status(502).json({ error: 'Open Library could not be reached. Enter the details by hand.' });
  }
  if (!data) return res.status(404).json({ error: 'No record found for that ISBN. Enter the details by hand.' });
  res.json({
    isbn,
    title: data.title || '',
    subtitle: data.subtitle || '',
    authors: (data.authors || []).map((a) => a.name).join(', '),
    publisher: (data.publishers || []).map((p) => p.name).join(', '),
    year: String(data.publish_date || '').match(/\d{4}/)?.[0] || '',
    subject: data.subjects?.[0]?.name || '',
    cover: data.cover?.medium || '',
  });
}));

// ---- PDF uploads (past questions, project works) -------------------------

// Vercel caps a function's request body at 4.5 MB, so files stop just under it.
const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'application/pdf'),
});

admin.post('/upload', pdfUpload.single('file'), handle(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please attach a PDF under 4 MB.' });
  const stem = slugify(path.basename(req.file.originalname, path.extname(req.file.originalname))) || 'document';
  const name = `${stem}-${Date.now().toString(36)}.pdf`;
  const folder = `library/${new Date().getFullYear()}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${folder}/${name}`, req.file.buffer, { access: 'public', contentType: 'application/pdf' });
    return res.status(201).json({ url: blob.url });
  }
  await mkdir(path.join(UPLOAD_DIR, folder), { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, folder, name), req.file.buffer);
  res.status(201).json({ url: `/uploads/${folder}/${name}` });
}));

// ---- Borrowing desk --------------------------------------------------------

const asHold = (r) => r && { ...r, reference: holdRef(r.id), overdue: r.status === 'collected' && r.due_at !== '' && r.due_at < new Date().toISOString().slice(0, 10) };

admin.get('/holds/summary', handle(async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const row = await one(`SELECT
    COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
    COUNT(*) FILTER (WHERE status = 'ready')::int AS ready,
    COUNT(*) FILTER (WHERE status = 'collected')::int AS collected,
    COUNT(*) FILTER (WHERE status = 'collected' AND due_at <> '' AND due_at < ?)::int AS overdue
    FROM library_holds`, [today]);
  res.json(row);
}));

admin.get('/holds', handle(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.status === 'overdue') {
    where.push("h.status = 'collected' AND h.due_at <> '' AND h.due_at < ?");
    params.push(new Date().toISOString().slice(0, 10));
  } else if (HOLD_STATUSES.includes(req.query.status)) {
    where.push('h.status = ?');
    params.push(req.query.status);
  }
  const rows = await all(
    `SELECT h.*, b.title, b.authors, b.call_number, b.available, b.copies
     FROM library_holds h JOIN library_books b ON b.id = h.book_id
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY CASE h.status WHEN 'pending' THEN 0 WHEN 'ready' THEN 1 WHEN 'collected' THEN 2 ELSE 3 END, h.created_at DESC
     LIMIT 500`,
    params
  );
  res.json(rows.map(asHold));
}));

/**
 * Moves a request along. Setting a copy aside takes it off the shelf count;
 * a return or a cancelled set-aside puts it back.
 */
const MOVES = {
  ready: { from: ['pending'], shelf: -1 },
  collected: { from: ['pending', 'ready'] },
  returned: { from: ['collected'], shelf: +1 },
  cancelled: { from: ['pending', 'ready'] },
  declined: { from: ['pending', 'ready'] },
};

admin.put('/holds/:id(\\d+)', handle(async (req, res) => {
  const b = req.body || {};
  try {
    const row = await transaction(async (client) => {
      const hold = await one('SELECT * FROM library_holds WHERE id = ? FOR UPDATE', [req.params.id], client);
      if (!hold) throw Object.assign(new Error('Not found'), { status: 404 });
      const sets = { staff_notes: b.staff_notes === undefined ? hold.staff_notes : String(b.staff_notes).slice(0, 2000), handled_by: req.user.username };

      const move = MOVES[b.status];
      if (b.status && b.status !== hold.status) {
        if (!move || !move.from.includes(hold.status)) throw Object.assign(new Error(`A ${hold.status} request cannot be marked ${b.status}.`), { status: 409 });
        // How the copy count changes: set aside -1, returned +1, a cancelled set-aside +1,
        // and collecting straight from pending takes a copy too.
        let shelf = move.shelf || 0;
        if (['cancelled', 'declined'].includes(b.status) && hold.status === 'ready') shelf = +1;
        if (b.status === 'collected' && hold.status === 'pending') shelf = -1;
        if (shelf) {
          const book = await one('SELECT available, copies FROM library_books WHERE id = ? FOR UPDATE', [hold.book_id], client);
          if (shelf < 0 && book.available < 1) throw Object.assign(new Error('No copy of this book is on the shelf right now.'), { status: 409 });
          await query(
            `UPDATE library_books SET available = GREATEST(0, LEAST(copies, available + ?)), updated_at = ${NOW} WHERE id = ?`,
            [shelf, hold.book_id],
            client
          );
        }
        sets.status = b.status;
        if (b.status === 'ready') sets.pickup_by = dayFromNow(PICKUP_DAYS);
        if (b.status === 'collected') sets.due_at = /^\d{4}-\d{2}-\d{2}$/.test(b.due_at || '') ? b.due_at : dayFromNow(LOAN_DAYS);
      } else if (hold.status === 'collected' && /^\d{4}-\d{2}-\d{2}$/.test(b.due_at || '')) {
        sets.due_at = b.due_at; // renewal
      }
      const cols = Object.keys(sets);
      return one(
        `UPDATE library_holds SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ${NOW} WHERE id = ? RETURNING *`,
        [...cols.map((c) => sets[c]), hold.id],
        client
      );
    });
    const full = await one(
      `SELECT h.*, b.title, b.authors, b.call_number, b.available, b.copies FROM library_holds h JOIN library_books b ON b.id = h.book_id WHERE h.id = ?`,
      [row.id]
    );
    res.json(asHold(full));
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    throw err;
  }
}));

// ---- Requests inbox --------------------------------------------------------

function asRequest(r) {
  let details = {};
  try {
    details = JSON.parse(r.details || '{}');
  } catch {
    /* keep empty */
  }
  return { ...r, details };
}

admin.get('/requests', handle(async (req, res) => {
  const where = [];
  const params = [];
  if (REQUEST_STATUSES.includes(req.query.status)) { where.push('status = ?'); params.push(req.query.status); }
  if (req.query.status === 'open') where.push("status IN ('new', 'in-progress')");
  if (REQUEST_TYPES.includes(req.query.type)) { where.push('type = ?'); params.push(req.query.type); }
  const rows = await all(
    `SELECT * FROM library_requests ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC LIMIT 500`,
    params
  );
  res.json(rows.map(asRequest));
}));

admin.put('/requests/:id(\\d+)', handle(async (req, res) => {
  const existing = await one('SELECT * FROM library_requests WHERE id = ?', [req.params.id]);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  const row = await one(
    `UPDATE library_requests SET status = ?, notes = ?, handled_by = ?, updated_at = ${NOW} WHERE id = ? RETURNING *`,
    [
      REQUEST_STATUSES.includes(b.status) ? b.status : existing.status,
      b.notes === undefined ? existing.notes : String(b.notes).slice(0, 4000),
      req.user.username,
      req.params.id,
    ]
  );
  res.json(asRequest(row));
}));

admin.delete('/requests/:id(\\d+)', handle(async (req, res) => {
  const { rowCount } = await query('DELETE FROM library_requests WHERE id = ?', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
}));

// ---- Settings --------------------------------------------------------------

admin.get('/settings', handle(async (req, res) => res.json(await readSettings())));

admin.put('/settings', handle(async (req, res) => {
  const b = req.body || {};
  const settings = { ...b };
  if ('heroQuotes' in settings) {
    if (!Array.isArray(settings.heroQuotes) || settings.heroQuotes.length < 1 || settings.heroQuotes.length > 20) {
      return res.status(400).json({ error: 'Keep between 1 and 20 home hero quotes.' });
    }
    const quotes = [];
    for (const [index, quote] of settings.heroQuotes.entries()) {
      const source = quote?.source == null ? '' : quote.source;
      if (!quote || typeof quote !== 'object' || Array.isArray(quote)
        || typeof quote.text !== 'string' || typeof quote.by !== 'string' || typeof source !== 'string') {
        return res.status(400).json({ error: `Quote ${index + 1} needs text, an attribution, and an optional text source.` });
      }
      const normalized = { text: quote.text.trim(), by: quote.by.trim(), source: source.trim() };
      if (!normalized.text || !normalized.by) {
        return res.status(400).json({ error: `Quote ${index + 1} needs text and an attribution.` });
      }
      if (normalized.text.length > 500 || normalized.by.length > 120 || normalized.source.length > 200) {
        return res.status(400).json({ error: `Quote ${index + 1} is too long.` });
      }
      quotes.push(normalized);
    }
    settings.heroQuotes = quotes;
  }
  const entries = SETTING_KEYS.filter((k) => k in settings).map((k) => [k, JSON.stringify(settings[k])]);
  if (entries.some(([, v]) => v.length > 20000)) return res.status(400).json({ error: 'That setting is too large.' });
  await transaction(async (client) => {
    for (const [key, value] of entries) {
      await query(
        `INSERT INTO library_settings (key, value) VALUES (?, ?)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = ${NOW}`,
        [key, value],
        client
      );
    }
  });
  res.json(await readSettings());
}));

export { SPEC, insert, uniqueSlug, pick };
