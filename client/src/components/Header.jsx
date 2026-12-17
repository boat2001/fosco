import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { NAV, SITE, CONTACT } from '../data/site.js';
import { Icon } from './Icons.jsx';
import LanguageSelector from './LanguageSelector.jsx';
import ThemeToggle from './ThemeToggle.jsx';

/** A quiet line of practical details above the header: today's date, then how to reach the College. */
function TopBar() {
  const today = new Date();
  const iso = today.toISOString().slice(0, 10);

  return (
    <div className="topbar">
      <div className="container topbar__inner">
        <ul className="topbar__list">
          <li className="topbar__date">
            <Icon name="calendar" size={14} />
            <time dateTime={iso}>
              <span className="topbar__long">{today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span className="topbar__short">{today.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            </time>
          </li>
          <li>
            <a href={CONTACT.phoneHref}><Icon name="phone" size={14} />{CONTACT.phone}</a>
          </li>
          <li>
            <a href={`mailto:${CONTACT.email}`} aria-label={`Email ${CONTACT.email}`}><Icon name="mail" size={14} /><span className="topbar__email">{CONTACT.email}</span></a>
          </li>
        </ul>
        <LanguageSelector />
        <ThemeToggle />
        <div className="topbar__aside">
          <ul className="topbar__social" aria-label="Follow the College">
            {CONTACT.social.map((item) => (
              <li key={item.label}>
                <a href={item.href} target="_blank" rel="noreferrer" aria-label={`${item.label} (opens in a new tab)`} title={item.label}>
                  <Icon name={item.icon} size={14} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** A menu entry on another site (the library), opened in a new tab and marked as such. */
function ExternalLink({ item, className, onClick }) {
  return (
    <a href={item.href} className={`${className} nav__external`} target="_blank" rel="noreferrer" onClick={onClick}>
      {item.label}
      <Icon name="external" size={13} />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

const containsRoute = (item, pathname) => item.href === pathname || item.children?.some((child) => containsRoute(child, pathname));

/** Each level preserves the original menu hierarchy and works with mouse, touch and keyboard. */
function NavItem({ item, nested = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const toggleRef = useRef(null);
  const closeTimer = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => { clearTimeout(closeTimer.current); setOpen(false); return () => clearTimeout(closeTimer.current); }, [pathname]);
  if (item.external) return <li className="nav__item"><ExternalLink item={item} className="nav__link" /></li>;
  if (!item.children) return <li className="nav__item"><NavLink to={item.href} className="nav__link" end={item.href === '/'}>{item.label}</NavLink></li>;
  const id = 'nav-' + item.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <li className={nested ? 'nav__item nav__item--nested' : 'nav__item'} data-open={open} data-active={containsRoute(item, pathname) || undefined} ref={ref}
      onMouseEnter={() => { clearTimeout(closeTimer.current); setOpen(true); }} onMouseLeave={() => { closeTimer.current = setTimeout(() => setOpen(false), 150); }}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); toggleRef.current?.focus(); } }}>
      <div className="nav__row">
        {item.href && <NavLink to={item.href} className="nav__link">{item.label}</NavLink>}
        <button ref={toggleRef} type="button" className={item.href ? 'nav__toggle' : 'nav__link'} aria-label={item.href ? 'Toggle ' + item.label + ' submenu' : undefined} aria-controls={id} aria-expanded={open}
          onClick={(e) => setOpen((value) => e.detail > 0 ? true : !value)} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); requestAnimationFrame(() => ref.current?.querySelector('.nav__panel a')?.focus()); } }}>
          {!item.href && item.label}<Icon name={nested ? 'chevronRight' : 'chevronDown'} size={14} className="nav__caret" />
        </button>
      </div>
      <ul id={id} className="nav__panel" aria-label={item.label} inert={!open ? '' : undefined}>
        {item.children.map((child) => <NavItem key={child.label} item={child} nested />)}
      </ul>
    </li>
  );
}

function MobileItem({ item, onNavigate, open, onToggle }) {
  const { pathname } = useLocation();
  if (item.external) return <ExternalLink item={item} className="mobile-nav__link" onClick={onNavigate} />;
  if (!item.children) return <NavLink className="mobile-nav__link" to={item.href} end={item.href === '/'} onClick={onNavigate}>{item.label}</NavLink>;
  const id = 'mobile-' + item.label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return <div className="mobile-nav__group" data-active={containsRoute(item, pathname) || undefined}>
    <div className="mobile-nav__row">
      {item.href && <NavLink className="mobile-nav__link" to={item.href} onClick={onNavigate}>{item.label}</NavLink>}
      <button type="button" className="mobile-nav__toggle" aria-label={item.href ? 'Toggle ' + item.label + ' submenu' : undefined} aria-expanded={open} aria-controls={id} onClick={onToggle}>
        {!item.href && item.label}<Icon name="chevronDown" size={16} />
      </button>
    </div>
    {open && <div id={id} className="mobile-nav__sub"><MobileItems items={item.children} onNavigate={onNavigate} /></div>}
  </div>;
}

// Each menu level shares one expanded item, including nested submenus.
function MobileItems({ items, onNavigate }) {
  const [openLabel, setOpenLabel] = useState(null);
  return items.map((item) => (
    <MobileItem
      key={item.label}
      item={item}
      onNavigate={onNavigate}
      open={openLabel === item.label}
      onToggle={() => setOpenLabel((current) => current === item.label ? null : item.label)}
    />
  ));
}

function MobileNav({ onNavigate, scrolled }) {
  return <nav id="mobile-menu" className="mobile-nav" data-scrolled={scrolled} aria-label="Mobile"><div className="container">
    <MobileItems items={NAV} onNavigate={onNavigate} />
    <div className="mobile-nav__footer">
      <Link to="/contact-us" className="btn btn--primary mobile-nav__contact" onClick={onNavigate}>
        <Icon name="mail" size={16} />
        Contact us
      </Link>
    </div>
  </div></nav>;
}

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const progressRef = useRef(null);
  const burgerRef = useRef(null);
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

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') { setMenuOpen(false); burgerRef.current?.focus(); }
      if (e.key === 'Tab') {
        const items = [burgerRef.current, ...document.querySelectorAll('#mobile-menu a, #mobile-menu button')].filter(Boolean);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    const onResize = () => { if (window.innerWidth >= 1100) setMenuOpen(false); };
    // A press anywhere outside the drawer closes it; the burger toggles it itself.
    const onPointerDown = (e) => {
      if (e.target.closest('#mobile-menu') || burgerRef.current?.contains(e.target)) return;
      setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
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
            {/* Desktop only; on phones and tablets "Contact us" closes the menu drawer instead. */}
            <Link
              to="/contact-us"
              className="btn btn--outline header__contact"
              aria-label="Contact us"
              title="Contact us"
              aria-current={location.pathname === '/contact-us' ? 'page' : undefined}
            >
              <Icon name="mail" size={16} />
              <span aria-hidden="true">Contact us</span>
            </Link>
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
              <span className="header__label" aria-hidden="true">Portal</span>
            </Link>
            <button
              className="burger"
              ref={burgerRef}
              aria-controls="mobile-menu"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className="burger__bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className="header__label" aria-hidden="true">{menuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>
        </div>
        <span className="scroll-progress" ref={progressRef} aria-hidden="true" />
      </header>
      {menuOpen && <MobileNav onNavigate={() => setMenuOpen(false)} scrolled={scrolled} />}
    </>
  );
}
