// Home page sections carried over from the old library site: the Librarian's
// message, figures, staff, photo gallery, YouTube and FAQs. Their content comes
// from the dashboard (Home Page), so each one hides itself until it has some.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { to } from './base.js';
import { Paragraphs } from './ui.jsx';
import { Portrait, StaffProfile } from './pages/About.jsx';

/** The Librarian's welcome, shown once a message has been written. */
export function LibrarianMessage({ librarian }) {
  if (!librarian?.message?.trim()) return null;
  const person = { name: librarian.name || 'The College Librarian', photo: librarian.photo };
  return (
    <section className="section section--alt lib-welcome" aria-labelledby="lib-welcome">
      <div className="container lib-welcome__grid">
        <figure className="lib-welcome__photo">
          <Portrait person={person} size={320} />
        </figure>
        <div className="lib-welcome__text">
          <span className="lib-eyebrow">A word from the Librarian</span>
          <h2 id="lib-welcome" className="lib-h2">Welcome to the library</h2>
          <div className="lib-welcome__body"><Paragraphs text={librarian.message} /></div>
          <p className="lib-welcome__sign">
            <strong>{person.name}</strong>
            {librarian.title && <span>{librarian.title}</span>}
          </p>
        </div>
      </div>
    </section>
  );
}

const LIVE_FIGURES = [
  ['titles', 'Titles in the catalogue'],
  ['copies', 'Books on the shelves'],
  ['pastQuestions', 'Past question papers'],
  ['projects', 'Project works'],
  ['resources', 'Online resources'],
];

const formatFigure = (value) => (typeof value === 'number' ? value.toLocaleString('en-GB') : value);

/**
 * The library in figures. Figures the librarians enter take the place of the
 * counts worked out from the catalogue; a count of zero is never shown.
 */
export function StatsBand({ stats, counts }) {
  const custom = (stats || []).filter((s) => s?.value && s?.label);
  const items = custom.length
    ? custom
    : LIVE_FIGURES.filter(([k]) => counts?.[k] > 0).map(([k, label]) => ({ value: counts[k], label }));
  if (!items.length) return null;
  return (
    <section className="lib-stats" aria-label="The library in figures">
      <div className="container">
        <ul className="lib-stats__list">
          {items.map((s) => (
            <li key={s.label}>
              <strong>{formatFigure(s.value)}</strong>
              <span>{s.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Library staff, each opening their profile. */
export function StaffShowcase({ staff }) {
  const [open, setOpen] = useState(null);
  if (!staff?.length) return null;
  return (
    <section className="section section--alt" aria-labelledby="lib-staff-home">
      <div className="container">
        <div className="lib-section-top">
          <h2 id="lib-staff-home" className="lib-h2">Meet Our Staff</h2>
          <Link to={to('/staff')} className="btn btn--ghost">All staff <Icon name="arrowRight" size={16} /></Link>
        </div>
        <ul className="lib-staff lib-staff--home">
          {staff.slice(0, 4).map((s) => (
            <li key={s.id}>
              <button type="button" className="lib-person" onClick={() => setOpen(s)} aria-haspopup="dialog">
                <Portrait person={s} size={120} />
                <h3>{s.name}</h3>
                <p className="lib-person__title">{s.title}</p>
                <span className="lib-person__more">View profile <Icon name="arrowRight" size={14} /></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {open && <StaffProfile person={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/** Photos from the library, each opening larger. */
export function PhotoGallery({ photos }) {
  const items = (photos || []).filter((p) => p?.src);
  const [open, setOpen] = useState(null);
  if (!items.length) return null;
  const current = open == null ? null : items[open];
  const step = (by) => setOpen((i) => (i + by + items.length) % items.length);
  return (
    <section className="section" aria-labelledby="lib-gallery">
      <div className="container">
        <div className="lib-section-top"><h2 id="lib-gallery" className="lib-h2">Photo Gallery</h2></div>
        <ul className="lib-gallery">
          {items.map((p, i) => (
            <li key={p.src + i}>
              <button type="button" onClick={() => setOpen(i)} aria-haspopup="dialog" aria-label={p.caption ? `Open photo: ${p.caption}` : `Open photo ${i + 1}`}>
                <img src={p.src} alt="" loading="lazy" />
                {p.caption && <span>{p.caption}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {current && (
        <Dialog title={current.caption || `Photo ${open + 1} of ${items.length}`} onClose={() => setOpen(null)} wide>
          <figure className="lib-gallery__view">
            <img src={current.src} alt={current.caption || ''} />
            {items.length > 1 && (
              <div className="lib-gallery__nav">
                <button type="button" className="lib-icon-btn" onClick={() => step(-1)} aria-label="Previous photo"><Icon name="arrowRight" size={17} className="lib-flip" /></button>
                <span>{open + 1} / {items.length}</span>
                <button type="button" className="lib-icon-btn" onClick={() => step(1)} aria-label="Next photo"><Icon name="arrowRight" size={17} /></button>
              </div>
            )}
          </figure>
        </Dialog>
      )}
    </section>
  );
}

/** The video ID in any common YouTube link, or the bare ID itself. */
export function youtubeId(value = '') {
  const v = value.trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  const m = v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : '';
}

/** A video that loads YouTube only when it is played. */
function Video({ id }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="lib-video">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title="YouTube video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label="Play video">
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="lib-video__play"><Icon name="play" size={26} /></span>
        </button>
      )}
    </div>
  );
}

/** The YouTube channel, with any videos the librarians have picked. */
export function YouTubeSection({ youtube }) {
  const ids = (youtube?.videos || []).map(youtubeId).filter(Boolean).slice(0, 3);
  if (!youtube?.channel && !ids.length) return null;
  return (
    <section className="section section--alt lib-yt" aria-labelledby="lib-yt">
      <div className="container">
        <div className="lib-yt__head">
          <span className="lib-yt__icon" aria-hidden="true"><Icon name="youtube" size={26} /></span>
          <div>
            <h2 id="lib-yt" className="lib-h2">Our YouTube Channel</h2>
            {youtube.text && <p className="lib-muted">{youtube.text}</p>}
          </div>
          {youtube.channel && (
            <a href={youtube.channel} target="_blank" rel="noreferrer" className="btn btn--primary">
              Visit the channel <Icon name="external" size={15} />
            </a>
          )}
        </div>
        {ids.length > 0 && <ul className="lib-yt__videos">{ids.map((id) => <li key={id}><Video id={id} /></li>)}</ul>}
      </div>
    </section>
  );
}

/** The first few FAQs, with a link to the rest. */
export function FaqPreview({ faqs }) {
  if (!faqs?.length) return null;
  return (
    <section className="section" aria-labelledby="lib-faq-home">
      <div className="container container--narrow">
        <div className="lib-section-top">
          <h2 id="lib-faq-home" className="lib-h2">Frequently Asked Questions</h2>
          <Link to={to('/faqs')} className="btn btn--ghost">All FAQs <Icon name="arrowRight" size={16} /></Link>
        </div>
        {faqs.slice(0, 6).map((f) => (
          <details key={f.id} className="lib-faq">
            <summary>{f.question}<Icon name="chevronDown" size={18} /></summary>
            <div><Paragraphs text={f.answer} /></div>
          </details>
        ))}
      </div>
    </section>
  );
}
