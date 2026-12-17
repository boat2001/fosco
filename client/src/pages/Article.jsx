import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import { ErrorState, Lightbox, formatDate } from '../components/common.jsx';
import { StoryCard } from './News.jsx';
import NotFound from './NotFound.jsx';

const WORDS_PER_MINUTE = 220;

/** Minutes to read the story, at least one. */
const readingTime = (body = []) =>
  Math.max(1, Math.round(body.join(' ').split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE));

/** How far down the article the reader is, from 0 to 1. */
function useReadingProgress(ref) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const span = height - window.innerHeight * 0.6;
      setProgress(span > 0 ? Math.min(1, Math.max(0, -top / span)) : 1);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref]);
  return progress;
}

/** Share links for the story, and a button that copies its address. */
function Share({ title, className = '' }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === 'undefined' ? '' : window.location.href;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: 'Facebook', icon: 'facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: 'X', icon: 'x', href: `https://x.com/intent/post?url=${u}&text=${t}` },
    { label: 'WhatsApp', icon: 'whatsapp', href: `https://wa.me/?text=${t}%20${u}` },
    { label: 'LinkedIn', icon: 'linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the address bar still has the link */ }
  };
  return (
    <div className={`story-share ${className}`}>
      <span className="story-share__label">Share</span>
      <ul>
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} target="_blank" rel="noreferrer" aria-label={`Share on ${l.label}`} title={`Share on ${l.label}`}>
              <Icon name={l.icon} size={17} />
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={copy} aria-label="Copy link to this story" title={copied ? 'Link copied' : 'Copy link'} data-copied={copied || undefined}>
            <Icon name={copied ? 'check' : 'link'} size={17} />
          </button>
        </li>
      </ul>
      <span className="sr-only" aria-live="polite">{copied ? 'Link copied' : ''}</span>
    </div>
  );
}

/** Photos from the story in a mosaic; each opens full screen. */
function Pictures({ photos, onOpen }) {
  if (!photos.length) return null;
  return (
    <section className="story-photos" aria-labelledby="story-photos">
      <div className="story-photos__head">
        <h2 id="story-photos"><Icon name="camera" size={20} />In pictures</h2>
        <span>{photos.length} photo{photos.length > 1 ? 's' : ''}</span>
      </div>
      <ul className={`story-photos__grid story-photos__grid--${Math.min(photos.length, 5)}`}>
        {photos.map((src, i) => (
          <li key={src}>
            <button type="button" onClick={() => onOpen(i)} aria-label={`Open photo ${i + 1} of ${photos.length}`}>
              <Img src={src} alt="" loading="lazy" />
              <span className="story-photos__zoom" aria-hidden="true"><Icon name="plus" size={18} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The stories either side of this one, newest first, plus a few more to read. */
function useNeighbours(slug, categories) {
  const { data } = useAsync(() => api.news({ limit: 50 }), []);
  return useMemo(() => {
    const items = [...(data?.items || [])].sort((a, b) => new Date(b.date) - new Date(a.date));
    const at = items.findIndex((p) => p.slug === slug);
    const others = items.filter((p) => p.slug !== slug);
    const shared = (p) => (p.categories || []).filter((c) => categories?.includes(c)).length;
    const more = [...others].sort((a, b) => shared(b) - shared(a) || new Date(b.date) - new Date(a.date)).slice(0, 3);
    return { newer: at > 0 ? items[at - 1] : null, older: at >= 0 ? items[at + 1] || null : null, more };
  }, [data, slug, categories]);
}

export default function Article() {
  const { slug } = useParams();
  const { data, loading, error } = useAsync(() => api.article(slug), [slug]);
  const [lightbox, setLightbox] = useState(null);
  const bodyRef = useRef(null);
  const progress = useReadingProgress(bodyRef);
  const { newer, older, more } = useNeighbours(slug, data?.categories);

  useDocumentMeta(data?.title, data?.excerpt);

  if (loading) {
    return (
      <div className="story-loading" aria-busy="true">
        <div className="story-hero"><div className="container story-hero__inner">
          <div className="skeleton skeleton--dark" style={{ height: 16, width: 180 }} />
          <div className="skeleton skeleton--dark" style={{ height: 52, maxWidth: 720 }} />
          <div className="skeleton skeleton--dark" style={{ height: 16, width: 260 }} />
        </div></div>
        <div className="container story-figure"><div className="skeleton" style={{ aspectRatio: '16 / 8' }} /></div>
      </div>
    );
  }

  if (error?.status === 404) return <NotFound />;
  if (error) {
    return (
      <div className="container section">
        <ErrorState error={error} />
      </div>
    );
  }

  const body = data.body || [];
  const [lead, ...rest] = body;
  // The lead image already heads the story, so it is left out of the pictures.
  const photos = (data.gallery || []).filter((g) => g !== data.image);
  const minutes = readingTime(body);

  return (
    <>
      <div className="story-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>

      <header className="story-hero">
        <span className="aurora" aria-hidden="true"><i /><i /></span>
        <div className="container story-hero__inner">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <Icon name="chevronRight" size={13} className="breadcrumbs__sep" />
            <Link to="/news">News</Link>
            <Icon name="chevronRight" size={13} className="breadcrumbs__sep" />
            <span aria-current="page">Story</span>
          </nav>
          {data.categories?.length > 0 && (
            <ul className="story-hero__tags" aria-label="Categories">
              {data.categories.map((c) => <li key={c}>{c}</li>)}
            </ul>
          )}
          <h1>{data.title}</h1>
          <dl className="story-hero__meta">
            {data.date && (
              <div><dt className="sr-only">Published</dt><dd><Icon name="calendar" size={16} /><time dateTime={data.date}>{formatDate(data.date)}</time></dd></div>
            )}
            <div><dt className="sr-only">Reading time</dt><dd><Icon name="clock" size={16} />{minutes} min read</dd></div>
            {photos.length > 0 && (
              <div><dt className="sr-only">Photos</dt><dd><Icon name="camera" size={16} />{photos.length + (data.image ? 1 : 0)} photos</dd></div>
            )}
          </dl>
        </div>
        <span className="kente-edge" aria-hidden="true" />
      </header>

      {data.image && (
        <figure className="container story-figure">
          <button type="button" className="story-figure__frame" onClick={() => setLightbox(-1)} aria-label="View the photo full screen">
            <Img src={data.image} alt="" width="1200" height="675" />
          </button>
        </figure>
      )}

      <div className={`container story-layout${data.image ? '' : ' story-layout--plain'}`}>
        <aside className="story-rail">
          <Share title={data.title} className="story-share--rail" />
        </aside>

        <article className="story-body" ref={bodyRef}>
          {lead && <p className="story-body__lead">{lead}</p>}
          {rest.map((para, i) => <p key={i}>{para}</p>)}

          <Pictures photos={photos} onOpen={setLightbox} />

          <footer className="story-end">
            <Share title={data.title} className="story-share--inline" />
            <Link to="/news" className="btn btn--outline"><Icon name="arrowRight" size={16} className="story-flip" />All news</Link>
          </footer>

          {(newer || older) && (
            <nav className="story-pager" aria-label="More stories">
              {older ? (
                <Link to={`/news/${older.slug}`} className="story-pager__link">
                  <span className="story-pager__dir"><Icon name="arrowRight" size={15} className="story-flip" />Previous story</span>
                  <strong>{older.title}</strong>
                </Link>
              ) : <span />}
              {newer && (
                <Link to={`/news/${newer.slug}`} className="story-pager__link story-pager__link--next">
                  <span className="story-pager__dir">Next story<Icon name="arrowRight" size={15} /></span>
                  <strong>{newer.title}</strong>
                </Link>
              )}
            </nav>
          )}
        </article>
      </div>

      {more.length > 0 && (
        <section className="section section--alt story-more" aria-labelledby="story-more">
          <div className="container">
            <div className="story-more__head">
              <h2 id="story-more">More from FOSCO</h2>
              <Link to="/news" className="btn btn--ghost">All stories <Icon name="arrowRight" size={16} /></Link>
            </div>
            <div className="story-grid">{more.map((p) => <StoryCard key={p.slug} post={p} />)}</div>
          </div>
        </section>
      )}

      {lightbox !== null && (
        <Lightbox
          items={(data.image ? [data.image, ...photos] : photos).map((src) => ({ src }))}
          index={data.image ? lightbox + 1 : lightbox}
          onClose={() => setLightbox(null)}
          onNavigate={(i) => setLightbox(data.image ? i - 1 : i)}
        />
      )}
    </>
  );
}
