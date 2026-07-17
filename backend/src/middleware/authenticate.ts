import type { Request, Response, NextFunction } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from './errorHandler.js';

// ─────────────────────────────────────────────────────────────
// Authentication Middleware
// Verifies the Bearer token in the Authorization header.
// On success, populates req.user with the decoded payload.
// ─────────────────────────────────────────────────────────────

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    return;
  }

  const token = authHeader.slice(7);

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      next(new AppError('Access token has expired', 401, 'TOKEN_EXPIRED'));
    } else if (err instanceof JsonWebTokenError) {
      next(new AppError('Invalid access token', 401, 'INVALID_TOKEN'));
    } else {
      next(err);
    }
  }
};
