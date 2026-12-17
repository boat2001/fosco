import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { useAsync } from '../../hooks.js';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { useLibraryMeta } from '../Chrome.jsx';
import { LIBRARY } from '../content.js';
import { NewsRow, PostDialog } from '../News.jsx';
import { FilterPills } from '../../components/FilterPills.jsx';
import { useNavigate } from 'react-router-dom';
import { BookCard, ResourceCard, Skeletons } from '../ui.jsx';
import seed from '../seed.json';
import { FaqPreview, LibrarianMessage, PhotoGallery, StaffShowcase, StatsBand, YouTubeSection } from '../HomeSections.jsx';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const HERO_BACKGROUNDS = [
  '/media/library/hero-scanned-past.webp',
  '/media/library/hero-library-view.webp',
];

function HeroBackground() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(reducedMotion);

  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => setIndex((current) => (current + 1) % HERO_BACKGROUNDS.length), 8000);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <>
      <div className="lib-hero__background" aria-hidden="true">
        {HERO_BACKGROUNDS.map((src, i) => (
          <img key={src} className={i === index ? 'is-active' : ''} src={src} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
        ))}
      </div>
      <div className="lib-hero__slide-controls" role="group" aria-label="Library hero background controls">
        <button
          type="button"
          className="lib-hero__slide-toggle"
          aria-label={paused ? 'Play background slideshow' : 'Pause background slideshow'}
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          <Icon name={paused ? 'play' : 'pause'} size={15} />
        </button>
        <div className="lib-hero__slide-dots" role="group" aria-label="Choose a background image">
          {HERO_BACKGROUNDS.map((src, i) => (
            <button
              key={src}
              type="button"
              className={i === index ? 'is-active' : ''}
              aria-label={`Show background image ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      </div>
    </>
  );
}

/** Shorter quotations are set larger, so every one fills the card about the same. */
const quoteSize = (text) => (text.length <= 60 ? 'xl' : text.length <= 85 ? 'lg' : text.length <= 110 ? 'md' : 'sm');

/** Rotating quotations, with dots to choose one. Pauses while hovered or focused. */
function Inspiration({ quotes }) {
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held || reducedMotion() || quotes.length < 2) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % quotes.length), 7000);
    return () => clearInterval(id);
  }, [held, quotes.length]);
  const index = i % quotes.length;
  const q = quotes[index];
  return (
    <figure
      className="lib-quote"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <span className="lib-quote__mark" aria-hidden="true">“</span>
      <blockquote key={i} className="lib-quote__text" data-size={quoteSize(q.text)}>{q.text}</blockquote>
      <figcaption>
        <strong>{q.by}</strong>
        {q.source && <span>{q.source}</span>}
      </figcaption>
      <div className="lib-quote__dots" role="group" aria-label="Choose a quotation">
        {quotes.map((x, n) => (
          <button key={`${x.text}-${x.by}`} type="button" aria-label={`Quotation ${n + 1}: ${x.by}`} aria-pressed={n === index} onClick={() => setI(n)} />
        ))}
      </div>
    </figure>
  );
}

/** New arrivals that slide on their own, with previous/next and a pause button. */
function ArrivalsCarousel({ books, heading }) {
  const track = useRef(null);
  const [paused, setPaused] = useState(reducedMotion);
  const [held, setHeld] = useState(false);

  const step = useCallback((dir) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector('li');
    const by = card ? card.getBoundingClientRect().width + 20 : 200;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && el.scrollLeft <= 4) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    else el.scrollBy({ left: dir * by, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (paused || held) return undefined;
    const id = setInterval(() => step(1), 3500);
    return () => clearInterval(id);
  }, [paused, held, step]);

  return (
    <div
      className="lib-carousel"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
    >
      <div className="lib-section-top">
        {heading}
        <div className="lib-carousel__controls">
          <button type="button" className="lib-icon-btn" onClick={() => step(-1)} aria-label="Previous books"><Icon name="arrowRight" size={17} className="lib-flip" /></button>
          <button type="button" className="lib-icon-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} aria-pressed={paused}>
            <Icon name={paused ? 'play' : 'pause'} size={16} />
          </button>
          <button type="button" className="lib-icon-btn" onClick={() => step(1)} aria-label="Next books"><Icon name="arrowRight" size={17} /></button>
          <Link to={to('/new-arrivals')} className="btn btn--ghost">See all <Icon name="arrowRight" size={16} /></Link>
        </div>
      </div>
      <ul className="lib-shelf-row lib-carousel__track" ref={track} aria-label="New arrivals">
        {books.map((b) => <li key={b.id}><BookCard book={b} /></li>)}
      </ul>
    </div>
  );
}

export default function Home() {
  useLibraryMeta(null, `The ${LIBRARY.name} at ${LIBRARY.college}: the catalogue, past questions, project works and online resources.`);
  const { data, loading } = useAsync(() => libraryApi.home(), []);
  const [open, setOpen] = useState(null);
  const navigate = useNavigate();
  const settings = { ...seed.settings, ...(data?.settings || {}) };
  const quotes = Array.isArray(settings.heroQuotes) && settings.heroQuotes.length
    ? settings.heroQuotes
    : seed.settings.heroQuotes;

  return (
    <>
      <section className="lib-hero">
        <HeroBackground />
        <span className="aurora" aria-hidden="true"><i /><i /></span>
        <div className="container lib-hero__grid">
          <div className="lib-hero__copy">
            <span className="lib-hero__eyebrow">{LIBRARY.college}</span>
            <h1>Welcome to <em>{LIBRARY.name}</em></h1>
            <p className="lib-hero__lead">Books, past questions, project works and online resources for every student and lecturer.</p>
            <FilterPills label="Browse library materials" options={['Past questions', 'Project works', 'Online resources']}
              value="" format={key => key === 'All' ? 'All books' : key}
              onChange={key => navigate(to(({ 'Past questions': '/past-questions', 'Project works': '/project-works', 'Online resources': '/online-resources' })[key] || '/catalogue'))} />
          </div>
          <div className="lib-hero__art">
            <Inspiration quotes={quotes} />
          </div>
        </div>
        <span className="kente-edge" aria-hidden="true" />
      </section>

      {!loading && <StatsBand stats={settings.stats} counts={data?.counts} />}
      <LibrarianMessage librarian={settings.librarian} />

      {(loading || data?.arrivals?.length > 0) && (
        <section className="section lib-arrivals" aria-labelledby="lib-arrivals">
          <div className="container">
            {loading ? <Skeletons count={5} className="lib-skel lib-skel--book" /> : (
              <ArrivalsCarousel books={data.arrivals} heading={<h2 id="lib-arrivals" className="lib-h2">New Arrivals</h2>} />
            )}
          </div>
        </section>
      )}

      <section className="section section--alt" aria-labelledby="lib-eres">
        <div className="container">
          <div className="lib-section-top">
            <h2 id="lib-eres" className="lib-h2">Online Resources</h2>
            <Link to={to('/online-resources')} className="btn btn--ghost">See all <Icon name="arrowRight" size={16} /></Link>
          </div>
          {loading ? <Skeletons count={4} /> : (
            <ul className="lib-res-grid">
              {data.resources.slice(0, 4).map((r) => <li key={r.id}><ResourceCard resource={r} compact /></li>)}
            </ul>
          )}
        </div>
      </section>

      <section className="section lib-news-ask-wrap" aria-labelledby="lib-news">
        <div className="container lib-news-ask">
          <div className="lib-news-mini">
            <div className="lib-section-top">
              <h2 id="lib-news" className="lib-h2">News &amp; Posts</h2>
              <Link to={to('/news')} className="btn btn--ghost">All news <Icon name="arrowRight" size={16} /></Link>
            </div>
            {loading ? <Skeletons count={2} /> : data.posts.length ? (
              <ul className="lib-newslist">
                {data.posts.slice(0, 3).map((p) => <li key={p.id}><NewsRow post={p} onOpen={setOpen} /></li>)}
              </ul>
            ) : <p className="lib-muted">No announcements right now.</p>}
          </div>
          <aside className="lib-help">
            <h2>Need help?</h2>
            <p>Ask about a book, a topic or your project work.</p>
            <Link to={to('/ask')} className="btn btn--primary">Ask a Librarian</Link>
          </aside>
        </div>
      </section>
      {!loading && (
        <>
          <StaffShowcase staff={data?.staff} />
          <PhotoGallery photos={settings.gallery} />
          <YouTubeSection youtube={settings.youtube} />
          <FaqPreview faqs={data?.faqs} />
        </>
      )}
      {open && <PostDialog post={open} onClose={() => setOpen(null)} />}
    </>
  );
}
