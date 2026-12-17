import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import NotFound from './NotFound.jsx';
import { api } from '../api.js';
import { PageLayout, Block, LinkCards, Note, Intro, Steps, CtaBand } from '../components/PageLayout.jsx';
import { Icon } from '../components/Icons.jsx';
import { PeopleGrid } from '../components/People.jsx';
import { COUNSELLOR, PEOPLE } from '../data/people.js';
import { CONTACT, SITE } from '../data/site.js';
import {
  CLUBS, CLUBS_IMAGE, CLUBS_STEPS, CONCERN_PLACES, CONCERN_TYPES, CONCERN_WORD_LIMIT, COUNSELLING, FEES, HALLS, SRC,
} from '../data/students.js';

const fmt = (iso, options) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', options);

/** Icon cards. `numbered` adds a running 01, 02… to each. */
export function FeatureGrid({ items, numbered = false }) {
  return (
    <div className={`features${numbered ? ' features--numbered' : ''}`}>
      {items.map((f, i) => (
        <article key={f.title} className="feature">
          {numbered && <span className="feature__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>}
          <div className="card-head">
            <span className="feature__icon"><Icon name={f.icon} size={20} /></span>
            <h3>{f.title}</h3>
          </div>
          <p>{f.text}</p>
        </article>
      ))}
    </div>
  );
}

/** Questions that open in place. */
export function Faq({ items }) {
  return (
    <div className="faq">
      {items.map((f) => (
        <details key={f.q}>
          <summary>{f.q}<Icon name="plus" size={18} /></summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/* Halls ------------------------------------------------------------------------ */

const hallSlug = (hall) => hall.name.toLowerCase().replace(/\s+/g, '-');
const hallStyle = (hall) => ({ '--hall': hall.primary, '--hall-secondary': hall.secondary });

function HallCards({ halls, compact = false }) {
  return (
    <ul className={`hall-cards${compact ? ' hall-cards--compact' : ''}`}>
      {halls.map((hall) => (
        <li key={hall.name} style={hallStyle(hall)}>
          <Link className="hall-card" to={`/halls/${hallSlug(hall)}`}>
            <span className="hall-card__band" aria-hidden="true">
              <span className="hall-card__crest">{hall.name[0]}</span>
            </span>
            <span className="hall-card__body">
              <strong>{hall.name} Hall</strong>
              <span className="hall-card__colours">
                <span className="swatches" aria-hidden="true"><i /><i /></span>{hall.colours}
              </span>
              <span className="hall-card__more">Visit the hall <Icon name="arrowRight" size={14} /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function HallProfiles({ entries, role, hall }) {
  if (entries.length) {
    return <PeopleGrid entries={entries.map(entry => ({ ...entry, unit: hall.name + ' Hall' }))} />;
  }
  return (
    <ul className="people-grid">
      <li>
        <article className="person-card">
          <span className="person-card__media">
            <span className="person-card__photo person-portrait--empty" aria-hidden="true"><Icon name="user" size={40} /></span>
          </span>
          <span className="person-card__body">
            <strong className="person-card__name">{role}</strong>
            <span className="person-card__role">Profile awaiting publication</span>
          </span>
        </article>
      </li>
    </ul>
  );
}

export function HallDetail() {
  const { hallSlug: slug } = useParams();
  const hall = HALLS.halls.find((item) => hallSlug(item) === slug);
  if (!hall) return <NotFound />;
  const staff = hall.staff || (hall.lecturer ? [{ ...hall.lecturer, role: 'Hall Tutor' }] : []);
  const executives = hall.executives || (hall.president ? [{ ...hall.president, role: 'Hall President' }] : []);
  const others = HALLS.halls.filter((h) => h !== hall);
  return (
    <PageLayout title={`${hall.name} Hall`} description={hall.info} crumbs={[{ label: 'Students' }, { label: 'Halls', href: '/halls' }, { label: `${hall.name} Hall` }]}>
      <section className="hall-hero" style={hallStyle(hall)} aria-labelledby="hall-title">
        <span className="hall-hero__crest" aria-hidden="true">{hall.name[0]}</span>
        <div className="hall-hero__copy">
          <span className="hall-hero__eyebrow">One of four halls of residence</span>
          <h2 id="hall-title">Welcome to {hall.name} Hall</h2>
          <p>{hall.info}</p>
          <p className="hall-hero__colours"><span className="swatches" aria-hidden="true"><i /><i /></span><strong>Hall colours:</strong> {hall.colours}</p>
        </div>
      </section>

      <Block id="hall-staff" eyebrow="Student welfare" title="Hall staff">
        <HallProfiles entries={staff} role="Hall staff" hall={hall} />
      </Block>
      <Block id="hall-executives" eyebrow="Student leadership" title="Hall student executives">
        <HallProfiles entries={executives} role="Hall President" hall={hall} />
      </Block>
      <Block eyebrow="Living on campus" title="Facilities and support"><FeatureGrid items={HALLS.facilities} /></Block>
      <Block eyebrow="The other halls" title="Meet the rest of the family"><HallCards halls={others} compact /></Block>
      <Block><LinkCards items={[
        { label: 'All halls', href: '/halls', icon: 'building', text: 'Explore the four residential communities.' },
        { label: 'Guidance & counselling', href: '/counselling', icon: 'heart', text: 'Support for your studies and wellbeing.' },
      ]} /></Block>
    </PageLayout>
  );
}

export function Halls() {
  return (
    <PageLayout title="Halls of Residence" description="A fully residential campus, where every student lives in one of the College’s four halls.">
      <Intro
        id="halls-intro"
        eyebrow="Living on campus"
        title="Your home for four years"
        lead="Foso College of Education is fully residential. The College has two blocks of residential facilities — one for men and one for women — divided into four halls."
        image={HALLS.image}
        imageAlt="FOSCO students on the College lawn"
        stats={[
          { value: '4', label: 'Halls of residence' },
          { value: '2', label: 'Residential blocks, for men and for women' },
          { value: SITE.established, label: 'Students living on campus since' },
        ]}
      >
        <p>
          Much of your time as a student is spent on campus, so hall life is at the heart of the FOSCO
          experience: studying together, worshipping together, and building friendships that last a career.
        </p>
      </Intro>

      <Block eyebrow="The four halls" title="Obiri Yeboah, Aboabo, Quayson and Essah" text="Each hall has its own colours and a shared place in campus life. Choose one to meet its staff and student executives.">
        <HallCards halls={HALLS.halls} />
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
    <PageLayout title="Students’ Representative Council" description="The elected voice of FOSCO students.">
      <Intro
        id="src-intro"
        eyebrow="Students’ Representative Council"
        title="By students, for students"
        lead="The SRC represents every student at Foso College of Education. Its executives are elected by students to speak for them, look after their welfare and bring campus life to life."
        image={SRC.image}
        imageAlt="FOSCO students in College colours"
        badge={<><strong>{SRC.offices.length}</strong> elected offices</>}
        actions={<>
          <Link className="btn btn--primary" to="/report-a-concern"><Icon name="chat" size={16} /> Raise an issue</Link>
          <Link className="btn btn--outline" to="/notices">SRC notices</Link>
        </>}
      >
        <p>The SRC works with College management through the Students’ Affairs office.</p>
      </Intro>

      <Block eyebrow="What the SRC does" title="Four jobs, one council">
        <FeatureGrid items={SRC.roles} numbered />
      </Block>

      <Block id="src-executives" eyebrow="Student leadership" title="Meet the SRC executives"
        text={SRC.executives.length ? undefined : 'Names and photographs appear here once the College publishes the current executive.'}>
        {SRC.executives.length ? <PeopleGrid entries={SRC.executives} /> : (
          <ul className="seats">
            {SRC.offices.map((role, i) => (
              <li className={`seat${i === 0 ? ' seat--lead' : ''}`} key={role}>
                <span className="seat__avatar" aria-hidden="true"><Icon name="user" size={i === 0 ? 34 : 24} /></span>
                <strong>{role}</strong>
                <span>To be announced</span>
              </li>
            ))}
          </ul>
        )}
      </Block>

      <Block eyebrow="Get involved" title="How your voice is heard">
        <Steps items={SRC.steps} />
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'Clubs & societies', href: '/clubs-and-societies', icon: 'users', text: 'Find your people on campus.' },
            { label: 'Halls of residence', href: '/halls', icon: 'building', text: 'Hall staff and student executives.' },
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
    <PageLayout title="Fees & Tuition" description="Everything a FOSCO student pays, when it is due, and how to pay it.">
      <Block eyebrow="What you pay" title="Four kinds of payment" text={`Amounts are set each academic year in the College’s official fee schedule. The ${FEES.year} schedule is the latest published.`}>
        <div className="fees">
          {FEES.items.map((item, i) => (
            <article key={item.title} className="fee">
              <span className="fee__step">{String(i + 1).padStart(2, '0')}</span>
              <div className="card-head">
                <span className="feature__icon"><Icon name={item.icon} size={20} /></span>
                <h3>{item.title}</h3>
              </div>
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
            { label: 'Finance & Audit staff', href: '/non-academic-staff', icon: 'wallet', text: 'The College’s Finance Office.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Clubs & societies -------------------------------------------------------------- */

export function Clubs() {
  const groups = CLUBS.reduce((n, c) => n + c.examples.length, 0);
  return (
    <PageLayout title="Clubs & Societies" description="Faith, debate, music, sport and service — there is a place for everyone at FOSCO.">
      <Intro
        id="clubs-intro"
        eyebrow="Beyond the classroom"
        title="Find your people"
        lead="Faith, debate, music, sport and service — there is a place for everyone at FOSCO."
        image={CLUBS_IMAGE}
        imageAlt="FOSCO students building models together in class"
        stats={[
          { value: CLUBS.length, label: 'Kinds of club and society' },
          { value: `${groups}+`, label: 'Groups to explore' },
        ]}
      >
        <p>Clubs are where trainee teachers practise leading, organising and performing — the same skills a classroom asks of you.</p>
      </Intro>

      <Block eyebrow="Clubs & societies" title="Something for every interest">
        <div className="clubs">
          {CLUBS.map((c, i) => (
            <article key={c.title} className="club" data-tone={i % 3}>
              <div className="card-head">
                <span className="club__icon"><Icon name={c.icon} size={22} /></span>
                <h3>{c.title}</h3>
              </div>
              <p>{c.text}</p>
              <ul className="chips chips--soft">{c.examples.map((e) => <li key={e}>{e}</li>)}</ul>
            </article>
          ))}
        </div>
      </Block>

      <Block eyebrow="Getting started" title="Joining or starting a club">
        <Steps items={CLUBS_STEPS} />
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'SRC', href: '/src', icon: 'flag', text: 'Your elected student representatives.' },
            { label: 'Noticeboard', href: '/notices', icon: 'bell', text: 'Club fairs, trials and meetings.' },
            { label: 'Gallery', href: '/gallery', icon: 'camera', text: 'Campus life in pictures.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Support: counselling and concerns ------------------------------------------------- */

export function Counselling() {
  const counsellor = PEOPLE[COUNSELLOR.id];
  return (
    <PageLayout title="Guidance & Counselling" description="Confidential support for your studies, your wellbeing and your future.">
      <Intro
        id="counselling-intro"
        eyebrow="You are not alone"
        title="Someone to talk to"
        lead="The Counselling Unit, based in the Department of Education Studies, provides support services to both students and staff."
        image={COUNSELLING.image}
        imageAlt="A student talking with staff at a table"
        actions={<>
          <a className="btn btn--primary" href={CONTACT.phoneHref}><Icon name="phone" size={16} /> Call the College</a>
          <Link className="btn btn--outline" to="/report-a-concern">Write to us instead</Link>
        </>}
      >
        <p>
          Whether you are struggling with a course, finding it hard to settle in, or carrying something heavier,
          talking to someone early makes a difference.
        </p>
        <ul className="assurances">
          <li><Icon name="lock" size={16} />Confidential</li>
          <li><Icon name="users" size={16} />For students and staff</li>
          <li><Icon name="pin" size={16} />Education Studies</li>
        </ul>
      </Intro>

      <Block id="college-counsellor" eyebrow="Meet your counsellor" title={counsellor?.name || 'College Counsellor'}>
        <div className="counsellor">
          <PeopleGrid entries={[COUNSELLOR]} />
          <div className="counsellor__about">
            <blockquote>{COUNSELLING.focus}</blockquote>
            <ul className="contact-stack">
              <li><a href={CONTACT.phoneHref} className="contact-stack__item">
                <span className="feature__icon"><Icon name="phone" size={20} /></span>
                <span><small>Call the College</small>{CONTACT.phone}</span>
              </a></li>
              <li><div className="contact-stack__item">
                <span className="feature__icon"><Icon name="pin" size={20} /></span>
                <span><small>Visit</small>Counselling Unit, Education Studies</span>
              </div></li>
              <li><Link to="/report-a-concern" className="contact-stack__item">
                <span className="feature__icon"><Icon name="chat" size={20} /></span>
                <span><small>Write to us</small>Report a concern</span>
              </Link></li>
            </ul>
          </div>
        </div>
      </Block>

      <Block eyebrow="How we can help" title="What counselling covers">
        <FeatureGrid items={COUNSELLING.areas} numbered />
      </Block>

      <Block eyebrow="How it works" title="Three steps, at your pace">
        <Steps items={COUNSELLING.steps} />
      </Block>

      <Block className="faq-block">
        <div className="faq-split">
          <div>
            <span className="eyebrow">Questions</span>
            <h2>Good to know</h2>
            <p>Anything else on your mind? Call the College and ask for the Counselling Unit.</p>
          </div>
          <Faq items={COUNSELLING.faqs} />
        </div>
      </Block>

      <Block>
        <CtaBand icon="alert" eyebrow="Urgent help" title="Is someone in danger right now?"
          text="Don’t wait for a reply. Call the College or tell the nearest member of staff or security.">
          <a className="btn btn--light" href={CONTACT.phoneHref}><Icon name="phone" size={16} /> {CONTACT.phone}</a>
          <Link className="btn btn--glass" to="/report-a-concern">Report a concern</Link>
        </CtaBand>
      </Block>
    </PageLayout>
  );
}

const EMPTY_REPORT = { type: CONCERN_TYPES[0], details: '', place: '', date: '', time: '', name: '', email: '', phone: '' };
const countWords = (value) => value.trim() ? value.trim().split(/\s+/).length : 0;

export function ReportConcern() {
  const [form, setForm] = useState(EMPTY_REPORT);
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const updateDetails = (e) => {
    const value = e.target.value;
    if (countWords(value) <= CONCERN_WORD_LIMIT) setForm((f) => ({ ...f, details: value }));
  };

  async function onSubmit(e) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const response = await api.concern(form);
      setStatus({ ok: true, text: response.message });
      setForm(EMPTY_REPORT);
    } catch (err) {
      setStatus({ ok: false, text: `${err.message} You can also call the College on ${CONTACT.phone}.` });
    } finally {
      setSending(false);
    }
  }

  return (
    <PageLayout title="Report a Concern" description="Tell us about a problem — from a broken tap to something that made you feel unsafe.">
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
            <textarea id="details" required value={form.details} onChange={updateDetails} placeholder="Describe the concern in your own words." aria-describedby="details-limit" />
            <small id="details-limit" className="word-count">{countWords(form.details)} / {CONCERN_WORD_LIMIT} words</small>
          </div>
          <div className="grid grid--3 report__incident">
            <div className="field">
              <label htmlFor="place">Where? *</label>
              <select id="place" required value={form.place} onChange={update('place')}>
                <option value="">Select a place</option>
                {CONCERN_PLACES.map((place) => <option key={place}>{place}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="date">Date *</label>
              <input id="date" type="date" required value={form.date} onChange={update('date')} />
            </div>
            <div className="field">
              <label htmlFor="time">Time *</label>
              <input id="time" type="time" required value={form.time} onChange={update('time')} />
            </div>
          </div>
          <div className="grid grid--2 report__who">
            <div className="field">
              <label htmlFor="name">Your name <span className="optional">(optional)</span></label>
              <input id="name" value={form.name} onChange={update('name')} autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="email">Email for a reply <span className="optional">(optional)</span></label>
              <input id="email" type="email" value={form.email} onChange={update('email')} autoComplete="email" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="phone">Phone *</label>
            <input id="phone" type="tel" required value={form.phone} onChange={update('phone')} autoComplete="tel" />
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
            <li>You will hear back by phone or email, if a reply is needed.</li>
          </ol>
          <p className="report__privacy">Your name and email are optional. A phone number is required so the counsellor can follow up safely.</p>
          <Link to="/counselling" className="report__link">Need to talk to someone instead? <strong>Guidance & counselling</strong> <Icon name="arrowRight" size={14} /></Link>
        </aside>
      </div>
    </PageLayout>
  );
}
