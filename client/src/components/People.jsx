import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { PEOPLE, findPersonId, rolesFor } from '../data/people.js';
import { CONTACT } from '../data/site.js';
import { Icon } from './Icons.jsx';
import { Img } from './Img.jsx';

const slugify = (text = '') => text.toLowerCase().replace(/^(mr|mrs|ms|dr|rev|prof)\.?\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Turns a list entry ({ id, role } from data/people.js, or { name, role, image }
 * from an archived page) into everything a card and profile need.
 */
function resolve(entry) {
  const id = entry.id || findPersonId(entry.name);
  const person = (id && PEOPLE[id]) || {};
  return {
    ...person,
    key: id || slugify(entry.name),
    name: person.name || entry.name,
    image: person.image || entry.image,
    role: entry.role,
    roles: id ? rolesFor(id) : [],
  };
}

function Portrait({ person, className }) {
  return person.image ? (
    <Img src={person.image} alt="" className={className} loading="lazy" width="720" height="600" />
  ) : (
    <span className={`${className} person-portrait--empty`} aria-hidden="true"><Icon name="user" size={40} /></span>
  );
}

function ProfileDialog({ people, index, onClose, onStep }) {
  const ref = useRef(null);
  const person = people[index];
  const many = people.length > 1;
  const phone = person.phone?.replace(/[\s()-]/g, '');
  const validPhone = /^(?:0\d{9}|\+233\d{9})$/.test(phone || '');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  // Each new profile starts at the top on small screens, where the dialog scrolls.
  useEffect(() => {
    ref.current?.querySelectorAll('.profile__panel').forEach((el) => el.scrollTo?.(0, 0));
  }, [index]);

  const onKeyDown = (e) => {
    if (!many || e.target.closest('a, input')) return;
    if (e.key === 'ArrowRight') onStep(1);
    if (e.key === 'ArrowLeft') onStep(-1);
  };

  // Roles held elsewhere: the card's own role leads, and the page being viewed already says the rest.
  const { pathname } = useLocation();
  const otherRoles = person.roles.filter((r) => r.role !== person.role && r.href !== pathname);

  // Portalled to <body> so article (.prose) styles on content pages don't reach it.
  return createPortal(
    <dialog
      ref={ref}
      className="profile"
      aria-labelledby="profile-name"
      onClose={onClose}
      onKeyDown={onKeyDown}
      // A click on the backdrop lands on the <dialog> itself, outside its panel.
      onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
    >
      <div className="profile__panel">
        <button type="button" className="profile__close" onClick={() => ref.current.close()} aria-label="Close profile">
          <span aria-hidden="true">×</span>
        </button>

        {/* Desktop: photo and contact in a side column. Phones: the photo shrinks beside the name. */}
        <aside className="profile__aside">
          <div className="profile__media">
            <Portrait person={person} className="profile__photo" />
          </div>
          <div className="profile__contact">
            <h3>Contact</h3>
            <a href={validPhone ? `tel:${phone}` : CONTACT.phoneHref}><Icon name="phone" size={14} />{validPhone ? person.phone : CONTACT.phone}</a>
            <a href={`mailto:${person.email || CONTACT.email}`}><Icon name="mail" size={14} />{person.email || CONTACT.email}</a>
            {!person.email && <p>Messages for staff are passed on by the College.</p>}
          </div>
        </aside>

        <div className="profile__main">
          <header className="profile__head">
            <span className="eyebrow">Foso College of Education</span>
            <h2 id="profile-name">{person.name}</h2>
            <p className="profile__role">{person.role}</p>
          </header>

          <div className="profile__details">
            {otherRoles.length > 0 && (
              <div className="profile__section">
                <h3>Also serves as</h3>
                <ul className="profile__roles">
                  {otherRoles.map((r) => (
                    <li key={r.role + r.label}>
                      <span>{r.role}</span>
                      <Link to={r.href}>{r.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {person.bio && (
              <div className="profile__section profile__bio">
                <h3>Profile</h3>
                {person.bio.map((p, i) => <p key={i} style={{ whiteSpace: 'pre-line' }}>{p}</p>)}
              </div>
            )}

            {person.qualifications && (
              <div className="profile__section">
                <h3>Qualifications</h3>
                <ul className="profile__quals">
                  {person.qualifications.map((q) => <li key={q}><Icon name="cap" size={16} />{q}</li>)}
                </ul>
              </div>
            )}
          </div>

          {many && (
            <nav className="profile__nav" aria-label="Browse profiles">
              <button type="button" onClick={() => onStep(-1)}>
                <Icon name="chevronRight" size={16} style={{ transform: 'rotate(180deg)' }} />
                <span>Previous<b>{people[(index - 1 + people.length) % people.length].name}</b></span>
              </button>
              <span className="profile__count" aria-live="polite">{index + 1} of {people.length}</span>
              <button type="button" onClick={() => onStep(1)}>
                <span>Next<b>{people[(index + 1) % people.length].name}</b></span>
                <Icon name="chevronRight" size={16} />
              </button>
            </nav>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

/**
 * A grid of people cards. Each opens a profile modal whose state lives in the
 * URL (?profile=<id>), so a profile can be shared, and the phone back button
 * closes it rather than leaving the page.
 */
export function PeopleGrid({ entries, compact = false, variant }) {
  const people = entries.map(resolve);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const openKey = params.get('profile');
  const index = people.findIndex((p) => p.key === openKey);

  const withProfile = (key) => {
    const next = new URLSearchParams(params);
    if (key) next.set('profile', key);
    else next.delete('profile');
    return next;
  };

  const open = (key) => setParams(withProfile(key), { state: { profileOpened: true } });
  const step = (by) => setParams(withProfile(people[(index + by + people.length) % people.length].key), { replace: true, state: location.state });
  const close = () => {
    // Opened from a card: step back so the history doesn't keep a stale profile entry.
    if (location.state?.profileOpened) navigate(-1);
    else setParams(withProfile(null), { replace: true });
  };

  if (!people.length) return null;

  return (
    <>
      <ul className={`people-grid${compact ? ' people-grid--compact' : ''}${variant ? ` people-grid--${variant}` : ''}`}>
        {people.map((person) => (
          <li key={person.key}>
            <button type="button" className="person-card" onClick={() => open(person.key)} aria-haspopup="dialog">
              <span className="person-card__media">
                <Portrait person={person} className="person-card__photo" />
              </span>
              <span className="person-card__body">
                <strong className="person-card__name">{person.name}</strong>
                <span className="person-card__role">{person.role}</span>
                <span className="person-card__more">View profile <Icon name="arrowRight" size={14} /></span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {index >= 0 && <ProfileDialog people={people} index={index} onClose={close} onStep={step} />}
    </>
  );
}
