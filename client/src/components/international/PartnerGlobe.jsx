/**
 * The partner globe on the International Relations page: a 3D-looking world
 * (orthographic projection) that slowly turns, can be dragged to spin, and
 * zooms smoothly to Ghana.
 *
 * - Drawn on a <canvas> with d3-geo; country shapes from world-atlas
 *   (Natural Earth 1:110m, ~39 KB gzipped) plus a sharper Ghana outline.
 * - Arcs are great circles from Foso, lifted off the surface so they read as
 *   flight paths; they draw themselves in when a partner appears.
 * - Pins are real <button>s laid over the canvas, so they are keyboard- and
 *   screen-reader accessible; pins on the far side of the globe are hidden.
 * - The whole component is lazy-loaded by the page when it nears the viewport,
 *   and the animation loop only runs while something is moving and on screen.
 */
import { useEffect, useRef, useState } from 'react';
import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath, geoRotation } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import world from 'world-atlas/countries-110m.json';
import ghana from './ghana.json';
import { NATIONAL_ZOOM, PARTNER_TYPES, VIEWS, homeSvg, typeSvg } from './partnerTypes.js';
import { Icon } from '../Icons.jsx';

const COUNTRIES = feature(world, world.objects.countries);
const BORDERS = mesh(world, world.objects.countries, (a, b) => a !== b);
const GRATICULE = geoGraticule10();
const SPHERE = { type: 'Sphere' };

// College palette: navy sea, green land, Ghana picked out in bright green with a gold edge, gold flight paths.
const C = {
  seaLight: '#2b3b5e',
  seaDark: '#121a2b',
  land: '#2f8a51',
  border: 'rgba(13, 21, 34, 0.5)',
  grid: 'rgba(255, 255, 255, 0.07)',
  ghana: '#4cbb76',
  ghanaEdge: '#ffb606',
  arc: '255, 182, 6',
  glow: 'rgba(57, 164, 96, 0.55)',
};

const MIN_ZOOM = 0.85;
const MAX_ZOOM = 20;
const SPIN_DEG_PER_MS = 0.004; // ≈ 4° a second: a slow, calm turn
const ARC_MS = 1200;
const RAD = Math.PI / 180;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function PartnerGlobe({ home, partners, visibleIds, scope, focusId, onOpen, flyRequest }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const pins = useRef(new Map()); // id -> button element
  const homePin = useRef(null);
  const [spinning, setSpinning] = useState(() => !reducedMotion());

  // Mutable animation state lives in a ref so frames don't re-render React.
  const s = useRef({
    rot: [-VIEWS.global.lng, -VIEWS.global.lat],
    zoom: VIEWS.global.zoom,
    w: 0, h: 0, dpr: 1,
    tween: null, drag: null, raf: 0, last: 0,
    spin: !reducedMotion(), onScreen: false, scope,
    arcs: new Map(), // id -> time the arc starts drawing
    visible: visibleIds, focus: focusId,
  }).current;
  s.visible = visibleIds;
  s.focus = focusId;
  s.scope = scope;

  const api = useRef(null); // { kick, animateTo, stopSpin }

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const projection = geoOrthographic().clipAngle(90).precision(0.4);
    const path = geoPath(projection, ctx);
    const interps = new Map(partners.map((p) => [
      p.id,
      { at: geoInterpolate([home.lng, home.lat], [p.lng, p.lat]), dist: geoDistance([home.lng, home.lat], [p.lng, p.lat]) },
    ]));
    const byId = new Map(partners.map((p) => [p.id, p]));

    const baseRadius = () => Math.max(40, Math.min(s.w, s.h) / 2 - 18);

    /** Screen position of a lon/lat, plus whether it faces the viewer. */
    function place(rotate, R, lng, lat, lift = 0) {
      const [lo, la] = rotate([lng, lat]);
      const l = lo * RAD;
      const f = la * RAD;
      const x = Math.cos(f) * Math.sin(l);
      const y = Math.sin(f);
      const z = Math.cos(f) * Math.cos(l);
      const r = 1 + lift;
      // Behind the globe only if it's on the far side AND inside its outline.
      const hidden = z < 0 && r * Math.hypot(x, y) < 1;
      return { x: s.w / 2 + R * r * x, y: s.h / 2 - R * r * y, z, hidden };
    }

    function draw(now) {
      const { w, h, dpr } = s;
      if (!w || !h) return false;
      const R = baseRadius() * s.zoom;
      const cx = w / 2;
      const cy = h / 2;
      projection.scale(R).translate([cx, cy]).rotate(s.rot);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Sea, with a soft green atmosphere and light from the upper left.
      const sea = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
      sea.addColorStop(0, C.seaLight);
      sea.addColorStop(1, C.seaDark);
      ctx.save();
      ctx.beginPath();
      path(SPHERE);
      ctx.shadowColor = C.glow;
      ctx.shadowBlur = 36;
      ctx.fillStyle = sea;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      path(GRATICULE);
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 0.7;
      ctx.stroke();

      ctx.beginPath();
      path(COUNTRIES);
      ctx.fillStyle = C.land;
      ctx.fill();

      ctx.beginPath();
      path(BORDERS);
      ctx.strokeStyle = C.border;
      ctx.lineWidth = 0.6;
      ctx.stroke();

      ctx.beginPath();
      path(ghana);
      ctx.fillStyle = C.ghana;
      ctx.fill();
      ctx.strokeStyle = C.ghanaEdge;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Shading towards the rim gives the sphere its depth.
      const shade = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 1.02);
      shade.addColorStop(0, 'rgba(255,255,255,0.07)');
      shade.addColorStop(0.55, 'rgba(0,0,0,0)');
      shade.addColorStop(1, 'rgba(5,10,20,0.45)');
      ctx.beginPath();
      path(SPHERE);
      ctx.fillStyle = shade;
      ctx.fill();

      // Flight paths from Foso.
      const rotate = geoRotation(s.rot);
      let busy = false;
      for (const [id, start] of s.arcs) {
        const progress = clamp((now - start) / ARC_MS, 0, 1);
        if (progress < 1) busy = true;
        if (progress <= 0) continue;
        const { at, dist } = interps.get(id);
        // Higher for short hops so national arcs still read as curves.
        const lift = Math.min(0.22, dist * 0.6);
        const focused = s.focus === id;
        const steps = Math.max(12, Math.round(56 * progress));
        ctx.beginPath();
        let pen = false;
        let tip = null;
        for (let i = 0; i <= steps; i += 1) {
          const t = (i / steps) * progress;
          const [lng, lat] = at(t);
          const pt = place(rotate, R, lng, lat, lift * Math.sin(Math.PI * t));
          if (pt.hidden) { pen = false; tip = null; continue; }
          if (pen) ctx.lineTo(pt.x, pt.y);
          else { ctx.moveTo(pt.x, pt.y); pen = true; }
          tip = pt;
        }
        ctx.save();
        ctx.strokeStyle = `rgba(${C.arc}, ${focused ? 1 : 0.8})`;
        ctx.lineWidth = focused ? 2.6 : 1.5;
        ctx.lineCap = 'round';
        ctx.shadowColor = `rgba(${C.arc}, 0.6)`;
        ctx.shadowBlur = focused ? 10 : 5;
        ctx.stroke();
        // A small bright head while the path is still drawing.
        if (progress < 1 && tip) {
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = '#fff6d6';
          ctx.fill();
        }
        ctx.restore();
      }

      // Move the HTML pins to match.
      for (const [id, el] of pins.current) {
        const p = byId.get(id);
        if (!p) continue;
        const pt = place(rotate, R, p.lng, p.lat);
        const front = pt.z > 0.04;
        el.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
        if (el.dataset.front !== String(front)) {
          el.dataset.front = String(front);
          el.tabIndex = front ? 0 : -1;
          el.setAttribute('aria-hidden', front ? 'false' : 'true');
        }
      }
      if (homePin.current) {
        const pt = place(rotate, R, home.lng, home.lat);
        homePin.current.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0)`;
        homePin.current.dataset.front = String(pt.z > 0.04);
      }
      return busy;
    }

    function frame(now) {
      s.raf = 0;
      const dt = s.last ? Math.min(now - s.last, 64) : 16;
      s.last = now;
      let busy = false;

      if (s.tween) {
        const { from, to, start, dur } = s.tween;
        const t = clamp((now - start) / dur, 0, 1);
        const e = ease(t);
        s.rot = [from.rot[0] + (to.rot[0] - from.rot[0]) * e, from.rot[1] + (to.rot[1] - from.rot[1]) * e];
        // Zoom geometrically so the move feels even at every scale.
        s.zoom = Math.exp(Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * e);
        if (t < 1) busy = true;
        else s.tween = null;
      } else if (s.spin && !s.drag && s.scope === 'global') {
        s.rot = [s.rot[0] + SPIN_DEG_PER_MS * dt, s.rot[1]];
        busy = true;
      }

      if (draw(now)) busy = true;
      if (busy && s.onScreen) s.raf = requestAnimationFrame(frame);
      else s.last = 0;
    }

    function kick() {
      if (!s.raf) s.raf = requestAnimationFrame(frame);
    }

    function animateTo({ lng, lat, zoom }, dur = 1400) {
      const to = { rot: [-lng, clamp(-lat, -85, 85)], zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM) };
      // Turn the short way round.
      to.rot[0] = s.rot[0] + ((((to.rot[0] - s.rot[0]) % 360) + 540) % 360) - 180;
      if (reducedMotion()) {
        s.rot = to.rot;
        s.zoom = to.zoom;
        s.tween = null;
      } else {
        s.tween = { from: { rot: [...s.rot], zoom: s.zoom }, to, start: performance.now(), dur };
      }
      kick();
    }

    function stopSpin() {
      s.spin = false;
      setSpinning(false);
    }

    api.current = { kick, animateTo, stopSpin };

    // Size the canvas to its box (sharp on high-DPI screens, capped at 2×).
    const ro = new ResizeObserver(() => {
      s.w = wrap.clientWidth;
      s.h = wrap.clientHeight;
      s.dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(s.w * s.dpr);
      canvas.height = Math.round(s.h * s.dpr);
      canvas.style.width = `${s.w}px`;
      canvas.style.height = `${s.h}px`;
      draw(performance.now());
      kick();
    });
    ro.observe(wrap);

    // Pause entirely while scrolled out of view.
    const io = new IntersectionObserver(([entry]) => {
      s.onScreen = entry.isIntersecting;
      if (s.onScreen) kick();
    });
    io.observe(wrap);

    // Drag to spin. Touch: horizontal drags spin, vertical swipes still scroll the page.
    const onDown = (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      s.drag = { x: e.clientX, y: e.clientY, rot: [...s.rot] };
      s.tween = null;
      stopSpin();
      wrap.setPointerCapture(e.pointerId);
      wrap.classList.add('is-dragging');
    };
    const onMove = (e) => {
      if (!s.drag) return;
      const degPerPx = 57.3 / (baseRadius() * s.zoom);
      s.rot = [s.drag.rot[0] + (e.clientX - s.drag.x) * degPerPx, clamp(s.drag.rot[1] - (e.clientY - s.drag.y) * degPerPx, -85, 85)];
      kick();
    };
    const onUp = () => {
      s.drag = null;
      wrap.classList.remove('is-dragging');
    };
    // Wheel zoom only on a pinch gesture (ctrl+wheel) or once the globe has focus,
    // so scrolling past the globe never gets hijacked.
    const onWheel = (e) => {
      if (!e.ctrlKey && document.activeElement !== wrap) return;
      e.preventDefault();
      s.tween = null;
      s.zoom = clamp(s.zoom * Math.exp(-e.deltaY * 0.0025), MIN_ZOOM, MAX_ZOOM);
      stopSpin();
      kick();
    };
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerup', onUp);
    wrap.addEventListener('pointercancel', onUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener('pointerdown', onDown);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerup', onUp);
      wrap.removeEventListener('pointercancel', onUp);
      wrap.removeEventListener('wheel', onWheel);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- partners come from a static file

  // Partners appearing (year slider, filters) get an arc that draws itself in.
  const firstArcs = useRef(true);
  useEffect(() => {
    const now = performance.now();
    const instant = reducedMotion();
    let i = 0;
    for (const p of partners) {
      if (visibleIds.has(p.id) && !s.arcs.has(p.id)) {
        s.arcs.set(p.id, instant ? now - ARC_MS : now + (firstArcs.current ? 300 + i++ * 110 : 0));
      } else if (!visibleIds.has(p.id)) {
        s.arcs.delete(p.id);
      }
    }
    firstArcs.current = false;
    api.current?.kick();
  }, [visibleIds, partners, s]);

  // Global / continent views (the first run is the starting view).
  const scopeRun = useRef(false);
  useEffect(() => {
    if (!scopeRun.current) {
      scopeRun.current = true;
      if (scope === 'global') return;
    }
    api.current.animateTo(VIEWS[scope]);
  }, [scope]);

  // "Show on map": turn the globe to that partner.
  useEffect(() => {
    const p = flyRequest && partners.find((x) => x.id === flyRequest.id);
    if (!p) return;
    api.current.stopSpin();
    api.current.animateTo({ lng: p.lng, lat: p.lat, zoom: p.scope === 'national' ? NATIONAL_ZOOM : Math.max(1.6, s.zoom) });
  }, [flyRequest]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { api.current?.kick(); }, [focusId]);

  useEffect(() => {
    s.spin = spinning;
    if (spinning) api.current?.kick();
  }, [spinning, s]);

  const zoomBy = (f) => {
    api.current.stopSpin();
    api.current.animateTo({ lng: -s.rot[0], lat: -s.rot[1], zoom: s.zoom * f }, 450);
  };

  // Arrow keys spin, + / − zoom, 0 resets. Only when the globe itself has focus.
  const onKeyDown = (e) => {
    if (e.target !== wrapRef.current) return;
    const step = 12 / Math.sqrt(s.zoom);
    const moves = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      api.current.stopSpin();
      api.current.animateTo({ lng: -(s.rot[0] + moves[e.key][0]), lat: -(s.rot[1] + moves[e.key][1]), zoom: s.zoom }, 250);
    } else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.6); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomBy(1 / 1.6); }
    else if (e.key === '0') { e.preventDefault(); api.current.animateTo(VIEWS[scope]); }
  };

  const visible = partners.filter((p) => visibleIds.has(p.id));

  return (
    <div
      ref={wrapRef}
      className="ir-globe"
      tabIndex={0}
      role="region"
      aria-roledescription="globe"
      aria-label="Globe of FOSCO partner institutions. Drag or use the arrow keys to turn it, plus and minus to zoom. The partner list below the globe has the same information."
      onKeyDown={onKeyDown}
    >
      <canvas ref={canvasRef} aria-hidden="true" />

      <span ref={homePin} className="ir-pin ir-pin--home" aria-hidden="true">
        <span className="ir-pin__icon" dangerouslySetInnerHTML={{ __html: homeSvg(38) }} />
        <span className="ir-pin__label">FOSCO</span>
      </span>

      {visible.map((p) => {
        const t = PARTNER_TYPES[p.type] || PARTNER_TYPES.community;
        return (
          <button
            key={p.id}
            ref={(el) => (el ? pins.current.set(p.id, el) : pins.current.delete(p.id))}
            type="button"
            className={`ir-pin${focusId === p.id ? ' is-focus' : ''}`}
            data-front="false"
            aria-haspopup="dialog"
            aria-label={`${p.name}, ${p.city}, ${p.country}. ${t.label} partner since ${p.since}`}
            onClick={() => onOpen(p.id)}
          >
            <span className="ir-pin__icon" dangerouslySetInnerHTML={{ __html: typeSvg(p.type, 30) }} />
            <span className="ir-pin__label" aria-hidden="true">{p.name}</span>
          </button>
        );
      })}

      <div className="ir-globe__controls">
        <button type="button" onClick={() => zoomBy(1.6)} aria-label="Zoom in"><Icon name="plus" size={18} /></button>
        <button type="button" onClick={() => zoomBy(1 / 1.6)} aria-label="Zoom out"><span aria-hidden="true" className="ir-minus" /></button>
        <button type="button" onClick={() => { api.current.animateTo(VIEWS[scope]); }} aria-label="Reset view"><Icon name="globe" size={18} /></button>
        <button
          type="button"
          onClick={() => setSpinning((v) => !v)}
          aria-pressed={spinning}
          aria-label={spinning ? 'Stop the globe turning' : 'Let the globe turn'}
        >
          <span aria-hidden="true" className={`ir-spin-icon${spinning ? ' is-on' : ''}`}>{spinning ? '❚❚' : '↻'}</span>
        </button>
      </div>
      <p className="ir-globe__hint" aria-hidden="true">Drag to turn · Select a pin for details</p>
    </div>
  );
}
