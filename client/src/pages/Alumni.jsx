import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { CONTACT, SITE } from '../data/site.js';
import {
  ALUMNI_BENEFITS, ALUMNI_FACTS, ALUMNI_FAQ, ALUMNI_HALLS,
  ALUMNI_INTERESTS, ALUMNI_PROGRAMMES, ALUMNI_WAYS, NOTABLE_ALUMNI,
} from '../data/alumni.js';

const initials = (name) =>
  name.replace(/^(Dr|Prof|Hon|Mr|Mrs|Ms|Rev)\.?\s+/i, '').split(/\s+/).filter(Boolean)
    .slice(0, 2).map((w) => w[0]).join('').toUpperCase();
import { Icon } from '../components/Icons.jsx';
import { PageBanner, SectionHead, NewsCard } from '../components/common.jsx';
import { Dialog } from '../components/Dialog.jsx';

/** The 14th congregation: graduates who have just joined the alumni. */
const ALUMNI_HERO = '/media/2024/08/gaze2-scaled.jpg';
const ALUMNI_NEWS = /alumni|reunion|homecoming|old students|past students|anniversary/i;

export default function Alumni() {
  useDocumentMeta(
    'Alumni',
    'Once FOSCO, always FOSCO. Join the Foso College of Education alumni register, find your year group and give back to the next generation of teachers.'
  );

  const { hash, pathname, search } = useLocation();
  const navigate = useNavigate();

  // `#register` opens the form, so the button can be linked to from anywhere.
  const [formOpen, setFormOpen] = useState(hash === '#register');
  const [preset, setPreset] = useState([]);

  useEffect(() => { if (hash === '#register') setFormOpen(true); }, [hash]);

  const openForm = (interests = []) => { setPreset(interests); setFormOpen(true); };
  const closeForm = useCallback(() => {
    setFormOpen(false);
    if (hash === '#register') navigate(`${pathname}${search}`, { replace: true });
  }, [hash, navigate, pathname, search]);

  const { data: newsData } = useAsync(() => api.news({ limit: 60 }), []);
  const news = (newsData?.items || [])
    .filter((p) => ALUMNI_NEWS.test(`${p.title} ${p.excerpt || ''}`))
    .slice(0, 3);

  return (
    <>
      <PageBanner title="Alumni" crumbs={[{ label: 'Alumni' }]} />

      {/* Intro: welcome, the two main actions, and the facts --------------- */}
      <section className="al-hero" aria-labelledby="al-intro">
        <img className="al-hero__photo" src={ALUMNI_HERO} alt="" />
        <div className="container al-hero__inner">
          <div className="al-hero__copy">
            <span className="al-hero__eyebrow">FOSCO Alumni</span>
            <h2 id="al-intro">Once FOSCO, always FOSCO</h2>
            <p>
              Since {SITE.established}, this College has sent teachers into classrooms across Ghana.
              Stay connected and help train the next generation.
            </p>
            <div className="al-intro__actions">
              <button type="button" className="btn btn--light" onClick={() => openForm()}>
                <Icon name="plus" size={18} /> Join the alumni now
              </button>
              <a className="btn btn--glass" href="#give-back">Ways to give back</a>
            </div>
          </div>
          <dl className="al-hero__facts" aria-label="FOSCO alumni at a glance">
            {ALUMNI_FACTS.map((f) => (
              <div key={f.label}>
                <dt>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Why register ---------------------------------------------------- */}
      <section className="section" aria-labelledby="al-why">
        <div className="container">
          <div className="al-split">
            <div className="al-split__intro">
              <span className="eyebrow">Why register</span>
              <h2 id="al-why">Your College still has a place for you</h2>
              <p>
                The register is how FOSCO finds its old students: for reunions, for mentoring, and for
                the decisions that shape the College. It takes about two minutes.
              </p>
              <button type="button" className="btn btn--outline" onClick={() => openForm()}>
                Join the alumni now <Icon name="arrowRight" size={16} />
              </button>
            </div>
            <ul className="al-benefits">
              {ALUMNI_BENEFITS.map((b) => (
                <li className="al-benefit" key={b.title}>
                  <div className="al-card-head">
                    <span className="al-icon"><Icon name={b.icon} size={20} /></span>
                    <h3>{b.title}</h3>
                  </div>
                  <p>{b.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Notable alumni ---------------------------------------------------- */}
      <section className="section section--alt" aria-labelledby="al-notable">
        <div className="container">
          <SectionHead
            eyebrow="Notable alumni"
            title="Where FOSCO has taken us"
            text="Teachers, leaders and innovators who began their journey at Foso College of Education."
          />
          <ul className="al-people">
            {NOTABLE_ALUMNI.map((p) => (
              <li className="al-person" key={p.name}>
                <div className="al-person__photo">
                  {p.photo ? (
                    <img src={p.photo} alt={p.name} loading="lazy" width="400" height="400" />
                  ) : (
                    <span aria-hidden="true">{initials(p.name)}</span>
                  )}
                </div>
                <div className="al-person__body">
                  <h3>{p.name}</h3>
                  <p className="al-person__role">{p.role}</p>
                  <p className="al-person__class">Class of {p.year}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Give back ------------------------------------------------------- */}
      <section className="section" id="give-back" aria-labelledby="al-give">
        <div className="container">
          <SectionHead
            eyebrow="Give back"
            title="Four ways to make a difference"
            text="Pick what suits you. We’ll follow up with details. Nothing is asked of you until you agree to it."
          />
          <div className="al-ways">
            {ALUMNI_WAYS.map((w) => (
              <article className="al-way" key={w.id}>
                <div className="al-card-head">
                  <span className="al-icon al-icon--gold"><Icon name={w.icon} size={20} /></span>
                  <h3>{w.title}</h3>
                </div>
                <p>{w.text}</p>
                <button type="button" className="al-way__cta" onClick={() => openForm([w.id])}>
                  I’m interested <Icon name="arrowRight" size={16} />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* News (only when there is some) --------------------------------- */}
      {news.length > 0 && (
        <section className="section section--alt" aria-labelledby="al-news">
          <div className="container">
            <SectionHead eyebrow="From the College" title="Alumni news" />
            <div className="grid grid--3">
              {news.map((p) => <NewsCard key={p.slug} post={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* FAQ --------------------------------------------------------------- */}
      <section className="section" aria-labelledby="al-faq">
        <div className="container al-faq-wrap">
          <div>
            <span className="eyebrow">Questions</span>
            <h2 id="al-faq">Good to know</h2>
          </div>
          <div className="al-faq">
            {ALUMNI_FAQ.map((f) => (
              <details key={f.q}>
                <summary>
                  {f.q}
                  <Icon name="plus" size={18} />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {formOpen && (
        <Dialog eyebrow="FOSCO Alumni" title="Join the alumni now" onClose={closeForm} wide>
          <AlumniForm preset={preset} onDone={closeForm} />
        </Dialog>
      )}
    </>
  );
}

/* Register form ------------------------------------------------------------- */

const emailRegistration = import.meta.env.MODE === 'public-site';
const EMPTY = {
  name: '', email: '', phone: '', completionYear: '', programme: '',
  hall: '', location: '', occupation: '', consent: false,
};

function AlumniForm({ preset, onDone }) {
  const [form, setForm] = useState(EMPTY);
  const [interests, setInterests] = useState(preset);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const update = (key) => (e) => setForm((f) => ({
    ...f,
    [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
  }));

  const [interestError, setInterestError] = useState(false);

  const toggle = (id) => {
    setInterestError(false);
    setInterests((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  };

  async function submit(e) {
    e.preventDefault();
    if (interests.length === 0) {
      setInterestError(true);
      return;
    }
    setSending(true);
    setError(null);
    const labels = ALUMNI_INTERESTS.filter((i) => interests.includes(i.id)).map((i) => i.label);
    try {
      const registration = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        subject: 'Alumni registration',
        message: [
          `Completion year: ${form.completionYear}`,
          `Programme: ${form.programme}`,
          `Hall: ${form.hall}`,
          `Current location: ${form.location}`,
          `Occupation: ${form.occupation}`,
          `Interested in: ${labels.join(', ')}`,
        ].join('\n'),
      };
      if (emailRegistration) {
        const body = [
          `Name: ${form.name}`,
          `Email: ${form.email}`,
          `Phone: ${form.phone}`,
          registration.message,
          'I agree that FOSCO may use these details to contact me about alumni matters.',
        ].join('\n');
        window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(registration.subject)}&body=${encodeURIComponent(body)}`;
        return;
      }
      await api.contact(registration);
      setDone(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="al-done" role="status">
        <span className="al-done__mark"><Icon name="check" size={30} /></span>
        <h3>Welcome back, {form.name.split(' ')[0] || 'friend'}.</h3>
        <p>You’re on the FOSCO alumni register. We’ll be in touch about reunions and the things you ticked.</p>
        <button type="button" className="btn btn--primary" onClick={onDone}>Done</button>
      </div>
    );
  }

  const thisYear = new Date().getFullYear();

  return (
    <form className="al-form" onSubmit={submit}>
      <fieldset>
        <legend>About you</legend>
        <p className="al-form__note">All fields are required.</p>
        <div className="al-form__grid">
          <Field id="al-name" label="Full name" required>
            <input id="al-name" required value={form.name} onChange={update('name')} autoComplete="name" />
          </Field>
          <Field id="al-phone" label="Phone / WhatsApp" required>
            <input id="al-phone" type="tel" required value={form.phone} onChange={update('phone')} autoComplete="tel" inputMode="tel" />
          </Field>
          <Field id="al-email" label="Email" required wide>
            <input id="al-email" type="email" required value={form.email} onChange={update('email')} autoComplete="email" />
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Your time at FOSCO</legend>
        <div className="al-form__grid">
          <Field id="al-year" label="Year completed" required>
            <input
              id="al-year" type="number" inputMode="numeric" required
              min={SITE.established} max={thisYear} placeholder={`e.g. ${thisYear - 10}`}
              value={form.completionYear} onChange={update('completionYear')}
            />
          </Field>
          <Field id="al-hall" label="Hall" required>
            <select id="al-hall" required value={form.hall} onChange={update('hall')}>
              <option value="">Select hall</option>
              {ALUMNI_HALLS.map((h) => <option key={h}>{h}</option>)}
              <option>Not sure / before the halls were renamed</option>
            </select>
          </Field>
          <Field id="al-programme" label="Programme" required wide hint="Pick one or type your own">
            <input id="al-programme" list="al-programmes" required value={form.programme} onChange={update('programme')} />
            <datalist id="al-programmes">
              {ALUMNI_PROGRAMMES.map((p) => <option key={p} value={p} />)}
            </datalist>
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Today</legend>
        <div className="al-form__grid">
          <Field id="al-location" label="City / country" required>
            <input id="al-location" required value={form.location} onChange={update('location')} autoComplete="address-level2" />
          </Field>
          <Field id="al-occupation" label="Occupation" required>
            <input id="al-occupation" required value={form.occupation} onChange={update('occupation')} placeholder="e.g. Head teacher, Kumasi" />
          </Field>
        </div>
      </fieldset>

      <fieldset aria-describedby={interestError ? 'al-interest-error' : undefined}>
        <legend>I’d like to hear about</legend>
        {interestError && (
          <p className="al-form__error" id="al-interest-error" role="alert">Pick at least one.</p>
        )}
        <div className="al-chips" data-invalid={interestError || undefined}>
          {ALUMNI_INTERESTS.map((i) => (
            <button
              key={i.id} type="button"
              aria-pressed={interests.includes(i.id)}
              onClick={() => toggle(i.id)}
            >
              {interests.includes(i.id) && <Icon name="check" size={14} />}
              {i.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="al-consent">
        <input type="checkbox" required checked={form.consent} onChange={update('consent')} />
        <span>I agree that FOSCO may use these details to contact me about alumni matters.</span>
      </label>

      {error && <p className="form-status form-status--error" role="alert">{error}</p>}

      {emailRegistration && (
        <p className="al-form__note">
          Send the draft in your email app to complete registration. If your app does not open,
          email your details to {CONTACT.email}.
        </p>
      )}
      <div className="al-form__actions">
        <button className="btn btn--primary" type="submit" disabled={sending}>
          {emailRegistration ? 'Open email draft' : sending ? 'Sending…' : 'Join now'}
        </button>
      </div>
    </form>
  );
}

function Field({ id, label, required, wide, hint, children }) {
  return (
    <div className={`field${wide ? ' al-form__wide' : ''}`}>
      <label htmlFor={id}>
        {label}
        {hint && <small> · {hint}</small>}
      </label>
      {children}
    </div>
  );
}
