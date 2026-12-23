const rateLimit = require('express-rate-limit');

/**
 * Stricter rate limiter for AI-powered (Gemini) endpoints
 * to prevent abuse and control API costs.
 */
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'AI request limit reached. Please wait a few minutes before trying again.',
  },
});

module.exports = { aiLimiter };
