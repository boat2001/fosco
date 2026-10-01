// Thin fetch wrapper around the Express API.

const BASE = '/api';
let pageCatalogue;
const loadPages = () => pageCatalogue ||= import('./data/pages.json').then((module) => module.default);
let publicCatalogue;
const loadPublicContent = () => publicCatalogue ||= import('./data/public-content.json').then((module) => module.default);

async function publicRequest(path, fallback) {
  try {
    return await request(path);
  } catch (error) {
    if (error.apiResponse && error.status < 500) throw error;
    return fallback(await loadPublicContent(), error);
  }
}

async function contentPage(slug) {
  const pages = await loadPages();
  const page = pages.find((item) => item.slug === slug);
  if (page) return { ...page, hero_title: page.hero?.title, hero_image: page.hero?.image };
  const error = new Error('Page not found');
  error.status = 404;
  throw error;
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'same-origin',
    headers: options.body instanceof FormData ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const err = new Error(payload?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.apiResponse = isJson;
    throw err;
  }
  if (!payload) throw new Error('The content service is unavailable. Please try again later.');
  return payload;
}

export const api = {
  page: contentPage,
  pages: loadPages,

  news: ({ limit = 50, offset = 0 } = {}) => publicRequest(`/news?limit=${limit}&offset=${offset}`, ({ news }) => ({ total: news.length, items: news.slice(offset, offset + limit) })),
  article: (slug) => publicRequest(`/news/${encodeURIComponent(slug)}`, ({ news }) => {
    const article = news.find((post) => post.slug === slug);
    if (article) return article;
    const error = new Error('Article not found');
    error.status = 404;
    throw error;
  }),

  events: () => request('/events'),
  gallery: () => publicRequest('/gallery', ({ gallery }) => ({
    items: gallery,
    albums: [...new Set(gallery.map((photo) => photo.album))].map((album) => ({ album, c: gallery.filter((photo) => photo.album === album).length })),
  })),
  today: () => request('/today'),
  notices: ({ limit = 40, offset = 0, category = '' } = {}) =>
    request(`/notices?limit=${limit}&offset=${offset}${category ? `&category=${encodeURIComponent(category)}` : ''}`),

  contact: (data) => request('/contact', { method: 'POST', body: JSON.stringify(data) }),

  admin: {
    me: () => request('/admin/me'),
    login: (username, password) =>
      request('/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    logout: () => request('/admin/logout', { method: 'POST' }),

    news: () => request('/admin/news'),
    createNews: (data) => request('/admin/news', { method: 'POST', body: JSON.stringify(data) }),
    updateNews: (id, data) => request(`/admin/news/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteNews: (id) => request(`/admin/news/${id}`, { method: 'DELETE' }),

    events: () => request('/admin/events'),
    createEvent: (data) => request('/admin/events', { method: 'POST', body: JSON.stringify(data) }),
    updateEvent: (id, data) => request(`/admin/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteEvent: (id) => request(`/admin/events/${id}`, { method: 'DELETE' }),

    notices: () => request('/admin/notices'),
    createNotice: (data) => request('/admin/notices', { method: 'POST', body: JSON.stringify(data) }),
    updateNotice: (id, data) => request(`/admin/notices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteNotice: (id) => request(`/admin/notices/${id}`, { method: 'DELETE' }),

    messages: () => request('/admin/messages'),
    markMessage: (id, handled) =>
      request(`/admin/messages/${id}`, { method: 'PUT', body: JSON.stringify({ handled }) }),

    upload: (file) => {
      const fd = new FormData();
      fd.append('image', file);
      return request('/admin/upload', { method: 'POST', body: fd });
    },
  },
};
