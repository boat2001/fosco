import { useEffect, useState } from "react";
import { api } from "./api";

/*
 * The server describes each office record type (fields, columns and whether this
 * person may change it) at /offices/_meta. One request serves every panel on a page;
 * the answer is kept per signed-in user and role, so switching accounts refetches it.
 */
let cache = { key: null, request: null };

const loadOfficeMeta = (userKey) => {
  if (cache.key !== userKey || !cache.request) {
    const request = api.get("/offices/_meta").then((list) => {
      if (!Array.isArray(list)) throw new Error("The server returned an unexpected response.");
      return new Map(list.map((item) => [item.key, item]));
    });
    cache = { key: userKey, request };
    // A failed load should be retried next time, not remembered.
    request.catch(() => { if (cache.request === request) cache = { key: null, request: null }; });
  }
  return cache.request;
};

export function useOfficeMeta(user, enabled) {
  const userKey = user ? `${user.id}:${user.activeRole || ""}:${(user.roles || []).join(",")}` : "";
  const [state, setState] = useState({ meta: null, error: "" });
  useEffect(() => {
    if (!enabled || !userKey) return undefined;
    let cancelled = false;
    loadOfficeMeta(userKey)
      .then((meta) => { if (!cancelled) setState({ meta, error: "" }); })
      .catch((err) => { if (!cancelled) setState({ meta: null, error: err.message || "Unable to load this office." }); });
    return () => { cancelled = true; };
  }, [enabled, userKey]);
  return state;
}
