import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { libraryApi } from '../api.js';
import { HoursTable, LibBanner, OpenBadge, useLibraryMeta, useSettings } from '../Chrome.jsx';
import { REQUEST_TYPES } from '../content.js';

const PATRONS = ['Student', 'Lecturer', 'Administrative staff', 'Alumni', 'Visitor'];

/** The extra fields each request type asks for. `required` mirrors the API. */
const DETAILS = {
  question: [],
  'literature-search': [
    { name: 'topic', label: 'Your topic or research question', required: true, wide: true },
    { name: 'purpose', label: 'What it is for', options: ['Assignment', 'Long essay / project work', 'Lesson preparation', 'Teaching / course design', 'Research paper', 'Other'] },
    { name: 'deadline', label: 'When you need it by', type: 'date' },
    { name: 'scope', label: 'Kinds of sources', options: ['Books and articles', 'Books only', 'Journal articles only', 'Ghana-specific sources', 'Anything relevant'] },
  ],
  'suggest-purchase': [
    { name: 'title', label: 'Title', required: true, wide: true },
    { name: 'author', label: 'Author(s)' },
    { name: 'isbn', label: 'ISBN, if you know it' },
    { name: 'reason', label: 'Which course or use is it for?', wide: true },
  ],
  'room-booking': [
    { name: 'room', label: 'Room', options: ['Discussion Room'] },
    { name: 'people', label: 'Number of people', type: 'number' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'start', label: 'From', type: 'time', required: true },
    { name: 'end', label: 'Until', type: 'time' },
  ],
  renewal: [
    { name: 'title', label: 'Title of the book', required: true, wide: true },
    { name: 'call_number', label: 'Call number, if you have it' },
    { name: 'due', label: 'Current due date', type: 'date' },
  ],
};

const MESSAGE_LABEL = {
  question: 'Your question',
  'literature-search': 'Anything else we should know?',
  'suggest-purchase': 'Anything else?',
  'room-booking': 'What the session is for',
  renewal: 'Anything else?',
};

function Field({ f, value, onChange }) {
  const id = `ask-${f.name}`;
  return (
    <div className={`field${f.wide ? ' lib-field--wide' : ''}`}>
      <label htmlFor={id}>{f.label}{f.required && <span className="lib-req" aria-hidden="true"> *</span>}</label>
      {f.options ? (
        <select id={id} value={value || ''} onChange={(e) => onChange(e.target.value)} required={f.required}>
          <option value="">Choose…</option>
          {f.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input id={id} type={f.type || 'text'} value={value || ''} onChange={(e) => onChange(e.target.value)} required={f.required} min={f.type === 'number' ? 1 : f.type === 'date' ? new Date().toISOString().slice(0, 10) : undefined} />
      )}
    </div>
  );
}

export default function Ask() {
  useLibraryMeta('Ask a Librarian', 'Send a question, request a literature search, suggest a purchase or ask for the Discussion Room at the FOSCO library.');
  const { settings } = useSettings();
  const contact = settings.contact || {};
  const [params, setParams] = useSearchParams();
  const type = REQUEST_TYPES.some((t) => t.id === params.get('type')) ? params.get('type') : 'question';
  const [form, setForm] = useState({ name: '', email: '', phone: '', patron: '', id_number: '', message: '', website: '' });
  const [details, setDetails] = useState(() => (params.get('title') ? { title: params.get('title') } : {}));
  const [state, setState] = useState({ busy: false, error: null, done: null });

  const setType = (id) => {
    const next = new URLSearchParams(params);
    next.set('type', id);
    next.delete('title');
    setParams(next, { replace: true });
    setState((s) => ({ ...s, error: null }));
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, done: null });
    try {
      const fields = Object.fromEntries(DETAILS[type].map((f) => [f.name, details[f.name] || '']));
      const res = await libraryApi.sendRequest({ ...form, type, details: fields, subject: details.title || details.topic || '' });
      setState({ busy: false, error: null, done: res.reference });
      setForm((f) => ({ ...f, message: '' }));
      setDetails({});
    } catch (err) {
      setState({ busy: false, error: err.message, done: null });
    }
  };

  const current = REQUEST_TYPES.find((t) => t.id === type);

  return (
    <>
      <LibBanner title="Ask a Librarian" crumbs={[{ label: 'Ask a Librarian' }]} />

      <section className="section">
        <div className="container lib-ask">
          <div className="lib-ask__main">
            <div className="lib-ask__types" role="radiogroup" aria-label="What do you need?">
              {REQUEST_TYPES.map((t) => (
                <label key={t.id} className={`lib-ask__type${t.id === type ? ' is-active' : ''}`}>
                  <input type="radio" name="ask-type" checked={t.id === type} onChange={() => setType(t.id)} />
                  <span className="lib-icon lib-icon--sm"><Icon name={t.icon} size={17} /></span>
                  <strong>{t.label}</strong>
                </label>
              ))}
            </div>

            {state.done ? (
              <div className="lib-sent" role="status">
                <span className="lib-icon lib-icon--lg"><Icon name="check" size={26} /></span>
                <h2>Thank you, we have your request</h2>
                <p>Your reference is <strong>{state.done}</strong>. Library staff will reply by email or phone, usually within two working days.</p>
                <button type="button" className="btn btn--outline" onClick={() => setState({ busy: false, error: null, done: null })}>Send another</button>
              </div>
            ) : (
              <form className="lib-form" onSubmit={submit} noValidate={false}>
                <div className="lib-form__grid">
                  <div className="field">
                    <label htmlFor="ask-name">Full name<span className="lib-req" aria-hidden="true"> *</span></label>
                    <input id="ask-name" value={form.name} onChange={set('name')} required autoComplete="name" />
                  </div>
                  <div className="field">
                    <label htmlFor="ask-patron">I am a…</label>
                    <select id="ask-patron" value={form.patron} onChange={set('patron')}>
                      <option value="">Choose…</option>
                      {PATRONS.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="ask-email">Email</label>
                    <input id="ask-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" />
                  </div>
                  <div className="field">
                    <label htmlFor="ask-phone">Phone or WhatsApp</label>
                    <input id="ask-phone" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
                  </div>
                  <div className="field">
                    <label htmlFor="ask-id">Index or staff number</label>
                    <input id="ask-id" value={form.id_number} onChange={set('id_number')} placeholder="e.g. FSCE/PRI/24/0001" />
                  </div>
                  {DETAILS[type].map((f) => (
                    <Field key={f.name} f={f} value={details[f.name]} onChange={(v) => setDetails({ ...details, [f.name]: v })} />
                  ))}
                  <div className="field lib-field--wide">
                    <label htmlFor="ask-msg">{MESSAGE_LABEL[type]}{type === 'question' && <span className="lib-req" aria-hidden="true"> *</span>}</label>
                    <textarea id="ask-msg" rows={5} value={form.message} onChange={set('message')} required={type === 'question'} />
                  </div>
                  {/* Hidden from people; bots fill it in. */}
                  <div className="lib-hp" aria-hidden="true">
                    <label htmlFor="ask-website">Website</label>
                    <input id="ask-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
                  </div>
                </div>
                <p className="lib-form__hint">Give an email address or a phone number so we can reply. Fields marked * are required.</p>
                {state.error && <p className="form-status form-status--error" role="alert">{state.error}</p>}
                <button type="submit" className="btn btn--primary btn--lg" disabled={state.busy}>
                  {state.busy ? 'Sending…' : 'Send to the library'} <Icon name="arrowRight" size={16} />
                </button>
              </form>
            )}
          </div>

          <aside className="lib-ask__side">
            <div className="lib-panel">
              <h2><Icon name="clock" size={18} /> Visit the desk</h2>
              <OpenBadge />
              <HoursTable />
            </div>
            <div className="lib-panel">
              <h2><Icon name="phone" size={18} /> Other ways to reach us</h2>
              <ul className="lib-contact">
                {contact.phone && <li><Icon name="phone" size={15} /><a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}>{contact.phone}</a></li>}
                {contact.whatsapp && <li><Icon name="chat" size={15} /><a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp {contact.whatsapp}</a></li>}
                {contact.email && <li><Icon name="mail" size={15} /><a href={`mailto:${contact.email}?subject=Library%20enquiry`}>{contact.email}</a></li>}
                {contact.location && <li><Icon name="pin" size={15} />{contact.location}</li>}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
