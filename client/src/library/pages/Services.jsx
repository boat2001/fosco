import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { to } from '../base.js';
import { LibBanner, useLibraryMeta } from '../Chrome.jsx';
import { CITATION_EXAMPLES, RESEARCH_STEPS, SERVICES } from '../content.js';

export function Services() {
  useLibraryMeta('Our Services', 'Borrowing, past questions, project works, literature searches and help at the FOSCO Library.');
  return (
    <>
      <LibBanner title="Our Services" crumbs={[{ label: 'Services' }]} />
      <section className="section">
        <div className="container">
          <ul className="lib-services">
            {SERVICES.map((s) => (
              <li key={s.title}>
                <Link to={s.href} className="lib-service">
                  <span className="lib-service__head">
                    <span className="lib-icon lib-icon--lg"><Icon name={s.icon} size={26} /></span>
                    <h3>{s.title}</h3>
                  </span>
                  <p>{s.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export function ResearchHelp() {
  useLibraryMeta('Research Help', 'How to search for and cite sources, with APA examples.');
  return (
    <>
      <LibBanner title="Research Help" crumbs={[{ label: 'Services' }, { label: 'Research Help' }]} />
      <section className="section">
        <div className="container">
          <ol className="lib-steps">
            {RESEARCH_STEPS.map((s, i) => (
              <li key={s.title}><span className="lib-steps__n">{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section section--alt">
        <div className="container container--narrow">
          <h2 className="lib-h2">Citing in APA 7</h2>
          <ul className="lib-cites">
            {CITATION_EXAMPLES.map((c) => (
              <li key={c.kind}>
                <h3>{c.kind}</h3>
                <p className="lib-cites__example">{c.example}</p>
              </li>
            ))}
          </ul>
          <p className="lib-muted">
            Every catalogue record has an APA citation ready to copy. Need sources on a topic?{' '}
            <Link to={to('/ask?type=literature-search')}>Request a literature search</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
