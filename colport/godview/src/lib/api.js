const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';
const CLIENT_SOURCE = 'godview-local';

const TOKEN_KEY = 'colport_tokens';
const USER_KEY = 'godview_user';
let refreshPromise = null;

const buildUrl = (path, params) => {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`;
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  const url = new URL(normalizedPath, base);
  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      url.searchParams.set(key, String(value));
    });
  }
  return url.toString();
};

export const getStoredTokens = () => {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredTokens = (tokens) => {
  if (!tokens) return;
  try {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  } catch {
    // ignore storage errors
  }
};

export const clearStoredTokens = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredUser = (user) => {
  if (!user) return;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
};

export const clearStoredUser = () => {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
};

const parseResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
};

const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const tokens = getStoredTokens();
    if (!tokens?.refreshToken) return null;

    const response = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken })
    });

    if (!response.ok) {
      clearStoredTokens();
      clearStoredUser();
      return null;
    }

    const payload = await parseResponse(response);
    const nextTokens = {
      ...tokens,
      accessToken: payload?.accessToken || payload?.token || tokens.accessToken
    };
    setStoredTokens(nextTokens);
    return nextTokens.accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
};

const request = async (path, options = {}) => {
  const { method = 'GET', data, params, headers, retry = true } = options;
  const url = buildUrl(path, params);
  const tokens = getStoredTokens();
  const nextHeaders = { ...(headers || {}) };
  const user = getStoredUser();
  if (user?.collegeId) {
    nextHeaders['X-College-Id'] = user.collegeId;
  }

  if (tokens?.accessToken) {
    nextHeaders.Authorization = `Bearer ${tokens.accessToken}`;
  }
  nextHeaders['X-Client-Source'] = CLIENT_SOURCE;

  let body;
  if (data !== undefined) {
    nextHeaders['Content-Type'] = 'application/json';
    body = JSON.stringify(data);
  }

  const response = await fetch(url, { method, headers: nextHeaders, body });
  if (response.status === 401 && retry && tokens?.refreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request(path, { ...options, retry: false });
    }
  }

  const payload = await parseResponse(response);
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || 'Request failed');
  }
  return payload;
};

export const api = {
  get: (path, params, options) => request(path, { ...options, params }),
  post: (path, data, options) => request(path, { ...options, method: 'POST', data }),
  put: (path, data, options) => request(path, { ...options, method: 'PUT', data }),
  patch: (path, data, options) => request(path, { ...options, method: 'PATCH', data }),
  del: (path, data, options) => request(path, { ...options, method: 'DELETE', data })
};

export const safeRequest = async (handler) => {
  try {
    const data = await handler();
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error?.message || 'Something went wrong' };
  }
};
