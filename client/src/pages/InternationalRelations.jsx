/**
 * International Relations (/international-relations).
 *
 * All content comes from data/international-relations.json, so partners,
 * achievements, projects and photos can be added without touching this file.
 *
 * Sections, top to bottom:
 *   1. Page title + introduction              5. Achievements (timeline)
 *   2. Stats strip                            6. Collaborations & projects
 *   3. Partner globe + timeline + list        7. Gallery
 *   4. Featured partnerships                  8. "Partner with Fosco" + form
 *
 * The globe, its filters, the year slider and the stats share one piece of
 * state here, so moving the slider updates all of them together.
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DATA from '../data/international-relations.json';
import { useDocumentMeta } from '../hooks.js';
import { PageBanner } from '../components/common.jsx';
import { Icon } from '../components/Icons.jsx';
import { Reveal } from '../components/motion.jsx';
import { Viewer } from './Gallery.jsx';
import { PARTNER_TYPES, TYPE_KEYS, VIEWS, inView } from '../components/international/partnerTypes.js';
import {
  AnimatedNumber, PartnerLogo, TypeBadge, TypeMark, useNearViewport,
} from '../components/international/bits.jsx';
import { PartnerModal } from '../components/international/PartnerDetail.jsx';
import { PartnerForm } from '../components/international/PartnerForm.jsx';

// The globe (d3-geo + world outlines) is only downloaded when it nears the viewport.
const PartnerGlobe = lazy(() => import('../components/international/PartnerGlobe.jsx'));

const { meta, partners: PARTNERS, achievements: ACHIEVEMENTS, projects: PROJECTS, gallery: GALLERY } = DATA;
const CURRENT_YEAR = new Date().getFullYear();
const FIRST_YEAR = Math.min(...PARTNERS.map((p) => p.since));
const PARTNER_BY_ID = Object.fromEntries(PARTNERS.map((p) => [p.id, p]));
const PLAY_STEP_MS = 900;
// Globe views: Global, Ghana, then each continent that has at least one partner (in VIEWS order).
const SCOPES = ['global', ...Object.keys(VIEWS).filter((k) => k !== 'global' && PARTNERS.some((p) => inView(p, k)))];
const yearPct = (y) => `${((y - FIRST_YEAR) / Math.max(1, CURRENT_YEAR - FIRST_YEAR)) * 100}%`;

const ACHIEVEMENT_KINDS = {
  award: { label: 'Award', icon: 'trophy' },
  recognition: { label: 'Recognition', icon: 'shield' },
  delegation: { label: 'Delegation hosted', icon: 'users' },
  conference: { label: 'Conference', icon: 'chat' },
  certification: { label: 'Certification', icon: 'check' },
};

/** Headline figures for whichever partners are active in the chosen year. */
function computeStats(active, year) {
  return [
    { label: 'Partners', value: active.length, icon: 'users' },
    { label: 'Continents reached', value: new Set(active.map((p) => p.continent).filter(Boolean)).size, icon: 'globe' },
    { label: 'Countries', value: new Set(active.map((p) => p.country)).size, icon: 'flag' },
    { label: 'Years of collaboration', value: Math.max(0, year - FIRST_YEAR), icon: 'calendar' },
  ];
}

/** Section title in the site's style (title only). */
function Head({ id, title }) {
  return (
    <header className="section-head ir-head">
      <h2 id={id}>{title}</h2>
    </header>
  );
}

export default function InternationalRelations() {
  useDocumentMeta(meta.title, meta.mission);

  // ---- Shared globe state ---------------------------------------------------
  const [year, setYear] = useState(CURRENT_YEAR);
  const [playing, setPlaying] = useState(false);
  const [category, setCategory] = useState('all'); // 'all' or one partner type: show only that type
  const [scope, setScope] = useState('global'); // 'global' or a continent from VIEWS
  const [focusId, setFocusId] = useState(null); // highlighted on the globe
  const [modalId, setModalId] = useState(null); // shown in the details modal
  const [flyRequest, setFlyRequest] = useState(null); // { id, n } — n makes repeat requests distinct
  const globeBox = useRef(null);
  const legendRow = useRef(null);
  const globeNear = useNearViewport(globeBox);

  const active = useMemo(() => PARTNERS.filter((p) => p.since <= year), [year]);
  const visible = useMemo(() => active.filter((p) => category === 'all' || p.type === category), [active, category]);
  const visibleIds = useMemo(() => new Set(visible.map((p) => p.id)), [visible]);
  const listed = useMemo(
    () => visible
      .filter((p) => inView(p, scope))
      .sort((a, b) => a.since - b.since || a.name.localeCompare(b.name)),
    [visible, scope],
  );
  const stats = useMemo(() => computeStats(active, year), [active, year]);
  const startYears = useMemo(() => [...new Set(PARTNERS.map((p) => p.since))], []);

  // Drop the highlight if its partner is filtered out or not yet a partner in the chosen year.
  useEffect(() => {
    if (focusId && !visibleIds.has(focusId)) setFocusId(null);
  }, [focusId, visibleIds]);

  // ▶ Play: advance one year at a time until the current year.
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => setYear((y) => Math.min(y + 1, CURRENT_YEAR)), PLAY_STEP_MS);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (playing && year >= CURRENT_YEAR) setPlaying(false);
  }, [playing, year]);

  function togglePlay() {
    if (playing) return setPlaying(false);
    if (year >= CURRENT_YEAR) setYear(FIRST_YEAR);
    setPlaying(true);
  }

  // On phones the pills sit in a sliding row: keep the chosen one in view.
  useEffect(() => {
    const row = legendRow.current;
    const pill = row?.querySelector('[aria-pressed="true"]');
    if (!pill || row.scrollWidth <= row.clientWidth) return;
    const left = pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
  }, [category]);

  /** Show only one category; choosing the active one again goes back to all. */
  function chooseCategory(key) {
    setCategory((cur) => (cur === key ? 'all' : key));
  }

  /**
   * Point at a partner: highlight it and turn the globe to it.
   * `modal` opens its details; `scroll` brings the globe into view first.
   */
  const showPartner = useCallback((id, { modal = false, scroll = false } = {}) => {
    const p = PARTNER_BY_ID[id];
    if (!p) return;
    // Make sure the partner is actually on the globe.
    setCategory((cur) => (cur === 'all' || cur === p.type ? cur : 'all'));
    setYear((y) => Math.max(y, p.since));
    setPlaying(false);
    // Keep the current view if it already includes this partner; otherwise switch to its continent.
    setScope((cur) => (inView(p, cur) ? cur : p.continent));
    setFocusId(id);
    setFlyRequest({ id, n: Date.now() });
    if (modal) setModalId(id);
    if (scroll) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      globeBox.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
  }, []);

  // ---- Gallery viewer -------------------------------------------------------
  const [photo, setPhoto] = useState(null);
  const galleryItems = useMemo(() => GALLERY.map((g) => ({ id: g.id, src: g.src, album: g.caption })), []);
  const featured = PARTNERS.filter((p) => p.featured);
  const achievements = [...ACHIEVEMENTS].sort((a, b) => b.year - a.year);
  const asOf = year < CURRENT_YEAR ? year : null;
  const modalPartner = modalId && PARTNER_BY_ID[modalId];

  return (
    <div className="ir-page">
      {/* 1. Title ------------------------------------------------------------- */}
      <PageBanner title={meta.title} crumbs={[{ label: 'International Relations' }]} />

      {/* Introduction: what International Relations means at FOSCO ------------ */}
      {meta.intro && (
        <section className="section ir-intro" aria-labelledby="ir-intro-title">
          <div className="container">
            <Reveal className="ir-intro__inner">
              {/* The photo carries the section title. */}
              <figure className="ir-intro__media">
                <img src={meta.intro.image} alt={meta.intro.imageAlt} loading="lazy" decoding="async" width="809" height="720" />
                <h2 id="ir-intro-title">{meta.intro.title}</h2>
              </figure>

              {/* A word from the Principal on what International Relations means. */}
              <figure className="ir-intro__quote">
                <blockquote>
                  {meta.intro.quote.map((para) => <p key={para}>{para}</p>)}
                </blockquote>
                <figcaption>
                  {meta.intro.quoteBy.photo && (
                    <img src={meta.intro.quoteBy.photo} alt="" loading="lazy" decoding="async" width="56" height="56" />
                  )}
                  <span>
                    <strong>{meta.intro.quoteBy.name}</strong>
                    <small>{meta.intro.quoteBy.role}</small>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>
      )}

      {/* 2. Stats strip -------------------------------------------------------- */}
      <section className="ir-stats" aria-label={`Partnerships at a glance${asOf ? `, as of ${asOf}` : ''}`}>
        <div className="container">
          <ul className="ir-stats__list">
            {stats.map((s) => (
              <li key={s.label}>
                <Icon name={s.icon} size={22} />
                <strong><AnimatedNumber value={s.value} /></strong>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
          {asOf && <p className="ir-stats__asof">As of {asOf}</p>}
        </div>
      </section>

      {/* 3. Partner globe ------------------------------------------------------- */}
      <section className="section section--alt ir-map-section" id="partner-map" aria-labelledby="ir-map-title">
        <div className="container">
          <Head id="ir-map-title" title="Our Global Network" />

          <div className="ir-toolbar">
            <div className="ir-scope" role="group" aria-label="Globe view">
              {SCOPES.map((key) => (
                <button key={key} type="button" aria-pressed={scope === key} onClick={() => setScope(key)}>
                  {key === 'global' && <Icon name="globe" size={16} />}{VIEWS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="ir-stage" ref={globeBox}>
            {globeNear ? (
              <Suspense fallback={<div className="ir-globe ir-globe--loading" aria-busy="true"><span>Loading globe…</span></div>}>
                <PartnerGlobe
                  home={meta.home}
                  partners={PARTNERS}
                  visibleIds={visibleIds}
                  scope={scope}
                  focusId={focusId}
                  onOpen={(id) => showPartner(id, { modal: true })}
                  flyRequest={flyRequest}
                />
              </Suspense>
            ) : (
              <div className="ir-globe ir-globe--loading" aria-hidden="true" />
            )}
          </div>

          {/* Year slider + play ------------------------------------------------- */}
          <div className="ir-timeline">
            <button
              type="button"
              className="ir-play"
              onClick={togglePlay}
              aria-label={playing ? 'Pause timeline' : 'Play the partnership timeline'}
            >
              <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
            </button>
            <div className="ir-timeline__track">
              <label htmlFor="ir-year" className="sr-only">Show partnerships up to year</label>
              <input
                id="ir-year"
                type="range"
                min={FIRST_YEAR}
                max={CURRENT_YEAR}
                step={1}
                value={year}
                onChange={(e) => { setPlaying(false); setYear(Number(e.target.value)); }}
                aria-valuetext={`${year}: ${active.length} partners`}
                style={{ '--fill': yearPct(year) }}
              />
              {/* Dots mark the years in which a new partnership began. */}
              <div className="ir-timeline__ticks" aria-hidden="true">
                {startYears.map((y) => <i key={y} className={y <= year ? 'is-on' : ''} style={{ left: yearPct(y) }} />)}
              </div>
              <div className="ir-timeline__ends" aria-hidden="true"><span>{FIRST_YEAR}</span><span>{CURRENT_YEAR}</span></div>
            </div>
            <output className="ir-timeline__year" htmlFor="ir-year">{year}</output>
          </div>

          {/* Category filters: pick one to show only that type, on the globe and in the list. */}
          <div className="ir-legend" ref={legendRow} role="group" aria-label="Show partners by type">
            <button
              type="button"
              className="ir-legend__item ir-legend__item--all"
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              <span>All</span>
              <span className="ir-legend__count" aria-label={`${active.length} partners`}>{active.length}</span>
            </button>
            {TYPE_KEYS.map((key) => {
              const count = active.filter((p) => p.type === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  className="ir-legend__item"
                  aria-pressed={category === key}
                  onClick={() => chooseCategory(key)}
                  title={PARTNER_TYPES[key].description}
                >
                  <TypeMark type={key} size={20} />
                  <span>{PARTNER_TYPES[key].label}</span>
                  <span className="ir-legend__count" aria-label={`${count} partners`}>{count}</span>
                </button>
              );
            })}
          </div>

          {/* Accessible list alternative to the globe pins ---------------------- */}
          <div className="ir-list">
            <p className="ir-list__count" aria-live={playing ? 'off' : 'polite'}>
              Showing <strong>{listed.length}</strong> {category === 'all' ? '' : `${PARTNER_TYPES[category].label.toLowerCase()} `}{listed.length === 1 ? 'partner' : 'partners'}{scope === 'global' ? '' : ` in ${VIEWS[scope].label}`}{asOf ? ` as of ${asOf}` : ''}
            </p>
            {listed.length ? (
              <ul className="ir-list__grid">
                {listed.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className={`ir-card${p.id === focusId ? ' is-selected' : ''}`}
                      aria-haspopup="dialog"
                      onClick={() => showPartner(p.id, { modal: true })}
                    >
                      <PartnerLogo partner={p} size={40} />
                      <span className="ir-card__body">
                        <strong>{p.name}</strong>
                        <small>{p.city}, {p.country} · since {p.since}</small>
                      </span>
                      <TypeBadge type={p.type} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ir-empty">No partners match these filters for {year}. Try another year or type.</p>
            )}
          </div>
        </div>
      </section>

      {/* 4. Featured partnerships ---------------------------------------------- */}
      <section className="section" aria-labelledby="ir-featured-title">
        <div className="container">
          <Head id="ir-featured-title" title="Featured Partnerships" />
          <div className="ir-featured">
            {featured.map((p, i) => (
              <Reveal as="article" key={p.id} className="ir-feature" delay={i * 80}>
                <div className="ir-feature__media">
                  <img src={p.image} alt="" loading="lazy" decoding="async" width="800" height="450" />
                  <PartnerLogo partner={p} size={52} />
                </div>
                <div className="ir-feature__body">
                  <div className="ir-feature__meta">
                    <TypeBadge type={p.type} />
                    <span className="ir-since">Since {p.since}{p.sinceIsPlaceholder ? '*' : ''}</span>
                  </div>
                  <h3>{p.name}</h3>
                  <p className="ir-feature__place"><Icon name="pin" size={14} />{p.city}, {p.country}</p>
                  <p className="ir-feature__summary">{p.summary}</p>
                  <ul className="ir-outcomes">
                    {p.outcomes.slice(0, 3).map((o) => (
                      <li key={o}><Icon name="check" size={16} /><span>{o}</span></li>
                    ))}
                  </ul>
                  <div className="ir-feature__actions">
                    <button type="button" className="btn btn--outline" onClick={() => showPartner(p.id, { scroll: true })}>
                      <Icon name="globe" size={16} /> See on globe
                    </button>
                    {p.link && (
                      <a className="btn btn--ghost" href={p.link} target="_blank" rel="noreferrer">
                        Website <span className="sr-only">of {p.name} (opens in a new tab)</span><Icon name="external" size={15} />
                      </a>
                    )}
                  </div>
                  {p.sinceIsPlaceholder && <p className="ir-footnote">* Start year to be confirmed.</p>}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Achievements -------------------------------------------------------- */}
      <section className="section section--tint" aria-labelledby="ir-achievements-title">
        <div className="container">
          <Head id="ir-achievements-title" title="Achievements & Recognition" />
          <ol className="ir-achievements">
            {achievements.map((a, i) => {
              const kind = ACHIEVEMENT_KINDS[a.category] || ACHIEVEMENT_KINDS.recognition;
              const partner = a.partnerId && PARTNER_BY_ID[a.partnerId];
              return (
                <Reveal as="li" key={a.id} className="ir-achievement" delay={i * 60}>
                  <span className="ir-achievement__year">{a.year}</span>
                  <span className="ir-achievement__icon"><Icon name={kind.icon} size={20} /></span>
                  <div className="ir-achievement__body">
                    <span className="chip">{kind.label}</span>
                    <h3>{a.title}</h3>
                    <p>{a.description}</p>
                    {partner && (
                      <button type="button" className="ir-link" aria-haspopup="dialog" onClick={() => showPartner(partner.id, { modal: true })}>
                        With {partner.name} <Icon name="arrowRight" size={14} />
                      </button>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 6. Collaborations & projects ------------------------------------------ */}
      <section className="section" aria-labelledby="ir-projects-title">
        <div className="container">
          <Head id="ir-projects-title" title="Collaborations & Projects" />
          <div className="ir-projects">
            {PROJECTS.map((proj, i) => (
              <Reveal as="article" key={proj.id} className="ir-project" delay={i * 70}>
                <img src={proj.image} alt="" loading="lazy" decoding="async" width="800" height="500" />
                <div className="ir-project__body">
                  <span className="chip">{proj.kind}</span>
                  <h3>{proj.title}</h3>
                  <p className="ir-project__period"><Icon name="calendar" size={14} />{proj.period}</p>
                  <p>{proj.description}</p>
                  <div className="ir-project__partners">
                    <span>With</span>
                    {proj.partnerIds.map((id) => PARTNER_BY_ID[id]).filter(Boolean).map((p) => (
                      <button key={p.id} type="button" className="ir-link" aria-haspopup="dialog" onClick={() => showPartner(p.id, { modal: true })}>
                        <TypeMark type={p.type} size={16} />{p.name}
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Gallery ------------------------------------------------------------- */}
      <section className="section section--alt" aria-labelledby="ir-gallery-title">
        <div className="container">
          <Head id="ir-gallery-title" title="Gallery" />
          <ul className="ir-gallery">
            {GALLERY.map((g, i) => (
              <li key={g.id}>
                <button type="button" onClick={() => setPhoto(i)} aria-label={`Open photo: ${g.caption}`}>
                  <img src={g.thumb || g.src} alt="" loading="lazy" decoding="async" width="600" height="400" />
                  <span className="ir-gallery__caption">{g.caption}{g.year ? ` · ${g.year}` : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {photo !== null && <Viewer items={galleryItems} index={photo} onClose={() => setPhoto(null)} onNavigate={setPhoto} />}

      {/* 8. Partner with Fosco -------------------------------------------------- */}
      <section className="section section--dark ir-cta" aria-labelledby="ir-cta-title">
        <div className="container ir-cta__inner">
          <div className="ir-cta__text">
            <h2 id="ir-cta-title">Partner with Fosco</h2>
            <p>
              We welcome universities, colleges, schools, NGOs and development partners who share our commitment to
              excellent teacher education. Tell us a little about your institution and how you would like to collaborate,
              and the International Relations office will be in touch.
            </p>
            <ul className="ir-cta__points">
              <li><Icon name="users" size={18} />Staff and student exchanges</li>
              <li><Icon name="book" size={18} />Joint research and publications</li>
              <li><Icon name="heart" size={18} />Funding and community projects</li>
            </ul>
          </div>
          <PartnerForm />
        </div>
      </section>

      {modalPartner && <PartnerModal key={modalPartner.id} partner={modalPartner} onClose={() => setModalId(null)} />}
    </div>
  );
}
