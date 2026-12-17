import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { useSettings } from '../Chrome.jsx';
import { CONTACT } from '../../data/site.js';
import { LIBRARY, REQUEST_LABELS, REQUEST_TYPES } from '../content.js';
import { DAY_NAMES, openStatus, SCHEDULES } from '../hours.js';
import { CollectionManager } from './Collections.jsx';
import { Borrowing } from './Borrowing.jsx';
import { HomePageEditor } from './HomePageEditor.jsx';
import { timeAgo, ToastProvider, useToast } from './shared.jsx';
import seed from '../seed.json';
import './admin.css';

const STATUS_LABEL = { new: 'New', 'in-progress': 'In progress', resolved: 'Resolved', declined: 'Declined' };
const A = (path = '') => to('/admin' + path);

// ---- Sign-in -----------------------------------------------------------------

const REMEMBER_KEY = 'fosco-library-admin-username';
const readRemembered = () => { try { return localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; } };
const writeRemembered = (name) => { try { if (name) localStorage.setItem(REMEMBER_KEY, name); else localStorage.removeItem(REMEMBER_KEY); } catch { /* storage blocked */ } };

function Login({ onSignedIn, denied, notice }) {
  const remembered = useMemo(readRemembered, []);
  const [username, setUsername] = useState(remembered);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(Boolean(remembered));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState(denied ? `You're signed in as ${denied}, which cannot manage the library. Sign in with a librarian account.` : null);
  const [busy, setBusy] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const userRef = useRef(null);
  const passRef = useRef(null);

  // Start where there's still something to type.
  useEffect(() => { (remembered ? passRef : userRef).current?.focus(); }, [remembered]);

  const onKey = (e) => { if (e.getModifierState) setCapsLock(e.getModifierState('CapsLock')); };
  const edit = (setter) => (e) => { setter(e.target.value); if (error) setError(null); };

  const submit = async (e) => {
    e.preventDefault();
    const name = username.trim();
    if (!name) { setError('Enter your username.'); userRef.current?.focus(); return; }
    if (!password) { setError('Enter your password.'); passRef.current?.focus(); return; }
    setBusy(true);
    setError(null);
    try {
      const user = await libraryApi.auth.login(name, password);
      writeRemembered(remember ? name : '');
      onSignedIn(user);
    } catch (err) {
      setError(err.message);
      setPassword('');
      setBusy(false);
      requestAnimationFrame(() => passRef.current?.focus());
    }
  };

  const invalid = Boolean(error) && !busy;
  return (
    <div className="la-login">
      <form className="la-login__card" onSubmit={submit} noValidate aria-busy={busy}>
        <img src="/media/2021/12/fosco-crest.png" alt="" width="56" height="58" />
        <h1>Library Admin</h1>
        <p>Sign in with your library staff account.</p>
        {notice && !error && <p className="form-status form-status--ok" role="status">{notice}</p>}
        <div className="field">
          <label htmlFor="la-u">Username</label>
          <div className="la-input">
            <Icon name="user" size={18} className="la-input__icon" />
            <input id="la-u" ref={userRef} value={username} onChange={edit(setUsername)} onKeyUp={onKey} onKeyDown={onKey}
              autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next"
              disabled={busy} aria-invalid={invalid && !username.trim() ? true : undefined} aria-describedby={error ? 'la-error' : undefined} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="la-p">Password</label>
          <div className="la-input">
            <Icon name="lock" size={18} className="la-input__icon" />
            <input id="la-p" ref={passRef} type={showPassword ? 'text' : 'password'} value={password} onChange={edit(setPassword)} onKeyUp={onKey} onKeyDown={onKey}
              onBlur={() => setCapsLock(false)} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go"
              disabled={busy} aria-invalid={invalid && username.trim() ? true : undefined} aria-describedby={[capsLock && 'la-caps', error && 'la-error'].filter(Boolean).join(' ') || undefined} />
            <button type="button" className="la-input__reveal" onClick={() => { setShowPassword((v) => !v); passRef.current?.focus(); }}
              aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} aria-controls="la-p" disabled={busy}>
              <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </div>
          {capsLock && <p id="la-caps" className="la-login__caps"><Icon name="alert" size={14} />Caps Lock is on.</p>}
        </div>
        <div className="la-login__row">
          <label className="la-login__check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={busy} />
            Remember me
          </label>
          <button type="button" className="la-login__link" aria-expanded={helpOpen} aria-controls="la-help" onClick={() => setHelpOpen((v) => !v)}>
            Forgot password?
          </button>
        </div>
        {helpOpen && (
          <p id="la-help" className="la-login__help">
            Passwords are reset by the College&rsquo;s system administrator. Contact them at <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.
          </p>
        )}
        {error && <p id="la-error" className="form-status form-status--error" role="alert">{error}</p>}
        <button className="btn btn--primary btn--block la-login__submit" disabled={busy}>
          {busy ? <><span className="la-spinner" aria-hidden="true" />Signing in…</> : 'Sign in'}
        </button>

        <Link to={to('/')} className="la-login__back">← Back to the library website</Link>
      </form>
    </div>
  );
}

// ---- Overview ----------------------------------------------------------------

/** One thing waiting on the librarian. Highlighted while there's something to do. */
function Task({ icon, count, label, href, tone = 'warn' }) {
  const live = count > 0;
  return (
    <Link to={href} className={`la-task${live ? ` is-${tone}` : ''}`}>
      <span className="la-task__icon"><Icon name={icon} size={18} /></span>
      <span className="la-task__count">{count ?? '–'}</span>
      <span className="la-task__label">{label}</span>
      <Icon name="chevronRight" size={16} className="la-task__go" />
    </Link>
  );
}

/** A key figure: number, label and an optional line of detail. */
function Figure({ label, value, note, href }) {
  return (
    <Link to={href} className="la-figure">
      <span className="la-figure__label">{label}</span>
      <span className="la-figure__value">{value ?? '–'}</span>
      {note && <span className="la-figure__note">{note}</span>}
    </Link>
  );
}

const QUICK_ACTIONS = [
  { label: 'Add a title', icon: 'plus', path: '/catalogue?new=1' },
  { label: 'Post an announcement', icon: 'megaphone', path: '/news?new=1' },
  { label: 'Upload past questions', icon: 'file', path: '/past-questions' },
  { label: 'Add a project work', icon: 'cap', path: '/project-works' },
  { label: 'Change opening hours', icon: 'clock', path: '/settings' },
];

function Overview({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [holds, setHolds] = useState(null);
  const { settings } = useSettings();
  const status = openStatus(settings);
  useEffect(() => {
    libraryApi.admin.overview().then(setData).catch(setError);
    libraryApi.admin.list('holds/summary').then(setHolds).catch(() => {});
  }, []);
  const c = data?.counts || {};
  const byStatus = data?.requests.byStatus || {};
  const newRequests = data ? byStatus.new || 0 : null;
  const inProgress = data ? byStatus['in-progress'] || 0 : null;
  const maxFormat = Math.max(1, ...(data?.byFormat || []).map((f) => f.c));
  const openTypes = REQUEST_TYPES.map((t) => ({ ...t, count: data?.requests.openByType[t.id] || 0 })).filter((t) => t.count > 0);
  const onShelf = c.copies ? Math.round((c.available / c.copies) * 100) : null;
  const now = new Date();
  const hour = now.getHours();
  const waiting = data && holds ? newRequests + inProgress + holds.pending + holds.ready + holds.overdue : null;

  return (
    <section className="la-section la-overview">
      <header className="la-hello">
        <div>
          <p className="la-hello__date">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1>Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, {user.username}</h1>
          <p className="la-hello__sub">
            {waiting == null ? 'Loading today’s work…' : waiting === 0 ? 'Nothing is waiting on you. All caught up.' : `${waiting} item${waiting === 1 ? '' : 's'} need${waiting === 1 ? 's' : ''} your attention.`}
          </p>
        </div>
        <Link to={A('/settings')} className={`la-status${status.open ? ' is-open' : ''}`}>
          <span className="la-status__dot" aria-hidden="true" />
          <span>
            <strong>{status.open ? 'Open now' : 'Closed now'}</strong>
            <small>{status.text.replace(/^(Open now|Closed now\.|Closed$)\s*/, '') || 'No upcoming opening hours'}</small>
          </span>
          <span className="la-status__sched">{SCHEDULES[settings.schedule] || SCHEDULES.regular}</span>
        </Link>
      </header>

      {error && <p className="form-status form-status--error">{error.message}</p>}

      <h2 className="la-label">Needs attention</h2>
      <div className="la-tasks">
        <Task icon="chat" count={newRequests} label="New requests" href={A('/requests?status=new')} />
        <Task icon="clock" count={inProgress} label="Requests in progress" href={A('/requests?status=in-progress')} tone="info" />
        <Task icon="book" count={holds?.pending} label="Borrow requests to prepare" href={A('/borrowing?status=pending')} />
        <Task icon="bell" count={holds?.ready} label="Waiting to be collected" href={A('/borrowing?status=ready')} tone="info" />
        <Task icon="alert" count={holds?.overdue} label="Overdue loans" href={A('/borrowing?status=overdue')} tone="danger" />
      </div>

      <div className="la-ov-grid">
        <div className="la-card la-ov-requests">
          <div className="la-card__head">
            <h2>Latest requests</h2>
            <Link to={A('/requests')}>Open inbox <Icon name="arrowRight" size={14} /></Link>
          </div>
          {data?.requests.recent.length ? (
            <ul className="la-feed">
              {data.requests.recent.map((r) => (
                <li key={r.id}>
                  <Link to={A(`/requests?id=${r.id}`)}>
                    <span className="la-feed__avatar" aria-hidden="true">{(r.name || '?').trim().charAt(0).toUpperCase()}</span>
                    <span className="la-feed__text">
                      <strong>{r.subject || r.details?.title || r.details?.topic || r.message.slice(0, 60) || REQUEST_LABELS[r.type]}</strong>
                      <small>{r.name} · {REQUEST_LABELS[r.type]} · {timeAgo(r.created_at)}</small>
                    </span>
                    <span className={`la-pill la-pill--${r.status}`}>{STATUS_LABEL[r.status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="la-ov-empty">
              <Icon name="chat" size={22} />
              <p>{data ? 'No requests yet. Questions and bookings sent through Ask a Librarian arrive here.' : 'Loading…'}</p>
            </div>
          )}
          {openTypes.length > 0 && (
            <div className="la-chips" aria-label="Open requests by type">
              {openTypes.map((t) => (
                <Link key={t.id} to={A(`/requests?type=${t.id}&status=open`)} className="la-chip"><Icon name={t.icon} size={14} />{t.label}<strong>{t.count}</strong></Link>
              ))}
            </div>
          )}
        </div>

        <div className="la-card la-quick">
          <div className="la-card__head"><h2>Quick actions</h2></div>
          <ul>
            {QUICK_ACTIONS.map((q) => (
              <li key={q.label}>
                <Link to={A(q.path)}><span className="la-quick__icon"><Icon name={q.icon} size={16} /></span>{q.label}<Icon name="chevronRight" size={15} className="la-quick__go" /></Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h2 className="la-label">The collection</h2>
      <div className="la-figures">
        <Figure label="Titles" value={c.titles?.toLocaleString()} note={data ? (c.added30 ? `+${c.added30} in the last 30 days` : 'None added in 30 days') : null} href={A('/catalogue')} />
        <Figure label="Copies on the shelf" value={data ? `${(c.available ?? 0).toLocaleString()} / ${(c.copies ?? 0).toLocaleString()}` : null} note={onShelf != null ? `${onShelf}% available` : null} href={A('/borrowing?status=collected')} />
        <Figure label="Past questions" value={c.past_questions?.toLocaleString()} href={A('/past-questions')} />
        <Figure label="Project works" value={c.projects?.toLocaleString()} href={A('/project-works')} />
        <Figure label="Online resources" value={c.resources?.toLocaleString()} href={A('/online-resources')} />
        <Figure label="Published posts" value={c.posts?.toLocaleString()} href={A('/news')} />
      </div>

      <div className="la-ov-grid la-ov-grid--even">
        <div className="la-card">
          <div className="la-card__head">
            <h2>Recently added</h2>
            <Link to={A('/catalogue')}>Catalogue <Icon name="arrowRight" size={14} /></Link>
          </div>
          {data?.recentBooks.length ? (
            <ul className="la-feed">
              {data.recentBooks.map((b) => (
                <li key={b.id}>
                  <a href={to(`/catalogue/${b.id}`)} target="_blank" rel="noreferrer">
                    <span className="la-feed__text">
                      <strong>{b.title}</strong>
                      <small>{b.authors || 'Unknown author'} · added {b.added_on}</small>
                    </span>
                    <span className={`la-stock${b.available ? '' : ' is-out'}`} title={`${b.available} of ${b.copies} copies on the shelf`}>{b.available}/{b.copies}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="la-ov-empty">
              <Icon name="book" size={22} />
              <p>{data ? 'The catalogue is empty. Add titles one by one or import a spreadsheet.' : 'Loading…'}</p>
              {data && <Link to={A('/catalogue?new=1')} className="btn btn--outline">Add a title</Link>}
            </div>
          )}
        </div>

        <div className="la-card">
          <div className="la-card__head"><h2>Titles by format</h2></div>
          {data?.byFormat.length ? (
            <ul className="la-bars">
              {data.byFormat.map((f) => (
                <li key={f.format}>
                  <span>{f.format}</span>
                  <span className="la-bars__track"><span style={{ width: `${(f.c / maxFormat) * 100}%` }} /></span>
                  <strong>{f.c}</strong>
                </li>
              ))}
            </ul>
          ) : <p className="la-muted">{data ? 'No titles yet.' : 'Loading…'}</p>}
        </div>
      </div>
    </section>
  );
}

// ---- Requests inbox ----------------------------------------------------------

const DETAIL_LABELS = {
  topic: 'Topic', purpose: 'Purpose', deadline: 'Needed by', scope: 'Sources', title: 'Title', author: 'Author',
  isbn: 'ISBN', reason: 'Reason', room: 'Room', date: 'Date', start: 'From', end: 'Until', people: 'People',
  call_number: 'Call number', due: 'Due date',
};

function Requests({ onChange }) {
  const params = new URLSearchParams(window.location.search);
  const [status, setStatus] = useState(params.get('status') || 'open');
  const [type, setType] = useState(params.get('type') || '');
  const [items, setItems] = useState(null);
  const [selected, setSelected] = useState(Number(params.get('id')) || null);
  const [notes, setNotes] = useState('');
  const toast = useToast();

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (type) qs.set('type', type);
    libraryApi.admin.list('requests', `?${qs}`).then(setItems).catch((e) => toast(e.message, 'error'));
  }, [status, type, toast]);
  useEffect(() => { setItems(null); load(); }, [load]);

  const current = items?.find((r) => r.id === selected) || null;
  useEffect(() => setNotes(current?.notes || ''), [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = async (changes) => {
    try {
      const saved = await libraryApi.admin.update('requests', current.id, changes);
      setItems((list) => list.map((r) => (r.id === saved.id ? saved : r)));
      toast(changes.status ? `Marked ${STATUS_LABEL[changes.status].toLowerCase()}` : 'Notes saved');
      onChange?.();
    } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this request? This cannot be undone.')) return;
    await libraryApi.admin.remove('requests', current.id);
    setItems((list) => list.filter((r) => r.id !== current.id));
    setSelected(null);
    onChange?.();
  };

  const reference = (r) => `LIB-${String(r.id).padStart(5, '0')}`;
  const mailto = current?.email
    ? `mailto:${current.email}?subject=${encodeURIComponent(`Your library request ${reference(current)}`)}&body=${encodeURIComponent(`Dear ${current.name},\n\n\n\n${LIBRARY.name}`)}`
    : null;

  return (
    <section className="la-section">
      <header className="la-head">
        <div><h1>Requests</h1><p>Everything sent through Ask a Librarian.</p></div>
      </header>
      <div className="la-toolbar">
        <div className="la-seg" role="tablist" aria-label="Status">
          {[['open', 'Open'], ['new', 'New'], ['in-progress', 'In progress'], ['resolved', 'Resolved'], ['declined', 'Declined'], ['', 'All']].map(([v, l]) => (
            <button key={l} type="button" role="tab" aria-selected={status === v} className={status === v ? 'is-active' : ''} onClick={() => setStatus(v)}>{l}</button>
          ))}
        </div>
        <label className="la-select">
          <span className="sr-only">Type</span>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            {REQUEST_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
      </div>

      <div className={`la-inbox${current ? ' has-selection' : ''}`}>
        <ul className="la-inbox__list">
          {!items ? <li className="la-muted">Loading…</li> : !items.length ? <li className="la-empty"><Icon name="check" size={24} /><p>Nothing here.</p></li> : items.map((r) => (
            <li key={r.id}>
              <button type="button" className={r.id === selected ? 'is-active' : ''} onClick={() => setSelected(r.id)}>
                <span className="la-inbox__top">
                  <span className={`la-pill la-pill--${r.status}`}>{STATUS_LABEL[r.status]}</span>
                  <small>{timeAgo(r.created_at)}</small>
                </span>
                <strong>{r.subject || r.details?.title || r.details?.topic || REQUEST_LABELS[r.type]}</strong>
                <small>{REQUEST_LABELS[r.type]} · {r.name}{r.patron ? ` (${r.patron})` : ''}</small>
              </button>
            </li>
          ))}
        </ul>

        <div className="la-inbox__detail">
          {current ? (
            <article>
              <button type="button" className="la-back" onClick={() => setSelected(null)}><Icon name="arrowRight" size={14} className="lib-flip" />All requests</button>
              <p className="la-inbox__ref">{reference(current)} · {REQUEST_LABELS[current.type]} · received {timeAgo(current.created_at)}</p>
              <h2>{current.subject || REQUEST_LABELS[current.type]}</h2>
              <dl className="la-dl">
                <div><dt>From</dt><dd>{current.name}{current.patron && ` · ${current.patron}`}</dd></div>
                {current.id_number && <div><dt>Index / staff no.</dt><dd>{current.id_number}</dd></div>}
                {current.email && <div><dt>Email</dt><dd><a href={`mailto:${current.email}`}>{current.email}</a></dd></div>}
                {current.phone && <div><dt>Phone</dt><dd><a href={`tel:${current.phone}`}>{current.phone}</a></dd></div>}
                {Object.entries(current.details || {}).map(([k, v]) => <div key={k}><dt>{DETAIL_LABELS[k] || k}</dt><dd>{v}</dd></div>)}
              </dl>
              {current.message && <blockquote className="la-quote">{current.message}</blockquote>}
              <div className="la-inbox__actions">
                {mailto && <a href={mailto} className="btn btn--primary"><Icon name="mail" size={15} />Reply by email</a>}
                {current.phone && <a href={`https://wa.me/${current.phone.replace(/\D/g, '').replace(/^0/, '233')}`} target="_blank" rel="noreferrer" className="btn btn--outline"><Icon name="chat" size={15} />WhatsApp</a>}
              </div>
              <div className="field">
                <label htmlFor="la-notes">Staff notes (not seen by the patron)</label>
                <textarea id="la-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <div className="la-inbox__actions">
                <button type="button" className="btn btn--outline btn--sm" onClick={() => update({ notes })} disabled={notes === (current.notes || '')}>Save notes</button>
                {current.status !== 'in-progress' && <button type="button" className="btn btn--outline btn--sm" onClick={() => update({ status: 'in-progress', notes })}>Mark in progress</button>}
                {current.status !== 'resolved' && <button type="button" className="btn btn--primary btn--sm" onClick={() => update({ status: 'resolved', notes })}><Icon name="check" size={14} />Resolve</button>}
                {current.status !== 'declined' && <button type="button" className="btn btn--outline btn--sm" onClick={() => update({ status: 'declined', notes })}>Decline</button>}
                <button type="button" className="la-icon-btn la-icon-btn--danger" onClick={remove} aria-label="Delete request"><Icon name="close" size={16} /></button>
              </div>
              {current.handled_by && <p className="la-muted">Last updated by {current.handled_by} · {timeAgo(current.updated_at)}</p>}
            </article>
          ) : <div className="la-empty"><Icon name="mail" size={26} /><p>Choose a request to read it.</p></div>}
        </div>
      </div>
    </section>
  );
}

// ---- Hours, alerts and contact -----------------------------------------------

function WeekEditor({ week, onChange }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const rows = order.map((d) => week.find((x) => x.day === d) || { day: d, open: '', close: '' });
  const set = (day, patch) => onChange(rows.map((r) => (r.day === day ? { ...r, ...patch } : r)));
  return (
    <table className="la-week">
      <tbody>
        {rows.map((r) => {
          const open = Boolean(r.open);
          return (
            <tr key={r.day} className={open ? '' : 'is-closed'}>
              <th scope="row">{DAY_NAMES[r.day]}</th>
              <td>
                <label className="la-check">
                  <input type="checkbox" checked={open} onChange={(e) => set(r.day, e.target.checked ? { open: '09:00', close: '17:00' } : { open: '', close: '' })} />
                  Open
                </label>
              </td>
              <td><input type="time" aria-label={`${DAY_NAMES[r.day]} opens`} value={r.open || ''} disabled={!open} onChange={(e) => set(r.day, { open: e.target.value })} /></td>
              <td><input type="time" aria-label={`${DAY_NAMES[r.day]} closes`} value={r.close || ''} disabled={!open} onChange={(e) => set(r.day, { close: e.target.value })} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Settings() {
  const { settings: live, setSettings } = useSettings();
  const [s, setS] = useState(null);
  const [tab, setTab] = useState('regular');
  const [busy, setBusy] = useState(false);
  const [closure, setClosure] = useState({ date: '', reason: '' });
  const [snapshot, setSnapshot] = useState('');
  const toast = useToast();
  useEffect(() => {
    libraryApi.admin.settings().then((x) => {
      const merged = { ...live, ...x };
      setS(merged);
      setSnapshot(JSON.stringify(merged));
    }).catch((e) => toast(e.message, 'error'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(() => Boolean(s) && JSON.stringify(s) !== snapshot, [s, snapshot]);
  if (!s) return <section className="la-section"><div className="skeleton" style={{ height: 400 }} /></section>;

  const patch = (k, v) => setS({ ...s, [k]: v });
  const updateHeroQuote = (index, key, value) => patch(
    'heroQuotes',
    s.heroQuotes.map((quote, i) => (i === index ? { ...quote, [key]: value } : quote))
  );
  const addHeroQuote = () => patch('heroQuotes', [...s.heroQuotes, { text: '', by: '', source: '' }]);
  const removeHeroQuote = (index) => patch('heroQuotes', s.heroQuotes.filter((_, i) => i !== index));
  const save = async () => {
    setBusy(true);
    try {
      const saved = await libraryApi.admin.saveSettings(s);
      const next = { ...s, ...saved };
      setSettings((prev) => ({ ...prev, ...saved }));
      setS(next);
      setSnapshot(JSON.stringify(next));
      toast('Settings saved. The website shows them now.');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const addClosure = (e) => {
    e.preventDefault();
    if (!closure.date) return;
    patch('closures', [...(s.closures || []).filter((c) => c.date !== closure.date), closure].sort((a, b) => a.date.localeCompare(b.date)));
    setClosure({ date: '', reason: '' });
  };
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <section className="la-section">
      <header className="la-head">
        <div><h1>Hours & Site Settings</h1><p>Opening hours, closures, the announcement banner and contact details.</p></div>
        <div className="la-head__actions">
          <button type="button" className="btn btn--primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </header>

      <div className="la-grid la-grid--settings">
        <div className="la-card">
          <div className="la-card__head"><h2>Opening hours</h2></div>
          <div className="field">
            <label htmlFor="la-schedule">Hours in force now</label>
            <select id="la-schedule" value={s.schedule} onChange={(e) => patch('schedule', e.target.value)}>
              {Object.entries(SCHEDULES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <small className="la-hint">Switch to examination or vacation hours here; the website updates straight away.</small>
          </div>
          <div className="la-seg" role="tablist" aria-label="Edit schedule">
            {Object.entries(SCHEDULES).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>{l}{s.schedule === k && ' ●'}</button>
            ))}
          </div>
          <WeekEditor week={s.hours?.[tab] || []} onChange={(week) => patch('hours', { ...s.hours, [tab]: week })} />
        </div>

        <div className="la-card">
          <div className="la-card__head"><h2>Closures</h2></div>
          <p className="la-muted">Public holidays and one-off closures. The website shows the next two and the open/closed status takes them into account.</p>
          <form className="la-inline" onSubmit={addClosure}>
            <input type="date" aria-label="Date" value={closure.date} min={todayIso} onChange={(e) => setClosure({ ...closure, date: e.target.value })} required />
            <input aria-label="Reason" placeholder="Reason, e.g. Farmers’ Day" value={closure.reason} onChange={(e) => setClosure({ ...closure, reason: e.target.value })} />
            <button type="submit" className="btn btn--outline btn--sm"><Icon name="plus" size={14} />Add</button>
          </form>
          <ul className="la-closures">
            {(s.closures || []).map((c) => (
              <li key={c.date} className={c.date < todayIso ? 'is-past' : ''}>
                <strong>{new Date(c.date + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                <span>{c.reason}</span>
                <button type="button" className="la-icon-btn" aria-label="Remove closure" onClick={() => patch('closures', s.closures.filter((x) => x.date !== c.date))}><Icon name="close" size={14} /></button>
              </li>
            ))}
            {!s.closures?.length && <li className="la-muted">No closures planned.</li>}
          </ul>
        </div>

        <div className="la-card">
          <div className="la-card__head"><h2>Announcement banner</h2></div>
          <label className="la-check">
            <input type="checkbox" checked={!!s.alert?.active} onChange={(e) => patch('alert', { ...s.alert, active: e.target.checked })} />
            Show a banner across the top of every page
          </label>
          <div className="field">
            <label htmlFor="la-alert">Message</label>
            <textarea id="la-alert" rows={2} value={s.alert?.text || ''} onChange={(e) => patch('alert', { ...s.alert, text: e.target.value })} placeholder="e.g. The library closes at 4 pm on Friday for stock-taking." />
          </div>
          <div className="la-form__grid">
            <div className="field">
              <label htmlFor="la-tone">Style</label>
              <select id="la-tone" value={s.alert?.tone || 'info'} onChange={(e) => patch('alert', { ...s.alert, tone: e.target.value })}>
                <option value="info">Information (green)</option>
                <option value="warning">Warning (gold)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="la-link">Link (optional)</label>
              <input id="la-link" value={s.alert?.link || ''} onChange={(e) => patch('alert', { ...s.alert, link: e.target.value })} placeholder="/library/news/…" />
            </div>
          </div>
          {s.alert?.active && s.alert?.text && (
            <div className={`lib-alert lib-alert--${s.alert.tone || 'info'} la-preview`}><div className="lib-alert__inner"><Icon name="megaphone" size={16} /><p>{s.alert.text}</p></div></div>
          )}
        </div>

        <div className="la-card">
          <div className="la-card__head"><h2>Contact details</h2></div>
          <div className="la-form__grid">
            {[['phone', 'Phone'], ['whatsapp', 'WhatsApp number'], ['email', 'Email'], ['location', 'Location']].map(([k, l]) => (
              <div className={`field${k === 'location' ? ' la-field--wide' : ''}`} key={k}>
                <label htmlFor={`la-c-${k}`}>{l}</label>
                <input id={`la-c-${k}`} value={s.contact?.[k] || ''} onChange={(e) => patch('contact', { ...s.contact, [k]: e.target.value })} />
              </div>
            ))}
            <div className="field la-field--wide">
              <label htmlFor="la-note">Note under catalogue results</label>
              <textarea id="la-note" rows={2} value={s.catalogueNote || ''} onChange={(e) => patch('catalogueNote', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="la-card la-card--quotes">
          <div className="la-card__head">
            <div>
              <h2>Home hero quotes</h2>
              <p className="la-muted">These rotate in the quote card on the library home page.</p>
            </div>
            <button type="button" className="btn btn--outline btn--sm" onClick={addHeroQuote} disabled={s.heroQuotes.length >= 20}>
              <Icon name="plus" size={14} />Add quote
            </button>
          </div>
          <div className="la-quote-edit-list">
            {s.heroQuotes.map((quote, i) => (
              <div className="la-quote-edit" key={`${i}-${quote.by}`}>
                <div className="la-quote-edit__head">
                  <strong>Quote {i + 1}</strong>
                  <button
                    type="button"
                    className="la-icon-btn la-icon-btn--danger"
                    aria-label={`Remove quote ${i + 1}`}
                    title={s.heroQuotes.length === 1 ? 'Keep at least one quote' : 'Remove quote'}
                    disabled={s.heroQuotes.length === 1}
                    onClick={() => removeHeroQuote(i)}
                  >
                    <Icon name="close" size={15} />
                  </button>
                </div>
                <div className="field">
                  <label htmlFor={`la-hero-quote-text-${i}`}>Quote text</label>
                  <textarea id={`la-hero-quote-text-${i}`} rows={3} maxLength={500} value={quote.text} onChange={(e) => updateHeroQuote(i, 'text', e.target.value)} />
                </div>
                <div className="la-form__grid">
                  <div className="field">
                    <label htmlFor={`la-hero-quote-by-${i}`}>Attribution</label>
                    <input id={`la-hero-quote-by-${i}`} maxLength={120} value={quote.by} onChange={(e) => updateHeroQuote(i, 'by', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`la-hero-quote-source-${i}`}>Source (optional)</label>
                    <input id={`la-hero-quote-source-${i}`} maxLength={200} value={quote.source || ''} onChange={(e) => updateHeroQuote(i, 'source', e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {dirty && <p className="la-savebar"><span>You have unsaved changes.</span><button type="button" className="btn btn--primary btn--sm" onClick={save} disabled={busy}>Save changes</button></p>}
    </section>
  );
}

// ---- E-Library page ------------------------------------------------------------

const ELIB_FIELDS = [
  { key: 'intro', label: 'Introduction', rows: 3, hint: 'The opening paragraph: what the E-Library is for.' },
  { key: 'facilities', label: 'What’s available', rows: 5, hint: 'One item per line, e.g. “20 desktop computers”.' },
  { key: 'who', label: 'Who can use it', rows: 2 },
  { key: 'access', label: 'How to get a computer', rows: 5, hint: 'One step per line. They are numbered on the website.' },
  { key: 'time', label: 'Time limits', rows: 2, hint: 'Shown under the steps. Leave empty to hide.' },
  { key: 'rules', label: 'Rules for using the computers', rows: 5, hint: 'One rule per line.' },
  { key: 'hoursNote', label: 'Note above the opening hours', rows: 2, hint: 'The hours themselves come from Hours & Settings.' },
];

function ELibraryEditor() {
  const { setSettings } = useSettings();
  const [form, setForm] = useState(null);
  const [snapshot, setSnapshot] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => {
    libraryApi.admin.settings().then((x) => {
      const value = { ...seed.settings.elibrary, ...(x.elibrary || {}) };
      setForm(value);
      setSnapshot(JSON.stringify(value));
    }).catch((e) => toast(e.message, 'error'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = Boolean(form) && JSON.stringify(form) !== snapshot;
  const save = async () => {
    setBusy(true);
    try {
      const saved = await libraryApi.admin.saveSettings({ elibrary: form });
      setSettings((prev) => ({ ...prev, ...saved }));
      setSnapshot(JSON.stringify(form));
      toast('E-Library page saved. The website shows it now.');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  if (!form) return <section className="la-section"><div className="skeleton" style={{ height: 400 }} /></section>;

  return (
    <section className="la-section">
      <header className="la-head">
        <div><h1>E-Library page</h1><p>The computer room: what’s there, who can use it and how to get a computer.</p></div>
        <div className="la-head__actions">
          <a href={to('/e-library')} target="_blank" rel="noreferrer" className="btn btn--outline"><Icon name="external" size={15} />View page</a>
          <button type="button" className="btn btn--primary" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </header>
      <div className="la-card la-elib-form">
        {ELIB_FIELDS.map((f) => (
          <div className="field" key={f.key}>
            <label htmlFor={`la-elib-${f.key}`}>{f.label}</label>
            <textarea id={`la-elib-${f.key}`} rows={f.rows} value={form[f.key] || ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            {f.hint && <small className="la-hint">{f.hint}</small>}
          </div>
        ))}
      </div>
      {dirty && <p className="la-savebar"><span>You have unsaved changes.</span><button type="button" className="btn btn--primary btn--sm" onClick={save} disabled={busy}>Save changes</button></p>}
    </section>
  );
}

// ---- Shell -------------------------------------------------------------------

const SECTIONS = [
  { path: '', label: 'Overview', icon: 'grid' },
  { path: '/borrowing', label: 'Borrowing', icon: 'book', badge: 'holds' },
  { path: '/requests', label: 'Requests', icon: 'chat', badge: 'requests' },
  { path: '/catalogue', label: 'Catalogue', icon: 'search' },
  { path: '/past-questions', label: 'Past Questions', icon: 'file' },
  { path: '/project-works', label: 'Project Works', icon: 'cap' },
  { path: '/online-resources', label: 'Online Resources', icon: 'globe' },
  { path: '/home-page', label: 'Home Page', icon: 'image' },
  { path: '/e-library', label: 'E-Library', icon: 'monitor' },
  { path: '/news', label: 'News', icon: 'megaphone' },
  { path: '/faqs', label: 'FAQs', icon: 'help' },
  { path: '/staff', label: 'Staff', icon: 'users' },
  { path: '/settings', label: 'Hours & Settings', icon: 'clock' },
];

/** The signed-in account: who it is, where to go, and signing out. */
function AccountMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrap = useRef(null);
  const button = useRef(null);
  const role = user.role === 'admin' ? 'Administrator' : 'Librarian';

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => wrap.current?.querySelector('.la-account__menu a, .la-account__menu button')?.focus());
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const signOut = async () => { setBusy(true); try { await onSignOut(); } finally { setBusy(false); } };
  const close = () => setOpen(false);

  return (
    <div className="la-account" ref={wrap} onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" className="la-account__btn" aria-haspopup="true" aria-expanded={open} aria-controls="la-account-menu" onClick={() => setOpen((v) => !v)}>
        <span className="la-avatar" aria-hidden="true">{user.username.charAt(0).toUpperCase()}</span>
        <span className="la-account__who"><strong>{user.username}</strong><small>{role}</small></span>
        <Icon name="chevronDown" size={15} className="la-account__caret" />
      </button>
      {open && (
        <div className="la-account__menu" id="la-account-menu">
          <div className="la-account__head">
            <span className="la-avatar la-avatar--lg" aria-hidden="true">{user.username.charAt(0).toUpperCase()}</span>
            <span><strong>{user.username}</strong><small>{role} · Library Admin</small></span>
          </div>
          <Link to={A()} onClick={close}><Icon name="grid" size={16} />Overview</Link>
          <Link to={A('/settings')} onClick={close}><Icon name="clock" size={16} />Hours &amp; Settings</Link>
          <a href={to('/')} target="_blank" rel="noreferrer" onClick={close}><Icon name="external" size={16} />View the library website</a>
          <hr />
          <button type="button" className="la-account__out" onClick={signOut} disabled={busy}>
            <Icon name="login" size={16} />{busy ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  );
}

function Shell({ user, onSignOut }) {
  const [vocab, setVocab] = useState({});
  const [counts, setCounts] = useState({ requests: 0, holds: 0 });
  const [navOpen, setNavOpen] = useState(false);
  const isNew = new URLSearchParams(window.location.search).get('new') === '1';

  const refreshCount = useCallback(() => {
    libraryApi.admin.overview().then((o) => setCounts((c) => ({ ...c, requests: (o.requests.byStatus.new || 0) + (o.requests.byStatus['in-progress'] || 0) }))).catch(() => {});
    libraryApi.admin.list('holds/summary').then((h) => setCounts((c) => ({ ...c, holds: h.pending + h.overdue }))).catch(() => {});
  }, []);
  useEffect(() => {
    libraryApi.admin.vocabulary().then(setVocab).catch(() => {});
    refreshCount();
  }, [refreshCount]);

  return (
    <div className={`la${navOpen ? ' is-nav-open' : ''}`}>
      <aside className="la-side">
        <div className="la-side__brand">
          <img src="/media/2021/12/fosco-crest.png" alt="" width="36" height="38" />
          <strong>Library Admin</strong>
        </div>
        <nav aria-label="Library Admin">
          {SECTIONS.map((s) => (
            <NavLink key={s.label} to={A(s.path)} end={!s.path} onClick={() => setNavOpen(false)}>
              <Icon name={s.icon} size={18} />{s.label}
              {s.badge && counts[s.badge] > 0 && <span className="la-badge">{counts[s.badge]}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="la-side__foot">
          <a href={to('/')} target="_blank" rel="noreferrer"><Icon name="external" size={15} />View the website</a>
        </div>
      </aside>
      <div className="la-main">
        <div className="la-topbar">
          <button type="button" className="la-icon-btn la-topbar__menu" onClick={() => setNavOpen((v) => !v)} aria-label="Menu" aria-expanded={navOpen}><Icon name={navOpen ? 'close' : 'grid'} size={18} /></button>
          <strong className="la-topbar__title">Library Admin</strong>
          <AccountMenu user={user} onSignOut={onSignOut} />
        </div>
        <Routes>
          <Route index element={<Overview user={user} />} />
          <Route path="borrowing" element={<Borrowing onChange={refreshCount} />} />
          <Route path="requests" element={<Requests onChange={refreshCount} />} />
          <Route path="catalogue" element={<CollectionManager name="books" vocab={vocab} startNew={isNew} />} />
          <Route path="past-questions" element={<CollectionManager name="past-questions" vocab={vocab} />} />
          <Route path="project-works" element={<CollectionManager name="projects" vocab={vocab} />} />
          <Route path="online-resources" element={<CollectionManager name="resources" vocab={vocab} />} />
          <Route path="home-page" element={<HomePageEditor />} />
          <Route path="e-library" element={<ELibraryEditor />} />
          <Route path="news" element={<CollectionManager name="posts" vocab={vocab} startNew={isNew} />} />
          <Route path="faqs" element={<CollectionManager name="faqs" vocab={vocab} />} />
          <Route path="staff" element={<CollectionManager name="staff" vocab={vocab} />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Overview user={user} />} />
        </Routes>
      </div>
    </div>
  );
}

export default function LibraryAdmin() {
  useEffect(() => { document.title = 'Library Admin'; }, []);
  const [user, setUser] = useState(undefined);
  const [notice, setNotice] = useState(null);
  const navigate = useNavigate();
  useEffect(() => { libraryApi.auth.me().then(setUser); }, []);
  const allowed = user && ['admin', 'librarian'].includes(user.role);

  if (user === undefined) return <div className="lib-admin-loading" aria-busy="true" />;
  return (
    <ToastProvider>
      {allowed ? (
        <Shell user={user} onSignOut={async () => { await libraryApi.auth.logout(); setUser(null); setNotice('You have been signed out.'); navigate(A()); }} />
      ) : (
        <Login denied={user?.username || null} notice={notice} onSignedIn={(u) => { setNotice(null); setUser(u); }} />
      )}
    </ToastProvider>
  );
}
