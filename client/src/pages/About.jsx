import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLayout as AboutLayout, Block, LinkCards } from '../components/PageLayout.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import { PeopleGrid } from '../components/People.jsx';
import { Stamp } from '../components/Stamp.jsx';
import { MOTTO_PILLARS, PRINCIPAL, SITE, TIMELINE } from '../data/site.js';
import {
  COUNCIL, MANAGEMENT, NON_TEACHING_MEMORIAL, NON_TEACHING_STAFF, OFFICERS, PAST_PRINCIPALS, PEOPLE, PRINCIPAL_ID,
  TEACHING_MEMORIAL, TEACHING_STAFF, countTeaching,
} from '../data/people.js';

const HISTORIC_PROGRAMMES = [
  '2-Year Post-Middle Certificate',
  '2-Year Post-‘B’ Certificate ‘A’',
  '4-Year Post-Middle Certificate ‘A’',
  '2-Year Post-Secondary Certificate ‘A’',
  '2-Year Post-‘A’ Specialist Programme in Agricultural Science',
  '3-Year Post-Secondary Specialist Programme in Mathematics, Science and Agricultural Science',
  '4-Year Untrained Teachers Diploma in Basic Education',
  '2-Year Modular Programme for Untrained Teachers',
  '2-Year Post-Modular Certificate ‘A’',
  '3-Year Post-Secondary Certificate ‘A’',
  '3-Year Diploma in Basic Education',
];

/* About Us ------------------------------------------------------------------ */

export function AboutUs() {
  return (
    <AboutLayout
      title="About Us"
      description="A centre of excellence for training quality basic school teachers since 1965."
    >
      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">Foso College of Education</span>
            <h2>A preferred home for teacher education in Ghana</h2>
            <p className="about-lead">
              Foso College of Education is a preferred institution among the colleges training teachers for
              Ghana’s basic schools. It was incorporated as a co-educational teacher training college by
              Ghana’s first President, Dr. Kwame Nkrumah, on 15 November 1965, under the headship of the late
              Mr. R. R. Essah — with 240 students and 9 teaching staff.
            </p>
            <p>
              Fosco, as the College is affectionately called, sits on a square kilometre of land at Assin Fosu,
              off the Cape Coast – Kumasi highway. It is fully residential, and blends academic work with
              character training through allied activities, role-modelling and mentorship.
            </p>
          </div>
          <div className="framed">
            <Img src="/media/2022/07/99A5045-1.jpg" alt="Foso College of Education campus" loading="lazy" width="810" height="721" />
          </div>
        </div>
        <dl className="about-facts">
          <div><dt>Founded</dt><dd>{SITE.established}</dd></div>
          <div><dt>First intake</dt><dd>240 students</dd></div>
          <div><dt>Affiliation</dt><dd>University of Cape Coast</dd></div>
          <div><dt>Departments</dt><dd>7</dd></div>
        </dl>
      </Block>

      <Block id="story" eyebrow="Our story" title="Sixty years of training teachers">
        <ol className="about-timeline">
          {TIMELINE.map((t) => (
            <li key={t.year}>
              <span className="about-timeline__year">{t.year}</span>
              <div>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Block>

      <Block
        id="programmes"
        eyebrow="Programmes over the years"
        title="Every major teacher education programme in Ghana"
        text="In its years of existence the College has run every major pre-tertiary and tertiary teacher education programme instituted by the Government of Ghana, including:"
      >
        <ul className="about-checklist">
          {HISTORIC_PROGRAMMES.map((p) => <li key={p}><Icon name="book" size={16} />{p}</li>)}
        </ul>
        <aside className="about-note">
          <strong>Today</strong>
          <p>
            Under the tutelage of the University of Cape Coast, the College ran Diploma in Basic Education
            programmes from 2005 and now runs the four-year Bachelor of Education degree.{' '}
            <Link to="/academic-programmes">See our programmes</Link>.
          </p>
        </aside>
      </Block>

      <Block id="motto" eyebrow="Our motto" title={SITE.motto} text="Three words that have shaped teacher training at Foso since 1965.">
        <div className="about-motto">
          {MOTTO_PILLARS.map((p) => (
            <div key={p.word} className="about-motto__item">
              <strong>{p.word}</strong>
              <p>{p.text}</p>
            </div>
          ))}
        </div>
      </Block>

      <Block eyebrow="Explore" title="More about the College">
        <LinkCards
          items={[
            { label: 'Mission & Vision', href: '/mission-vision', icon: 'shield', text: 'What we stand for and where we are going.' },
            { label: 'The Principal', href: '/principal', icon: 'user', text: `Profile of ${PRINCIPAL.name}.` },
            { label: 'Management', href: '/management', icon: 'users', text: 'The team leading the College.' },
            { label: 'Teaching staff', href: '/teaching-staff', icon: 'cap', text: 'Lecturers across our seven academic departments.' },
          ]}
        />
      </Block>
    </AboutLayout>
  );
}

/* Mission & Vision ------------------------------------------------------------ */

export function MissionVision() {
  return (
    <AboutLayout title="Mission & Vision" description="What we stand for, and the teachers we aim to produce.">
      <Block>
        <div className="about-statements">
          <article className="about-statement">
            <div className="card-head">
              <span className="about-statement__icon"><Icon name="shield" size={22} /></span>
              <h2>Mission</h2>
            </div>
            <p>The College was established as a Teacher Training Institution to train teachers for the Basic School in Ghana.</p>
          </article>
          <article className="about-statement about-statement--feature">
            <div className="card-head">
              <span className="about-statement__icon"><Icon name="eye" size={22} /></span>
              <h2>Vision</h2>
            </div>
            <p>To become a centre of excellence for training quality teachers whose orientation is holistic and consistent with the College’s motto.</p>
          </article>
          <article className="about-statement">
            <div className="card-head">
              <span className="about-statement__icon"><Icon name="cap" size={22} /></span>
              <h2>Motto</h2>
            </div>
            <p><strong>{SITE.motto}</strong> — the College’s vision for academic excellence.</p>
          </article>
        </div>
      </Block>

      <Block eyebrow="Value statement" title="How we train">
        <figure className="about-quote">
          <blockquote>
            The training of student teachers shall be professionally done to equip student teachers with the
            requisite knowledge, professional competence and noble character necessary to become functional
            basic school teachers.
          </blockquote>
        </figure>
      </Block>

      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">Who we are</span>
            <h2>Welcoming, diverse and passionate about teaching</h2>
            <p>
              We are a fully residential teacher training college made up of students, scholars and staff, and
              the foundation of our values rests on our rich history.
            </p>
            <p>
              The College started as Foso Training College, one of the Ghana Education Trust (GET) complexes, in
              November 1965 — set up to train teachers who would contribute to the rapid human resource
              development of the country. It has since run every teacher training programme instituted by the
              Government of Ghana through the Ghana Education Service, and today runs the Bachelor of Education.
            </p>
            <Link to="/admission-to-foso-college-of-education" className="btn btn--primary" style={{ marginTop: '1.5rem' }}>
              Join us <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <div className="framed">
            <Img src="/media/2022/08/99A5113-scaled-e1659380121644.jpg" alt="Students at Foso College of Education" loading="lazy" width="1708" height="1766" />
          </div>
        </div>
      </Block>
    </AboutLayout>
  );
}

/* Principal Officers --------------------------------------------------------- */

export function Principal() {
  const principal = PEOPLE[PRINCIPAL_ID];
  const chair = PEOPLE['council-chair'];
  return (
    <AboutLayout
      title="Principal Officers"
      description="The Principal and the Chairperson of the Governing Council of Foso College of Education."
    >
      <Block>
        <ul className="officer-jump" aria-label="On this page">
          <li><a href="#principal"><Icon name="user" size={16} />The Principal</a></li>
          <li><a href="#council-chair"><Icon name="shield" size={16} />Council Chairperson</a></li>
        </ul>
      </Block>

      <Block id="principal">
        <div className="about-intro about-intro--media-first">
          <div className="framed">
            {PRINCIPAL.image ? (
              <Img src={PRINCIPAL.image} alt={principal.name} loading="lazy" width="1000" height="865" />
            ) : (
              <div className="welcome__placeholder">
                <img src="/media/2021/12/fosco-crest.png" alt="" loading="lazy" />
                <span>Photograph to follow</span>
              </div>
            )}
            <Stamp label="The Principal" className="stamp--corner" />
          </div>
          <div>
            <span className="eyebrow">Principal’s profile</span>
            <h2 id="principal-title">{principal.name}</h2>
            <p className="about-role">Principal, Foso College of Education</p>
            <figure className="about-quote about-quote--inline">
              <blockquote>{PRINCIPAL.quote}</blockquote>
            </figure>
            <p>{PRINCIPAL.detail}</p>
          </div>
        </div>
      </Block>

      {(principal.bio || principal.qualifications) && (
        <Block eyebrow="Background" title="Academic and professional career">
          <div className="about-columns">
            <div className="rich-text">
              {principal.bio?.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            </div>
            {principal.qualifications && (
              <div className="about-card">
                <h3>Qualifications</h3>
                <ul className="about-quals">
                  {principal.qualifications.map((q) => <li key={q}><Icon name="cap" size={18} />{q}</li>)}
                </ul>
              </div>
            )}
          </div>
        </Block>
      )}

      <Block id="council-chair">
        <div className="about-intro about-intro--media-first">
          <div className="framed">
            {chair.image ? (
              <Img src={chair.image} alt={chair.name} loading="lazy" width="1000" height="865" />
            ) : (
              <div className="welcome__placeholder">
                <img src="/media/2021/12/fosco-crest.png" alt="" loading="lazy" />
                <span>Photograph to follow</span>
              </div>
            )}
            <Stamp label="Council Chair" className="stamp--corner" />
          </div>
          <div>
            <span className="eyebrow">Council Chairperson’s profile</span>
            <h2 id="council-chair-title">{chair.name}</h2>
            <p className="about-role">Chairperson, Governing Council of Foso College of Education</p>
            <div className="rich-text">
              {chair.bio.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
            </div>
            <Link to="/governing-council" className="btn btn--outline" style={{ marginTop: '1.5rem' }}>
              Meet the Governing Council <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        </div>
      </Block>

      <Block eyebrow="Our heritage" title="Past Principals" text="Those who have led the College since it opened in 1965.">
        <ol className="principals">
          {PAST_PRINCIPALS.map((p, i) => (
            <li key={p.name}>
              <span className="principals__n">{String(i + 1).padStart(2, '0')}</span>
              <strong>{p.name}</strong>
              <span>{p.years}</span>
            </li>
          ))}
          <li className="principals__current">
            <span className="principals__n">{String(PAST_PRINCIPALS.length + 1).padStart(2, '0')}</span>
            <strong>{principal.name}</strong>
            <span>2026 – present</span>
          </li>
        </ol>
      </Block>
    </AboutLayout>
  );
}

/* Key Officers & Head of Units ----------------------------------------------- */

export function Management() {
  return (
    <AboutLayout
      title="Key Officers"
      description="The key officers who lead Foso College of Education."
    >
      <Block id="key-officers" eyebrow="College leadership" title="Key Officers" text="Select an officer to view their profile.">
        <PeopleGrid entries={MANAGEMENT} />
      </Block>
      <Block>
        <LinkCards
          items={[
            { label: 'Principal Officers', href: '/principal', icon: 'user', text: 'The Principal and the Council Chairperson.' },
            { label: 'Governing Council', href: '/governing-council', icon: 'shield', text: 'The body that oversees the College’s governance.' },
            { label: 'Head of Units', href: '/officers', icon: 'shield', text: 'Finance, audit, procurement, HR, maintenance and more.' },
          ]}
        />
      </Block>
    </AboutLayout>
  );
}

export function GoverningCouncil() {
  return (
    <AboutLayout
      title="Governing Council"
      description="The Governing Council of Foso College of Education, which sets the College’s policies and oversees its governance and finances."
    >
      <Block
        eyebrow="Governance"
        title="Members of Council"
        text="Under the Colleges of Education Act, 2012 (Act 847), the Council sets the College’s policies, approves its budget and oversees its governance. Select a member to view their profile."
      >
        <PeopleGrid entries={COUNCIL} />
      </Block>
      <Block>
        <LinkCards
          items={[
            { label: 'Principal Officers', href: '/principal', icon: 'user', text: 'The Principal and the Council Chairperson.' },
            { label: 'Key Officers', href: '/management', icon: 'users', text: 'The College leadership team.' },
          ]}
        />
      </Block>
    </AboutLayout>
  );
}

export function Officers() {
  return (
    <AboutLayout
      title="Head of Units"
      description="The officers who head the administrative units of Foso College of Education."
    >
      <Block eyebrow="Administration" title="Head of Units" text="Select a head of unit to view their profile.">
        <PeopleGrid entries={OFFICERS} />
      </Block>
      <Block>
        <LinkCards
          items={[
            { label: 'Key Officers', href: '/management', icon: 'users', text: 'The College leadership team.' },
            { label: 'Non-teaching staff', href: '/non-teaching-staff', icon: 'building', text: 'Support departments, from finance to the kitchen.' },
          ]}
        />
      </Block>
    </AboutLayout>
  );
}

/* Staff ---------------------------------------------------------------------- */

const anchor = (text) => text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');

/** Filters each group's members by name or role; groups left empty are hidden. */
function useStaffFilter(groups) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        members: g.members.filter((m) =>
          [PEOPLE[m.id]?.name ?? m.name, m.role, g.department].some((field) => field.toLowerCase().includes(q))),
      }))
      .filter((g) => g.members.length);
  }, [groups, query]);
  return { query, setQuery, filtered };
}

function StaffSearch({ query, setQuery, label, results }) {
  return (
    <div className="staff-search">
      <label htmlFor="staff-search" className="sr-only">{label}</label>
      <Icon name="search" size={18} />
      <input id="staff-search" type="search" placeholder={label} value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      {query && <span className="staff-search__count" aria-live="polite">{results} {results === 1 ? 'result' : 'results'}</span>}
    </div>
  );
}

/** Remembered staff at the foot of a staff page: those who have passed on, then retirees. */
function Commemoration({ memorial }) {
  return (
    <>
      {memorial.inMemoriam.length > 0 && (
        <Block id="in-memoriam" title="In Memoriam" className="staff-memorial">
          <PeopleGrid entries={memorial.inMemoriam} variant="memoriam" />
        </Block>
      )}
      {memorial.retired.length > 0 && (
        <Block id="retired" title="Retired Staff" className="staff-memorial">
          <PeopleGrid entries={memorial.retired} />
        </Block>
      )}
    </>
  );
}

export function TeachingStaff() {
  const { query, setQuery, filtered } = useStaffFilter(TEACHING_STAFF);
  const results = filtered.reduce((n, g) => n + g.members.length, 0);

  return (
    <AboutLayout
      title="Teaching Staff"
      description={`${countTeaching()} lecturers across ${TEACHING_STAFF.length} academic departments.`}
    >
      <div className="staff-toolbar">
        <StaffSearch query={query} setQuery={setQuery} label="Search lecturers or departments" results={results} />
      </div>

      {filtered.map((g) => (
        <Block key={g.department} id={anchor(g.department)} title={g.department}>
          <PeopleGrid entries={g.members} />
          <Link to={g.href} className="staff-group__link">About the {g.department} <Icon name="arrowRight" size={14} /></Link>
        </Block>
      ))}
      {!filtered.length && <p className="empty-state">No lecturers match “{query}”.</p>}
      {!query && <Commemoration memorial={TEACHING_MEMORIAL} />}
    </AboutLayout>
  );
}

export function NonTeachingStaff() {
  const { query, setQuery, filtered } = useStaffFilter(NON_TEACHING_STAFF);
  const results = filtered.reduce((n, g) => n + g.members.length, 0);

  return (
    <AboutLayout
      title="Non-Teaching Staff"
      description={`The ${NON_TEACHING_STAFF.length} support departments that keep the College running, from finance to the kitchen.`}
    >
      <div className="staff-toolbar">
        <StaffSearch query={query} setQuery={setQuery} label="Search staff or departments" results={results} />
      </div>
      {filtered.map((g) => (
        <Block key={g.department} id={anchor(g.department)} title={g.department}>
          {g.members.length ? (
            <PeopleGrid entries={g.members} />
          ) : (
            <p className="staff-pending"><Icon name="users" size={18} />Staff profiles for this unit will be added soon.</p>
          )}
        </Block>
      ))}
      {!filtered.length && <p className="empty-state">No staff match “{query}”.</p>}
      {!query && <Commemoration memorial={NON_TEACHING_MEMORIAL} />}
    </AboutLayout>
  );
}

/* Accreditation --------------------------------------------------------------- */

const ACCREDITATION = [
  { year: '2005', title: 'Diploma programmes under UCC', text: 'The College begins running Diploma in Basic Education programmes under the tutelage of the University of Cape Coast.' },
  { year: '2007', title: 'First accreditation', text: 'The National Accreditation Board first accredits the College to run the Diploma in Basic Education.' },
  { year: '2010', title: 'Accreditation renewed', text: 'The College’s accreditation is renewed for the first time.' },
  { year: '2013', title: 'Accreditation renewed', text: 'A second renewal of the College’s accreditation.' },
  { year: '2018', title: 'Accreditation renewed', text: 'A third renewal, as the College prepares for the four-year Bachelor of Education degree.' },
  { year: 'Today', title: 'Four-year Bachelor of Education', text: 'The College is mandated to run the four-year Bachelor of Education degree programmes, affiliated to the University of Cape Coast.' },
];

export function Accreditation() {
  return (
    <AboutLayout
      title="Accreditation"
      description="Accredited to train teachers for Ghana’s basic schools, and affiliated to the University of Cape Coast."
    >
      <Block>
        <div className="about-intro">
          <div>
            <span className="eyebrow">Recognition</span>
            <h2>An accredited college of education</h2>
            <p className="about-lead">
              In 2007 the College was first accredited by the National Accreditation Board to run the Diploma in
              Basic Education. That accreditation has since been renewed three times — in 2010, 2013 and 2018.
            </p>
            <p>The College is mandated to run the four-year Bachelor of Education degree programmes.</p>
          </div>
          <div className="framed">
            <Img src="/media/2021/12/acre.jpg" alt="" loading="lazy" width="810" height="720" />
          </div>
        </div>
      </Block>

      <Block eyebrow="Milestones" title="Accreditation history">
        <ol className="about-timeline">
          {ACCREDITATION.map((t) => (
            <li key={t.year}>
              <span className="about-timeline__year">{t.year}</span>
              <div>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <aside className="about-note">
          <strong>Verifying our accreditation</strong>
          <p>
            For confirmation of the College’s current accreditation status — for employment, further study or
            records — please <Link to="/contact-us">contact the College</Link>.
          </p>
        </aside>
      </Block>

      <Block>
        <LinkCards
          items={[
            { label: 'Academic programmes', href: '/academic-programmes', icon: 'book', text: 'The Bachelor of Education programmes we run.' },
            { label: 'Mission & Vision', href: '/mission-vision', icon: 'shield', text: 'Our mission, vision and values.' },
          ]}
        />
      </Block>
    </AboutLayout>
  );
}
