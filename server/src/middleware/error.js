const env = require('../config/env');

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Something went wrong';

  const errorBody = {
    code,
    message,
  };

  if (err.fields) {
    errorBody.fields = err.fields;
  }

  if (env.nodeEnv !== 'production' && err.stack) {
    errorBody.stack = err.stack;
  }

  res.status(status).json({ error: errorBody });
}

module.exports = errorHandler;
