const ApiError = require('../utils/apiError');

function notFound(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Route not found: ${req.originalUrl}`));
}

module.exports = notFound;
