import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SITE, CONTACT, ADMISSIONS, FOOTER_GROUPS, admissionsOpen } from '../data/site.js';
import { Icon } from './Icons.jsx';

/**
 * Three compact bands: a call-to-action ribbon that knows whether admissions
 * are open, a single row of brand, links and contact, and a slim legal line.
 */
export function Footer() {
  const open = admissionsOpen();

  return (
    <footer className="footer">
      <span className="kente-edge kente-edge--top" aria-hidden="true" />
      <div className="container">
        <div className="footer__cta">
          <div className="footer__cta-text">
            <span className={`footer__status${open ? ' footer__status--open' : ''}`}>
              {open ? `${ADMISSIONS.academicYear} admissions open` : `${ADMISSIONS.academicYear} admissions closed`}
            </span>
            <strong>{open ? `Apply by ${ADMISSIONS.deadline}.` : 'Training Ghana’s teachers since 1965.'}</strong>
          </div>
          <div className="footer__cta-actions">
            <Link to="/admission-to-foso-college-of-education" className="btn btn--light">
              {open ? 'Apply now' : 'How to apply'} <Icon name="arrowRight" size={16} />
            </Link>
            <Link to="/portal" className="btn footer__btn-ghost">
              <Icon name="user" size={16} /> Portal
            </Link>
          </div>
        </div>

        <div className="footer__main">
          <div className="footer__brand">
            <Link to="/" className="footer__logo" aria-label={`${SITE.name} home`}>
              <img src={SITE.logo} alt="" width="190" height="72" />
            </Link>
            <p className="footer__motto">{SITE.motto.split(', ').join(' · ')}</p>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} className="footer__group" aria-label={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((l) => (
                  <li key={l.href}><Link to={l.href}>{l.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="footer__group footer__reach">
            <h3>Reach us</h3>
            <a href={CONTACT.phoneHref} className="footer__chip"><Icon name="phone" size={15} />{CONTACT.phone}</a>
            <a href={`mailto:${CONTACT.email}`} className="footer__chip"><Icon name="mail" size={15} />{CONTACT.email}</a>
            <Link to="/contact-us" className="footer__chip"><Icon name="pin" size={15} />{CONTACT.address[1]}</Link>
          </div>

          <div className="footer__follow">
            <h3>Follow us</h3>
            <ul className="footer__social">
              {CONTACT.social.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                    className={`footer__social-link footer__social-link--${s.icon}`}
                    aria-label={`${s.label} (opens in a new tab)`}
                  >
                    <span className="footer__social-icon"><Icon name={s.icon} size={15} /></span>
                    <span className="footer__social-name">{s.label.replace(/\s*\(.*\)$/, '')}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {SITE.name} · Est. {SITE.established}</span>
          <span className="footer__legal">
            <Link to="/policies">Policies</Link>
            <Link to="/downloads">Downloads</Link>
            <Link to="/contact-us">Contact</Link>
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
