import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import { PageLayout } from '../components/PageLayout.jsx';
import { Loading, ErrorState } from '../components/common.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';

const ALL = 'All photographs';
const SLIDE_MS = 4000;
const ARCHIVE = 'Archive';
const imageYear = (photo) => Number(photo.src?.match(/\/media\/(\d{4})\//)?.[1]) || null;

/**
 * Full-screen viewer: the photo, a caption line and a filmstrip to jump around.
 * Exported so other pages (International Relations) can reuse it; each item
 * needs `id`, `src` and `album` (shown as the caption).
 */
export function Viewer({ items, index, onClose, onNavigate }) {
  const ref = useRef(null);
  const strip = useRef(null);
  const touch = useRef(null);
  const [playing, setPlaying] = useState(false);
  const item = items[index];
  const step = (by) => onNavigate((index + by + items.length) % items.length);

  // Slideshow: advance on a timer; restarting it on every index change means a
  // manual step also resets the countdown.
  useEffect(() => {
    if (!playing || items.length < 2) return undefined;
    const timer = setTimeout(() => step(1), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [playing, index, items.length]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Keep the current thumbnail in view as the reader moves through the album.
  useEffect(() => {
    // Scroll only the strip itself; scrollIntoView would also scroll the dialog.
    const row = strip.current;
    const thumb = row?.querySelector('[aria-current="true"]');
    if (row && thumb) row.scrollTo({ left: thumb.offsetLeft - (row.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' });
  }, [index]);

  return createPortal(
    <dialog
      ref={ref}
      className="viewer"
      aria-label="Photo viewer"
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === ' ' && e.target === e.currentTarget) { e.preventDefault(); setPlaying((p) => !p); }
      }}
    >
      <div className="viewer__top">
        <span className="viewer__count"><b>{String(index + 1).padStart(2, '0')}</b> / {String(items.length).padStart(2, '0')}</span>
        <span className="viewer__album">{item.album}</span>
        <div className="viewer__tools">
          {items.length > 1 && (
            <button type="button" className="viewer__tool" onClick={() => setPlaying((p) => !p)} aria-pressed={playing} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'} title={playing ? 'Pause slideshow' : 'Play slideshow'}>
              <Icon name={playing ? 'pause' : 'play'} size={18} />
            </button>
          )}
          <a className="viewer__tool" href={item.src} download aria-label="Download photo" title="Download photo">
            <Icon name="download" size={18} />
          </a>
        </div>
        <button type="button" className="viewer__close" onClick={() => ref.current.close()} aria-label="Close viewer">×</button>
      </div>

      {playing && <div key={index} className="viewer__progress" style={{ '--slide': `${SLIDE_MS}ms` }} aria-hidden="true" />}

      <div
        className="viewer__stage"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        }}
      >
        <button type="button" className="viewer__nav viewer__nav--prev" onClick={() => step(-1)} aria-label="Previous photo">
          <Icon name="chevronRight" size={22} style={{ transform: 'rotate(180deg)' }} />
        </button>
        <img key={item.src} src={item.src} alt={`${item.album} photograph ${index + 1}`} />
        <button type="button" className="viewer__nav viewer__nav--next" onClick={() => step(1)} aria-label="Next photo">
          <Icon name="chevronRight" size={22} />
        </button>
      </div>

      <div className="viewer__strip" ref={strip}>
        {items.map((photo, i) => (
          <button key={photo.id} type="button" aria-current={i === index} aria-label={`Photo ${i + 1}`} onClick={() => onNavigate(i)}>
            <img src={photo.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </dialog>,
    document.body,
  );
}

export default function Gallery() {
  const { data, loading, error } = useAsync(() => api.gallery(), []);
  const [album, setAlbum] = useState(ALL);
  // The open viewer: which photos it pages through and where it starts.
  const [viewer, setViewer] = useState(null);

  const items = data?.items || [];
  const albums = useMemo(() => {
    const names = [...new Set(items.map((i) => i.album))];
    const archived = items.filter((photo) => {
      const year = imageYear(photo);
      return year && year < new Date().getFullYear();
    });
    return [
      { name: ALL, photos: items },
      { name: ARCHIVE, photos: archived },
      ...names.map((name) => ({ name, photos: items.filter((i) => i.album === name) })),
    ];
  }, [items]);
  const visible = albums.find((a) => a.name === album)?.photos || [];

  return (
    <PageLayout title="Gallery" description="Life at Foso College of Education, in pictures.">
      {loading && <Loading rows={6} />}
      {error && <ErrorState error={error} />}

      {!loading && !error && (
        <>
          <div className="albums" role="group" aria-label="Albums">
            {albums.map((a) => (
              <button
                key={a.name}
                type="button"
                aria-pressed={a.name === album}
                aria-label={`Open ${a.name} album, ${a.photos.length} photos`}
                className="album"
                disabled={!a.photos.length}
                onClick={() => {
                  setAlbum(a.name);
                  setViewer({ items: a.photos, index: 0 });
                }}
              >
                {/* Three photos fanned out like prints on a table. */}
                <span className="album__stack" aria-hidden="true">
                  {a.photos.slice(0, 3).map((p) => <Img key={p.id} src={p.src} alt="" loading="lazy" />)}
                </span>
                <span className="album__label">
                  <strong>{a.name}</strong>
                  <span>{a.photos.length} {a.name === ARCHIVE ? 'older photos' : 'photos'}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="wall-head">
            <h2>{album}</h2>
            <span>{visible.length} photographs · select one to view</span>
          </div>

          <ul className="wall">
            {visible.map((photo, i) => (
              <li key={photo.id} style={{ '--i': i % 12 }}>
                <button type="button" onClick={() => setViewer({ items: visible, index: i })} aria-label={`View ${photo.album} photograph ${i + 1}`}>
                  <Img src={photo.src} alt="" loading="lazy" />
                  <span className="wall__tag"><Icon name="camera" size={13} />{String(i + 1).padStart(2, '0')}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {viewer && (
        <Viewer
          items={viewer.items}
          index={viewer.index}
          onClose={() => setViewer(null)}
          onNavigate={(index) => setViewer((v) => ({ ...v, index }))}
        />
      )}
    </PageLayout>
  );
}
