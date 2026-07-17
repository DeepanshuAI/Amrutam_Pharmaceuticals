import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { Role } from '@prisma/client';
import { AppError } from './errorHandler.js';

// ─────────────────────────────────────────────────────────────
// Authorization Middleware Factory
// Creates a middleware that restricts access to users whose
// role is included in the allowed list.
//
// Usage:
//   router.get('/admin', authenticate, authorize('ADMIN'), handler)
//   router.get('/staff', authenticate, authorize('ADMIN', 'DOCTOR'), handler)
// ─────────────────────────────────────────────────────────────

export const authorize = (...allowedRoles: Role[]): RequestHandler => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. Required roles: ${allowedRoles.join(', ')}`,
          403,
          'FORBIDDEN',
        ),
      );
      return;
    }

    next();
  };
};
