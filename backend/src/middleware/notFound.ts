import type { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler.js';

// ─────────────────────────────────────────────────────────────
// 404 Not-Found Middleware
// Catches requests that fall through all registered routes and
// forwards a typed AppError to the global error handler.
// ─────────────────────────────────────────────────────────────

export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404, 'NOT_FOUND'));
};
