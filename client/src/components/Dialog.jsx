/**
 * General-purpose modal built on the native <dialog> element (showModal): it
 * sits in the top layer, traps focus, closes on Escape and hands focus back to
 * whatever opened it. A centred card on larger screens and a sheet that rises
 * from the bottom on phones. Clicking the dimmed backdrop closes it too.
 *
 * Render it only while open; unmounting is how it closes.
 */
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icons.jsx';

export function Dialog({ title, eyebrow, onClose, wide = false, children }) {
  const ref = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog.open) dialog.showModal();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      className={`dialog${wide ? ' dialog--wide' : ''}`}
      aria-labelledby={headingId}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
    >
      <div className="dialog__card">
        <header className="dialog__head">
          <div>
            {eyebrow && <span className="dialog__eyebrow">{eyebrow}</span>}
            <h2 id={headingId} className="dialog__title">{title}</h2>
          </div>
          <button type="button" className="dialog__close" onClick={() => ref.current.close()} aria-label="Close">
            <Icon name="close" size={20} />
          </button>
        </header>
        <div className="dialog__body">{children}</div>
      </div>
    </dialog>,
    document.body
  );
}
