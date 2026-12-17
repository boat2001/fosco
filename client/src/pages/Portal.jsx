import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { parseSqlTime, relativeTime, daysUntil, countdownLabel, greeting } from '../time.js';
import { COLPORT, CONTACT, LIBRARY_URL, SITE } from '../data/site.js';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';

const ROLE_KEY = 'fosco:portal-role';
const LAST_SEEN_KEY = 'fosco:last-seen';

/*
 * One sign-in form, three audiences. Everything that differs between them —
 * the identifier they type and the copy — lives here, so adding another is a
 * data change rather than a layout change.
 */
const ROLES = {
  student: {
    label: 'Students',
    icon: 'cap',
    title: 'Student sign in',
    intro: 'Fees, courses, announcements and your classmates — in Howfar.',
    idLabel: 'Index number, email or phone',
    idPlaceholder: 'e.g. FSCE/PRI/21/0048',
    app: 'howfar',
    audience: 'student',
  },
  staff: {
    label: 'Staff',
    icon: 'users',
    title: 'Staff sign in',
    intro: 'Lecturers and College offices — classes, accounts, registry and office chat in Adboard.',
    idLabel: 'Staff email or phone',
    idPlaceholder: 'you@fosco.edu.gh',
    app: 'adboard',
    audience: 'staff',
  },
  website: {
    label: 'Admin',
    icon: 'shield',
    title: 'Website admin',
    intro: 'Post notices, publish news and manage events on this website.',
    idLabel: 'Username',
    idPlaceholder: 'Your username',
  },
};

const ROLE_KEYS = Object.keys(ROLES);

/** The last role this browser signed in as becomes its default, until they switch again. */
function useRememberedRole() {
  const [role, setRole] = useState(() => {
    try {
      let saved = localStorage.getItem(ROLE_KEY);
      // Lecturers and administrators used to be separate tabs; both are staff now.
      if (saved === 'lecturer' || saved === 'admin') saved = 'staff';
      return ROLES[saved] ? saved : 'student';
    } catch {
      return 'student';
    }
  });

  const choose = (next) => {
    setRole(next);
    try {
      localStorage.setItem(ROLE_KEY, next);
    } catch { /* private window: the choice simply lasts for this visit */ }
  };

  return [role, choose];
}

/*
 * Without accounts we cannot say what is new to *this person*, but the browser
 * remembers when it last opened the portal. Read once on mount, before the
 * value is reset, so the badges survive the whole visit.
 */
function useLastSeen() {
  const ref = useRef(undefined);

  if (ref.current === undefined) {
    let previous = null;
    try {
      const raw = localStorage.getItem(LAST_SEEN_KEY);
      previous = raw ? new Date(raw) : null;
      if (previous && Number.isNaN(previous.getTime())) previous = null;
    } catch { /* everything simply reads as seen */ }
    ref.current = previous;
  }

  useEffect(() => {
    try {
      localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
    } catch { /* nothing to remember with */ }
  }, []);

  return ref.current;
}

function RoleSwitch({ role, onChange }) {
  const index = ROLE_KEYS.indexOf(role);

  // Arrow keys move between roles, as a tab list should.
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : -1;
    const next = ROLE_KEYS[(index + step + ROLE_KEYS.length) % ROLE_KEYS.length];
    onChange(next);
    document.getElementById(`role-${next}`)?.focus();
  };

  return (
    <div
      className="role-switch"
      role="tablist"
      aria-label="Sign in as"
      style={{ '--i': index, '--n': ROLE_KEYS.length }}
      onKeyDown={onKeyDown}
    >
      <span className="role-switch__thumb" aria-hidden="true" />
      {ROLE_KEYS.map((key) => (
        <button
          key={key}
          id={`role-${key}`}
          type="button"
          role="tab"
          aria-selected={role === key}
          aria-controls="portal-form"
          tabIndex={role === key ? 0 : -1}
          onClick={() => onChange(key)}
        >
          <Icon name={ROLES[key].icon} size={17} />
          <span className="role-switch__label">{ROLES[key].label}</span>
          {ROLES[key].short && <span className="role-switch__short">{ROLES[key].short}</span>}
        </button>
      ))}
    </div>
  );
}

/** The app's own sign-in page, with the account filled in when we know it. */
function appSignIn(app, identifier) {
  const target = COLPORT.apps[app];
  const query = identifier ? `?identifier=${encodeURIComponent(identifier)}` : '';
  return `${target.url}${target.signIn}${query}`;
}

function LoginCard({ role, onRoleChange }) {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const config = ROLES[role];
  const app = config.app && COLPORT.apps[config.app];

  // A message about one role means nothing once the visitor has switched to another.
  useEffect(() => { setStatus(null); setIdentifier(''); setPassword(''); setReveal(false); }, [role]);

  async function submit(e) {
    e.preventDefault();
    const id = identifier.trim();
    if (!id || !password) {
      setStatus({ tone: 'error', text: `Enter your ${config.idLabel.toLowerCase()} and password.` });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      if (!app) {
        // Website editors sign in to this site's own console.
        await api.admin.login(id, password);
        navigate('/admin');
        return;
      }
      const { handoffCode } = await api.colport.portalLogin({ audience: config.audience, identifier: id, password });
      // The code rides in the fragment, which browsers never send to a server.
      window.location.assign(`${app.url}/handoff#code=${encodeURIComponent(handoffCode)}`);
      return;
    } catch (err) {
      if (err.requiresPasswordSetup) {
        setStatus({
          tone: 'info',
          text: `This is your first sign-in. Activate your account on ${app.name} with a one-time code sent to your phone or email.`,
          action: { href: appSignIn(config.app, id), label: `Activate on ${app.name}` },
        });
      } else if (err.otpRecoveryAllowed) {
        setStatus({
          tone: 'error',
          text: 'That password didn’t work again. You can now sign in with a one-time code instead.',
          action: { href: appSignIn(config.app, id), label: 'Use a one-time code' },
        });
      } else {
        setStatus({ tone: 'error', text: err.message });
      }
    }
    setBusy(false);
  }

  return (
    <div className="portal-card portal-login">
      <RoleSwitch role={role} onChange={onRoleChange} />

      {/* Keyed on role so the heading and fields replay their entrance on each switch. */}
      <form
        id="portal-form"
        role="tabpanel"
        aria-labelledby={`role-${role}`}
        className="portal-login__form"
        onSubmit={submit}
        key={role}
        noValidate
      >
        <div className="portal-login__header">
          <span className="portal-login__badge" aria-hidden="true">
            <Icon name={config.icon} size={26} />
          </span>
          <div className="portal-login__heading">
            <h2>{config.title}</h2>
            <p className="portal-login__intro">{config.intro}</p>
          </div>
        </div>

        <div className="field field--icon">
          <label htmlFor="portal-id">{config.idLabel}</label>
          <div className="field__control">
            <Icon name="user" size={18} />
            <input
              id="portal-id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={config.idPlaceholder}
              autoComplete="username"
              autoCapitalize="off"
              spellCheck="false"
            />
          </div>
        </div>

        <div className="field field--icon">
          <label htmlFor="portal-password">Password</label>
          <div className="field__control">
            <Icon name="lock" size={18} />
            <input
              id="portal-password"
              type={reveal ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
            />
            <button
              type="button"
              className="field__reveal"
              onClick={() => setReveal((v) => !v)}
              aria-label={reveal ? 'Hide password' : 'Show password'}
              aria-pressed={reveal}
            >
              <Icon name={reveal ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </div>
        </div>

        {status && (
          <div className={`form-status form-status--${status.tone === 'error' ? 'error' : 'info'} portal-login__status`} role="status">
            <p>{status.text}</p>
            {status.action && (
              <a href={status.action.href} className="portal-login__status-action">
                {status.action.label} <Icon name="arrowRight" size={14} />
              </a>
            )}
          </div>
        )}

        <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : app ? `Sign in to ${app.name}` : 'Sign in'}
          {!busy && <Icon name="login" size={17} />}
        </button>

        {app ? (
          <div className="portal-login__help portal-login__help--app">
            <span className="portal-login__app">
              <Icon name="shield" size={14} />
              Opens <strong>{app.name}</strong> · {app.tagline}
            </span>
            <span>
              First time, or forgotten your password?{' '}
              <a href={appSignIn(config.app, identifier.trim())}>Use a one-time code</a>
            </span>
          </div>
        ) : (
          <p className="portal-login__help">
            <Icon name="help" size={15} />
            Forgotten your password? <Link to="/contact-us">Contact the College</Link>
          </p>
        )}
      </form>
    </div>
  );
}

/* Grouped shortcuts: an icon and a name each, filed under the question they answer. */
const QUICK_LINKS = [
  {
    category: 'Academics',
    links: [
      { label: 'Calendar', href: '/academic-calendar', icon: 'calendar' },
      { label: 'Programmes', href: '/academic-programmes', icon: 'cap' },
      { label: 'Departments', href: '/departments', icon: 'grid' },
      { label: 'Library', href: LIBRARY_URL, icon: 'book', external: /^https?:/.test(LIBRARY_URL) },
    ],
  },
  {
    category: 'Student life',
    links: [
      { label: 'Handbook', href: '/student_handbook', icon: 'file' },
      { label: 'Fees', href: '/fees-and-tuition', icon: 'wallet' },
      { label: 'Counselling', href: '/counselling', icon: 'heart' },
      { label: 'Halls', href: '/halls', icon: 'building' },
    ],
  },
  {
    category: 'Updates & staff',
    links: [
      { label: 'Notices', href: '/notices', icon: 'bell' },
      { label: 'Events', href: '/events', icon: 'users' },
      { label: 'Policies', href: '/policies', icon: 'shield' },
      { label: 'Admin', href: '/admin', icon: 'lock' },
    ],
  },
];

const LINK_COUNT = QUICK_LINKS.reduce((n, g) => n + g.links.length, 0);

/*
 * Always open beside the form on wider screens. On a phone it folds into one
 * summary row under the form, so the sign-in fields stay the first thing seen.
 */
function QuickLinks() {
  const [open, setOpen] = useState(false);

  return (
    <div className="portal-card quick" data-open={open}>
      <h2 className="quick__title">Quick links</h2>

      <button
        type="button"
        className="quick__toggle"
        aria-expanded={open}
        aria-controls="quick-links"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="quick__peek" aria-hidden="true">
          {QUICK_LINKS.map((g) => (
            <span key={g.category}>
              <Icon name={g.links[0].icon} size={15} />
            </span>
          ))}
        </span>
        <span className="quick__summary">
          <strong>Quick links</strong>
          <small>
            {LINK_COUNT} shortcuts in {QUICK_LINKS.length} groups
          </small>
        </span>
        <Icon name="chevronDown" size={20} className="quick__caret" />
      </button>

      <div className="quick__body" id="quick-links">
        <div className="quick__inner">
          {QUICK_LINKS.map((group, g) => (
            <section className="quick__group" key={group.category} aria-label={group.category}>
              <h3>{group.category}</h3>
              <ul>
                {group.links.map((l, i) => (
                  <li key={l.href} style={{ '--i': g * 4 + i }}>
                    {/* The library is on its own subdomain, so it opens in a new tab. */}
                    <Link to={l.href} {...(l.external && { target: '_blank', rel: 'noreferrer' })}>
                      <span className="quick__icon">
                        <Icon name={l.icon} size={22} />
                      </span>
                      <span className="quick__name">{l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <a className="quick__help" href={CONTACT.phoneHref}>
            <Icon name="phone" size={16} />
            Need help signing in? <strong>{CONTACT.phone}</strong>
          </a>
        </div>
      </div>
    </div>
  );
}

const FEEDS = [
  { key: 'notices', label: 'Notices', icon: 'bell', note: 'From College offices', more: { href: '/notices', label: 'All notices' } },
  { key: 'upcoming', label: 'Coming up', icon: 'calendar', note: 'Deadlines and events', more: { href: '/events', label: 'All events' } },
  { key: 'news', label: 'News', icon: 'megaphone', note: 'Stories from campus', more: { href: '/news', label: 'All news' } },
];

const NEWS_FALLBACK = '/media/2022/07/99A5086-scaled.jpg';

function FeedSkeleton() {
  return (
    <div className="feed__list" aria-busy="true" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton" style={{ height: 76 }} />
      ))}
    </div>
  );
}

/*
 * Three columns side by side on a wide screen; on a phone the same three sit
 * behind tabs, so the section never becomes one endless scroll.
 */
function Happening() {
  const { data, loading, error } = useAsync(() => api.today(), []);
  const lastSeen = useLastSeen();
  const [tab, setTab] = useState('notices');

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const notices = useMemo(
    () => [...(data?.pinned || []), ...(data?.notices || [])].slice(0, 5),
    [data]
  );

  // Deadlines and events answer the same question — "what is next?" — so they share a list.
  const upcoming = useMemo(() => {
    const deadlines = (data?.deadlines || []).map((d) => ({
      id: `d${d.id}`, title: d.title, when: parseSqlTime(d.due_at), meta: d.source || d.category, kind: 'Deadline',
    }));
    const events = (data?.events || []).map((e) => ({
      id: `e${e.id}`, title: e.title, when: parseSqlTime(e.starts_at) || new Date(e.starts_at), meta: e.location, kind: 'Event',
    }));
    return [...deadlines, ...events]
      .filter((x) => x.when && !Number.isNaN(x.when.getTime()))
      .sort((a, b) => a.when - b.when)
      .slice(0, 5);
  }, [data]);

  const news = (data?.news || []).slice(0, 4);

  const isNew = (n) => {
    if (!lastSeen) return false;
    const posted = parseSqlTime(n.created_at);
    return posted ? posted > lastSeen : false;
  };
  const newCount = notices.filter(isNew).length;
  const counts = { notices: notices.length, upcoming: upcoming.length, news: news.length };

  const panels = {
    notices:
      notices.length === 0 ? (
        <p className="feed__empty">No notices posted right now.</p>
      ) : (
        notices.map((n, i) => {
          const posted = parseSqlTime(n.created_at);
          return (
            <Link to="/notices" className="feed__item" key={n.id} style={{ '--i': i }} data-urgent={n.urgent || undefined}>
              <span className="feed__marker" data-cat={n.category} aria-hidden="true">
                <Icon name={n.urgent ? 'alert' : n.pinned ? 'pin' : 'bell'} size={16} />
              </span>
              <span className="feed__body">
                <span className="feed__meta">
                  <span className="noticeboard__cat" data-cat={n.category}>{n.category}</span>
                  {isNew(n) && <span className="noticeboard__new">New</span>}
                  <time dateTime={posted ? posted.toISOString() : undefined}>{relativeTime(posted, now)}</time>
                </span>
                <strong>{n.title}</strong>
              </span>
            </Link>
          );
        })
      ),
    upcoming:
      upcoming.length === 0 ? (
        <div className="feed__rest">
          <span className="feed__rest-icon" aria-hidden="true"><Icon name="calendar" size={26} /></span>
          <strong>Nothing scheduled this week</strong>
          <p>Deadlines and events appear here as soon as they are announced.</p>
          <Link to="/academic-calendar" className="feed__rest-link">See the academic calendar <Icon name="arrowRight" size={14} /></Link>
        </div>
      ) : (
        upcoming.map((u, i) => {
          const days = daysUntil(u.when, now);
          return (
            <Link
              to={u.kind === 'Event' ? '/events' : '/notices'}
              className="feed__item"
              key={u.id}
              style={{ '--i': i }}
              data-soon={(days !== null && days <= 3) || undefined}
            >
              <span className="feed__date" aria-hidden="true">
                <b>{u.when.getDate()}</b>
                <span>{u.when.toLocaleDateString('en-GB', { month: 'short' })}</span>
              </span>
              <span className="feed__body">
                <span className="feed__meta">
                  <span className="feed__kind">{u.kind}</span>
                  <span className="feed__count">{countdownLabel(days)}</span>
                </span>
                <strong>{u.title}</strong>
                {u.meta && <small>{u.meta}</small>}
              </span>
            </Link>
          );
        })
      ),
    news:
      news.length === 0 ? (
        <p className="feed__empty">No news published yet.</p>
      ) : (
        news.map((n, i) => i === 0 ? (
          // The latest story leads with its photograph.
          <Link to={`/news/${n.slug}`} className="feed__lead" key={n.slug} style={{ '--i': i }}>
            <Img src={n.image || NEWS_FALLBACK} alt="" loading="lazy" />
            <span className="feed__lead-body">
              <span className="feed__lead-tag">Latest</span>
              <strong>{n.title}</strong>
              {n.date && <time dateTime={n.date}>{new Date(n.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time>}
            </span>
          </Link>
        ) : (
          <Link to={`/news/${n.slug}`} className="feed__item" key={n.slug} style={{ '--i': i }}>
            <span className="feed__thumb">
              <Img src={n.image || NEWS_FALLBACK} alt="" loading="lazy" />
            </span>
            <span className="feed__body">
              <span className="feed__meta">
                <time dateTime={n.date}>
                  {n.date && new Date(n.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                </time>
              </span>
              <strong>{n.title}</strong>
            </span>
          </Link>
        ))
      ),
  };

  return (
    <section className="feed" aria-labelledby="feed-title">
      <div className="container">
        <div className="feed__head">
          <div>
            <span className="eyebrow">Live from campus</span>
            <h2 id="feed-title">What&apos;s happening at FOSCO</h2>
            <p>Notices, deadlines and stories from across the College, updated as they are posted.</p>
          </div>
          <div className="feed__status">
            <span className="feed__today"><span className="feed__pulse" aria-hidden="true" />
              {now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            {newCount > 0 && (
              <span className="feed__new" role="status">
                {newCount} new since your last visit
              </span>
            )}
          </div>
        </div>

        <div className="feed__tabs" role="tablist" aria-label="What is happening">
          {FEEDS.map((f) => (
            <button key={f.key} type="button" role="tab" aria-selected={tab === f.key} onClick={() => setTab(f.key)}>
              {f.label}
              {!loading && counts[f.key] > 0 && <b>{counts[f.key]}</b>}
            </button>
          ))}
        </div>

        {error && <p className="feed__empty">We could not load the latest updates. Please try again shortly.</p>}

        {!error && (
          <div className="feed__grid">
            {FEEDS.map((f) => (
              <div className="feed__col" key={f.key} data-feed={f.key} data-active={tab === f.key}>
                <div className="feed__col-head">
                  <span className="feed__col-icon" aria-hidden="true"><Icon name={f.icon} size={18} /></span>
                  <div className="feed__col-text">
                    <h3 className="feed__col-title">
                      {f.label}
                      {!loading && counts[f.key] > 0 && <span className="feed__col-count">{counts[f.key]}</span>}
                    </h3>
                    <small>{f.note}</small>
                  </div>
                  <Link to={f.more.href} className="feed__col-more" aria-label={f.more.label}>
                    All <Icon name="arrowRight" size={14} />
                  </Link>
                </div>
                {loading ? <FeedSkeleton /> : <div className="feed__list">{panels[f.key]}</div>}
                <Link to={f.more.href} className="btn btn--ghost feed__more">
                  {f.more.label} <Icon name="arrowRight" size={15} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/*
 * The portal stands on its own, like a sign-in screen: no site header, top bar
 * or banner — just a way back, the form, and what is happening on campus.
 */
export default function Portal() {
  useDocumentMeta(
    'Portal',
    'Sign in to the Foso College of Education portal as a student or member of staff, and see what is happening at FOSCO.'
  );

  const navigate = useNavigate();
  const [role, setRole] = useRememberedRole();
  const now = new Date();

  // Arriving from elsewhere on the site, "back" returns there; arriving directly, it goes home.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));

  return (
    <div className="portal-page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <main id="main">
        <section className="portal-stage">
          <span className="aurora" aria-hidden="true">
            <i />
            <i />
          </span>

          <div className="container">
            <div className="portal-top">
              <Link to="/" className="portal-top__brand" aria-label={`${SITE.name} home`}>
                <img src={SITE.logo} alt={SITE.name} width="236" height="90" />
              </Link>
              <div className="portal-top__actions">
                <ThemeToggle />
                <button type="button" className="portal-back" onClick={goBack}>
                  <span className="portal-back__icon">
                    <Icon name="arrowRight" size={18} />
                  </span>
                  <span className="portal-back__label">Back</span>
                </button>
              </div>
            </div>

            <div className="portal-intro">
              <h1>{greeting(now)}.</h1>
              <p>Sign in to the FOSCO portal.</p>
            </div>

            <div className="portal-main">
              <LoginCard role={role} onRoleChange={setRole} />
              <QuickLinks />
            </div>
          </div>
          <span className="kente-edge" aria-hidden="true" />
        </section>

        <Happening />
      </main>

      <footer className="portal-foot">
        <div className="container">
          <span>
            © {now.getFullYear()} {SITE.name}
          </span>
          <span>
            <Link to="/">Website</Link> · <Link to="/contact-us">Contact</Link> · <Link to="/policies">Policies</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
