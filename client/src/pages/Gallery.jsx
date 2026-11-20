import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import { PageLayout } from '../components/PageLayout.jsx';
import { Loading, ErrorState } from '../components/common.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';

const ALL = 'All photographs';

/** Full-screen viewer: the photo, a caption line and a filmstrip to jump around. */
function Viewer({ items, index, onClose, onNavigate }) {
  const ref = useRef(null);
  const strip = useRef(null);
  const item = items[index];
  const step = (by) => onNavigate((index + by + items.length) % items.length);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Keep the current thumbnail in view as the reader moves through the album.
  useEffect(() => {
    strip.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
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
      }}
    >
      <div className="viewer__top">
        <span className="viewer__count"><b>{String(index + 1).padStart(2, '0')}</b> / {String(items.length).padStart(2, '0')}</span>
        <span className="viewer__album">{item.album}</span>
        <button type="button" className="viewer__close" onClick={() => ref.current.close()} aria-label="Close viewer">×</button>
      </div>

      <div className="viewer__stage">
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
  const [open, setOpen] = useState(null);

  const items = data?.items || [];
  const albums = useMemo(() => {
    const names = [...new Set(items.map((i) => i.album))];
    return [
      { name: ALL, photos: items },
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
          <div className="albums" role="tablist" aria-label="Albums">
            {albums.map((a) => (
              <button
                key={a.name}
                type="button"
                role="tab"
                aria-selected={a.name === album}
                className="album"
                onClick={() => setAlbum(a.name)}
              >
                {/* Three photos fanned out like prints on a table. */}
                <span className="album__stack" aria-hidden="true">
                  {a.photos.slice(0, 3).map((p) => <Img key={p.id} src={p.src} alt="" loading="lazy" />)}
                </span>
                <span className="album__label">
                  <strong>{a.name}</strong>
                  <span>{a.photos.length} photos</span>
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
                <button type="button" onClick={() => setOpen(i)} aria-label={`View ${photo.album} photograph ${i + 1}`}>
                  <Img src={photo.src} alt="" loading="lazy" />
                  <span className="wall__tag"><Icon name="camera" size={13} />{String(i + 1).padStart(2, '0')}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {open !== null && <Viewer items={visible} index={open} onClose={() => setOpen(null)} onNavigate={setOpen} />}
    </PageLayout>
  );
}
