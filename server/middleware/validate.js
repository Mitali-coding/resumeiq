const { validationResult } = require('express-validator');
const { AppError } = require('./errorHandler');

/**
 * Checks express-validator results and forwards the first error message
 * along with the full list of field errors.
 */
const handleValidation = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return next(new AppError(formatted[0].message, 400, formatted));
  }
  return next();
};

module.exports = handleValidation;
