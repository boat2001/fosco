/** Small building blocks shared by the International Relations page. */
import { useEffect, useRef, useState } from 'react';
import { PARTNER_TYPES, typeSvg, initials } from './partnerTypes.js';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The type's shape + colour, as an inline icon. Purely decorative. */
export function TypeMark({ type, size = 18 }) {
  // typeSvg() returns a fixed, developer-authored string — no user content.
  return <span className="ir-typemark" aria-hidden="true" dangerouslySetInnerHTML={{ __html: typeSvg(type, size) }} />;
}

/** "◆ Research" — shape, colour and word, so the type never depends on colour alone. */
export function TypeBadge({ type }) {
  const t = PARTNER_TYPES[type];
  if (!t) return null;
  return (
    <span className="ir-badge" style={{ '--type': t.color }}>
      <TypeMark type={type} size={16} />
      {t.label}
    </span>
  );
}

/**
 * The partner's logo, or a monogram in the type colour while the real logo
 * is missing (or fails to load).
 */
export function PartnerLogo({ partner, size = 48 }) {
  const [broken, setBroken] = useState(false);
  const color = PARTNER_TYPES[partner.type]?.color || '#5b6676';
  if (partner.logo && !broken) {
    return (
      <img
        className="ir-logo"
        src={partner.logo}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <span className="ir-logo ir-logo--mono" style={{ '--type': color, width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {initials(partner.name)}
    </span>
  );
}

/**
 * A number that counts up the first time it scrolls into view, then eases
 * between values when it changes (the year slider). Screen readers get the
 * final value only.
 */
export function AnimatedNumber({ value }) {
  const ref = useRef(null);
  const current = useRef(0);
  const [shown, setShown] = useState(0);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    }, { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return undefined;
    const from = current.current;
    if (reducedMotion() || from === value) {
      current.current = value;
      setShown(value);
      return undefined;
    }
    const duration = from === 0 ? 1400 : 600;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      const n = Math.round(from + (value - from) * eased);
      current.current = n;
      setShown(n);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, seen]);

  return (
    <span ref={ref}>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

/** True once the element has come within `rootMargin` of the viewport. */
export function useNearViewport(ref, rootMargin = '300px') {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return undefined;
    if (!('IntersectionObserver' in window)) {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        io.disconnect();
      }
    }, { rootMargin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, rootMargin, near]);
  return near;
}
