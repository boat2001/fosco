import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { useAsync } from '../../hooks.js';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { useLibraryMeta } from '../Chrome.jsx';
import { LIBRARY } from '../content.js';
import { NewsRow, PostDialog } from '../News.jsx';
import { LOCAL_TARGETS, SearchBox } from '../SearchBox.jsx';
import { BookCard, ResourceCard, Skeletons } from '../ui.jsx';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/*
 * Words on reading and learning for the hero. Each quotation and attribution
 * is a well-established one; check any addition before it goes in.
 */
const QUOTES = [
  {
    text: 'The more that you read, the more things you will know. The more that you learn, the more places you’ll go.',
    by: 'Dr. Seuss',
    source: 'I Can Read With My Eyes Shut!',
  },
  { text: 'Education is the most powerful weapon which you can use to change the world.', by: 'Nelson Mandela' },
  { text: 'If you educate a man you simply educate an individual, but if you educate a woman you educate a family.', by: 'Dr. James E. K. Aggrey' },
  { text: 'One child, one teacher, one book and one pen can change the world.', by: 'Malala Yousafzai', source: 'Address to the United Nations, 2013' },
  { text: 'Knowledge is like a baobab tree: no one person can embrace it alone.', by: 'Akan proverb' },
  { text: 'Without libraries what have we? We have no past and no future.', by: 'Ray Bradbury' },
  { text: 'Reading is to the mind what exercise is to the body.', by: 'Richard Steele', source: 'The Tatler' },
  { text: 'I have always imagined that Paradise will be a kind of library.', by: 'Jorge Luis Borges' },
  { text: 'A reader lives a thousand lives before he dies. The man who never reads lives only one.', by: 'George R. R. Martin', source: 'A Dance with Dragons' },
  { text: 'The beautiful thing about learning is that nobody can take it away from you.', by: 'B. B. King' },
  { text: 'Teachers open the door, but you must enter by yourself.', by: 'Chinese proverb' },
  { text: 'It is not wrong to go back for that which you have forgotten.', by: 'Sankofa', source: 'Akan proverb' },
];

/** Shorter quotations are set larger, so every one fills the card about the same. */
const quoteSize = (text) => (text.length <= 60 ? 'xl' : text.length <= 85 ? 'lg' : text.length <= 110 ? 'md' : 'sm');

/** Rotating quotations, with dots to choose one. Pauses while hovered or focused. */
function Inspiration() {
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held || reducedMotion()) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % QUOTES.length), 7000);
    return () => clearInterval(id);
  }, [held]);
  const q = QUOTES[i];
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
        {QUOTES.map((x, n) => (
          <button key={x.text} type="button" aria-label={`Quotation ${n + 1}: ${x.by}`} aria-pressed={n === i} onClick={() => setI(n)} />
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

  return (
    <>
      <section className="lib-hero">
        <span className="aurora" aria-hidden="true"><i /><i /></span>
        <div className="container lib-hero__grid">
          <div className="lib-hero__copy">
            <span className="lib-hero__eyebrow">{LIBRARY.college}</span>
            <h1>Welcome to <em>{LIBRARY.name}</em></h1>
            <p className="lib-hero__lead">Books, past questions, project works and online resources for every student and lecturer.</p>
            <SearchBox targets={LOCAL_TARGETS.slice(0, 1)} id="lib-hero" />
          </div>
          <div className="lib-hero__art">
            <img className="lib-hero__crest" src="/media/2021/12/fosco-crest.png" alt="" width="254" height="266" />
            <Inspiration />
          </div>
        </div>
        <span className="kente-edge" aria-hidden="true" />
      </section>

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
      {open && <PostDialog post={open} onClose={() => setOpen(null)} />}
    </>
  );
}
