import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icons.jsx';

/**
 * Interior page title band: a deep navy surface lit by two slow-moving glows
 * over a faint grid, closed off by the kente stripe that runs through the site.
 * Titles stay on one line on desktop; `wrap` lets long titles (news headlines)
 * wrap instead of being cut short.
 */
export function PageBanner({ title, crumbs = [], children, wrap = false }) {
  return (
    <section className={`page-banner${wrap ? ' page-banner--wrap' : ''}`}>
      <span className="aurora" aria-hidden="true">
        <i />
        <i />
      </span>
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          {crumbs.map((c, i) => (
            <span key={c.label} style={{ display: 'contents' }}>
              <Icon name="chevronRight" size={13} className="breadcrumbs__sep" />
              {c.href ? <Link to={c.href}>{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.label}</span>}
            </span>
          ))}
        </nav>
        <h1 title={wrap ? undefined : title}>{title}</h1>
        {children}
      </div>
      <span className="kente-edge" aria-hidden="true" />
    </section>
  );
}

export function SectionHead({ eyebrow, title, text, center = false }) {
  return (
    <div className={`section-head${center ? ' section-head--center' : ''}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      {title && <h2>{title}</h2>}
      {text && <p>{text}</p>}
    </div>
  );
}

export function Loading({ rows = 3 }) {
  return (
    <div className="grid grid--3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 260 }} />
      ))}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty-state">
      <p>{error?.message || 'We could not load this content.'}</p>
      {onRetry && (
        <button className="btn btn--outline" onClick={onRetry} style={{ marginTop: 'var(--space-4)' }}>
          Try again
        </button>
      )}
    </div>
  );
}

/** Accessible image lightbox with keyboard navigation. */
export function Lightbox({ items, index, onClose, onNavigate }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((index + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((index - 1 + items.length) % items.length);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, items.length, onClose, onNavigate]);

  const item = items[index];
  if (!item) return null;

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={onClose}>
      <button className="lightbox__close" onClick={onClose} aria-label="Close">
        ×
      </button>
      {items.length > 1 && (
        <>
          <button
            className="lightbox__nav lightbox__nav--prev"
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((index - 1 + items.length) % items.length);
            }}
          >
            ‹
          </button>
          <button
            className="lightbox__nav lightbox__nav--next"
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((index + 1) % items.length);
            }}
          >
            ›
          </button>
        </>
      )}
      <img src={item.src} alt={item.alt || ''} onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

/**
 * A news story: photo, a category/date line, the headline and a short excerpt.
 * `featured` lays it out larger, for the lead story.
 */
export function NewsCard({ post, featured = false }) {
  return (
    <article className={`news-card${featured ? ' news-card--featured' : ''}`}>
      <div className="news-card__media">
        <img
          src={post.image || '/media/2022/07/99A5086-scaled.jpg'}
          alt=""
          loading="lazy"
          width="640"
          height="400"
        />
      </div>
      <div className="news-card__body">
        <p className="news-card__meta">
          {post.categories?.length > 0 && <span className="news-card__cat">{post.categories[0]}</span>}
          <time dateTime={post.date}>{formatDate(post.date)}</time>
        </p>
        <h3 className="news-card__title">
          {/* The link's ::after stretches over the card so the whole card is clickable. */}
          <Link to={`/news/${post.slug}`}>{post.title}</Link>
        </h3>
        {post.excerpt && <p className="news-card__text">{post.excerpt}…</p>}
        <span className="news-card__more" aria-hidden="true">
          Read story <Icon name="arrowRight" size={15} />
        </span>
      </div>
    </article>
  );
}

export function formatDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
