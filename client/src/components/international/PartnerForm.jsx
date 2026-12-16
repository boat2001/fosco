import PublicContact from '../PublicContact.jsx';
/**
 * "Partner with Fosco" enquiry form. Front-end validation only for now —
 * see the TODO in submit() for where sending belongs.
 */
import { useRef, useState } from 'react';
import { CONTACT } from '../../data/site.js';

const EMPTY = { name: '', institution: '', country: '', email: '', message: '' };

const FIELDS = [
  { key: 'name', label: 'Your name', autoComplete: 'name' },
  { key: 'institution', label: 'Institution / organisation', autoComplete: 'organization' },
  { key: 'country', label: 'Country', autoComplete: 'country-name' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
];

/** Returns { field: 'message' } for every problem; empty when the form is valid. */
function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Please enter your name.';
  if (form.institution.trim().length < 2) errors.institution = 'Please enter your institution or organisation.';
  if (form.country.trim().length < 2) errors.country = 'Please enter your country.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errors.email = 'Please enter a valid email address, e.g. name@university.edu.';
  if (form.message.trim().length < 20) errors.message = 'Please tell us a little more (at least 20 characters).';
  return errors;
}

export function PartnerForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const formRef = useRef(null);

  const update = (key) => (e) => {
    const next = { ...form, [key]: e.target.value };
    setForm(next);
    // Once a field has been flagged, re-check it as the visitor fixes it.
    if (errors[key]) setErrors((cur) => ({ ...cur, [key]: validate(next)[key] }));
  };

  function submit(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    const firstBad = Object.keys(found)[0];
    if (firstBad) {
      setStatus({ ok: false, text: 'Please correct the highlighted fields.' });
      formRef.current?.querySelector(`#ir-${firstBad}`)?.focus();
      return;
    }

    // TODO(backend): send the enquiry. The site already has an endpoint used
    // by the Contact and Alumni pages, e.g.:
    //   await api.contact({ name: form.name, email: form.email,
    //     subject: `Partnership enquiry: ${form.institution} (${form.country})`,
    //     message: form.message });
    // (import { api } from '../../api.js'), or route it to the International
    // Relations office's own inbox. Until then nothing is sent, and we say so.
    setStatus({
      ok: true,
      text: `Thank you, ${form.name.trim()}. This form is not connected yet, so your message has not been sent — please email ${CONTACT.email} in the meantime.`,
    });
    setForm(EMPTY);
  }

  const describedBy = (key) => (errors[key] ? `ir-${key}-error` : undefined);

  return (
    import.meta.env.MODE === 'public-site' ? <PublicContact /> : <form ref={formRef} className="panel ir-form" onSubmit={submit} noValidate aria-label="Partnership enquiry">
      <div className="ir-form__grid">
        {FIELDS.map((f) => (
          <div className="field" key={f.key}>
            <label htmlFor={`ir-${f.key}`}>{f.label} <span aria-hidden="true">*</span></label>
            <input
              id={`ir-${f.key}`}
              type={f.type || 'text'}
              autoComplete={f.autoComplete}
              value={form[f.key]}
              onChange={update(f.key)}
              required
              aria-invalid={errors[f.key] ? 'true' : undefined}
              aria-describedby={describedBy(f.key)}
            />
            {errors[f.key] && <span className="ir-error" id={`ir-${f.key}-error`}>{errors[f.key]}</span>}
          </div>
        ))}
      </div>
      <div className="field">
        <label htmlFor="ir-message">How would you like to work with us? <span aria-hidden="true">*</span></label>
        <textarea
          id="ir-message"
          rows={5}
          value={form.message}
          onChange={update('message')}
          required
          aria-invalid={errors.message ? 'true' : undefined}
          aria-describedby={describedBy('message')}
        />
        {errors.message && <span className="ir-error" id="ir-message-error">{errors.message}</span>}
      </div>
      <p className="ir-form__note">Fields marked * are required.</p>
      <div role="status" aria-live="polite">
        {status && <p className={`form-status form-status--${status.ok ? 'info' : 'error'}`}>{status.text}</p>}
      </div>
      <button className="btn btn--primary" type="submit">Send enquiry</button>
    </form>
  );
}
