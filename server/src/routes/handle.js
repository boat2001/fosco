/** Express 4 ignores rejected promises; this passes async errors on to the error handler. */
export const handle = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
