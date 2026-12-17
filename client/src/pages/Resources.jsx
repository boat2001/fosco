import { Link } from 'react-router-dom';
import { PageLayout, Block, LinkCards, Intro, CtaBand } from '../components/PageLayout.jsx';
import { Icon } from '../components/Icons.jsx';
import { CONTACT, SITE } from '../data/site.js';
import { DOWNLOADS, HANDBOOK_TOPICS, POLICIES, USEFUL_LINKS } from '../data/students.js';

const isExternal = (href = '') => /^https?:/.test(href);

/** A link that opens other sites in a new tab. */
function Go({ href, className, children }) {
  return isExternal(href)
    ? <a href={href} className={className} target="_blank" rel="noreferrer">{children}</a>
    : <Link to={href} className={className}>{children}</Link>;
}

function PolicyGrid() {
  return (
    <ul className="doc-grid">
      {POLICIES.map((p) => (
        <li key={p.title}>
          <Go href={p.href} className="doc-card">
            <span className="doc-card__head">
              <span className="doc-card__icon"><Icon name={p.icon} size={22} /></span>
              <strong>{p.title}</strong>
            </span>
            <small className="doc-card__text">{p.text}</small>
            <span className="doc-card__more">
              Read the policy <Icon name={isExternal(p.href) ? 'external' : 'arrowRight'} size={14} />
            </span>
          </Go>
        </li>
      ))}
    </ul>
  );
}

/* Downloads & links ---------------------------------------------------------------- */

export function Downloads() {
  return (
    <PageLayout title="Downloads & Links" description="Official documents and the online services students and applicants use most.">
      <Block eyebrow="Documents" title="Downloads" text="The documents students ask for most. Files open in a new tab.">
        <ul className="files">
          {DOWNLOADS.map((d) => (
            <li key={d.title}>
              <Go href={d.href} className="file">
                <span className={`file__type file__type--${d.type.toLowerCase()}`}>{d.type}</span>
                <span className="file__text"><strong>{d.title}</strong><small>{d.text}</small></span>
                <Icon name={d.type === 'PDF' ? 'download' : 'arrowRight'} size={18} />
              </Go>
            </li>
          ))}
        </ul>
      </Block>

      <Block eyebrow="Online services" title="Useful links">
        <ul className="services">
          {USEFUL_LINKS.map((l) => (
            <li key={l.title}>
              <Go href={l.href} className="service">
                <span className="service__head">
                  <span className="service__icon"><Icon name={l.icon} size={24} /></span>
                  <strong>{l.title}</strong>
                </span>
                <small>{l.text}</small>
                <span className="service__go">Open <Icon name={isExternal(l.href) ? 'external' : 'arrowRight'} size={14} /></span>
              </Go>
            </li>
          ))}
        </ul>
      </Block>

      <Block eyebrow="Rules and guidance" title="College policies">
        <PolicyGrid />
      </Block>
    </PageLayout>
  );
}

/* Policies ----------------------------------------------------------------------------- */

export function Policies() {
  return (
    <PageLayout title="Policies" description="The regulations that govern admission, assessment, conduct, finance and life at Foso College of Education.">
      <Block eyebrow="FOSCO regulations" title="College policies"
        text="The rules every student and member of staff works within. Each policy opens on its own page.">
        <PolicyGrid />
      </Block>
      <Block>
        <CtaBand icon="help" eyebrow="Questions about a policy?" title="Ask the College"
          text="If a policy is unclear, or you think one has not been followed, speak to the College office.">
          <Link className="btn btn--light" to="/contact-us">Contact us</Link>
          <Link className="btn btn--glass" to="/report-a-concern">Report a concern</Link>
        </CtaBand>
      </Block>
    </PageLayout>
  );
}

/* Student handbook --------------------------------------------------------------------- */

export function Handbook() {
  return (
    <PageLayout title="Student Handbook" description="Student guidance, College policies and how to request the FOSCO student handbook.">
      <Intro
        id="handbook-intro"
        eyebrow="Student resources"
        title="Your guide to College life"
        lead="The student handbook is a starting point for understanding College life and expectations."
        media={
          <div className="handbook-cover" aria-hidden="true">
            <span className="handbook-cover__plate"><img src={SITE.logo} alt="" /></span>
            <strong>Student Handbook</strong>
            <span className="handbook-cover__motto">Character · Wisdom · Knowledge</span>
          </div>
        }
        actions={<>
          <Link className="btn btn--primary" to="/contact-us"><Icon name="mail" size={16} /> Request the handbook</Link>
          <a className="btn btn--outline" href={CONTACT.phoneHref}>{CONTACT.phone}</a>
        </>}
      >
        <p>There is no downloadable copy yet. Contact the College to request the latest handbook for your academic year — in the meantime, everything below is already online.</p>
      </Intro>

      <Block eyebrow="What it covers" title="Read it here today">
        <LinkCards items={HANDBOOK_TOPICS} />
      </Block>
    </PageLayout>
  );
}
