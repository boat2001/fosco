import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PageLayout, Block, LinkCards, Note } from '../components/PageLayout.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import { PeopleGrid } from '../components/People.jsx';
import { ADMISSIONS, CONTACT, DEPARTMENTS, admissionsOpen } from '../data/site.js';
import { PEOPLE, ACADEMIC_STAFF } from '../data/people.js';
import {
  ADMISSION_NOTES, ADMISSION_REQUIREMENTS, ADMISSION_STEPS, CALENDAR, CALENDAR_TYPES,
  DEPARTMENT_INFO, PROGRAMMES, PROGRAMME_GOALS, PROSPECTUS_URL, STS,
} from '../data/academics.js';
import NotFound from './NotFound.jsx';

const fmt = (iso, options) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', options);

/* Admission ------------------------------------------------------------------- */

export function Admission() {
  const [qualification, setQualification] = useState(ADMISSION_REQUIREMENTS[0].id);
  const current = ADMISSION_REQUIREMENTS.find((q) => q.id === qualification);
  const closed = !admissionsOpen();

  return (
    <PageLayout
      title="Admission"
      description={`Apply for the four-year Bachelor of Education degree, ${ADMISSIONS.academicYear}.`}
    >
      <div className={`admit-status${closed ? ' admit-status--closed' : ''}`}>
        <div>
          <span className="admit-status__pill">{closed ? 'Admissions closed' : 'Applications open'}</span>
          <h2>{ADMISSIONS.academicYear} admissions</h2>
          <p>
            {closed
              ? <>The {ADMISSIONS.academicYear} application window closed on <strong>{ADMISSIONS.deadline}</strong>. Contact the College for the next intake.</>
              : <>Applications close on <strong>{ADMISSIONS.deadline}</strong>. Apply online through the Colleges of Education portal.</>}
          </p>
        </div>
        <div className="admit-status__actions">
          <a className="btn btn--primary" href={ADMISSIONS.portal} target="_blank" rel="noreferrer">
            Application portal <Icon name="external" size={16} />
          </a>
          <a className="btn btn--outline" href={CONTACT.phoneHref}>Call admissions</a>
        </div>
      </div>

      <dl className="about-facts">
        <div><dt>Programme</dt><dd>B.Ed. degree</dd></div>
        <div><dt>Duration</dt><dd>4 years</dd></div>
        <div><dt>Voucher</dt><dd>{ADMISSIONS.fee}</dd></div>
        <div><dt>Closing date</dt><dd>{ADMISSIONS.deadline}</dd></div>
      </dl>

      <Block id="requirements" eyebrow="Entry requirements" title="Who can apply" text="Choose your qualification to see what you need.">
        <div className="segmented" role="tablist" aria-label="Qualification">
          {ADMISSION_REQUIREMENTS.map((q) => (
            <button key={q.id} type="button" role="tab" id={`tab-${q.id}`} aria-selected={q.id === qualification} aria-controls="requirement-panel" onClick={() => setQualification(q.id)}>
              {q.label}
            </button>
          ))}
        </div>
        <div className="requirement" role="tabpanel" id="requirement-panel" aria-labelledby={`tab-${current.id}`}>
          <h3>{current.title}</h3>
          <ul className="ticks">
            {current.points.map((p) => <li key={p}><Icon name="check" size={16} />{p}</li>)}
          </ul>
        </div>
        <p className="about-block__aside">Candidates who are yet to write the WASSCE or NABPTEX examinations can also apply.</p>
      </Block>

      <Block id="apply" eyebrow="How to apply" title="Five steps to your application">
        <ol className="steps">
          {ADMISSION_STEPS.map((step, i) => (
            <li key={step.title}>
              <span className="steps__n">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </Block>

      <Block eyebrow="Before you apply" title="Please note">
        <ul className="about-checklist">
          {ADMISSION_NOTES.map((n) => <li key={n}><Icon name="alert" size={16} />{n}</li>)}
        </ul>
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'Admission policy', href: '/admission-policy', icon: 'shield', text: 'How the College makes admission decisions.' },
            { label: 'Admission list', href: '/admission-list', icon: 'users', text: 'Published lists of admitted applicants.' },
            { label: 'College prospectus', href: PROSPECTUS_URL, icon: 'download', text: 'For applicants who have paid the admission fee.' },
            { label: 'Fees & tuition', href: '/fees-and-tuition', icon: 'wallet', text: 'What students pay, and how.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Departments ------------------------------------------------------------------ */

const departmentGroup = (href) => ACADEMIC_STAFF.find((g) => g.href === href);
const departmentName = (href) => DEPARTMENTS.find((d) => d.href === href)?.name || departmentGroup(href)?.department;

export function Departments() {
  return (
    <PageLayout
      title="Departments"
      description={`${ACADEMIC_STAFF.length} academic departments preparing teachers for Ghana’s basic schools.`}
    >
      <div className="dept-list">
        {ACADEMIC_STAFF.map((group, i) => {
          const info = DEPARTMENT_INFO[group.href];
          const head = PEOPLE[group.members[0].id];
          return (
            <Link key={group.href} to={group.href} className="dept-tile">
              <span className="dept-tile__media">
                <Img src={info.image} alt="" loading="lazy" />
                <span className="dept-tile__n">{String(i + 1).padStart(2, '0')}</span>
              </span>
              <span className="dept-tile__body">
                <strong>{group.department}</strong>
                <span className="dept-tile__courses">
                  {info.courses.map((c) => <span key={c}>{c}</span>)}
                </span>
                <span className="dept-tile__foot">
                  <span className="dept-tile__head">
                    <Img src={head.image} alt="" loading="lazy" />
                    <span><small>Head of Department</small>{head.name}</span>
                  </span>
                  <span className="dept-tile__count">{group.members.length} lecturers</span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </PageLayout>
  );
}

/** One academic department, built from its description, courses and staff. */
export function Department() {
  const { pathname } = useLocation();
  const group = departmentGroup(pathname);
  const info = DEPARTMENT_INFO[pathname];
  if (!group || !info) return <NotFound />;
  const name = departmentName(pathname);
  const others = ACADEMIC_STAFF.filter((g) => g.href !== pathname);

  return (
    <PageLayout
      title={name}
      description={DEPARTMENTS.find((d) => d.href === pathname)?.summary}
    >
      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">Academic department</span>
            <h2>About the department</h2>
            <p className="about-lead">{info.description}</p>
            <h3 className="mini-head">Courses</h3>
            <ul className="chips">
              {info.courses.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
          <div className="framed">
            <Img src={info.image} alt="" loading="lazy" />
          </div>
        </div>
      </Block>

      <Block eyebrow="Our people" title="Department staff" text="Select a member of staff to view their profile.">
        <PeopleGrid entries={group.members} />
      </Block>

      <Block eyebrow="Explore" title="Other departments">
        <ul className="pill-links">
          {others.map((g) => (
            <li key={g.href}><Link to={g.href}>{g.department}<Icon name="arrowRight" size={14} /></Link></li>
          ))}
        </ul>
      </Block>
    </PageLayout>
  );
}

/* Academic calendar --------------------------------------------------------------- */

function CalendarDate({ entry }) {
  const sameMonth = entry.end && entry.start.slice(0, 7) === entry.end.slice(0, 7);
  return (
    <span className="cal-date">
      <b>{fmt(entry.start, { day: 'numeric' })}{entry.end && sameMonth && `–${fmt(entry.end, { day: 'numeric' })}`}</b>
      <span>{fmt(entry.start, { month: 'short' })}</span>
    </span>
  );
}

export function AcademicCalendar() {
  const today = new Date().toISOString().slice(0, 10);
  // Open on the semester that is under way, or the last one if the calendar has passed.
  const live = CALENDAR.semesters.find((s) => s.entries.at(-1).start >= today) || CALENDAR.semesters.at(-1);
  const [semesterId, setSemesterId] = useState(live.id);
  const semester = CALENDAR.semesters.find((s) => s.id === semesterId);
  const past = CALENDAR.semesters.every((s) => s.entries.every((e) => (e.end || e.start) < today));

  return (
    <PageLayout title="Academic Calendar" description={`Key dates for the ${CALENDAR.year} academic year, semester by semester.`}>
      {past && (
        <Note title={`Showing the ${CALENDAR.year} calendar`}>
          This is the most recent calendar the College has published. Dates for the new academic year will appear
          here once released — check the <Link to="/notices">noticeboard</Link> for updates.
        </Note>
      )}

      <div className="cal-toolbar">
        <div className="segmented" role="tablist" aria-label="Semester">
          {CALENDAR.semesters.map((s) => (
            <button key={s.id} type="button" role="tab" aria-selected={s.id === semesterId} aria-controls="cal-panel" onClick={() => setSemesterId(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <a className="btn btn--outline" href={semester.pdf} target="_blank" rel="noreferrer">
          <Icon name="download" size={16} /> Download {semester.label.toLowerCase()} PDF
        </a>
      </div>

      <ul className="cal-legend" aria-label="Key">
        {[...new Set(semester.entries.map((e) => e.type))].map((t) => (
          <li key={t} data-type={t}><Icon name={CALENDAR_TYPES[t].icon} size={13} />{CALENDAR_TYPES[t].label}</li>
        ))}
      </ul>

      <ol className="cal-timeline" id="cal-panel" role="tabpanel" aria-label={`${semester.label}, ${CALENDAR.year}`}>
        {semester.entries.map((entry) => {
          const done = (entry.end || entry.start) < today;
          const type = CALENDAR_TYPES[entry.type];
          return (
            <li key={entry.start + entry.title} data-type={entry.type} data-done={done || undefined}>
              <CalendarDate entry={entry} />
              <div className="cal-entry">
                <span className="cal-entry__type"><Icon name={type.icon} size={13} />{type.label}</span>
                <h3>{entry.title}</h3>
                <p>
                  <time dateTime={entry.start}>{fmt(entry.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</time>
                  {entry.end && <> – <time dateTime={entry.end}>{fmt(entry.end, { weekday: 'long', day: 'numeric', month: 'long' })}</time></>}
                </p>
                {entry.levels && <span className="cal-entry__levels">{entry.levels}</span>}
              </div>
            </li>
          );
        })}
      </ol>

      <Block>
        <LinkCards
          items={[
            { label: 'Fees & tuition', href: '/fees-and-tuition', icon: 'wallet', text: 'Examination fees are due each semester.' },
            { label: 'Events', href: '/events', icon: 'calendar', text: 'Ceremonies and programmes on campus.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Programmes --------------------------------------------------------------------- */

const PROGRAMME_FACTS = [
  { label: 'Award', value: 'Bachelor of Education' },
  { label: 'Duration', value: '4 years' },
  { label: 'Affiliation', value: 'University of Cape Coast' },
  { label: 'Practice', value: 'Supported Teaching in Schools' },
];

export function Programmes() {
  return (
    <PageLayout title="Academic Programmes" description="Two four-year Bachelor of Education degrees, for the primary and junior high school classroom.">
      <div className="programmes">
        {PROGRAMMES.map((p) => (
          <Link key={p.slug} to={p.href} className="programme-card">
            <span className="programme-card__media"><Img src={p.image} alt="" loading="lazy" /></span>
            <span className="programme-card__body">
              <span className="eyebrow">{p.level}</span>
              <strong>{p.name}</strong>
              <span className="programme-card__award">{p.award}</span>
              <p>{p.summary}</p>
              <span className="programme-card__meta">
                {p.tracks.map((t) => <span key={t.title} className="chip">{t.subjects.length} {t.title.toLowerCase().replace(' teachers', '')} subjects</span>)}
              </span>
              <span className="programme-card__more">Explore the programme <Icon name="arrowRight" size={16} /></span>
            </span>
          </Link>
        ))}
      </div>

      <dl className="about-facts">
        {PROGRAMME_FACTS.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
      </dl>

      <Block eyebrow="Both programmes" title="What our graduates can do">
        <ol className="goals">
          {PROGRAMME_GOALS.map((g, i) => <li key={g}><span>{String(i + 1).padStart(2, '0')}</span><p>{g}</p></li>)}
        </ol>
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'Admission', href: '/admission-to-foso-college-of-education', icon: 'cap', text: 'Entry requirements and how to apply.' },
            { label: 'Departments', href: '/departments', icon: 'grid', text: 'Where the teaching happens.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

export function Programme() {
  const { pathname } = useLocation();
  const programme = PROGRAMMES.find((p) => p.href === pathname);
  if (!programme) return <NotFound />;
  const other = PROGRAMMES.find((p) => p !== programme);

  return (
    <PageLayout title={programme.name} description={programme.award}>
      <Block>
        <div className="about-intro about-intro--media-first">
          <div className="framed">
            <Img src={programme.image} alt="" loading="lazy" />
          </div>
          <div>
            <span className="eyebrow">{programme.level}</span>
            <h2>{programme.award}</h2>
            <p className="about-lead">{programme.intro}</p>
            <div className="hero-actions">
              <Link to="/admission-to-foso-college-of-education" className="btn btn--primary">How to apply <Icon name="arrowRight" size={16} /></Link>
            </div>
          </div>
        </div>
        <dl className="about-facts">
          {PROGRAMME_FACTS.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        </dl>
      </Block>

      <Block eyebrow="Why this programme" title="Rationale">
        <p className="about-prose">{programme.rationale}</p>
      </Block>

      <Block eyebrow="What you will teach" title="Subjects and specialisms">
        <div className="tracks">
          {programme.tracks.map((t) => (
            <article key={t.title} className="track">
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <ul className="chips">{t.subjects.map((s) => <li key={s}>{s}</li>)}</ul>
            </article>
          ))}
        </div>
      </Block>

      <Block eyebrow="Goals" title="By the end of the programme, you will">
        <ol className="goals">
          {PROGRAMME_GOALS.map((g, i) => <li key={g}><span>{String(i + 1).padStart(2, '0')}</span><p>{g}</p></li>)}
        </ol>
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: other.name, href: other.href, icon: 'cap', text: other.summary },
            { label: 'Admission', href: '/admission-to-foso-college-of-education', icon: 'file', text: 'Entry requirements and how to apply.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}

/* Supported Teaching in Schools ---------------------------------------------- */

export function SupportedTeaching() {
  return (
    <PageLayout
      title="Supported Teaching in Schools"
      description="How FOSCO student teachers learn to teach in partner basic schools across all four years of the B.Ed., with mentors and link lecturers."
    >
      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">STS</span>
            <h2>Learning to teach, in real classrooms</h2>
            <p className="about-lead">{STS.intro}</p>
            <a className="sts-portal" href="https://sts.fosco.edu.gh/" target="_blank" rel="noopener noreferrer">
              <span className="sts-roles__icon"><Icon name="monitor" size={22} /></span>
              <span>
                <strong>STS Management System</strong>
                <span>Sign in to your STS account</span>
              </span>
              <Icon name="external" size={18} />
            </a>
          </div>
          <div className="framed">
            <Img src={PROGRAMMES[0].image} alt="" loading="lazy" />
          </div>
        </div>
        <dl className="about-facts">
          {STS.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
        </dl>
      </Block>

      <Block eyebrow="Year by year" title="From observing to leading a class">
        <ol className="sts-years">
          {STS.years.map((y, i) => (
            <li className="sts-year" key={y.year}>
              <div className="sts-year__head">
                <span className="sts-year__num">{i + 1}</span>
                <div>
                  <span className="sts-year__label">{y.year} · {y.focus}</span>
                  <h3>{y.title}</h3>
                </div>
              </div>
              <p>{y.text}</p>
              <ul>
                {y.tasks.map((t) => <li key={t}><Icon name="check" size={15} />{t}</li>)}
              </ul>
            </li>
          ))}
        </ol>
      </Block>

      <Block eyebrow="Who is involved" title="A team around every student teacher">
        <ul className="sts-roles">
          {STS.roles.map((r) => (
            <li key={r.title}>
              <div className="sts-roles__head">
                <span className="sts-roles__icon"><Icon name={r.icon} size={20} /></span>
                <h3>{r.title}</h3>
              </div>
              <p>{r.text}</p>
            </li>
          ))}
        </ul>
      </Block>

      <Block eyebrow="Assessment" title="How STS is assessed">
        <ol className="goals goals--4">
          {STS.assessment.map((g, i) => <li key={g}><span>{String(i + 1).padStart(2, '0')}</span><p>{g}</p></li>)}
        </ol>
      </Block>

      <Note title="Become a partner school">
        Head teachers who would like to host FOSCO student teachers can contact the College at{' '}
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or {CONTACT.phone}.
      </Note>

      <Block>
        <LinkCards
          items={[
            { label: 'Academic Programmes', href: '/academic-programmes', icon: 'cap', text: 'The two B.Ed. degrees STS is part of.' },
            { label: 'Academic Calendar', href: '/academic-calendar', icon: 'calendar', text: 'When placements fall in the year.' },
          ]}
        />
      </Block>
    </PageLayout>
  );
}
