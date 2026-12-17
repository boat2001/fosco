import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/Icons.jsx';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { BookCover } from '../ui.jsx';
import { Sheet, useToast } from './shared.jsx';

const today = () => new Date().toISOString().slice(0, 10);

/*
 * Each managed collection: its list columns, its form fields and its defaults.
 * Field `options` may name a vocabulary list served by /admin/vocabulary.
 */
export const CONFIG = {
  books: {
    title: 'Catalogue',
    noun: 'title',
    blank: () => ({ title: '', format: 'Book', collection: 'General Shelf', copies: 1, available: 1, published: true, added_on: today() }),
    search: ['title', 'subtitle', 'authors', 'isbn', 'call_number', 'subject'],
    filters: [['format', 'FORMATS'], ['collection', 'COLLECTIONS']],
    columns: [
      { key: 'title', label: 'Title', render: (b) => (
        <span className="la-cell-book">
          <BookCover book={b} size="xs" />
          <span><strong>{b.title}</strong><small>{[b.authors, b.year].filter(Boolean).join(' · ')}</small></span>
        </span>
      ) },
      { key: 'call_number', label: 'Call no.', className: 'la-mono' },
      { key: 'collection', label: 'Collection' },
      { key: 'available', label: 'On shelf', render: (b) => <span className={`la-stock${b.available ? '' : ' is-out'}`}>{b.available}/{b.copies}</span> },
    ],
    fields: [
      { key: 'isbn', label: 'ISBN', lookup: true, hint: 'Type an ISBN and press Look up to fill in the rest from Open Library.' },
      { key: 'title', label: 'Title', required: true, wide: true },
      { key: 'subtitle', label: 'Subtitle', wide: true },
      { key: 'authors', label: 'Author(s)', hint: 'Separate several with commas', wide: true },
      { key: 'publisher', label: 'Publisher' },
      { key: 'year', label: 'Year' },
      { key: 'edition', label: 'Edition' },
      { key: 'subject', label: 'Subject', list: 'subjects' },
      { key: 'call_number', label: 'Call number (LC)' },
      { key: 'format', label: 'Format', options: 'FORMATS' },
      { key: 'collection', label: 'Collection', options: 'COLLECTIONS' },
      { key: 'location', label: 'Shelf / location' },
      { key: 'copies', label: 'Copies held', type: 'number' },
      { key: 'available', label: 'Copies on the shelf', type: 'number' },
      { key: 'added_on', label: 'Date added', type: 'date' },
      { key: 'url', label: 'Online link (e-books)', type: 'url', wide: true },
      { key: 'cover', label: 'Cover image', type: 'image', wide: true },
      { key: 'description', label: 'Description', type: 'textarea', wide: true },
      { key: 'tags', label: 'Keywords', hint: 'Extra words people might search for', wide: true },
      { key: 'published', label: 'Show in the public catalogue', type: 'checkbox' },
    ],
  },
  'past-questions': {
    title: 'Past Questions',
    noun: 'past question',
    blank: () => ({ course_title: '', exam_type: 'End of semester', published: true }),
    search: ['course_code', 'course_title', 'year'],
    filters: [['programme', 'PROGRAMMES'], ['level', 'LEVELS']],
    columns: [
      { key: 'course_title', label: 'Course', render: (p) => <span><strong>{p.course_code} {p.course_title}</strong><small className="la-sub">{[p.programme, p.level && `Level ${p.level}`].filter(Boolean).join(' · ')}</small></span> },
      { key: 'year', label: 'Year' },
      { key: 'semester', label: 'Semester' },
      { key: 'file', label: 'PDF', render: (p) => (p.file ? <a href={p.file} target="_blank" rel="noreferrer">Open</a> : <span className="la-pill">In library</span>) },
    ],
    fields: [
      { key: 'course_code', label: 'Course code' },
      { key: 'course_title', label: 'Course title', required: true },
      { key: 'programme', label: 'Programme', options: 'PROGRAMMES', empty: 'All programmes' },
      { key: 'level', label: 'Level', options: 'LEVELS', empty: 'Any' },
      { key: 'semester', label: 'Semester', options: 'SEMESTERS', empty: 'Not stated' },
      { key: 'year', label: 'Academic year', hint: 'e.g. 2024/2025', list: 'years' },
      { key: 'exam_type', label: 'Examination', options: 'EXAM_TYPES' },
      { key: 'file', label: 'Question paper (PDF)', type: 'pdf', wide: true, hint: 'Leave empty if the paper is only available in the library.' },
      { key: 'published', label: 'Show on the website', type: 'checkbox' },
    ],
  },
  projects: {
    title: 'Project Works',
    noun: 'project work',
    blank: () => ({ title: '', published: true }),
    search: ['title', 'authors', 'supervisor', 'keywords', 'call_number'],
    filters: [['department', 'DEPARTMENTS']],
    columns: [
      { key: 'title', label: 'Title', render: (p) => <span><strong>{p.title}</strong><small className="la-sub">{p.authors}</small></span> },
      { key: 'department', label: 'Department' },
      { key: 'year', label: 'Year' },
      { key: 'file', label: 'Full text', render: (p) => (p.file ? <a href={p.file} target="_blank" rel="noreferrer">PDF</a> : <span className="la-pill">In library</span>) },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, wide: true },
      { key: 'authors', label: 'Student(s)', hint: 'Separate several with commas', wide: true },
      { key: 'supervisor', label: 'Supervisor' },
      { key: 'year', label: 'Year' },
      { key: 'department', label: 'Department', options: 'DEPARTMENTS', empty: 'Choose…' },
      { key: 'programme', label: 'Programme', options: 'PROGRAMMES', empty: 'Choose…' },
      { key: 'call_number', label: 'Shelf / call number' },
      { key: 'keywords', label: 'Keywords' },
      { key: 'abstract', label: 'Abstract', type: 'textarea', rows: 7, wide: true },
      { key: 'file', label: 'Full text (PDF, optional)', type: 'pdf', wide: true, hint: 'Upload only with the student’s and department’s agreement. Otherwise it is read in the library.' },
      { key: 'published', label: 'Show on the website', type: 'checkbox' },
    ],
  },
  resources: {
    title: 'Online Resources',
    noun: 'online resource',
    blank: () => ({ name: '', category: 'Databases & journals', access: 'Open access', url: 'https://', published: true, featured: false, sort: 0 }),
    search: ['name', 'subject', 'description'],
    filters: [['category', 'RESOURCE_CATEGORIES']],
    columns: [
      { key: 'name', label: 'Name', render: (r) => <span className="la-cell-book">{r.logo ? <img className="la-logo" src={r.logo} alt="" /> : <span className="la-logo" />}<span><strong>{r.name}</strong><small>{r.subject}</small></span></span> },
      { key: 'category', label: 'Category' },
      { key: 'access', label: 'Access' },
      { key: 'featured', label: 'Home page', render: (r) => (r.featured ? <Icon name="check" size={16} /> : '') },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true, wide: true },
      { key: 'logo', label: 'Logo', type: 'image', wide: true, hint: 'A square logo works best.' },
      { key: 'url', label: 'Link', type: 'url', required: true, wide: true },
      { key: 'category', label: 'Category', options: 'RESOURCE_CATEGORIES' },
      { key: 'subject', label: 'Subject / scope' },
      { key: 'access', label: 'Access', options: 'RESOURCE_ACCESS' },
      { key: 'sort', label: 'Order', type: 'number', hint: 'Lower numbers come first' },
      { key: 'description', label: 'Description', type: 'textarea', wide: true },
      { key: 'access_note', label: 'How to get in', hint: 'e.g. “Ask at the desk for the library login”. Never put a password here.', wide: true },
      { key: 'featured', label: 'Feature on the home page', type: 'checkbox' },
      { key: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
  posts: {
    title: 'News & Announcements',
    noun: 'announcement',
    blank: () => ({ title: '', category: 'Announcement', date: today(), published: true, pinned: false }),
    search: ['title', 'excerpt', 'body'],
    filters: [['category', 'POST_CATEGORIES']],
    columns: [
      { key: 'title', label: 'Title', render: (p) => <span><strong>{p.title}</strong>{p.pinned && <small className="la-sub">Pinned</small>}</span> },
      { key: 'category', label: 'Category' },
      { key: 'date', label: 'Date' },
      { key: 'published', label: 'Status', render: (p) => <span className={`la-pill${p.published ? ' is-ok' : ''}`}>{p.published ? 'Published' : 'Draft'}</span> },
    ],
    fields: [
      { key: 'title', label: 'Title', required: true, wide: true },
      { key: 'category', label: 'Category', options: 'POST_CATEGORIES' },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'excerpt', label: 'Summary', hint: 'One or two sentences for the home page', wide: true },
      { key: 'body', label: 'Full text', type: 'textarea', rows: 10, hint: 'Leave a blank line between paragraphs', wide: true },
      { key: 'image', label: 'Image', type: 'image', wide: true },
      { key: 'pinned', label: 'Pin to the top', type: 'checkbox' },
      { key: 'published', label: 'Published', type: 'checkbox' },
    ],
  },
  faqs: {
    title: 'FAQs',
    noun: 'question',
    blank: () => ({ question: '', answer: '', category: 'General', sort: 0, published: true }),
    search: ['question', 'answer', 'category'],
    filters: [],
    columns: [
      { key: 'question', label: 'Question', render: (f) => <strong>{f.question}</strong> },
      { key: 'category', label: 'Category' },
      { key: 'published', label: 'Status', render: (f) => <span className={`la-pill${f.published ? ' is-ok' : ''}`}>{f.published ? 'Shown' : 'Hidden'}</span> },
    ],
    fields: [
      { key: 'question', label: 'Question', required: true, wide: true },
      { key: 'answer', label: 'Answer', type: 'textarea', wide: true },
      { key: 'category', label: 'Category', list: 'faqCategories' },
      { key: 'sort', label: 'Order', type: 'number' },
      { key: 'published', label: 'Shown on the FAQs page', type: 'checkbox' },
    ],
  },
  staff: {
    title: 'Library Staff',
    noun: 'person',
    blank: () => ({ name: '', title: '', sort: 0, published: true }),
    search: ['name', 'title'],
    filters: [],
    columns: [
      { key: 'name', label: 'Name', render: (s) => <span><strong>{s.name}</strong><small className="la-sub">{s.qualifications}</small></span> },
      { key: 'title', label: 'Role' },
      { key: 'email', label: 'Email' },
    ],
    fields: [
      { key: 'name', label: 'Name', required: true },
      { key: 'title', label: 'Role / designation' },
      { key: 'qualifications', label: 'Qualifications' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone' },
      { key: 'sort', label: 'Order', type: 'number' },
      { key: 'photo', label: 'Photo', type: 'image', wide: true },
      { key: 'bio', label: 'Short bio', type: 'textarea', wide: true },
      { key: 'published', label: 'Shown on the staff page', type: 'checkbox' },
    ],
  },
};

export function ImageField({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try { onChange(await libraryApi.admin.upload(file)); } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="la-image">
      {value && <img src={value} alt="" />}
      <div>
        <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Paste a link, or upload" />
        <label className="btn btn--outline btn--sm">
          {busy ? 'Uploading…' : 'Upload'}<input type="file" accept="image/*" hidden onChange={upload} />
        </label>
      </div>
    </div>
  );
}

function PdfField({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try { onChange(await libraryApi.admin.uploadPdf(file)); toast('PDF uploaded'); } catch (err) { toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="la-image">
      <div>
        {value ? <a href={value} target="_blank" rel="noreferrer" className="la-pdf"><Icon name="file" size={16} />Current PDF</a> : <span className="la-hint">No file</span>}
        <label className="btn btn--outline btn--sm">
          {busy ? 'Uploading…' : value ? 'Replace PDF' : 'Upload PDF'}<input type="file" accept="application/pdf" hidden onChange={upload} />
        </label>
        {value && <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange('')}>Remove</button>}
      </div>
    </div>
  );
}

function FormField({ f, value, onChange, vocab, lists, onLookup, looking }) {
  const id = `la-f-${f.key}`;
  const options = typeof f.options === 'string' ? vocab[f.options] || [] : f.options;
  let input;
  if (f.type === 'checkbox') {
    return (
      <label className="la-check la-field--wide">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        {f.label}
      </label>
    );
  }
  if (f.type === 'textarea') input = <textarea id={id} rows={f.rows || 5} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  else if (f.type === 'image') input = <ImageField value={value} onChange={onChange} />;
  else if (f.type === 'pdf') input = <PdfField value={value} onChange={onChange} />;
  else if (options) {
    input = (
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {f.empty && <option value="">{f.empty}</option>}
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  } else {
    input = (
      <input
        id={id}
        type={f.type || 'text'}
        min={f.type === 'number' ? 0 : undefined}
        value={value ?? ''}
        list={f.list ? `la-list-${f.list}` : undefined}
        required={f.required}
        onChange={(e) => onChange(f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
      />
    );
  }
  return (
    <div className={`field${f.wide ? ' la-field--wide' : ''}`}>
      <label htmlFor={id}>{f.label}{f.required && ' *'}</label>
      {f.lookup ? (
        <div className="la-lookup">
          {input}
          <button type="button" className="btn btn--outline btn--sm" onClick={onLookup} disabled={looking}>{looking ? 'Looking…' : 'Look up'}</button>
        </div>
      ) : input}
      {f.list && lists[f.list] && (
        <datalist id={`la-list-${f.list}`}>{lists[f.list].map((o) => <option key={o} value={o} />)}</datalist>
      )}
      {f.hint && <small className="la-hint">{f.hint}</small>}
    </div>
  );
}

function Editor({ name, item, vocab, lists, onClose, onSaved }) {
  const config = CONFIG[name];
  const [value, setValue] = useState(item);
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState(null);
  const toast = useToast();

  const lookup = async () => {
    setLooking(true);
    setError(null);
    try {
      const found = await libraryApi.admin.isbn(value.isbn || '');
      // Fill only what is empty: never overwrite what the librarian typed.
      setValue((v) => ({ ...Object.fromEntries(Object.entries(found).filter(([, x]) => x)), ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== '' && x != null)) }));
      toast(`Found “${found.title}”`);
    } catch (err) { setError(err.message); } finally { setLooking(false); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const saved = value.id
        ? await libraryApi.admin.update(name, value.id, value)
        : await libraryApi.admin.create(name, value);
      toast(value.id ? 'Changes saved' : `New ${config.noun} added`);
      onSaved(saved);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <Sheet title={value.id ? `Edit ${config.noun}` : `Add a ${config.noun}`} onClose={onClose}>
      <form className="la-form" onSubmit={save}>
        <div className="la-form__grid">
          {config.fields.map((f) => (
            <FormField key={f.key} f={f} value={value[f.key]} vocab={vocab} lists={lists} onLookup={lookup} looking={looking} onChange={(v) => setValue({ ...value, [f.key]: v })} />
          ))}
        </div>
        {error && <p className="form-status form-status--error" role="alert">{error}</p>}
        <div className="la-form__actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Sheet>
  );
}

// ---- CSV ---------------------------------------------------------------------

const CSV_COLUMNS = ['title', 'subtitle', 'authors', 'isbn', 'publisher', 'year', 'edition', 'subject', 'call_number', 'format', 'collection', 'copies', 'available', 'location', 'url', 'description', 'tags', 'added_on'];

/** A small RFC 4180 parser: quoted fields, doubled quotes, commas and newlines inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head = [], ...body] = rows.filter((r) => r.some((x) => x.trim()));
  const keys = head.map((h) => h.trim().toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''));
  const alias = { author: 'authors', call_no: 'call_number', callnumber: 'call_number', date_added: 'added_on', quantity: 'copies' };
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [alias[k] || k, (r[i] ?? '').trim()])));
}

const csvCell = (v) => (/[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ''));

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

function ImportSheet({ onClose, onDone }) {
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const toast = useToast();
  const read = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const parsed = parseCsv(await file.text());
    if (!parsed.length || !('title' in parsed[0])) setError('The file needs a header row with at least a “title” column.');
    else setRows(parsed);
  };
  const run = async () => {
    setBusy(true);
    try {
      const res = await libraryApi.admin.importBooks(rows);
      toast(`Imported ${res.imported} titles${res.skipped ? `, skipped ${res.skipped} without a title` : ''}`);
      onDone();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <Sheet title="Import titles from a spreadsheet" onClose={onClose}>
      <div className="la-import">
        <ol>
          <li>Save your spreadsheet as <strong>CSV</strong> (File → Save as → CSV).</li>
          <li>The first row must hold column names. Only <code>title</code> is required; recognised columns are: <code>{CSV_COLUMNS.join(', ')}</code>.</li>
          <li>Choose the file, check the preview, then import.</li>
        </ol>
        <p><button type="button" className="btn btn--ghost" onClick={() => download('catalogue-template.csv', CSV_COLUMNS.join(',') + '\nVisible learning,,John Hattie,9780415476188,Routledge,2009,,Teaching methods,LB1060 .H388 2009,Book,General Shelf,2,2,,,,,\n')}>
          <Icon name="download" size={15} /> Download a template
        </button></p>
        <label className="la-drop">
          <Icon name="file" size={22} />
          <span>{rows ? `${rows.length} rows ready` : 'Choose a .csv file'}</span>
          <input type="file" accept=".csv,text/csv" onChange={read} />
        </label>
        {rows && (
          <div className="la-table-wrap">
            <table className="la-table">
              <thead><tr><th>Title</th><th>Author(s)</th><th>Call no.</th><th>Copies</th></tr></thead>
              <tbody>{rows.slice(0, 8).map((r, i) => <tr key={i}><td>{r.title || <em>missing</em>}</td><td>{r.authors}</td><td>{r.call_number}</td><td>{r.copies}</td></tr>)}</tbody>
            </table>
            {rows.length > 8 && <p className="la-hint">…and {rows.length - 8} more.</p>}
          </div>
        )}
        {error && <p className="form-status form-status--error" role="alert">{error}</p>}
        <div className="la-form__actions">
          <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn--primary" disabled={!rows || busy} onClick={run}>{busy ? 'Importing…' : `Import ${rows?.length || ''} titles`}</button>
        </div>
      </div>
    </Sheet>
  );
}

// ---- The manager -------------------------------------------------------------

export function CollectionManager({ name, vocab, onChange, startNew = false }) {
  const config = CONFIG[name];
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({});
  const [editing, setEditing] = useState(startNew ? config.blank() : null);
  const [importing, setImporting] = useState(false);
  const [page, setPage] = useState(0);
  const toast = useToast();
  const searchRef = useRef(null);
  const PER = 25;

  const load = () => libraryApi.admin.list(name).then(setItems).catch(setError);
  useEffect(() => { setItems(null); setQ(''); setFilters({}); setPage(0); load(); }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setPage(0), [q, filters]);

  const lists = useMemo(() => ({
    subjects: [...new Set((items || []).map((i) => i.subject).filter(Boolean))].sort(),
    faqCategories: [...new Set((items || []).map((i) => i.category).filter(Boolean))].sort(),
    years: [...new Set((items || []).map((i) => i.year).filter(Boolean))].sort().reverse(),
  }), [items]);

  const shown = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (items || []).filter((it) =>
      terms.every((t) => config.search.some((k) => String(it[k] || '').toLowerCase().includes(t)))
      && Object.entries(filters).every(([k, v]) => !v || it[k] === v));
  }, [items, q, filters, config]);

  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.title || item.course_title || item.name || item.question}”? This cannot be undone.`)) return;
    try {
      await libraryApi.admin.remove(name, item.id);
      setItems((list) => list.filter((x) => x.id !== item.id));
      toast('Deleted');
      onChange?.();
    } catch (err) { toast(err.message, 'error'); }
  };

  const circulate = async (item, action) => {
    try {
      const saved = await libraryApi.admin.circulate(item.id, action);
      setItems((list) => list.map((x) => (x.id === saved.id ? saved : x)));
      toast(action === 'return' ? `Returned: ${saved.available}/${saved.copies} on shelf` : `Lent: ${saved.available}/${saved.copies} on shelf`);
    } catch (err) { toast(err.message, 'error'); }
  };

  const exportCsv = () => {
    download(`library-${name}-${today()}.csv`, [CSV_COLUMNS.join(','), ...shown.map((b) => CSV_COLUMNS.map((c) => csvCell(b[c])).join(','))].join('\n'));
  };

  const saved = (item) => {
    setItems((list) => (list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]));
    setEditing(null);
    onChange?.();
  };

  const view = shown.slice(page * PER, page * PER + PER);
  const pages = Math.ceil(shown.length / PER);

  return (
    <section className="la-section">
      <header className="la-head">
        <div>
          <h1>{config.title}</h1>
          <p>{items ? `${items.length} ${items.length === 1 ? config.noun : config.noun + 's'}` : 'Loading…'}</p>
        </div>
        <div className="la-head__actions">
          {name === 'books' && (
            <>
              <button type="button" className="btn btn--outline" onClick={() => setImporting(true)}><Icon name="download" size={15} className="la-flip-v" />Import CSV</button>
              <button type="button" className="btn btn--outline" onClick={exportCsv} disabled={!shown.length}><Icon name="download" size={15} />Export</button>
            </>
          )}
          <button type="button" className="btn btn--primary" onClick={() => setEditing(config.blank())}><Icon name="plus" size={16} />Add {config.noun}</button>
        </div>
      </header>

      <div className="la-toolbar">
        <label className="la-search">
          <Icon name="search" size={16} />
          <span className="sr-only">Search {config.title}</span>
          <input ref={searchRef} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${config.title.toLowerCase()}`} />
        </label>
        {config.filters.map(([key, list]) => (
          <label key={key} className="la-select">
            <span className="sr-only">{key}</span>
            <select value={filters[key] || ''} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}>
              <option value="">All {key === 'category' ? 'categories' : key + 's'}</option>
              {(vocab[list] || []).map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>

      {error ? <p className="form-status form-status--error">{error.message}</p> : !items ? (
        <div className="skeleton" style={{ height: 320 }} />
      ) : !shown.length ? (
        <div className="la-empty">
          <Icon name={name === 'books' ? 'book' : 'search'} size={26} />
          <p>{items.length ? 'Nothing matches that search.' : `No ${config.noun}s yet.`}</p>
          {!items.length && name === 'books' && <p><button type="button" className="btn btn--outline" onClick={() => setImporting(true)}>Import from a spreadsheet</button></p>}
        </div>
      ) : (
        <>
          <div className="la-table-wrap">
            <table className="la-table">
              <thead>
                <tr>
                  {config.columns.map((c) => <th key={c.key} scope="col">{c.label}</th>)}
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {view.map((it) => (
                  <tr key={it.id} className={it.published === false ? 'is-hidden' : ''}>
                    {config.columns.map((c, i) => (
                      <td key={c.key} className={c.className} data-label={c.label}>
                        {i === 0 ? (
                          <button type="button" className="la-rowlink" onClick={() => setEditing(it)}>{c.render ? c.render(it) : it[c.key]}</button>
                        ) : c.render ? c.render(it) : it[c.key]}
                      </td>
                    ))}
                    <td className="la-actions">
                      {name === 'books' && it.copies > 0 && (
                        <>
                          <button type="button" className="la-mini" onClick={() => circulate(it, 'lend')} disabled={!it.available} title="Lend a copy">Lend</button>
                          <button type="button" className="la-mini" onClick={() => circulate(it, 'return')} disabled={it.available >= it.copies} title="Return a copy">Return</button>
                        </>
                      )}
                      {name === 'books' && <a className="la-icon-btn" href={to(`/catalogue/${it.id}`)} target="_blank" rel="noreferrer" aria-label="View in catalogue"><Icon name="eye" size={16} /></a>}
                      <button type="button" className="la-icon-btn" onClick={() => setEditing(it)} aria-label="Edit"><Icon name="file" size={16} /></button>
                      <button type="button" className="la-icon-btn la-icon-btn--danger" onClick={() => remove(it)} aria-label="Delete"><Icon name="close" size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <nav className="la-pager" aria-label="Pages">
              <button type="button" className="btn btn--outline btn--sm" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
              <span>{page * PER + 1}–{Math.min(shown.length, page * PER + PER)} of {shown.length}</span>
              <button type="button" className="btn btn--outline btn--sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
            </nav>
          )}
        </>
      )}

      {editing && <Editor key={editing.id ?? 'new'} name={name} item={editing} vocab={vocab} lists={lists} onClose={() => setEditing(null)} onSaved={saved} />}
      {importing && <ImportSheet onClose={() => setImporting(false)} onDone={() => { setImporting(false); load(); onChange?.(); }} />}
    </section>
  );
}
