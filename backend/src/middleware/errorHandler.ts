import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger } from '../logger/index.js';

// ─────────────────────────────────────────────────────────────
// Application Error Base Class
// All domain errors extend this to carry an HTTP status code
// and a machine-readable error code.
// ─────────────────────────────────────────────────────────────

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, code: string, isOperational = true) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─────────────────────────────────────────────────────────────
// Error Response Shape
// ─────────────────────────────────────────────────────────────

interface ErrorResponse {
  success: false;
  code: string;
  message: string;
  errors?: Record<string, string[]>;
  stack?: string;
}

// ─────────────────────────────────────────────────────────────
// Global Error Handler Middleware
// Must be registered LAST in the Express middleware chain.
// ─────────────────────────────────────────────────────────────

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  const isDev = process.env['NODE_ENV'] !== 'production';

  // ── Zod validation errors ──────────────────────────────────
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'root';
      fieldErrors[key] ??= [];
      fieldErrors[key].push(issue.message);
    }

    const response: ErrorResponse = {
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      errors: fieldErrors,
    };

    res.status(422).json(response);
    return;
  }

  // ── Known operational errors ───────────────────────────────
  if (
    err instanceof AppError ||
    (err && typeof err === 'object' && 'statusCode' in err && 'code' in err)
  ) {
    const operationalErr = err as { code: string; statusCode: number; message: string; stack?: string };
    logger.warn(
      { code: operationalErr.code, statusCode: operationalErr.statusCode, url: req.url },
      operationalErr.message,
    );

    const response: ErrorResponse = {
      success: false,
      code: operationalErr.code,
      message: operationalErr.message,
      ...(isDev && { stack: operationalErr.stack }),
    };

    res.status(operationalErr.statusCode).json(response);
    return;
  }

  // ── Unknown errors (programming bugs, etc.) ────────────────
  logger.error({ err, url: req.url, method: req.method }, 'Unhandled error');

  const response: ErrorResponse = {
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: isDev && err instanceof Error ? err.message : 'An unexpected error occurred',
    ...(isDev && err instanceof Error && { stack: err.stack }),
  };

  res.status(500).json(response);
};
