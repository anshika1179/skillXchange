function errorHandler(err, req, res, next) {
  if (err.stack) {
    console.error(err.stack);
  }

  if (err.code === 11000) {
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: 'A record with that value already exists',
      },
    });
  }

  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = status >= 500 ? 'Something went wrong' : err.message || 'Something went wrong';

  const errorBody = {
    code,
    message,
  };

  if (err.fields) {
    errorBody.fields = err.fields;
  }

  res.status(status).json({ error: errorBody });
}

module.exports = errorHandler;
