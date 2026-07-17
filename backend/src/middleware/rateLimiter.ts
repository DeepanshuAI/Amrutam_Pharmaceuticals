import rateLimit from 'express-rate-limit';

// ─────────────────────────────────────────────────────────────
// Rate Limiters
// Applied per-IP using the default in-memory store.
// For multi-instance deployments, swap the store for Redis.
// ─────────────────────────────────────────────────────────────

/**
 * Strict limiter for authentication endpoints.
 * 10 requests per 15 minutes per IP.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes
  max: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
  skipSuccessfulRequests: false,
  skip: () => process.env.NODE_ENV === 'test',
});

/**
 * Moderate limiter for password-reset endpoints.
 * 3 requests per hour per IP.
 */
export const passwordResetRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,   // 1 hour
  max: 3,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many password reset attempts. Please try again after 1 hour.',
  },
  skip: () => process.env.NODE_ENV === 'test',
});

/**
 * General API limiter (applied globally).
 * 100 requests per minute per IP.
 */
export const globalRateLimiter = rateLimit({
  windowMs: 60 * 1000,        // 1 minute
  max: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Rate limit exceeded. Please slow down.',
  },
  skip: (req) => req.path === '/api/v1/health' || process.env.NODE_ENV === 'test',
});
