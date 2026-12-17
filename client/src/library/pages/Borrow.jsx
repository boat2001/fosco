// Borrow online, collect at the desk: the "Borrow a Book" page and the request
// form that opens from a catalogue record.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { LibBanner, useLibraryMeta } from '../Chrome.jsx';
import { BORROWING, LOAN_LIMITS } from '../content.js';
import { FilterPills } from '../../components/FilterPills.jsx';
import { useNavigate } from 'react-router-dom';
import { formatDate } from '../ui.jsx';

const PATRONS = ['Student', 'Lecturer', 'Administrative staff', 'Research fellow'];

const STEPS = [
  { icon: 'search', title: 'Find the book', text: 'Browse the catalogue and open the book’s page.' },
  { icon: 'book', title: 'Request it online', text: 'Press “Borrow this book” and fill in your details.' },
  { icon: 'bell', title: 'Wait for “ready”', text: 'We set a copy aside and let you know. Keep your reference.' },
  { icon: 'user', title: 'Collect with your ID', text: 'Come to the desk within 3 days. Return it within a week.' },
];

const STATUS = {
  pending: { label: 'Received', text: 'Library staff will set a copy aside for you shortly.' },
  ready: { label: 'Ready to collect', text: 'Your copy is waiting at the circulation desk. Bring your College ID.' },
  collected: { label: 'On loan', text: 'You have collected this book.' },
  returned: { label: 'Returned', text: 'The book has been returned. Thank you.' },
  cancelled: { label: 'Cancelled', text: 'This request was cancelled.' },
  declined: { label: 'Declined', text: 'The library could not fill this request. Ask at the desk for details.' },
};

/** Which books can be requested online: lendable collections with a copy on the shelf. */
export const canBorrow = (book) =>
  book.copies > 0 && book.available > 0 && book.format !== 'Reference'
  && !['Reference', 'Rare Collection', 'Periodicals', 'Online'].includes(book.collection);

/** The request form, opened from a catalogue record. */
export function BorrowDialog({ book, onClose }) {
  const [form, setForm] = useState({ name: '', patron: 'Student', id_number: '', phone: '', email: '', note: '', website: '' });
  const [state, setState] = useState({ busy: false, error: null, done: null });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, done: null });
    try {
      const res = await libraryApi.borrow({ ...form, book_id: book.id });
      setState({ busy: false, error: null, done: res.reference });
    } catch (err) {
      setState({ busy: false, error: err.message, done: null });
    }
  };

  return (
    <Dialog title={state.done ? 'Request received' : 'Borrow this book'} eyebrow={book.title} onClose={onClose}>
      {state.done ? (
        <div className="lib-borrow-done">
          <span className="lib-icon lib-icon--lg"><Icon name="check" size={26} /></span>
          <p>Your reference is <strong>{state.done}</strong>.</p>
          <p>We will set a copy aside and contact you when it is ready. Collect it at the circulation desk within 3 days, with your College ID.</p>
          <p className="lib-muted">You can check progress any time on the <Link to={to(`/borrow?ref=${state.done}`)} onClick={onClose}>Borrow a Book</Link> page.</p>
        </div>
      ) : (
        <form className="lib-form lib-form--plain" onSubmit={submit}>
          <div className="lib-form__grid">
            <div className="field">
              <label htmlFor="br-name">Full name<span className="lib-req" aria-hidden="true"> *</span></label>
              <input id="br-name" value={form.name} onChange={set('name')} required autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="br-patron">I am a…</label>
              <select id="br-patron" value={form.patron} onChange={set('patron')}>
                {PATRONS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="field lib-field--wide">
              <label htmlFor="br-id">Index or staff number<span className="lib-req" aria-hidden="true"> *</span></label>
              <input id="br-id" value={form.id_number} onChange={set('id_number')} required placeholder="e.g. FSCE/PRI/24/0001" />
            </div>
            <div className="field">
              <label htmlFor="br-phone">Phone or WhatsApp</label>
              <input id="br-phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
            </div>
            <div className="field">
              <label htmlFor="br-email">Email</label>
              <input id="br-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
            </div>
            <div className="lib-hp" aria-hidden="true">
              <label htmlFor="br-website">Website</label>
              <input id="br-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
            </div>
          </div>
          <p className="lib-form__hint">Give a phone number or email so we can tell you when it is ready.</p>
          {state.error && <p className="form-status form-status--error" role="alert">{state.error}</p>}
          <button type="submit" className="btn btn--primary btn--block" disabled={state.busy}>
            {state.busy ? 'Sending…' : 'Request this book'}
          </button>
        </form>
      )}
    </Dialog>
  );
}

/** Lets a patron check a request with its reference and their index number. */
function StatusCheck() {
  const initial = new URLSearchParams(window.location.search).get('ref') || '';
  const [ref, setRef] = useState(initial);
  const [idNumber, setIdNumber] = useState('');
  const [state, setState] = useState({ busy: false, error: null, result: null });

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, result: null });
    try {
      setState({ busy: false, error: null, result: await libraryApi.holdStatus(ref.trim(), idNumber.trim()) });
    } catch (err) {
      setState({ busy: false, error: err.message, result: null });
    }
  };
  const r = state.result;
  const status = r && STATUS[r.status];

  return (
    <div className="lib-panel lib-status-check">
      <h2><Icon name="bell" size={19} /> Check your request</h2>
      <form onSubmit={submit} className="lib-status-check__form">
        <label className="sr-only" htmlFor="st-ref">Reference</label>
        <input id="st-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Reference, e.g. BRW-00012" required />
        <label className="sr-only" htmlFor="st-id">Index or staff number</label>
        <input id="st-id" value={idNumber} onChange={(e) => setIdNumber(e.target.value)} placeholder="Index or staff number" required />
        <button type="submit" className="btn btn--primary" disabled={state.busy}>{state.busy ? 'Checking…' : 'Check'}</button>
      </form>
      {state.error && <p className="form-status form-status--error" role="alert">{state.error}</p>}
      {r && (
        <div className={`lib-status-result is-${r.status}`} role="status">
          <span className="lib-status-result__badge">{status?.label || r.status}</span>
          <strong>{r.title}</strong>
          <p>{status?.text}</p>
          {r.status === 'ready' && r.pickup_by && <p>Collect by <strong>{formatDate(r.pickup_by)}</strong>.</p>}
          {r.status === 'collected' && r.due_at && <p>Due back on <strong>{formatDate(r.due_at)}</strong>.</p>}
        </div>
      )}
    </div>
  );
}

export default function Borrow() {
  const navigate = useNavigate();
  useLibraryMeta('Borrow a Book', 'Request a book online from the FOSCO Library and collect it at the circulation desk.');
  return (
    <>
      <LibBanner title="Borrow a Book" crumbs={[{ label: 'Services' }, { label: 'Borrow a Book' }]} />

      <section className="section">
        <div className="container">
          <ol className="lib-steps lib-steps--icons">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="lib-service__head">
                  <span className="lib-icon lib-icon--lg"><Icon name={s.icon} size={26} /></span>
                  <h3><span className="lib-steps__no">{i + 1}.</span> {s.title}</h3>
                </span>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <FilterPills label="Browse books" options={['Available now', 'New arrivals']} value=""
            format={key => key === 'All' ? 'All books' : key}
            onChange={key => navigate(to(key === 'New arrivals' ? '/new-arrivals' : key ? '/catalogue?available=1' : '/catalogue'))} />
        </div>
      </section>

      <section className="section section--alt">
        <div className="container lib-borrow">
          <StatusCheck />
          <div>
            <h2 className="lib-h2">How many books</h2>
            <table className="lib-table">
              <tbody>{LOAN_LIMITS.map((l) => <tr key={l.who}><th scope="row">{l.who}</th><td>{l.limit}</td></tr>)}</tbody>
            </table>
            <ul className="lib-rule-cards lib-rule-cards--one">
              {BORROWING.map((b) => (
                <li key={b.title}>
                  <span className="lib-icon lib-icon--sm"><Icon name={b.icon} size={17} /></span>
                  <div><h3>{b.title}</h3><p>{b.text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
