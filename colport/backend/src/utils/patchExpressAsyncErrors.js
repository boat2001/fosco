const Layer = require('express/lib/router/layer');

let patched = false;

const patchExpressAsyncErrors = () => {
  if (patched) return;
  patched = true;

  const originalHandleRequest = Layer.prototype.handle_request;
  Layer.prototype.handle_request = function handle(req, res, next) {
    const fn = this.handle;
    if (fn.length > 3) {
      return originalHandleRequest.call(this, req, res, next);
    }

    try {
      const returned = fn(req, res, next);
      if (returned && typeof returned.then === 'function') {
        returned.catch(next);
      }
      return returned;
    } catch (error) {
      return next(error);
    }
  };
};

module.exports = { patchExpressAsyncErrors };
