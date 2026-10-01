import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE, CONTACT, FOOTER_LINKS } from '../data/site.js';
import { Icon } from './Icons.jsx';

export function Footer() {
  return (
    <footer className="footer">
      <span className="kente-edge kente-edge--top" aria-hidden="true" />
      <div className="container">
        <div className="footer__grid">
          <div>
            <img className="footer__logo" src={SITE.logoLight} alt={SITE.name} width="205" height="72" />
            <p>
              Foso College of Education is a public college of education in Assin Fosu, Central Region,
              Ghana. Affiliated to the University of Cape Coast, the College runs a four-year Bachelor of
              Education programme and has trained teachers for Ghana&apos;s basic schools since {SITE.established}.
            </p>
            <div className="footer__social" style={{ marginTop: 'var(--space-5)' }}>
              {CONTACT.social.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
                  <Icon name={s.icon} size={17} />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label="Footer">
            <h3>Quick Links</h3>
            <ul className="footer__links">
              {FOOTER_LINKS.map((l) => (
                <li key={l.href}>
                  <Link to={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3>Contact</h3>
            <ul className="footer__contact">
              <li>
                <Icon name="pin" size={18} />
                <span>
                  {CONTACT.address.map((line) => (
                    <span key={line} style={{ display: 'block' }}>
                      {line}
                    </span>
                  ))}
                </span>
              </li>
              <li>
                <Icon name="phone" size={18} />
                <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
              </li>
              <li>
                <Icon name="mail" size={18} />
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </li>
              <li>
                <Icon name="clock" size={18} />
                <span>Monday – Friday, 8:00am – 5:00pm</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>
            © {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </span>
          <span>
            <Link to="/policies">Policies</Link> · <Link to="/contact-us">Contact</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

const RING = 2 * Math.PI * 22;

/**
 * Round "back to top" button whose ring fills as the page is read — the
 * original theme's scroll indicator. Appears once the visitor is a screen down.
 */
export function BackToTop() {
  const [shown, setShown] = useState(false);
  const ringRef = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      setShown(window.scrollY > window.innerHeight * 0.6);
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(RING * (1 - progress));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <button
      type="button"
      className="to-top"
      data-shown={shown}
      aria-label="Back to top"
      tabIndex={shown ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <svg viewBox="0 0 50 50" aria-hidden="true">
        <circle cx="25" cy="25" r="22" className="to-top__track" />
        <circle
          cx="25"
          cy="25"
          r="22"
          className="to-top__ring"
          ref={ringRef}
          strokeDasharray={RING}
          strokeDashoffset={RING}
        />
      </svg>
      <Icon name="arrowUp" size={18} />
    </button>
  );
}
