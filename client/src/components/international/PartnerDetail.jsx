/**
 * Partner details modal, opened from a globe pin or a partner card.
 *
 * Uses the native <dialog> element (showModal): it sits in the top layer,
 * traps focus, closes on Escape, and returns focus to whatever opened it.
 * Centred card on larger screens; a sheet that slides up from the bottom
 * on phones. Clicking the dimmed backdrop also closes it.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../Icons.jsx';
import { PartnerLogo, TypeBadge } from './bits.jsx';

export function PartnerModal({ partner, onClose }) {
  const ref = useRef(null);
  const headingId = `ir-modal-title-${partner.id}`;

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  const place = [
    partner.city,
    partner.country === 'Ghana' && partner.region ? `${partner.region} Region` : '',
    partner.country,
  ].filter(Boolean).join(', ');

  return createPortal(
    <dialog
      ref={ref}
      className="ir-modal"
      aria-labelledby={headingId}
      onClose={onClose}
      // A click that lands on the <dialog> itself (not its content) is the backdrop.
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
    >
      <article className="ir-modal__card">
        <header className="ir-modal__media">
          {partner.image ? (
            <img src={partner.image} alt="" width="800" height="400" decoding="async" />
          ) : (
            <span className="ir-modal__media-fallback" />
          )}
          <button type="button" className="ir-modal__close" onClick={() => ref.current.close()} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
          <PartnerLogo partner={partner} size={64} />
        </header>

        <div className="ir-modal__body">
          <div className="ir-modal__meta">
            <TypeBadge type={partner.type} />
            <span className="ir-since">
              <Icon name="calendar" size={14} /> Partner since {partner.since}
              {partner.sinceIsPlaceholder && <em> (to be confirmed)</em>}
            </span>
          </div>

          <h2 id={headingId}>{partner.name}</h2>
          <p className="ir-modal__place"><Icon name="pin" size={15} />{place}</p>

          <p className="ir-modal__summary">{partner.summary}</p>

          {partner.outcomes?.length > 0 && (
            <section className="ir-modal__outcomes" aria-label="Outcomes">
              <h3>Outcomes</h3>
              <ul className="ir-outcomes">
                {partner.outcomes.map((o) => (
                  <li key={o}><Icon name="check" size={16} /><span>{o}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="ir-modal__actions">
          {partner.link && (
            <a className="btn btn--primary" href={partner.link} target="_blank" rel="noreferrer">
              Read more <span className="sr-only">about {partner.name} (opens in a new tab)</span>
              <Icon name="external" size={15} />
            </a>
          )}
          <button type="button" className="btn btn--outline" onClick={() => ref.current.close()}>Close</button>
        </footer>
      </article>
    </dialog>,
    document.body,
  );
}
