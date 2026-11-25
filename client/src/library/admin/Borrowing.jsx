// The borrowing desk: online requests from "Borrow this book", moved along as
// copies are set aside, collected and returned.

import { useCallback, useEffect, useState } from 'react';
import { Icon } from '../../components/Icons.jsx';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { timeAgo, useToast } from './shared.jsx';

const TABS = [
  ['pending', 'New requests'],
  ['ready', 'Ready to collect'],
  ['collected', 'On loan'],
  ['overdue', 'Overdue'],
  ['returned', 'Returned'],
  ['', 'All'],
];

const LABEL = { pending: 'New', ready: 'Ready', collected: 'On loan', returned: 'Returned', cancelled: 'Cancelled', declined: 'Declined' };

const day = (iso) => (iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }) : '');
const plusDays = (iso, n) => {
  const base = iso && iso >= new Date().toISOString().slice(0, 10) ? new Date(iso + 'T00:00:00Z') : new Date();
  return new Date(base.getTime() + n * 86400000).toISOString().slice(0, 10);
};

/** The buttons each status offers, in the order a librarian would use them. */
function actionsFor(h) {
  switch (h.status) {
    case 'pending': return [['ready', 'Set aside', 'primary'], ['collected', 'Hand over now'], ['declined', 'Decline']];
    case 'ready': return [['collected', 'Collected', 'primary'], ['cancelled', 'Not collected']];
    case 'collected': return [['returned', 'Returned', 'primary'], ['renew', 'Renew 7 days']];
    default: return [];
  }
}

export function Borrowing({ onChange }) {
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('status') || 'pending');
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(null);
  const toast = useToast();

  const load = useCallback(() => {
    setItems(null);
    libraryApi.admin.list('holds', tab ? `?status=${tab}` : '').then(setItems).catch((e) => toast(e.message, 'error'));
  }, [tab, toast]);
  useEffect(load, [load]);

  const act = async (h, action) => {
    setBusy(h.id);
    try {
      const body = action === 'renew' ? { due_at: plusDays(h.due_at, 7) } : { status: action };
      const saved = await libraryApi.admin.update('holds', h.id, body);
      toast(action === 'renew' ? `Renewed: now due ${day(saved.due_at)}` : `${saved.reference}: ${LABEL[saved.status]}`);
      // A moved request leaves the current tab; a renewal stays.
      setItems((list) => (action === 'renew' || !tab ? list.map((x) => (x.id === saved.id ? saved : x)) : list.filter((x) => x.id !== saved.id)));
      onChange?.();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="la-section">
      <header className="la-head">
        <div>
          <h1>Borrowing</h1>
          <p>Books requested online. Set a copy aside, then mark it collected and returned.</p>
        </div>
      </header>
      <div className="la-toolbar">
        <div className="la-seg" role="tablist" aria-label="Status">
          {TABS.map(([v, l]) => (
            <button key={l} type="button" role="tab" aria-selected={tab === v} className={tab === v ? 'is-active' : ''} onClick={() => setTab(v)}>{l}</button>
          ))}
        </div>
      </div>

      {!items ? <div className="skeleton" style={{ height: 240 }} /> : !items.length ? (
        <div className="la-empty"><Icon name="book" size={26} /><p>Nothing here.</p></div>
      ) : (
        <ul className="la-holds">
          {items.map((h) => (
            <li key={h.id} className={`la-hold${h.overdue ? ' is-overdue' : ''}`}>
              <div className="la-hold__book">
                <span className="la-hold__ref">{h.reference} · {timeAgo(h.created_at)}</span>
                <a href={to(`/catalogue/${h.book_id}`)} target="_blank" rel="noreferrer"><strong>{h.title}</strong></a>
                <small>{[h.call_number, `${h.available}/${h.copies} on shelf`].filter(Boolean).join(' · ')}</small>
              </div>
              <div className="la-hold__who">
                <strong>{h.name}</strong>
                <small>{h.patron} · {h.id_number}</small>
                <small>
                  {h.phone && <a href={`tel:${h.phone}`}>{h.phone}</a>}
                  {h.phone && h.email && ' · '}
                  {h.email && <a href={`mailto:${h.email}?subject=${encodeURIComponent(`Your library book: ${h.title}`)}`}>{h.email}</a>}
                </small>
              </div>
              <div className="la-hold__when">
                <span className={`la-pill la-pill--${h.overdue ? 'declined' : h.status === 'pending' ? 'new' : h.status === 'returned' ? 'resolved' : 'in-progress'}`}>
                  {h.overdue ? 'Overdue' : LABEL[h.status]}
                </span>
                {h.status === 'ready' && h.pickup_by && <small>Collect by {day(h.pickup_by)}</small>}
                {h.status === 'collected' && h.due_at && <small>Due {day(h.due_at)}</small>}
              </div>
              <div className="la-hold__actions">
                {actionsFor(h).map(([action, label, tone]) => (
                  <button
                    key={action}
                    type="button"
                    className={`btn btn--sm ${tone === 'primary' ? 'btn--primary' : 'btn--outline'}`}
                    disabled={busy === h.id}
                    onClick={() => act(h, action)}
                  >
                    {label}
                  </button>
                ))}
                {h.phone && h.status === 'ready' && (
                  <a
                    className="la-icon-btn"
                    href={`https://wa.me/${h.phone.replace(/\D/g, '').replace(/^0/, '233')}?text=${encodeURIComponent(`Hello ${h.name}, your library book "${h.title}" (${h.reference}) is ready. Please collect it at the circulation desk with your College ID by ${day(h.pickup_by)}.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Tell them on WhatsApp"
                    title="Tell them on WhatsApp"
                  >
                    <Icon name="chat" size={16} />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
