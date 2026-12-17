import { useEffect, useMemo, useRef, useState } from 'react';
import { FilterPills } from '../components/FilterPills.jsx';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { parseSqlTime, startOfDay, relativeTime, daysUntil, countdownLabel } from '../time.js';
import { NOTICE_CATEGORIES } from '../data/site.js';
import { Icon } from '../components/Icons.jsx';
import { PageBanner, Loading, ErrorState } from '../components/common.jsx';

const DAY = 86400000;
const SPLIT_QUERY = '(min-width: 1024px)';

const shortDate = (d) =>
  d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

const fullDate = (d) =>
  d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** "Today", "Yesterday", or a full date — the label a reader can place fastest. */
function dayLabel(date, now) {
  if (!date) return 'Undated';
  const diff = Math.round((startOfDay(now) - startOfDay(date)) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return date.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

/** Deadline facts shared by the list row and the preview. */
function dueInfo(n, now) {
  const due = parseSqlTime(n.due_at);
  if (!due) return null;
  const left = daysUntil(due, now);
  return {
    date: due,
    passed: left < 0,
    soon: left >= 0 && left <= 3,
    label: left < 0 ? 'Passed' : countdownLabel(left) + (left > 1 ? ' left' : ''),
  };
}

function useMediaQuery(query) {
  const get = () => typeof window !== 'undefined' && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export default function Notices() {
  useDocumentMeta(
    'Noticeboard',
    'The official noticeboard of Foso College of Education — academic, examination, fees, hostel and SRC notices.'
  );

  const [category, setCategory] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const split = useMediaQuery(SPLIT_QUERY);

  // One request for the whole live board; filtering happens instantly on the client.
  const { data, loading, error } = useAsync(() => api.notices({ limit: 100 }), []);
  const now = useMemo(() => new Date(), [data]);
  const all = useMemo(() => data?.items || [], [data]);

  const counts = useMemo(() => {
    const c = { All: all.length };
    all.forEach((n) => { c[n.category] = (c[n.category] || 0) + 1; });
    return c;
  }, [all]);

  const categories = ['All', ...NOTICE_CATEGORIES.filter((c) => counts[c])];

  // Quick views from the overview tiles; each combines with the category filter.
  const [view, setView] = useState(null);
  const weekAgo = now.getTime() - 7 * DAY;
  const VIEWS = {
    urgent: { label: 'Urgent', icon: 'alert', test: (n) => n.urgent },
    due: { label: 'Due in the next 7 days', icon: 'calendar', test: (n) => { const d = dueInfo(n, now); return d && !d.passed && daysUntil(d.date, now) <= 7; } },
    pinned: { label: 'Pinned', icon: 'pin', test: (n) => n.pinned },
    week: { label: 'Posted this week', icon: 'bell', test: (n) => (parseSqlTime(n.created_at)?.getTime() || 0) >= weekAgo },
  };

  const visible = all.filter(n => (category === 'All' || n.category === category) && (!view || VIEWS[view].test(n)));

  const pinned = visible.filter((n) => n.pinned);
  const groups = [];
  if (pinned.length) groups.push({ key: 'pinned', label: 'Pinned', pinned: true, items: pinned });
  visible.filter((n) => !n.pinned).forEach((n) => {
    const posted = parseSqlTime(n.created_at);
    const key = posted ? posted.toDateString() : 'undated';
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) groups.push((g = { key, label: dayLabel(posted, now), items: [] }));
    g.items.push(n);
  });

  // Desktop always shows something in the preview pane; smaller screens only when tapped.
  const chosen = visible.find((n) => n.id === selectedId);
  const previewed = chosen || (split ? visible[0] : null);

  const filtered = category !== 'All' || !!view;
  const reset = () => { setCategory('All'); setView(null); };

  return (
    <>
      <PageBanner title="Noticeboard" crumbs={[{ label: 'Resources' }, { label: 'Noticeboard' }]} />

      <section className="section nb">
        <div className="container">
          <header className="nb-overview">
            <div className="nb-overview__intro">
              <span className="eyebrow">Official noticeboard</span>
              <h2>Notices from College offices</h2>
              <p>Academic, examination, fees, hall and SRC notices in one place. Tap a tile to see just those.</p>
            </div>
            <div className="nb-tiles" role="group" aria-label="Quick views">
              {Object.entries(VIEWS).map(([key, v]) => {
                const count = all.filter(v.test).length;
                return (
                  <button key={key} type="button" className="nb-tile" data-view={key}
                    aria-pressed={view === key} disabled={loading || !count}
                    onClick={() => setView(view === key ? null : key)}>
                    <Icon name={v.icon} size={18} />
                    <strong>{loading ? '–' : count}</strong>
                    <span>{v.label}</span>
                  </button>
                );
              })}
            </div>
          </header>
        </div>
        <div className="container nb-layout">
          <div className="nb-main">
            <div className="nb-toolbar">
              <FilterPills label="Notice category" options={categories.filter(c => c !== 'All')}
                value={filtered ? category : ''} onChange={c => setCategory(c || 'All')}
                format={c => loading ? c : c + ' (' + (counts[c] || 0) + ')'} />
            </div>

            {loading && <Loading rows={6} />}
            {error && <ErrorState error={error} />}

            {!loading && !error && (
              <>
                <p className="nb-summary" aria-live="polite">
                  {visible.length === 0
                    ? 'No notices found'
                    : `${visible.length} notice${visible.length === 1 ? '' : 's'}`}
                  {category !== 'All' && <> in <strong>{category}</strong></>}
                  {view && <> · <strong>{VIEWS[view].label.toLowerCase()}</strong></>}
                  {filtered && (
                    <button type="button" className="nb-summary__clear" onClick={reset}>Clear</button>
                  )}
                </p>

                {visible.length === 0 && (
                  <div className="nb-empty">
                    <Icon name="megaphone" size={28} />
                    <p>
                      {filtered
                        ? 'Nothing matches that filter. Try another category.'
                        : 'The noticeboard is clear at the moment. Check back soon.'}
                    </p>
                  </div>
                )}

                {groups.map((g) => (
                  <div className="nb-group" key={g.key}>
                    <h2 className="nb-group__label">
                      {g.pinned && <Icon name="pin" size={15} />}
                      {g.label}
                    </h2>
                    <ul className="nb-list">
                      {g.items.map((n) => (
                        <li key={n.id}>
                          <NoticeRow
                            notice={n}
                            now={now}
                            active={previewed?.id === n.id}
                            onSelect={() => setSelectedId(n.id)}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </>
            )}
          </div>

          {split && (
            <aside className="nb-aside" aria-label="Notice preview">
              {previewed ? (
                <NoticeDetail notice={previewed} now={now} />
              ) : (
                !loading && (
                  <div className="nb-aside__empty">
                    <Icon name="bell" size={28} />
                    <p>Select a notice to read it here.</p>
                  </div>
                )
              )}
            </aside>
          )}
        </div>
      </section>

      {!split && previewed && (
        <NoticeModal onClose={() => setSelectedId(null)}>
          <NoticeDetail notice={previewed} now={now} />
        </NoticeModal>
      )}
    </>
  );
}

/* Compact list row: just enough to recognise a notice and decide to open it. */
function NoticeRow({ notice: n, now, active, onSelect }) {
  const posted = parseSqlTime(n.created_at);
  const due = dueInfo(n, now);

  return (
    <button
      type="button"
      className="nb-row"
      aria-current={active || undefined}
      data-urgent={n.urgent || undefined}
      onClick={onSelect}
    >
      <span className="nb-row__meta">
        <span className="nb-tag" data-cat={n.category}>{n.category}</span>
        {n.urgent && <span className="nb-tag nb-tag--urgent"><Icon name="alert" size={12} /> Urgent</span>}
        {posted && <span className="nb-row__time">{relativeTime(posted, now)}</span>}
      </span>
      <span className="nb-row__title">{n.title}</span>
      {n.body && <span className="nb-row__snippet">{n.body}</span>}
      {(n.source || due) && (
        <span className="nb-row__foot">
          {n.source && <span>{n.source}</span>}
          {due && (
            <span className="nb-due" data-soon={due.soon || undefined} data-passed={due.passed || undefined}>
              <Icon name="calendar" size={14} />
              {shortDate(due.date)}
              <em>{due.label}</em>
            </span>
          )}
        </span>
      )}
    </button>
  );
}

/* The full notice — rendered in the side pane on desktop and in the modal elsewhere. */
function NoticeDetail({ notice: n, now }) {
  const posted = parseSqlTime(n.created_at);
  const due = dueInfo(n, now);

  return (
    <article className="nb-detail" data-urgent={n.urgent || undefined}>
      <div className="nb-detail__meta">
        <span className="nb-tag" data-cat={n.category}>{n.category}</span>
        {n.urgent && <span className="nb-tag nb-tag--urgent"><Icon name="alert" size={12} /> Urgent</span>}
        {n.pinned && <span className="nb-tag nb-tag--pinned"><Icon name="pin" size={12} /> Pinned</span>}
      </div>

      <h2 className="nb-detail__title" id={`notice-${n.id}-title`}>{n.title}</h2>

      {posted && (
        <p className="nb-detail__posted">
          Posted <time dateTime={posted.toISOString()}>{fullDate(posted)}</time>
        </p>
      )}

      {due && (
        <div className="nb-detail__due" data-soon={due.soon || undefined} data-passed={due.passed || undefined}>
          <Icon name="calendar" size={18} />
          <div>
            <strong>Due {fullDate(due.date)}</strong>
            <span>{due.label}</span>
          </div>
        </div>
      )}

      {n.body && <p className="nb-detail__body">{n.body}</p>}

      {(n.source || n.audience) && (
        <dl className="nb-detail__facts">
          {n.source && (
            <div><dt><Icon name="building" size={15} /> From</dt><dd>{n.source}</dd></div>
          )}
          {n.audience && (
            <div><dt><Icon name="users" size={15} /> For</dt><dd>{n.audience}</dd></div>
          )}
        </dl>
      )}
    </article>
  );
}

function NoticeModal({ onClose, children }) {
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, []);

  return (
    <div className="nb-modal" onClick={onClose}>
      <div className="nb-modal__sheet" role="dialog" aria-modal="true" aria-label="Notice" onClick={(e) => e.stopPropagation()}>
        <div className="nb-modal__bar">
          <span className="nb-modal__grip" aria-hidden="true" />
          <button ref={closeRef} type="button" className="nb-modal__close" onClick={onClose} aria-label="Close notice">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="nb-modal__body">{children}</div>
      </div>
    </div>
  );
}
