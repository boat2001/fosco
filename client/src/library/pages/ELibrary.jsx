import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { to } from '../base.js';
import { HoursTable, LibBanner, useLibraryMeta, useSettings } from '../Chrome.jsx';
import seed from '../seed.json';

/** Text the librarian keeps one item per line becomes a list. */
const lines = (text) => String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);

/** The E-Library: the computer room in the library, and how students and lecturers use it. */
export default function ELibrary() {
  const { settings } = useSettings();
  const e = { ...seed.settings.elibrary, ...(settings.elibrary || {}) };
  useLibraryMeta('E-Library', 'The computer room at the FOSCO Library: what is there, who can use it and how to get a computer.');
  const facilities = lines(e.facilities);
  const steps = lines(e.access);
  const rules = lines(e.rules);

  return (
    <>
      <LibBanner title="E-Library" crumbs={[{ label: 'Services' }, { label: 'E-Library' }]} />
      <section className="section">
        <div className="container lib-elib">
          <div className="lib-elib__main">
            {e.image && (
              <figure className="lib-elib__photo">
                <img src={e.image} alt={e.imageAlt || ''} width="2560" height="1707" loading="eager" decoding="async" />
              </figure>
            )}
            {e.intro && <p className="lib-elib__intro">{e.intro}</p>}

            {facilities.length > 0 && (
              <section aria-labelledby="elib-have">
                <h2 id="elib-have" className="lib-h2">What’s available</h2>
                <ul className="lib-elib__list">
                  {facilities.map((f) => <li key={f}><Icon name="check" size={16} />{f}</li>)}
                </ul>
              </section>
            )}

            {e.who && (
              <section aria-labelledby="elib-who">
                <h2 id="elib-who" className="lib-h2">Who can use it</h2>
                <p>{e.who}</p>
              </section>
            )}

            {steps.length > 0 && (
              <section aria-labelledby="elib-how">
                <h2 id="elib-how" className="lib-h2">How to get a computer</h2>
                <ol className="lib-elib__steps">
                  {steps.map((st, i) => <li key={st}><span className="lib-elib__no" aria-hidden="true">{i + 1}</span><span>{st}</span></li>)}
                </ol>
                {e.time && <p className="lib-elib__note"><Icon name="clock" size={16} />{e.time}</p>}
              </section>
            )}

            {rules.length > 0 && (
              <section aria-labelledby="elib-rules">
                <h2 id="elib-rules" className="lib-h2">Using the computers</h2>
                <ul className="lib-elib__rules">
                  {rules.map((ru) => <li key={ru}>{ru}</li>)}
                </ul>
              </section>
            )}
          </div>

          <aside className="lib-elib__side">
            <div className="lib-elib__card">
              <h2>Opening hours</h2>
              <p className="lib-muted">{e.hoursNote || 'The E-Library is open whenever the library is open.'}</p>
              <HoursTable hideCaption />
            </div>
            <div className="lib-elib__card">
              <h2>Looking for databases and e-books?</h2>
              <p className="lib-muted">Free journals, e-books and teaching resources you can use from any device.</p>
              <Link to={to('/online-resources')} className="btn btn--outline btn--block"><Icon name="globe" size={16} />Online Resources</Link>
            </div>
            <div className="lib-elib__card">
              <h2>Need help?</h2>
              <p className="lib-muted">Ask about using the computers or booking time for a class.</p>
              <Link to={to('/ask')} className="btn btn--primary btn--block"><Icon name="chat" size={16} />Ask a Librarian</Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
