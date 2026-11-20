const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const message = status >= 500 && isProd ? 'Internal server error' : (err.message || 'Server error');

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}]`, err);
  }

  res.status(status).json({
    message,
    ...(isProd ? {} : { stack: err.stack })
  });
};

module.exports = { errorHandler };
