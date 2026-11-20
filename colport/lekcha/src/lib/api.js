// Thin client for the Colport API, shaped like Howfar's and Adboard's.
import { endSession } from "../../../shared/apps";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/colport/api";
const CLIENT_SOURCE = "lekcha-web";
const TOKEN_KEY = "lekcha_tokens";
export const USER_KEY = "lekcha_user";

const read = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
};

export const getStoredTokens = () => read(TOKEN_KEY);
export const setStoredTokens = (tokens) => write(TOKEN_KEY, tokens);
export const getStoredUser = () => read(USER_KEY);
export const setStoredUser = (user) => write(USER_KEY, user);

const url = (path) => `${API_BASE_URL.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;

let refreshPromise = null;
const refreshAccessToken = () => {
  refreshPromise ||= (async () => {
    const tokens = getStoredTokens();
    if (!tokens?.refreshToken) return null;
    const response = await fetch(url("/auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken })
    });
    if (!response.ok) {
      setStoredTokens(null);
      endSession();
      return null;
    }
    const payload = await response.json();
    const accessToken = payload?.accessToken || payload?.token || tokens.accessToken;
    setStoredTokens({ ...tokens, accessToken });
    return accessToken;
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
};

const request = async (path, { method = "GET", data, retry = true } = {}) => {
  const tokens = getStoredTokens();
  const user = getStoredUser();
  const headers = { "X-Client-Source": CLIENT_SOURCE };
  if (user?.collegeId) headers["X-College-Id"] = user.collegeId;
  if (tokens?.accessToken) headers.Authorization = `Bearer ${tokens.accessToken}`;
  if (data !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(url(path), {
    method,
    headers,
    body: data === undefined ? undefined : JSON.stringify(data)
  });

  if (response.status === 401 && retry && tokens?.refreshToken && (await refreshAccessToken())) {
    return request(path, { method, data, retry: false });
  }
  // Turned away with no token to send: there is no session left to use.
  if (response.status === 401 && !tokens?.accessToken) endSession();

  const isJson = (response.headers.get("content-type") || "").includes("application/json");
  const payload = isJson ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(payload?.message || payload?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
};

export const api = {
  get: (path, options) => request(path, options),
  post: (path, data, options) => request(path, { ...options, method: "POST", data })
};
