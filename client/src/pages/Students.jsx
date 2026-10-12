import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { PageLayout, Block, LinkCards, Note } from '../components/PageLayout.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import { PeopleGrid } from '../components/People.jsx';
import { CONTACT } from '../data/site.js';
import {
  CLUBS, CONCERN_TYPES, COUNSELLING, DOWNLOADS, FEES, HALLS, SRC, USEFUL_LINKS,
} from '../data/students.js';

const fmt = (iso, options) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', options);

function FeatureGrid({ items }) {
  return (
    <div className="features">
      {items.map((f) => (
        <article key={f.title} className="feature">
          <span className="feature__icon"><Icon name={f.icon} size={20} /></span>
          <h3>{f.title}</h3>
          <p>{f.text}</p>
        </article>
      ))}
    </div>
  );
}

/* Halls ------------------------------------------------------------------------ */

export function Halls() {
  return (
    <PageLayout title="Halls of Residence" lead="A fully residential campus, where every student lives in one of the College’s four halls.">
      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">Living on campus</span>
            <h2>Your home for four years</h2>
            <p className="about-lead">
              Foso College of Education is fully residential. The College has two blocks of residential facilities —
              one for men and one for women — divided into four halls.
            </p>
            <p>
              Much of your time as a student is spent on campus, so hall life is at the heart of the FOSCO
              experience: studying together, worshipping together, and building friendships that last a career.
            </p>
          </div>
          <div className="framed">
            <Img src={HALLS.image} alt="Students on the Foso College of Education campus" loading="lazy" />
          </div>
        </div>
      </Block>

      <Block eyebrow="The four halls" title="Royal, Global, Noble and Golden" text="The halls’ original names. As part of the College’s 50th anniversary, the Alumni proposed renaming them after people who contributed to the College’s growth; the new names were approved, and a naming ceremony was held on 12 November 2012.">
        <ul className="halls">
          {HALLS.halls.map((hall, i) => (
            <li key={hall.name} className="hall" data-hall={i}>
              <span className="hall__crest" aria-hidden="true">{hall.name[0]}</span>
              <strong>{hall.current || `${hall.name} Hall`}</strong>
              <span>{hall.current ? `Formerly ${hall.name} Hall` : 'Original name'}</span>
            </li>
          ))}
        </ul>
      </Block>

      <Block eyebrow="Facilities" title="Everything close at hand">
        <FeatureGrid items={HALLS.facilities} />
      </Block>

      <Block eyebrow="Hall life" title="Living well together">
        <LinkCards
          items={[
            { label: 'Code of conduct', href: '/code-of-conduct-policy', icon: 'shield', text: 'The standards expected of every student.' },
            { label: 'Health & safety', href: '/health-safety-policy', icon: 'heart', text: 'Keeping the halls and campus safe.' },
            { label: 'Report a concern', href: '/report-a-concern', icon: 'alert', text: 'A repair, a safety issue, or something worse.' },
            { label: 'SRC', href: '/src', icon: 'flag', text: 'Your elected student representatives.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* SRC ------------------------------------------------------------------------------ */

export function StudentCouncil() {
  return (
    <PageLayout title="Students’ Representative Council" lead="The elected voice of FOSCO students.">
      <Block>
        <div className="src-hero">
          <div>
            <span className="eyebrow">SRC</span>
            <h2>By students, for students</h2>
            <p className="about-lead">
              The Students’ Representative Council (SRC) represents every student at Foso College of Education. Its
              executives are elected by students to speak for them, look after their welfare and bring campus life
              to life.
            </p>
            <p>The SRC works with College management through the Students’ Affairs office.</p>
          </div>
          <div className="src-hero__contact">
            <h3 className="mini-head">Students’ Affairs</h3>
            <PeopleGrid entries={[{ id: 'rebecca-esi-ampofo', role: 'Students’ Affairs' }]} />
          </div>
        </div>
      </Block>

      <Block eyebrow="What the SRC does" title="Four jobs, one council">
        <FeatureGrid items={SRC.roles} />
      </Block>

      <Block eyebrow="The executive" title="SRC offices" text="Executives are elected by the student body. Election dates and SRC programmes are announced on the noticeboard.">
        <ul className="offices">
          {SRC.offices.map((o) => <li key={o}><Icon name="user" size={16} />{o}</li>)}
        </ul>
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'Clubs & societies', href: '/clubs-and-societies', icon: 'users', text: 'Find your people on campus.' },
            { label: 'Noticeboard', href: '/notices', icon: 'bell', text: 'SRC and College announcements.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Fees & tuition ---------------------------------------------------------------- */

function CopyValue({ value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable — the number is still on screen */ }
  };
  return (
    <button type="button" className="copy" onClick={copy} aria-label={`Copy ${value}`}>
      <Icon name={copied ? 'check' : 'file'} size={14} />{copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export function Fees() {
  return (
    <PageLayout title="Fees & Tuition" lead="Everything a FOSCO student pays, when it is due, and how to pay it.">
      <Block eyebrow="What you pay" title="Four kinds of payment" text={`Amounts are set each academic year in the College’s official fee schedule. The ${FEES.year} schedule is the latest published.`}>
        <div className="fees">
          {FEES.items.map((item, i) => (
            <article key={item.title} className="fee">
              <span className="fee__step">{String(i + 1).padStart(2, '0')}</span>
              <span className="feature__icon"><Icon name={item.icon} size={20} /></span>
              <h3>{item.title}</h3>
              <p className={`fee__amount${item.amount ? '' : ' fee__amount--schedule'}`}>{item.amount || 'Set in the fee schedule'}</p>
              <dl>
                <div><dt>When</dt><dd>{item.when}</dd></div>
                <div><dt>Who</dt><dd>{item.who}</dd></div>
              </dl>
              <p>{item.text}</p>
              {item.deadlines && (
                <ul className="fee__deadlines">
                  {item.deadlines.map((d) => (
                    <li key={d.label}><span>{d.label}</span><time dateTime={d.date}>{fmt(d.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time></li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
        <div className="fee-schedule">
          <span className="fee-schedule__icon"><Icon name="file" size={24} /></span>
          <div>
            <strong>Fee schedule {FEES.year}</strong>
            <p>The full breakdown for freshers and continuing students.</p>
          </div>
          <a className="btn btn--primary" href={FEES.schedulePdf} target="_blank" rel="noreferrer"><Icon name="download" size={16} /> Download PDF</a>
        </div>
      </Block>

      <Block eyebrow="How to pay" title="Paying your College fees">
        <div className="pay">
          <div className="bank-card">
            <span className="bank-card__label">Pay into</span>
            <dl>
              {FEES.bank.map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>{row.value}{row.label === 'Account number' && <CopyValue value={row.value} />}</dd>
                </div>
              ))}
            </dl>
            <span className="bank-card__stripe" aria-hidden="true" />
          </div>
          <div>
            <h3 className="mini-head">Payment plan</h3>
            <ul className="plan">
              {FEES.plan.map((p) => (
                <li key={p.levels}><strong>{p.levels}</strong><span>{p.rule}</span></li>
              ))}
            </ul>
            <h3 className="mini-head">Good to know</h3>
            <ul className="ticks">
              <li><Icon name="check" size={16} /><span>Pay fees into the College account above only. The application voucher is the one payment made to the Colleges of Education – Ghana account.</span></li>
              <li><Icon name="check" size={16} /><span>Keep your bank pay-in slip or receipt — it is your proof of payment.</span></li>
              <li><Icon name="check" size={16} /><span>Examination fees are paid every semester, by the deadline in the <Link to="/academic-calendar">academic calendar</Link>.</span></li>
            </ul>
          </div>
        </div>
        <Note title="Fees payment policy">
          Students who do not comply with the payment plan are sanctioned under the College’s{' '}
          <Link to="/finance-policy">finance policy</Link>. If you are struggling to pay, speak to the Finance Office early.
        </Note>
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'Academic calendar', href: '/academic-calendar', icon: 'calendar', text: 'Fee deadlines for each semester.' },
            { label: 'Finance & Audit staff', href: '/non-teaching-staff', icon: 'wallet', text: 'The College’s Finance Office.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Clubs & societies -------------------------------------------------------------- */

export function Clubs() {
  return (
    <PageLayout title="Clubs & Societies" lead="Faith, debate, music, sport and service — there is a place for everyone at FOSCO.">
      <div className="clubs">
        {CLUBS.map((c, i) => (
          <article key={c.title} className="club" data-tone={i % 3}>
            <span className="club__icon"><Icon name={c.icon} size={22} /></span>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            <ul className="chips chips--soft">{c.examples.map((e) => <li key={e}>{e}</li>)}</ul>
          </article>
        ))}
      </div>

      <Note title="Joining or starting a club">
        To join a club, or to start a new club or society, speak to the SRC or the Students’ Affairs office.
      </Note>

      <Block>
        <LinkCards
          items={[
            { label: 'SRC', href: '/src', icon: 'flag', text: 'Your elected student representatives.' },
            { label: 'Gallery', href: '/gallery', icon: 'camera', text: 'Campus life in pictures.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Support: counselling and concerns ------------------------------------------------- */

export function Counselling() {
  return (
    <PageLayout title="Guidance & Counselling" lead="Confidential support for your studies, your wellbeing and your future.">
      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">You are not alone</span>
            <h2>Someone to talk to</h2>
            <p className="about-lead">
              The Counselling Unit, based in the Department of Education Studies, provides support services to both
              students and staff.
            </p>
            <p>
              Whether you are struggling with a course, finding it hard to settle in, or carrying something heavier,
              talking to someone early makes a difference. Conversations with a counsellor are confidential.
            </p>
          </div>
          <div className="contact-stack">
            <a href={CONTACT.phoneHref} className="contact-stack__item">
              <span className="feature__icon"><Icon name="phone" size={20} /></span>
              <span><small>Call the College</small>{CONTACT.phone}</span>
            </a>
            <Link to="/education-department" className="contact-stack__item">
              <span className="feature__icon"><Icon name="pin" size={20} /></span>
              <span><small>Visit</small>Counselling Unit, Education Studies</span>
            </Link>
            <Link to="/report-a-concern" className="contact-stack__item">
              <span className="feature__icon"><Icon name="chat" size={20} /></span>
              <span><small>Write to us</small>Report a concern</span>
            </Link>
          </div>
        </div>
      </Block>

      <Block eyebrow="How we can help" title="What counselling covers">
        <FeatureGrid items={COUNSELLING.areas} />
      </Block>

      <Block eyebrow="Students’ Affairs" title="Welfare and student life" text="For welfare matters beyond counselling, the Students’ Affairs office is here to help.">
        <PeopleGrid entries={[{ id: 'rebecca-esi-ampofo', role: 'Students’ Affairs' }]} />
      </Block>
    </PageLayout>
  );
}

const EMPTY_REPORT = { type: CONCERN_TYPES[0], details: '', where: '', name: '', email: '', phone: '' };

export function ReportConcern() {
  const [form, setForm] = useState(EMPTY_REPORT);
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      await api.contact({
        name: form.name.trim() || 'Name withheld',
        email: form.email,
        phone: form.phone,
        subject: `Concern: ${form.type}`,
        message: [form.where && `Where / when: ${form.where}`, form.details].filter(Boolean).join('\n\n'),
      });
      setStatus({ ok: true, text: 'Thank you. Your concern has been received and will be passed to the right office.' });
      setForm(EMPTY_REPORT);
    } catch (err) {
      setStatus({ ok: false, text: `${err.message} You can also call the College on ${CONTACT.phone}.` });
    } finally {
      setSending(false);
    }
  }

  return (
    <PageLayout title="Report a Concern" lead="Tell us about a problem — from a broken tap to something that made you feel unsafe.">
      <div className="report">
        <form className="panel report__form" onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="type">What is it about? *</label>
            <select id="type" value={form.type} onChange={update('type')}>
              {CONCERN_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="details">What happened? *</label>
            <textarea id="details" required value={form.details} onChange={update('details')} placeholder="Describe the concern in your own words." />
          </div>
          <div className="field">
            <label htmlFor="where">Where and when</label>
            <input id="where" value={form.where} onChange={update('where')} placeholder="For example: women’s block, Tuesday evening" />
          </div>
          <div className="grid grid--2 report__who">
            <div className="field">
              <label htmlFor="name">Your name <span className="optional">(optional)</span></label>
              <input id="name" value={form.name} onChange={update('name')} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="email">Email for a reply *</label>
              <input id="email" type="email" required value={form.email} onChange={update('email')} autoComplete="email" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="phone">Phone <span className="optional">(optional)</span></label>
            <input id="phone" type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" />
          </div>

          {status && <p className={`form-status form-status--${status.ok ? 'ok' : 'error'}`} role="status">{status.text}</p>}
          <button className="btn btn--primary" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send report'}</button>
        </form>

        <aside className="report__aside">
          <div className="urgent">
            <Icon name="alert" size={20} />
            <div>
              <strong>Is someone in danger right now?</strong>
              <p>Don’t wait for a reply. Call the College on <a href={CONTACT.phoneHref}>{CONTACT.phone}</a> or tell the nearest member of staff or security.</p>
            </div>
          </div>
          <h2 className="mini-head">What happens next</h2>
          <ol className="next-steps">
            <li>Your report goes to the College office, who pass it to the right person.</li>
            <li>Only the staff who need to know will see it.</li>
            <li>You will hear back at the email you gave, if a reply is needed.</li>
          </ol>
          <p className="report__privacy">Your name is optional. We ask for an email only so that we can reply.</p>
          <Link to="/counselling" className="report__link">Need to talk to someone instead? <strong>Guidance & counselling</strong> <Icon name="arrowRight" size={14} /></Link>
        </aside>
      </div>
    </PageLayout>
  );
}

/* Downloads & links ---------------------------------------------------------------- */

export function Downloads() {
  return (
    <PageLayout title="Downloads & Links" lead="Official documents and the online services students and applicants use most.">
      <Block eyebrow="Documents" title="Downloads">
        <ul className="downloads">
          {DOWNLOADS.map((d) => (
            <li key={d.href}>
              <a href={d.href} target="_blank" rel="noreferrer">
                <span className="downloads__type">PDF</span>
                <span className="downloads__text"><strong>{d.title}</strong><small>{d.text}</small></span>
                <Icon name="download" size={18} />
              </a>
            </li>
          ))}
        </ul>
      </Block>

      <Block eyebrow="Online services" title="Useful links">
        <LinkCards items={USEFUL_LINKS.map((l) => ({ label: l.title, href: l.href, icon: l.icon, text: l.text }))} />
      </Block>

      <Block eyebrow="Rules and guidance" title="More resources">
        <LinkCards
          items={[
            { label: 'College policies', href: '/policies', icon: 'shield', text: 'Admission, assessment, conduct, finance and more.' },
            { label: 'Student handbook', href: '/student_handbook', icon: 'book', text: 'Your guide to College life.' },
            { label: 'Noticeboard', href: '/notices', icon: 'bell', text: 'The latest notices from College offices.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}
