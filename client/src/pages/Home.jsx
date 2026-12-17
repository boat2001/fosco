import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import {
  admissionsOpen, HERO_SLIDES, DEPARTMENTS, STUDENT_GUIDE, STATS, SITE, CAMPUS_HIGHLIGHTS,
  MOSAIC, WELCOME_MESSAGES, ADMISSIONS,
} from '../data/site.js';
import { Icon } from '../components/Icons.jsx';
import { SectionHead, NewsCard, Loading } from '../components/common.jsx';
import { Reveal, CountUp } from '../components/motion.jsx';

const SLIDE_MS = 7000;

/** Splits a headline into words, flagging the ones inside the slide's accent phrase. */
function headlineWords(title, accent) {
  const at = accent ? title.indexOf(accent) : -1;
  const parts = at < 0
    ? [[title, false]]
    : [[title.slice(0, at), false], [accent, true], [title.slice(at + accent.length), false]];
  return parts.flatMap(([text, hot]) => text.split(' ').filter(Boolean).map((word) => ({ word, hot })));
}

/** Whole days left to apply, counting the closing day itself. */
function daysToApply() {
  const close = new Date(`${ADMISSIONS.deadlineISO}T23:59:59Z`); // Ghana is on UTC, as admissionsOpen()
  return Math.ceil((close - Date.now()) / 86400000);
}

const pad = (n) => String(n).padStart(2, '0');

/** Each headline word is its own inline-block, so its lines are its distinct word rows. */
const countLines = (h1) => new Set([...h1.querySelectorAll('.hero__w')].map((w) => w.offsetTop)).size;

/**
 * One headline size for every slide: the largest font at which *each* slide's
 * wording fits two lines on phones and three on tablets and desktops. Every
 * title is measured in a hidden copy of the headline, so the size never jumps
 * as the slides change. Re-run when the width or the fonts change.
 */
function useFittedHeadline(ref, slides, active) {
  useLayoutEffect(() => {
    const h1 = ref.current;
    if (!h1) return undefined;
    let lastWidth = 0;

    const fit = () => {
      const width = h1.clientWidth;
      if (!width) return;
      lastWidth = width;
      const phone = window.innerWidth < 700;
      const target = phone ? 2 : 3;
      const min = phone ? 22 : 30;
      const max = phone ? 46 : 68;

      const probe = h1.cloneNode(false);
      probe.removeAttribute('aria-label');
      probe.setAttribute('aria-hidden', 'true');
      Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', width: `${width}px`, left: '0', top: '0' });
      h1.parentElement.appendChild(probe);

      let size = max;
      for (const { title, accent } of slides) {
        probe.innerHTML = headlineWords(title, accent)
          .map(({ word, hot }) => `<span class="hero__w${hot ? ' hero__w--hot' : ''}">${word}</span>`)
          .join(' ');
        let lo = min;
        let hi = size;
        let best = min;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          probe.style.fontSize = `${mid}px`;
          if (countLines(probe) <= target) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
        }
        size = Math.min(size, best);
      }
      probe.remove();
      h1.style.fontSize = `${size}px`;
    };

    fit();
    // Refit on width changes only: fitting changes the height, which would otherwise loop.
    const observer = new ResizeObserver(() => { if (h1.clientWidth !== lastWidth) fit(); });
    observer.observe(h1);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  // The headline element is remounted per slide (it is keyed), so the new one is sized too.
  }, [ref, slides, active]);
}

function Hero() {
  // `prev` stays painted under the incoming photo until its circular reveal has covered it.
  const [{ active, prev }, setSlides] = useState({ active: 0, prev: null });
  const ref = useRef(null);
  const headlineRef = useRef(null);
  useFittedHeadline(headlineRef, HERO_SLIDES, active);

  const go = useCallback((next) => {
    setSlides((s) => {
      const n = ((typeof next === 'function' ? next(s.active) : next) + HERO_SLIDES.length) % HERO_SLIDES.length;
      return n === s.active ? s : { active: n, prev: s.active };
    });
  }, []);

  // Restarted on every change, so a manual pick gets its full dwell time too.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setTimeout(() => go((i) => i + 1), SLIDE_MS);
    return () => clearTimeout(t);
  }, [active, go]);

  // The photo window leans gently toward a mouse; touch devices keep it still.
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    ref.current.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const onPointerLeave = () => {
    ref.current?.style.setProperty('--px', 0);
    ref.current?.style.setProperty('--py', 0);
  };

  const slide = HERO_SLIDES[active];
  const words = headlineWords(slide.title, slide.accent);
  const left = daysToApply();

  return (
    <section className="hero" ref={ref} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <span className="aurora" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>

      <div className="container hero__inner">
        {/* Keyed on the slide so the headline re-assembles word by word on each change. */}
        <div className="hero__copy" key={active}>
          <span className="hero__eyebrow">{slide.eyebrow}</span>
          <h1 aria-label={slide.title} ref={headlineRef}>
            {words.map(({ word, hot }, i) => (
              <Fragment key={i}>
                <span className={`hero__w${hot ? ' hero__w--hot' : ''}`} style={{ '--i': i }} aria-hidden="true">
                  {word}
                </span>{' '}
              </Fragment>
            ))}
          </h1>
          <p className="hero__lead">{slide.lead}</p>
          <div className="hero__actions">
            <Link to="/admission-to-foso-college-of-education" className="btn btn--primary btn--lg">
              Apply for Admission
              <Icon name="arrowRight" size={16} />
            </Link>
            <Link to="/portal" className="btn btn--glass btn--lg">
              <Icon name="user" size={16} />
              Portal
            </Link>
          </div>
        </div>

        <div className="hero__visual">
          <div className="hero__frame">
            {HERO_SLIDES.map((s, i) => (
              <img
                key={s.image}
                src={s.image}
                alt=""
                data-state={i === active ? 'active' : i === prev ? 'prev' : 'idle'}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchpriority={i === 0 ? 'high' : 'low'}
              />
            ))}
          </div>

          <div className="hero__seal" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <defs>
                <path id="hero-seal-path" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0" />
              </defs>
              <text>
                <textPath href="#hero-seal-path" textLength="282" lengthAdjust="spacing">
                  CHARACTER · WISDOM · KNOWLEDGE · SINCE {SITE.established} ·
                </textPath>
              </text>
            </svg>
            <span>
              <b>{new Date().getFullYear() - SITE.established}</b>
              <small>years</small>
            </span>
          </div>

          <Link to="/admission-to-foso-college-of-education" className="hero__card">
            <span className="hero__card-icon">
              <Icon name="calendar" size={20} />
            </span>
            <span>
              <small>{ADMISSIONS.academicYear} admissions</small>
              <strong>
                {left > 1 ? `${left} days left to apply` : left === 1 ? 'Last day to apply' : 'Admissions closed'}
              </strong>
            </span>
            <Icon name="arrowRight" size={16} className="hero__card-go" />
          </Link>
        </div>
      </div>

      <div className="container hero__foot">
        <span className="hero__count" aria-hidden="true">
          <b>{pad(active + 1)}</b> / {pad(HERO_SLIDES.length)}
        </span>
        <div className="hero__progress">
          {HERO_SLIDES.map((s, i) => (
            <button
              key={s.image}
              type="button"
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === active}
              data-done={i < active || undefined}
              onClick={() => go(i)}
            >
              <i style={{ animationDuration: `${SLIDE_MS}ms` }} />
            </button>
          ))}
        </div>
        <div className="hero__nav">
          <button type="button" onClick={() => go((i) => i - 1)} aria-label="Previous slide">
            <Icon name="arrowRight" size={17} style={{ transform: 'rotate(180deg)' }} />
          </button>
          <button type="button" onClick={() => go((i) => i + 1)} aria-label="Next slide">
            <Icon name="arrowRight" size={17} />
          </button>
        </div>
      </div>

      <span className="kente-edge" aria-hidden="true" />
    </section>
  );
}

function CampusHighlights() {
  return (
    <section className="campus-highlights" aria-label="Explore FOSCO">
      <div className="container">
        <div className="campus-highlights__grid">
          {CAMPUS_HIGHLIGHTS.map((item, index) => (
            <Link className="campus-highlight" to={item.href} key={item.title}>
              <span className="campus-highlight__number" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="campus-highlight__icon"><Icon name={item.icon} size={22} /></span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.text}</small>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="stats-band section section--tight">
      <div className="container">
        <div className="grid grid--4">
          {STATS.map((s, i) => (
            <Reveal className="stat-card" key={s.label} delay={i * 90}>
              <div className="stat-card__value">
                <CountUp value={s.value} />
              </div>
              <div className="stat-card__label">{s.label}</div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="section">
      <div className="container split">
        <Reveal variant="left" className="framed framed--badge">
          <img
            src="/media/2022/07/99A5211-2.jpg"
            alt="Students of Foso College of Education on campus"
            loading="lazy"
            style={{ aspectRatio: '4/3' }}
          />
          <div className="framed__badge">
            <b>{new Date().getFullYear() - SITE.established}</b>
            <span>Years</span>
          </div>
        </Reveal>

        <Reveal variant="right" delay={120}>
          <SectionHead
            eyebrow={`Established ${SITE.established}`}
            title="A place of learning, expression and innovation"
          />
          <p>
            Foso College of Education is a preferred institution among the committee of Colleges for the
            training of teachers for basic schools in Ghana. It was incorporated as a co-educational teacher
            training college by Ghana&apos;s first President, Dr. Kwame Nkrumah, on the 15th of November 1965
            under the headship of the late Mr. R. R. Essah — with 240 students and 9 teaching staff.
          </p>
          <p style={{ marginTop: 'var(--space-4)' }}>
            In the years since, Fosco has run every major pre-tertiary and now tertiary teacher education
            programme in Ghana. Affiliated to the University of Cape Coast, the College currently runs the
            Bachelor of Education (JHS) and the Diploma in Basic Education.
          </p>
          <div style={{ marginTop: 'var(--space-6)', display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Link to="/about-us" className="btn btn--primary">Read our story</Link>
            <Link to="/mission-vision" className="btn btn--outline">Mission &amp; Vision</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Departments() {
  return (
    <section className="section section--alt">
      <div className="container">
        <Reveal style={{ position: 'relative' }}>
          <span className="ghost-num" aria-hidden="true">07</span>
          <SectionHead
            center
            eyebrow="Academics"
            title="College Departments"
            text="Seven teaching departments preparing trainees for the basic school classroom."
          />
        </Reveal>

        <div className="grid grid--3 dept-grid">
          {DEPARTMENTS.map((d, i) => (
            <Reveal key={d.href} delay={(i % 3) * 100}>
              <Link to={d.href} className="dept-card">
                <img src={d.image} alt="" loading="lazy" />
                <span className="dept-card__index" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="dept-card__body">
                  <h3>{d.name}</h3>
                  <p className="dept-card__text">{d.summary}</p>
                  <span className="dept-card__more">
                    Explore <Icon name="arrowRight" size={14} />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CampusLife() {
  return (
    <section className="section section--dark section--mesh">
      <div className="container">
        <div className="split" style={{ alignItems: 'center', marginBottom: 'var(--space-7)' }}>
          <Reveal variant="left">
            <SectionHead eyebrow="Campus life" title="A welcoming residential campus" />
            <p>
              We are a fully residential teacher training college made up of students, scholars and staff.
              Well equipped halls of residence, a modern library and an e-learning centre support every
              student on campus.
            </p>
            <Link to="/gallery" className="btn btn--light" style={{ marginTop: 'var(--space-6)' }}>
              See the gallery
              <Icon name="arrowRight" size={16} />
            </Link>
          </Reveal>
          <Reveal variant="right" delay={120}>
            <ul className="numbered">
              <li>
                <h4>Halls of residence</h4>
                <p>Well equipped accommodation for all students on a fully residential campus.</p>
              </li>
              <li>
                <h4>Library &amp; e-learning centre</h4>
                <p>A modern library and an e-learning centre used for training and research.</p>
              </li>
              <li>
                <h4>Guidance &amp; counselling</h4>
                <p>Staff and students are encouraged to seek guidance and counselling.</p>
              </li>
            </ul>
          </Reveal>
        </div>

        <Reveal variant="scale">
          <div className="mosaic">
            {MOSAIC.map((src, i) => (
              <Link to="/gallery" className="mosaic__cell" key={src} aria-label="Open the photo gallery">
                <img src={src} alt="" loading="lazy" />
              </Link>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const WELCOME_MS = 9000;

/**
 * Welcome messages from the Principal, the Council Chair and the
 * Vice-Chancellor. They rotate on a timer that pauses on hover, focus or the
 * pause button (and never starts for reduced-motion users); a swipe on touch
 * screens or the tabs below move between them. Every slide is stacked in one
 * grid cell, so the section keeps the height of the longest message. Slides
 * move sideways: forward slides in from the right, back from the left.
 */
function Welcome() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1); // 1: moving forward (enter from the right), -1: back
  const [prev, setPrev] = useState(null); // the slide on its way out
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false); // hover or keyboard focus inside
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const swipe = useRef(null);
  const count = WELCOME_MESSAGES.length;
  const running = !paused && !held && !reduced;
  // Park the waiting slides on the side the next one enters from first, then move,
  // so a change of direction never slides in from the wrong side.
  const show = (target, direction) => {
    if (target === index) return;
    setDir(direction);
    requestAnimationFrame(() => requestAnimationFrame(() => { setPrev(index); setIndex(target); }));
  };
  const go = (by) => show((index + by + count) % count, by > 0 ? 1 : -1);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setTimeout(() => go(1), WELCOME_MS);
    return () => clearTimeout(timer);
  }, [running, index]);

  const onPointerDown = (e) => { if (e.pointerType !== 'mouse') swipe.current = e.clientX; };
  const onPointerUp = (e) => {
    if (swipe.current === null) return;
    const dx = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <section className="section welcome" aria-roledescription="carousel" aria-label="Welcome messages">
      <Reveal
        className="container"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      >
        <SectionHead eyebrow="Welcome" title="A word from our leadership" center />

        {/* One tab per person, each with a thumbnail; the current tab counts down to the next message. */}
        <div className="welcome__controls">
          <div className="welcome__tabs" role="group" aria-label="Choose a message">
            {WELCOME_MESSAGES.map((m, i) => (
              <button key={m.id} type="button" aria-pressed={i === index} aria-label={m.stamp} onClick={() => show(i, i > index ? 1 : -1)}>
                <span className="welcome__avatar" aria-hidden="true">
                  <img src={m.image || '/media/2021/12/fosco-crest.png'} alt="" loading="lazy" className={m.image ? undefined : 'is-crest'} />
                </span>
                <span className="welcome__tab-text" aria-hidden="true">
                  <strong>{m.stamp}</strong>
                  <small>{m.role.split(',')[1]?.trim() || m.role}</small>
                </span>
                {i === index && running && <i key={index} className="welcome__timer" style={{ animationDuration: `${WELCOME_MS}ms` }} aria-hidden="true" />}
              </button>
            ))}
          </div>
          {!reduced && (
            <button
              type="button"
              className="welcome__pause"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume rotating messages' : 'Pause rotating messages'}
            >
              <Icon name={paused ? 'play' : 'pause'} size={16} />
            </button>
          )}
        </div>

        <div className="welcome__track" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { swipe.current = null; }}>
          {WELCOME_MESSAGES.map((m, i) => {
            const current = i === index;
            // Where a slide sits when it isn't showing: the one leaving goes out the far side,
            // the rest wait on the side the next slide will come from.
            const pos = current ? 'current' : i === prev ? (dir > 0 ? 'before' : 'after') : (dir > 0 ? 'after' : 'before');
            return (
              <article
                key={m.id}
                className="welcome__slide"
                data-current={current || undefined}
                data-pos={pos}
                data-leaving={i === prev || undefined}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}: ${m.title}`}
                aria-hidden={!current}
                inert={current ? undefined : ''}
              >
                <div className="welcome__photo">
                  {m.image ? (
                    <img src={m.image} alt={m.name} loading="lazy" />
                  ) : (
                    <div className="welcome__blank">
                      <img src="/media/2021/12/fosco-crest.png" alt="" loading="lazy" />
                      <span>Photograph to follow</span>
                    </div>
                  )}
                  <span className="welcome__badge">{m.stamp}</span>
                </div>

                <div className="welcome__body">
                  <h3>{m.title}</h3>
                  <figure className="welcome__message">
                    <span className="welcome__mark" aria-hidden="true">“</span>
                    <blockquote>{m.quote}</blockquote>
                    <figcaption>
                      {/* The Principal's own signature, from the original site; it writes itself in on reveal. */}
                      {m.signature && <img className="signature" src={m.signature} alt="" width="220" height="50" loading="lazy" />}
                      <strong>{m.name}</strong>
                      <span>{m.role}</span>
                      {m.detail && <small>{m.detail}</small>}
                    </figcaption>
                  </figure>
                  <div className="welcome__actions">
                    <Link to={m.href} className="btn btn--primary">
                      Read the full message <Icon name="arrowRight" size={16} />
                    </Link>
                    <span className="welcome__step">
                      <button type="button" onClick={() => go(-1)} aria-label="Previous message">
                        <Icon name="chevronRight" size={18} style={{ transform: 'rotate(180deg)' }} />
                      </button>
                      <span aria-hidden="true">{i + 1} / {count}</span>
                      <button type="button" onClick={() => go(1)} aria-label="Next message">
                        <Icon name="chevronRight" size={18} />
                      </button>
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}

function LatestNews() {
  const { data, loading } = useAsync(() => api.news({ limit: 3 }), []);

  return (
    <section className="section section--alt">
      <div className="container">
        <div
          style={{
            display: 'flex', gap: 'var(--space-4)', alignItems: 'flex-end',
            justifyContent: 'space-between', flexWrap: 'wrap',
          }}
        >
          <Reveal>
            <SectionHead eyebrow="Newsroom" title="Latest News & Events" />
          </Reveal>
          <Link to="/news" className="btn btn--outline" style={{ marginBottom: 'var(--space-6)' }}>
            View all news
          </Link>
        </div>

        {loading ? (
          <Loading />
        ) : (
          <div className="news-layout">
            {(data?.items || []).map((post, i) => (
              <Reveal key={post.slug} delay={i * 100} className={i === 0 ? 'news-layout__lead' : undefined}>
                <NewsCard post={post} featured={i === 0} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function StudentGuide() {
  return (
    <section className="section section--tint">
      <div className="container">
        <Reveal>
          <SectionHead center eyebrow="For students" title="Student information" />
        </Reveal>
        <div className="grid grid--3">
          {STUDENT_GUIDE.map((g, i) => (
            <Reveal key={g.href} delay={i * 110}>
              <Link to={g.href} className="tile tile--lift">
                <div className="card-head">
                  <span className="tile__icon">
                    <Icon name={g.icon} size={24} />
                  </span>
                  <h3>{g.title}</h3>
                </div>
                <p>{g.text}</p>
                <span className="btn btn--ghost" style={{ marginTop: 'auto' }}>
                  Learn more <Icon name="arrowRight" size={15} />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  const closed = !admissionsOpen();
  return (
    <section className="cta">
      <img src="/media/2022/07/99A5038-1-scaled.jpg" alt="" loading="lazy" />
      <div className="container container--narrow" style={{ textAlign: 'center', position: 'relative' }}>
        <Reveal>
          <span className="hero__eyebrow">{ADMISSIONS.academicYear} admissions{closed ? " information" : " are open"}</span>
          <h2 style={{ color: '#fff', marginBottom: 'var(--space-4)' }}>Ready to be trained as a Professional Teacher?</h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', marginBottom: 'var(--space-6)' }}>
            {closed ? "Explore the four-year Bachelor of Education programme." : <>Apply for the four-year Bachelor of Education programme by {ADMISSIONS.deadline}.</>}
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/admission-to-foso-college-of-education" className="btn btn--primary btn--lg">
              Admission information
            </Link>
            <Link to="/contact-us" className="btn btn--glass btn--lg">
              Contact the College
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function Home() {
  useDocumentMeta(
    'Foso College of Education',
    'Foso College of Education (FOSCO) — a public college of education in Assin Fosu, Central Region, Ghana, training basic school teachers since 1965.'
  );

  return (
    <>
      <Hero />
      <CampusHighlights />
      <About />
      <Stats />
      <Departments />
      <CampusLife />
      <Welcome />
      <LatestNews />
      <StudentGuide />
      <CallToAction />
    </>
  );
}
