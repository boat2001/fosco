import { Link, useLocation } from 'react-router-dom';
import { useDocumentMeta } from '../hooks.js';
import { NAV } from '../data/site.js';
import { PageBanner } from './common.jsx';
import { Icon } from './Icons.jsx';

/** The menu items leading to `pathname`, outermost first. */
function trail(items, pathname, path = []) {
  for (const item of items) {
    if (item.href === pathname) return [...path, item];
    const found = item.children && trail(item.children, pathname, [...path, item]);
    if (found) return found;
  }
}

const isExternal = (href = '') => /^https?:/.test(href);

/**
 * Interior page shell: banner with breadcrumbs taken from the main menu, then
 * the page's blocks in a container. `crumbs` overrides the menu lookup for
 * pages that aren't in the menu (a single department, say). `description` is
 * for search results and link previews only; the banner shows just the title.
 */
export function PageLayout({ title, description, crumbs, children }) {
  const { pathname } = useLocation();
  useDocumentMeta(title, description);
  const path = crumbs || (trail(NAV, pathname) || [])
    // A menu group named like its first page (News › News) would repeat itself.
    .filter((item, i, all) => item.label !== all[i + 1]?.label)
    .map((item) => ({
      label: item.label,
      href: item.href === pathname || isExternal(item.href) ? undefined : item.href,
    }));

  return (
    <>
      <PageBanner title={title} crumbs={path.length ? path : [{ label: title }]} />
      <section className="section">
        <div className="container">{children}</div>
      </section>
    </>
  );
}

/** One titled band of a page. */
export function Block({ eyebrow, title, text, children, id, className = '' }) {
  return (
    <section className={`about-block ${className}`.trim()} id={id} aria-labelledby={id && id + '-title'}>
      {(eyebrow || title) && (
        <header className="about-block__head">
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          {title && <h2 id={id && id + '-title'}>{title}</h2>}
          {text && <p>{text}</p>}
        </header>
      )}
      {children}
    </section>
  );
}

/** Onward links at the foot of a page; external ones open in a new tab. */
export function LinkCards({ items }) {
  return (
    <div className="about-links">
      {items.map((item) => {
        const body = (
          <>
            <span className="about-link__icon"><Icon name={item.icon} size={20} /></span>
            <span>
              <strong>{item.label}</strong>
              <small>{item.text}</small>
            </span>
            <Icon name="arrowRight" size={16} className="about-link__arrow" />
          </>
        );
        return isExternal(item.href) ? (
          <a key={item.href} href={item.href} className="about-link" target="_blank" rel="noreferrer">{body}</a>
        ) : (
          <Link key={item.href} to={item.href} className="about-link">{body}</Link>
        );
      })}
    </div>
  );
}

/** A short callout with a bold lead-in. */
export function Note({ title, children }) {
  return (
    <aside className="about-note">
      <strong>{title}</strong>
      <p>{children}</p>
    </aside>
  );
}
