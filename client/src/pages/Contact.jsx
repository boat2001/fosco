import { useState } from 'react';
import { api } from '../api.js';
import { useDocumentMeta } from '../hooks.js';
import { CONTACT } from '../data/site.js';
import { Icon } from '../components/Icons.jsx';
import { PageBanner, SectionHead } from '../components/common.jsx';

const emailOnly = import.meta.env.MODE === 'public-site';
const campus = encodeURIComponent('Foso College of Education, Assin Fosu, Ghana');
const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };

export default function Contact() {
  useDocumentMeta('Contact Us', 'Get in touch with Foso College of Education, Assin Fosu, Central Region, Ghana.');

  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    if (emailOnly) {
      const body = [form.message, '', form.name, form.email, form.phone].join('\n');
      const subject = form.subject.trim() || 'College enquiry';
      window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return;
    }
    setSending(true);
    setStatus(null);
    try {
      const res = await api.contact(form);
      setStatus({ ok: true, text: res.message });
      setForm(EMPTY);
    } catch (err) {
      setStatus({ ok: false, text: err.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <PageBanner
        title="Contact Us"
        crumbs={[{ label: 'Contact Us' }]}
      />

      <section className="section section--mesh">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-details">
              <SectionHead title="Contact information" />
              <ul className="contact-list">
                <li>
                  <span className="contact-list__icon"><Icon name="pin" size={20} /></span>
                  <div>
                    <strong>Address</strong>
                    {CONTACT.address.map((l) => (
                      <span key={l} style={{ display: 'block' }}>
                        {l}
                      </span>
                    ))}
                  </div>
                </li>
                <li>
                  <span className="contact-list__icon"><Icon name="phone" size={20} /></span>
                  <div>
                    <strong>Telephone</strong>
                    <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
                  </div>
                </li>
                <li>
                  <span className="contact-list__icon"><Icon name="mail" size={20} /></span>
                  <div>
                    <strong>Email</strong>
                    <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                  </div>
                </li>
                <li>
                  <span className="contact-list__icon"><Icon name="clock" size={20} /></span>
                  <div>
                    <strong>Office hours</strong>
                    <span>Monday to Friday, 8 am to 5 pm</span>
                  </div>
                </li>
              </ul>
            </div>

            <form className="contact-form" onSubmit={onSubmit}>
              <SectionHead title="Send us a message" />
              <div className="contact-fields">
                <div className="field">
                  <label htmlFor="name">Your name *</label>
                  <input id="name" required value={form.name} onChange={update('name')} autoComplete="name" />
                </div>
                <div className="field">
                  <label htmlFor="email">Email address *</label>
                  <input id="email" type="email" required value={form.email} onChange={update('email')} autoComplete="email" />
                </div>
                <div className="field">
                  <label htmlFor="phone">Phone</label>
                  <input id="phone" type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" />
                </div>
                <div className="field">
                  <label htmlFor="subject">Subject</label>
                  <input id="subject" value={form.subject} onChange={update('subject')} />
                </div>
              </div>

              <div className="field">
                <label htmlFor="message">Message *</label>
                <textarea id="message" required value={form.message} onChange={update('message')} />
              </div>

              {status && (
                <p className={`form-status form-status--${status.ok ? 'ok' : 'error'}`} role="status">
                  {status.text}
                </p>
              )}

              {emailOnly && (
                <p className="contact-note" id="draft-note">
                  Send the draft in your email app. If it doesn’t open, email {CONTACT.email}.
                </p>
              )}
              <button aria-describedby={emailOnly ? 'draft-note' : undefined} className="btn btn--primary" type="submit" disabled={sending}>
                {emailOnly ? 'Open email draft' : sending ? 'Sending…' : 'Send message'}
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="section section--tight section--alt">
        <div className="container">
          <div className="contact-map-head">
            <h2>Campus location</h2>
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${campus}`}>
              Get directions <Icon name="arrowRight" size={16} />
            </a>
          </div>
          <iframe
            className="map-embed"
            title="Map showing Foso College of Education, Assin Fosu"
            loading="eager"
            referrerPolicy="strict-origin-when-cross-origin"
            src={`https://www.google.com/maps?q=${campus}&z=16&output=embed`}
          />
        </div>
      </section>
    </>
  );
}
