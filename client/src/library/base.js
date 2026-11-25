/*
 * The library site runs in two places from one build:
 *   - on its own host (library.fosco.edu.gh, or library.localhost in development),
 *     where it owns the whole URL space; and
 *   - under /library on the main College site.
 * Every link inside the library goes through `to()` so it works in both.
 */
export const IS_LIBRARY_HOST = typeof window !== 'undefined' && /^library\./i.test(window.location.hostname);

export const LIB_BASE = IS_LIBRARY_HOST ? '' : '/library';

export const to = (path = '/') => (LIB_BASE + (path === '/' ? '' : path)) || '/';

/** Where the College's main website lives, as seen from the library. */
export const MAIN_SITE = IS_LIBRARY_HOST
  ? window.location.origin.replace('//library.', '//')
  : '';
