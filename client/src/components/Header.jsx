import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NAV, SITE, CONTACT } from '../data/site.js';
import { Icon } from './Icons.jsx';

function TopBar() {
  const today = new Date();

  return (
    <div className="topbar">
      <div className="container topbar__inner">
        <div className="topbar__contacts">
          <span className="topbar__date" aria-label={today.toLocaleDateString('en-GB', { dateStyle: 'full' })}>
            <b aria-hidden="true">{String(today.getDate()).padStart(2, '0')}</b>
            <span aria-hidden="true">
              {today.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3)}
              <br />
              {today.getFullYear()}
            </span>
            <Icon name="calendar" size={22} className="topbar__cal" />
          </span>
          <a href={CONTACT.phoneHref} className="topbar__phone">
            <span className="topbar__icon">
              <Icon name="phone" size={14} />
            </span>
            <strong>{CONTACT.phone}</strong>
          </a>
          <a href={`mailto:${CONTACT.email}`} className="topbar__mail">
            <Icon name="mail" size={15} />
            {CONTACT.email}
          </a>
        </div>
        <div className="topbar__social">
          <span>Assin Fosu, Central Region, Ghana</span>
          {CONTACT.social.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}>
              <Icon name={s.icon} size={15} />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Desktop dropdown; opens on hover and on keyboard focus. */
function NavItem({ item }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // A route change (clicking a panel link) should close the panel behind it.
  useEffect(() => setOpen(false), [pathname]);

  if (!item.children) {
    return (
      <li className="nav__item">
        <NavLink to={item.href} className="nav__link" end={item.href === '/'}>
          {item.label}
        </NavLink>
      </li>
    );
  }

  // A group reads as current when the visitor is on any of its pages.
  const active = item.children.some((c) => c.href === pathname);

  return (
    <li
      className="nav__item"
      data-open={open}
      data-active={active || undefined}
      ref={ref}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button className="nav__link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {item.label}
        <Icon name="chevronDown" size={14} className="nav__caret" />
      </button>
      <div className="nav__panel" role="group" aria-label={item.label}>
        {item.children.map((c, i) => (
          <Link
            key={c.href}
            to={c.href}
            tabIndex={open ? 0 : -1}
            style={{ '--i': i }}
            aria-current={c.href === pathname ? 'page' : undefined}
          >
            {c.label}
          </Link>
        ))}
      </div>
    </li>
  );
}

function MobileNav({ onNavigate, scrolled }) {
  const [openGroup, setOpenGroup] = useState(null);

  return (
    <nav className="mobile-nav" data-scrolled={scrolled} aria-label="Mobile">
      <div className="container">
        {NAV.map((item, i) =>
          item.children ? (
            <div className="mobile-nav__group" key={item.label} style={{ '--i': i }}>
              <button
                className="mobile-nav__toggle"
                aria-expanded={openGroup === item.label}
                onClick={() => setOpenGroup((g) => (g === item.label ? null : item.label))}
              >
                {item.label}
                <Icon name="chevronDown" size={16} />
              </button>
              {openGroup === item.label && (
                <div className="mobile-nav__sub">
                  {item.children.map((c) => (
                    <Link key={c.href} to={c.href} onClick={onNavigate}>
                      {c.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mobile-nav__group" key={item.href} style={{ '--i': i }}>
              <Link className="mobile-nav__link" to={item.href} onClick={onNavigate}>
                {item.label}
              </Link>
            </div>
          )
        )}
        <Link
          to="/admission-to-foso-college-of-education"
          className="btn btn--primary btn--block"
          style={{ marginTop: 'var(--space-5)' }}
          onClick={onNavigate}
        >
          Apply to FOSCO
        </Link>
      </div>
    </nav>
  );
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const progressRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
      // Written straight to the element: re-rendering the header on every scroll frame would be wasteful.
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Prevent the page behind the drawer from scrolling.
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const onPortal = location.pathname === '/portal';

  return (
    <>
      <TopBar />
      <header className={`header${scrolled ? ' header--scrolled' : ''}`}>
        <div className="container header__inner">
          {/* The logo artwork already carries the college name, so no wordmark beside it. */}
          <Link to="/" className="brand" aria-label={`${SITE.name} home`}>
            <img src={SITE.logo} alt={SITE.name} width="236" height="90" />
          </Link>

          <nav aria-label="Primary">
            <ul className="nav" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {/* The portal already has the header button; the phone drawer still lists it. */}
              {NAV.filter((item) => item.href !== '/portal').map((item) => (
                <NavItem key={item.label} item={item} />
              ))}
            </ul>
          </nav>

          <div className="header__actions">
            {/* Students, lecturers and staff come to the site mostly to sign in, so the portal takes the header slot. */}
            <Link
              to="/portal"
              className="btn btn--primary header__cta"
              aria-current={onPortal ? 'page' : undefined}
            >
              <Icon name="user" size={16} />
              Portal
            </Link>
            <Link
              to="/portal"
              className="header__portal"
              aria-label="Portal"
              aria-current={onPortal ? 'page' : undefined}
            >
              <Icon name="user" size={20} />
            </Link>
            <button
              className="burger"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
        <span className="scroll-progress" ref={progressRef} aria-hidden="true" />
      </header>
      {menuOpen && <MobileNav onNavigate={() => setMenuOpen(false)} scrolled={scrolled} />}
    </>
  );
}
