import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

const TOKEN_KEY = 'colport_tokens';
const USER_KEY = 'colport_user';
const CLIENT_SOURCE = 'howfar-mobile';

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

export const getStoredTokens = async () => {
  const raw = await AsyncStorage.getItem(TOKEN_KEY);
  return raw ? JSON.parse(raw) : null;
};

export const setStoredTokens = async (tokens) => {
  if (!tokens) return;
  await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
};

export const clearStoredTokens = async () => {
  await AsyncStorage.removeItem(TOKEN_KEY);
};

export const getStoredUser = async () => {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
};

export const setStoredUser = async (user) => {
  if (!user) return;
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearStoredUser = async () => {
  await AsyncStorage.removeItem(USER_KEY);
};

const parseResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
};

const refreshAccessToken = async () => {
  const tokens = await getStoredTokens();
  if (!tokens?.refreshToken) return null;
  const response = await fetch(buildUrl('/auth/refresh'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: tokens.refreshToken })
  });
  if (!response.ok) {
    await clearStoredTokens();
    return null;
  }
  const payload = await parseResponse(response);
  const nextTokens = {
    ...tokens,
    accessToken: payload?.accessToken || payload?.token || tokens.accessToken
  };
  await setStoredTokens(nextTokens);
  return nextTokens.accessToken;
};

const request = async (path, options = {}) => {
  const { method = 'GET', data, params, headers, retry = true } = options;
  const url = buildUrl(path, params);
  const tokens = await getStoredTokens();
  const nextHeaders = { ...(headers || {}) };

  const user = await getStoredUser();
  const collegeId = user?.collegeId;
  if (collegeId) {
    nextHeaders['X-College-Id'] = collegeId;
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
    const message = payload?.message || payload?.error || `Request failed (${response.status})`;
    throw new Error(message);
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
