/**
 * Partner categories for the International Relations page.
 *
 * Every type has its own colour AND its own icon, so pins, legend entries and
 * badges never rely on colour alone. Colours sit alongside the college palette
 * (green, navy, gold) and keep a white icon readable (≥ 4.5:1).
 *
 * Icons are outline icons in the same 24×24, round-cap style as the site's
 * own icon set (components/Icons.jsx); paths adapted from Lucide (ISC licence).
 * The SVG strings are fixed, developer-authored markup — no user content — so
 * they are safe to inject.
 */

const ICON = {
  // Graduation cap: affiliations and accreditation
  cap: '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  // Two-way arrows: exchanges
  exchange: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  // Conical flask: research
  flask: '<path d="M14 2v6a2 2 0 0 0 .25.96l5.5 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.75-2.96l5.5-10.08A2 2 0 0 0 10 8V2"/><path d="M6.45 15h11.1"/><path d="M8.5 2h7"/>',
  // Handshake: funding and development partners
  handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  // People: community and outreach
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  // School building: Foso College of Education itself
  school: '<path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 10 3.45 1.72a1 1 0 0 1 .55.9V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.38a1 1 0 0 1 .55-.9L6 10"/><path d="M18 5v17"/><path d="m4 6 7.1-3.55a2 2 0 0 1 1.8 0L20 6"/><path d="M6 5v17"/><circle cx="12" cy="9" r="2"/>',
};

export const PARTNER_TYPES = {
  academic: { label: 'Academic', description: 'Affiliations and accreditation', color: '#2f8a51', icon: 'cap' },
  exchange: { label: 'Exchange', description: 'Staff and student exchanges', color: '#2b5ea7', icon: 'exchange' },
  research: { label: 'Research', description: 'Research and projects', color: '#b85c0a', icon: 'flask' },
  development: { label: 'Development', description: 'Funding, NGOs and development partners', color: '#73409a', icon: 'handshake' },
  community: { label: 'Community', description: 'Community and outreach', color: '#55657a', icon: 'users' },
};

export const TYPE_KEYS = Object.keys(PARTNER_TYPES);

/** A round pin: type colour, white ring, white outline icon. */
export function typeSvg(type, size = 28) {
  const t = PARTNER_TYPES[type] || PARTNER_TYPES.community;
  return pinSvg(t.color, ICON[t.icon], size);
}

/** The college's own pin: navy with a gold ring and school icon. */
export function homeSvg(size = 40) {
  return (
    `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">` +
    '<circle cx="16" cy="16" r="14.5" fill="#1b2336" stroke="#ffb606" stroke-width="2.5"/>' +
    `<g transform="translate(8.5 8.5) scale(0.625)" fill="none" stroke="#ffb606" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON.school}</g>` +
    '</svg>'
  );
}

function pinSvg(color, icon, size) {
  return (
    `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">` +
    `<circle cx="16" cy="16" r="14.5" fill="${color}" stroke="#fff" stroke-width="2"/>` +
    `<g transform="translate(8.5 8.5) scale(0.625)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>` +
    '</svg>'
  );
}

/** Up to two initials, for partners whose logo has not been supplied yet. */
export function initials(name = '') {
  return name
    .replace(/[^A-Za-z\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !/^(of|the|for|and|de|du)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/**
 * Where the globe looks for each view: centre (lng, lat) and zoom multiplier.
 * Keys are the "continent" values used in international-relations.json; a
 * continent's button only appears once at least one partner is there.
 */
export const VIEWS = {
  global: { label: 'Global', lng: -22, lat: 22, zoom: 1 },
  // Home first: partners inside Ghana, then outward continent by continent.
  Ghana: { label: 'Ghana', lng: -1.2, lat: 7.9, zoom: 9 },
  // Nudged west of Africa's centre: most partners (and Foso) are in West Africa.
  Africa: { label: 'Africa', lng: 11, lat: 4, zoom: 1.9 },
  'North America': { label: 'North America', lng: -95, lat: 43, zoom: 2.1 },
  'South America': { label: 'South America', lng: -60, lat: -17, zoom: 2.1 },
  Europe: { label: 'Europe', lng: 12, lat: 51, zoom: 3.2 },
  Asia: { label: 'Asia', lng: 92, lat: 32, zoom: 1.8 },
};

/** Whether a partner belongs in a globe view: "Ghana" is by country, the rest by continent. */
export const inView = (partner, view) =>
  view === 'global' || (view === 'Ghana' ? partner.country === 'Ghana' : partner.continent === view);

/**
 * Zoom used when turning the globe to a single partner in Ghana: Ghana spans
 * ~6.5° north–south, and at 14× it fills most of the globe's height, so
 * partners a few dozen kilometres apart don't sit on top of each other.
 */
export const NATIONAL_ZOOM = 14;
