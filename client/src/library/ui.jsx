import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';
import { to } from './base.js';

const PALETTE = [
  ['#1b512f', '#39a460'], ['#1b2336', '#415674'], ['#6b3f12', '#c98a2c'], ['#4a1f3d', '#9b4f86'],
  ['#14403f', '#2f8a83'], ['#3b2a14', '#8a6a3a'], ['#232d45', '#667e9f'], ['#5a1b1b', '#b04a3a'],
];

const hash = (s = '') => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * A book's cover: the uploaded image, else Open Library's cover for the ISBN,
 * else a typeset cover in one of the college-adjacent colours.
 */
export function BookCover({ book, size = 'md' }) {
  const isbnCover = book.isbn ? `https://covers.openlibrary.org/b/isbn/${book.isbn.replace(/[^0-9Xx]/g, '')}-M.jpg?default=false` : '';
  const sources = [book.cover, isbnCover].filter(Boolean);
  const [index, setIndex] = useState(0);
  const src = sources[index];

  if (src) {
    return (
      <span className={`lib-cover lib-cover--${size}`}>
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setIndex((i) => i + 1)}
          // Open Library sometimes answers with a 1×1 placeholder instead of a 404.
          onLoad={(e) => { if (e.currentTarget.naturalWidth < 10) setIndex((i) => i + 1); }}
        />
      </span>
    );
  }
  const [dark, light] = PALETTE[hash(book.title) % PALETTE.length];
  return (
    <span className={`lib-cover lib-cover--${size} lib-cover--made`} style={{ '--c1': dark, '--c2': light }} aria-hidden="true">
      <span className="lib-cover__title">{book.title}</span>
      {book.authors && <span className="lib-cover__author">{book.authors.split(',')[0]}</span>}
    </span>
  );
}

/** "2 of 3 available", "On loan", "Library use only" or "Read online". */
export function Availability({ book, compact = false }) {
  if (book.url && (book.format === 'E-book' || !book.copies)) {
    return <span className="lib-avail is-online"><Icon name="globe" size={13} />Read online</span>;
  }
  const refOnly = ['Reference', 'Rare Collection', 'Periodicals'].includes(book.collection) || book.format === 'Reference';
  if (book.available > 0) {
    return (
      <span className="lib-avail is-in">
        <Icon name="check" size={13} />
        {refOnly ? 'In library' : compact ? `${book.available} available` : `${book.available} of ${book.copies} available`}
      </span>
    );
  }
  return <span className="lib-avail is-out"><Icon name="clock" size={13} />{book.copies ? 'All copies on loan' : 'Not on shelf'}</span>;
}

export function BookCard({ book }) {
  return (
    <article className="lib-book">
      <BookCover book={book} />
      <div className="lib-book__body">
        <span className="lib-book__format">{book.format}{book.year ? ` · ${book.year}` : ''}</span>
        <h3 title={book.title}><Link to={to(`/catalogue/${book.id}`)}>{book.title}</Link></h3>
        {book.authors && <p className="lib-book__authors">{book.authors}</p>}
        <Availability book={book} compact />
      </div>
    </article>
  );
}

/** The resource's own logo, or its initials when there is none (or it fails to load). */
function ResourceLogo({ resource }) {
  const [failed, setFailed] = useState(false);
  if (resource.logo && !failed) {
    return <span className="lib-res__logo"><img src={resource.logo} alt="" loading="lazy" onError={() => setFailed(true)} /></span>;
  }
  return <span className="lib-res__logo lib-res__logo--mono" aria-hidden="true">{resource.name.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()}</span>;
}

export function ResourceCard({ resource, compact = false }) {
  return (
    <a className={`lib-res${compact ? ' lib-res--compact' : ''}`} href={resource.url} target="_blank" rel="noreferrer">
      <div className="lib-res__top">
        <ResourceLogo resource={resource} />
        <div className="lib-res__id">
          <h3>{resource.name}</h3>
          <span className="lib-res__cat">{resource.category}</span>
        </div>
        <Icon name="external" size={15} className="lib-res__ext" />
        <span className="sr-only"> (opens in a new tab)</span>
      </div>
      {!compact && resource.description && <p>{resource.description}</p>}
      {!compact && resource.access_note && <p className="lib-res__note">{resource.access_note}</p>}
    </a>
  );
}

export function Empty({ icon = 'search', title, children }) {
  return (
    <div className="lib-empty">
      <span className="lib-empty__icon"><Icon name={icon} size={26} /></span>
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function Skeletons({ count = 6, className = 'lib-skel' }) {
  return (
    <div className="lib-skel-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => <div key={i} className={`skeleton ${className}`} />)}
    </div>
  );
}

export function formatDate(value, opts = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!value) return '';
  const d = new Date(value.length === 10 ? value + 'T00:00:00Z' : value.replace(' ', 'T') + 'Z');
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts });
}

/** Plain-text bodies become paragraphs; blank lines separate them. */
export function Paragraphs({ text = '' }) {
  return String(text).split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>);
}
