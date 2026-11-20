import { endSession } from "../../../shared/apps";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "/api/colport/api";
const CLIENT_SOURCE = "adboard-web";
const SUCCESS_EVENT = "colport:action-success";
const ERROR_EVENT = "colport:action-error";

const TOKEN_KEY = "adboard_tokens";
let refreshPromise = null;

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

const buildUrl = (path, params) => {
  const base = API_BASE_URL.endsWith('/') ? API_BASE_URL : `${API_BASE_URL}/`;
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  const url = new URL(normalizedPath, new URL(base, window.location.origin));
  if (params && typeof params === "object") {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") return;
      url.searchParams.set(key, String(value));
    });
  }
  return url.toString();
};

const parseResponse = async (response) => {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
};

const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const tokens = getStoredTokens();
    if (!tokens?.refreshToken) return null;

    const response = await fetch(buildUrl("/auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refreshToken })
    });

    if (!response.ok) {
      clearStoredTokens();
      endSession();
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
  const {
    method = "GET",
    data,
    params,
    headers,
    retry = true
  } = options;

  const url = buildUrl(path, params);
  const tokens = getStoredTokens();
  const nextHeaders = { ...(headers || {}) };
  try {
    const rawUser = localStorage.getItem("adboard_user");
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (user?.collegeId) {
      nextHeaders["X-College-Id"] = user.collegeId;
    }
  } catch {
    // ignore storage errors
  }

  if (tokens?.accessToken) {
    nextHeaders.Authorization = `Bearer ${tokens.accessToken}`;
  }
  nextHeaders["X-Client-Source"] = CLIENT_SOURCE;

  let body;
  if (data !== undefined) {
    if (data instanceof FormData) {
      body = data;
    } else {
      nextHeaders["Content-Type"] = "application/json";
      body = JSON.stringify(data);
    }
  }

  const response = await fetch(url, { method, headers: nextHeaders, body });

  if (response.status === 401 && retry && tokens?.refreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request(path, { ...options, retry: false });
    }
  }
  // Turned away with no token to send: there is no session left to use.
  if (response.status === 401 && !tokens?.accessToken) endSession();

  const payload = await parseResponse(response);

  if (!response.ok) {
    const message =
      payload?.message ||
      payload?.error ||
      `Request failed (${response.status})`;
    const requestError = new Error(message);
    requestError.status = response.status;
    requestError.requestMethod = method;
    requestError.payload = payload;
    throw requestError;
  }

  return payload;
};

export const api = {
  get: (path, params, options) => request(path, { ...options, params }),
  post: (path, data, options) => request(path, { ...options, method: "POST", data }),
  put: (path, data, options) => request(path, { ...options, method: "PUT", data }),
  patch: (path, data, options) => request(path, { ...options, method: "PATCH", data }),
  del: (path, data, options) => request(path, { ...options, method: "DELETE", data })
};

export const safeRequest = async (handler, options = {}) => {
  const settings = options && typeof options === "object" ? options : {};
  try {
    const data = await handler();
    if (settings.successMessage && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SUCCESS_EVENT, {
          detail: {
            message: settings.successMessage,
            duration: settings.successDuration
          }
        })
      );
    }
    return { data, error: null };
  } catch (error) {
    const errorMessage = settings.errorMessage || error?.message || "Something went wrong";
    const shouldSurface =
      settings.surfaceError !== undefined
        ? Boolean(settings.surfaceError)
        : Boolean(
            settings.errorTitle ||
            settings.allowRetry ||
            settings.retry ||
            settings.forceErrorModal
          );

    if (shouldSurface && !settings.silentErrorModal && typeof window !== "undefined") {
      const retry =
        typeof settings.retry === "function"
          ? settings.retry
          : settings.allowRetry
            ? () => safeRequest(handler, { ...settings, allowRetry: false })
            : null;

      window.dispatchEvent(
        new CustomEvent(ERROR_EVENT, {
          detail: {
            title: settings.errorTitle || "Action failed",
            message: errorMessage,
            retry,
            reportPath: settings.reportPath || "/reported-issues"
          }
        })
      );
    }

    return { data: null, error: errorMessage };
  }
};
