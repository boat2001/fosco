// The library site's API client. Public reads fall back to the bundled seed
// content when the API cannot be reached, so the site still opens offline.

const BASE = '/api/library';

import seed from './seed.json';

const loadSeed = async () => seed;

async function request(path, options = {}) {
  if (import.meta.env.MODE === 'public-site') {
    throw Object.assign(new Error('Library services are offline.'), { offline: true });
  }
  let res;
  try {
    res = await fetch(BASE + path, {
      credentials: 'same-origin',
      headers: options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    const err = new Error('The library service cannot be reached. Check your connection and try again.');
    err.offline = true;
    throw err;
  }
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok || !payload) {
    const err = new Error(payload?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.offline = !isJson || res.status >= 500;
    throw err;
  }
  return payload;
}

/** A public read with a fallback built from the seed for when the API is down. */
async function read(path, fallback) {
  try {
    return await request(path);
  } catch (error) {
    if (!error.offline) throw error;
    return fallback(await loadSeed());
  }
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });
const withIds = (rows) => rows.map((r, i) => ({ id: i + 1, published: true, ...r }));

/** In-memory version of the catalogue search, used only when offline. */
function offlineBooks(seed, params) {
  const terms = String(params.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  const items = withIds(seed.demoBooks || []).filter((b) => {
    const text = [b.title, b.subtitle, b.authors, b.subject, b.isbn, b.call_number].join(' ').toLowerCase();
    return terms.every((t) => text.includes(t))
      && ['format', 'collection', 'subject'].every((f) => !params[f] || b[f] === params[f]);
  });
  const facet = (f) => Object.entries(items.reduce((a, b) => ((a[b[f]] = (a[b[f]] || 0) + 1), a), {}))
    .map(([value, count]) => ({ value, count }));
  const offset = Number(params.offset) || 0;
  return {
    total: items.length,
    items: items.slice(offset, offset + (Number(params.limit) || 20)),
    facets: { format: facet('format'), collection: facet('collection'), subject: facet('subject') },
  };
}

export const libraryApi = {
  home: () => read('/home', (seed) => ({
    settings: seed.settings,
    resources: withIds(seed.resources.filter((r) => r.featured)),
    arrivals: withIds(seed.demoBooks || []).slice(0, 10),
    posts: withIds(seed.posts).map((p) => ({ ...p, slug: 'welcome', date: '' })),
    faqs: withIds(seed.faqs).slice(0, 6),
    staff: withIds(seed.staff),
    counts: { titles: 0, copies: 0, resources: seed.resources.length, pastQuestions: 0, projects: 0 },
  })),
  settings: () => read('/settings', (seed) => seed.settings),
  books: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
    return read(`/books?${qs}`, (seed) => offlineBooks(seed, params));
  },
  book: (id) => request(`/books/${encodeURIComponent(id)}`),
  resources: () => read('/resources', (seed) => withIds(seed.resources)),
  faqs: () => read('/faqs', (seed) => withIds(seed.faqs)),
  staff: () => read('/staff', (seed) => withIds(seed.staff)),
  pastQuestions: () => read('/past-questions', () => []),
  projects: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
    return read(`/projects?${qs}`, () => ({ total: 0, items: [], facets: {} }));
  },
  posts: () => read('/posts', (seed) => withIds(seed.posts).map((p) => ({ ...p, slug: 'welcome' }))),
  post: (slug) => read(`/posts/${encodeURIComponent(slug)}`, (seed) => ({ ...seed.posts[0], slug })),
  sendRequest: (data) => request('/requests', json('POST', data)),
  borrow: (data) => request('/holds', json('POST', data)),
  holdStatus: (ref, idNumber) => request(`/holds/status?ref=${encodeURIComponent(ref)}&id_number=${encodeURIComponent(idNumber)}`),

  // ---- Dashboard: shares the College's staff sign-in ----
  auth: {
    me: () => fetch('/api/admin/me', { credentials: 'same-origin' }).then(async (r) => (r.ok ? (await r.json()).user : null)).catch(() => null),
    login: async (username, password) => {
      let r;
      try {
        r = await fetch('/api/admin/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      } catch {
        throw new Error(navigator.onLine === false
          ? 'You appear to be offline. Check your connection and try again.'
          : 'Could not reach the server. Check your connection and try again.');
      }
      const payload = await r.json().catch(() => ({}));
      if (r.status === 429) {
        // The server allows 10 attempts per 15 minutes and says when the window resets.
        const wait = Number(r.headers.get('RateLimit-Reset') || r.headers.get('Retry-After'));
        const minutes = Number.isFinite(wait) && wait > 0 ? Math.ceil(wait / 60) : 15;
        throw new Error(`Too many sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`);
      }
      if (r.status >= 500) throw new Error('The server had a problem signing you in. Try again in a moment.');
      if (!r.ok) throw new Error(payload.error || 'Sign-in failed.');
      return payload.user;
    },
    logout: () => fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }),
  },
  admin: {
    overview: () => request('/admin/overview'),
    vocabulary: () => request('/admin/vocabulary'),
    list: (name, qs = '') => request(`/admin/${name}${qs}`),
    create: (name, data) => request(`/admin/${name}`, json('POST', data)),
    update: (name, id, data) => request(`/admin/${name}/${id}`, json('PUT', data)),
    remove: (name, id) => request(`/admin/${name}/${id}`, { method: 'DELETE' }),
    importBooks: (rows) => request('/admin/books/import', json('POST', { rows })),
    circulate: (id, action) => request(`/admin/books/${id}/circulate`, json('POST', { action })),
    isbn: (isbn) => request(`/admin/isbn/${encodeURIComponent(isbn)}`),
    settings: () => request('/admin/settings'),
    saveSettings: (data) => request('/admin/settings', json('PUT', data)),
    uploadPdf: async (file) => {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch(BASE + '/admin/upload', { method: 'POST', credentials: 'same-origin', body: fd });
      const payload = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(payload.error || 'Upload failed.');
      return payload.url;
    },
    upload: async (file) => {
      const fd = new FormData();
      fd.append('image', file);
      const r = await fetch('/api/admin/upload', { method: 'POST', credentials: 'same-origin', body: fd });
      const payload = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(payload.error || 'Upload failed.');
      return payload.url;
    },
  },
};
