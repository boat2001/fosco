import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icons.jsx';
import { CONTACT, SITE } from '../data/site.js';
import { libraryApi } from './api.js';
import { LIB_NAV, LIBRARY } from './content.js';
import { groupWeek, activeWeek, useOpenStatus, SCHEDULES } from './hours.js';
import { MAIN_SITE, to } from './base.js';
import seed from './seed.json';
import { LOCAL_TARGETS, SearchBox } from './SearchBox.jsx';
import LanguageSelector from '../components/LanguageSelector.jsx';

// ---- Settings, loaded once and shared by every page --------------------------

const SettingsContext = createContext({ settings: seed.settings, reload: () => {} });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(seed.settings);
  const reload = () => libraryApi.settings().then((s) => setSettings({ ...seed.settings, ...s })).catch(() => {});
  useEffect(() => { reload(); }, []);
  return <SettingsContext.Provider value={{ settings, reload, setSettings }}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);

/** Title and description for a library page. */
export function useLibraryMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} – ${LIBRARY.short}` : `${LIBRARY.name} – ${LIBRARY.college}`;
    if (description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', 'description');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', description);
    }
  }, [title, description]);
}

/** A link to the main College website, which may be another host. */
export function MainSiteLink({ href = '/', children, ...rest }) {
  return MAIN_SITE ? <a href={MAIN_SITE + href} {...rest}>{children}</a> : <Link to={href} {...rest}>{children}</Link>;
}

// ---- Pieces ----------------------------------------------------------------

export function OpenBadge({ className = '' }) {
  const { settings } = useSettings();
  const status = useOpenStatus(settings);
  return (
    <span className={`lib-open ${status.open ? 'is-open' : ''} ${className}`} aria-live="polite">
      <span className="lib-open__dot" aria-hidden="true" />
      {status.text}
    </span>
  );
}

function AlertBar() {
  const { settings } = useSettings();
  const alert = settings.alert;
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem('lib-alert') === alert?.text; } catch { return false; }
  });
  if (!alert?.active || !alert.text || dismissed) return null;
  const dismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem('lib-alert', alert.text); } catch { /* private mode */ }
  };
  return (
    <div className={`lib-alert lib-alert--${alert.tone || 'info'}`} role="status">
      <div className="container lib-alert__inner">
        <Icon name={alert.tone === 'warning' ? 'alert' : 'megaphone'} size={17} />
        <p>
          {alert.text}
          {alert.link && <> <a href={alert.link}>Details</a></>}
        </p>
        <button type="button" onClick={dismiss} aria-label="Dismiss announcement"><Icon name="close" size={16} /></button>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div className="lib-topbar">
      <div className="container lib-topbar__inner">
        <OpenBadge />
        <LanguageSelector />
        <ul className="lib-topbar__links">
          <li><MainSiteLink href="/"><Icon name="arrowRight" size={13} className="lib-flip" />{SITE.short} main site</MainSiteLink></li>
          <li><MainSiteLink href="/portal"><Icon name="user" size={13} />Portal</MainSiteLink></li>
        </ul>
      </div>
    </div>
  );
}

const isActive = (item, pathname) =>
  item.href ? item.href.split('?')[0] === pathname : item.children?.some((c) => c.href.split('?')[0] === pathname);

/** A drawer section that starts collapsed and opens or closes when its heading is tapped. */
function DrawerGroup({ item }) {
  const [open, setOpen] = useState(false);
  const id = 'lib-drawer-' + item.label.toLowerCase().replace(/\W+/g, '-');
  return (
    <div className="lib-drawer__group" data-open={open}>
      <h2>
        <button type="button" className="lib-drawer__toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
          {item.label}<Icon name="chevronDown" size={16} />
        </button>
      </h2>
      {open && (
        <div id={id}>
          {item.children.map((c) => (
            <NavLink key={c.label} to={c.href} end className="lib-drawer__link"><Icon name={c.icon} size={17} />{c.label}</NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

/** A top-level menu entry with a dropdown that works with mouse, touch and keyboard. */
function MenuItem({ item }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const timer = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Same markup and class names as the College site's header, so the menus look and behave alike.
  if (!item.children) {
    return (
      <li className="nav__item">
        <NavLink to={item.href} end className="nav__link">{item.label}</NavLink>
      </li>
    );
  }
  const id = 'lib-menu-' + item.label.toLowerCase().replace(/\W+/g, '-');
  return (
    <li
      className="nav__item"
      ref={ref}
      data-open={open}
      data-active={isActive(item, pathname) || undefined}
      onMouseEnter={() => { clearTimeout(timer.current); setOpen(true); }}
      onMouseLeave={() => { timer.current = setTimeout(() => setOpen(false), 150); }}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); ref.current?.querySelector('button')?.focus(); } }}
    >
      <div className="nav__row">
        <button
          type="button"
          className="nav__link"
          aria-expanded={open}
          aria-controls={id}
          onClick={(e) => setOpen((v) => (e.detail > 0 ? true : !v))}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              requestAnimationFrame(() => ref.current?.querySelector('.nav__panel a')?.focus());
            }
          }}
        >
          {item.label}
          <Icon name="chevronDown" size={14} className="nav__caret" />
        </button>
      </div>
      <ul id={id} className="nav__panel" aria-label={item.label} inert={!open ? '' : undefined}>
        {item.children.map((c) => (
          <li key={c.label} className="nav__item">
            <NavLink to={c.href} end className="nav__link">{c.label}</NavLink>
          </li>
        ))}
      </ul>
    </li>
  );
}

function Brand() {
  return (
    <Link to={to('/')} className="lib-brand" aria-label={`${LIBRARY.name} home`}>
      <img src="/media/2021/12/fosco-crest.png" alt="" width="44" height="46" />
      <span>
        <strong>{LIBRARY.name}</strong>
        <small>{LIBRARY.college}</small>
      </span>
    </Link>
  );
}

export function LibHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const burger = useRef(null);
  const searchBtn = useRef(null);
  const closeBtn = useRef(null);

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The phone menu: lock the page behind it, close on Escape, and keep Tab inside it.
  useEffect(() => {
    if (!menuOpen) return undefined;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { setMenuOpen(false); burger.current?.focus(); }
      if (e.key === 'Tab') {
        const items = [...document.querySelectorAll('#lib-drawer a, #lib-drawer button')];
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    const onResize = () => { if (window.innerWidth >= 1100) setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  // The search panel closes on Escape and hands focus back to its button.
  useEffect(() => {
    if (!searchOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setSearchOpen(false); searchBtn.current?.focus(); } };
    // It overlays the page, so a press anywhere outside it closes it.
    const onPointerDown = (e) => {
      if (e.target.closest('#lib-header-search') || searchBtn.current?.contains(e.target)) return;
      setSearchOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [searchOpen]);

  const closeMenu = () => { setMenuOpen(false); burger.current?.focus(); };

  return (
    <>
      <AlertBar />
      <TopBar />
      <header className={`lib-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="container lib-header__inner">
          <Brand />
          <nav aria-label="Library" className="lib-header__nav">
            <ul className="nav" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {LIB_NAV.map((item) => <MenuItem key={item.label} item={item} />)}
            </ul>
          </nav>
          <div className="lib-header__actions">
            <button
              ref={searchBtn}
              type="button"
              className={`lib-icon-btn lib-search-btn${searchOpen ? ' is-on' : ''}`}
              aria-expanded={searchOpen}
              aria-controls="lib-header-search"
              aria-label={searchOpen ? 'Close search' : 'Search the library'}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <Icon name={searchOpen ? 'close' : 'search'} size={18} />
              <span className="lib-search-btn__label" aria-hidden="true">{searchOpen ? 'Close' : 'Search'}</span>
            </button>
            <Link to={to('/ask')} className="btn btn--primary lib-header__cta"><Icon name="chat" size={16} />Ask a Librarian</Link>
            {/* Desktop only: on phones the menu carries the sign-in link at its foot. */}
            <Link to={to('/admin')} className="lib-icon-btn lib-admin-btn" aria-label="Admin sign-in" title="Admin sign-in"><Icon name="lock" size={17} /></Link>
            <button
              ref={burger}
              type="button"
              className="lib-burger"
              aria-expanded={menuOpen}
              aria-controls="lib-drawer"
              aria-label="Open menu"
              onClick={() => setMenuOpen(true)}
            >
              <Icon name="grid" size={20} />
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="lib-header-search" id="lib-header-search">
            <div className="container">
              <SearchBox targets={LOCAL_TARGETS} tone="light" autoFocus id="lib-header" onDone={() => setSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>
      {menuOpen && (
        <div className="lib-drawer" onClick={(e) => { if (e.target === e.currentTarget) closeMenu(); }}>
          <nav className="lib-drawer__panel" id="lib-drawer" aria-label="Library menu">
            <div className="lib-drawer__head">
              <strong>Menu</strong>
              <button ref={closeBtn} type="button" className="lib-icon-btn" onClick={closeMenu} aria-label="Close menu">
                <Icon name="close" size={18} />
              </button>
            </div>
            {LIB_NAV.map((item) =>
              item.children ? (
                <DrawerGroup key={item.label} item={item} />
              ) : (
                <div className="lib-drawer__group" key={item.label}>
                  <NavLink to={item.href} end className="lib-drawer__toggle">{item.label}</NavLink>
                </div>
              )
            )}
            {/* Search and Ask a Librarian follow straight after the menu; staff sign-in sits at the foot. */}
            <div className="lib-drawer__actions">
              <SearchBox targets={LOCAL_TARGETS.slice(0, 1)} tone="light" id="lib-drawer" onDone={() => setMenuOpen(false)} />
              <Link to={to('/ask')} className="btn btn--primary btn--block"><Icon name="chat" size={16} />Ask a Librarian</Link>
              <MainSiteLink href="/" className="lib-drawer__back">← {SITE.name}</MainSiteLink>
            </div>
            <Link to={to('/admin')} className="lib-drawer__admin"><Icon name="lock" size={15} />Admin sign-in</Link>
          </nav>
        </div>
      )}
    </>
  );
}

/** Interior page title band, styled like the main site's page banner. */
export function LibBanner({ title, eyebrow, crumbs = [], children }) {
  return (
    <section className="page-banner page-banner--wrap lib-banner">
      <span className="aurora" aria-hidden="true"><i /><i /></span>
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to={to('/')}>Library</Link>
          {crumbs.map((c, i) => (
            <span key={c.label} style={{ display: 'contents' }}>
              <Icon name="chevronRight" size={13} className="breadcrumbs__sep" />
              {c.href ? <Link to={c.href}>{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{c.label}</span>}
            </span>
          ))}
        </nav>
        {eyebrow && <span className="lib-banner__eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {children}
      </div>
      <span className="kente-edge" aria-hidden="true" />
    </section>
  );
}

/** The week's hours as a small table, for the footer and visit panels. */
export function HoursTable({ className = '', hideCaption = false }) {
  const { settings } = useSettings();
  const groups = groupWeek(activeWeek(settings));
  return (
    <table className={`lib-hours ${className}`}>
      <caption className={hideCaption ? 'sr-only' : undefined}>{SCHEDULES[settings.schedule] || SCHEDULES.regular}</caption>
      <tbody>
        {groups.map((g) => (
          <tr key={g.label} className={g.time === 'Closed' ? 'is-closed' : ''}>
            <th scope="row">{g.label}</th>
            <td>{g.time}</td>
          </tr>
        ))}
        <tr className="is-closed"><th scope="row">Public holidays</th><td>Closed</td></tr>
      </tbody>
    </table>
  );
}

export function LibFooter() {
  const { settings } = useSettings();
  const contact = settings.contact || {};
  const groups = [
    { title: 'Find Materials', links: LIB_NAV[1].children },
    {
      title: 'Services',
      links: LIB_NAV[2].children,
    },
  ];
  return (
    <footer className="footer lib-footer">
      <span className="kente-edge kente-edge--top" aria-hidden="true" />
      <div className="container">
        <div className="lib-footer__main">
          <div className="lib-footer__brand">
            <div className="lib-footer__logo">
              <img src="/media/2021/12/fosco-crest.png" alt="" width="52" height="54" />
              <span><strong>{LIBRARY.name}</strong><small>{LIBRARY.college}</small></span>
            </div>
            <ul className="lib-footer__contact">
              {contact.location && <li><Icon name="pin" size={15} />{contact.location}</li>}
              {contact.phone && <li><Icon name="phone" size={15} /><a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}>{contact.phone}</a></li>}
              {contact.email && <li><Icon name="mail" size={15} /><a href={`mailto:${contact.email}`}>{contact.email}</a></li>}
            </ul>
          </div>
          {groups.map((g) => (
            <nav key={g.title} className="footer__group" aria-label={g.title}>
              <h3>{g.title}</h3>
              <ul>{g.links.map((l) => <li key={l.label}><Link to={l.href}>{l.label}</Link></li>)}</ul>
            </nav>
          ))}
          <div className="footer__group lib-footer__hours">
            <h3>Opening hours <span className="lib-footer__sched">{SCHEDULES[settings.schedule] || SCHEDULES.regular}</span></h3>
            <HoursTable hideCaption />
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} {LIBRARY.name}, {LIBRARY.college}</span>
          <span className="footer__legal">
            <MainSiteLink href="/">{SITE.short} website</MainSiteLink>
            <a href={`mailto:${CONTACT.email}`}>Contact the College</a>
            <Link to={to('/admin')}>Admin sign-in</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
