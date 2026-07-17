/**
 * Idempotency Middleware
 * Every mutating booking endpoint requires an Idempotency-Key header.
 * If the same key is used twice, the original response is returned immediately.
 *
 * Key format: Any UUID v4 string provided by the client
 * Hash:       SHA-256(key + ":" + userId) — prevents cross-user key collisions
 * Expiry:     24 hours after first successful response
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../config/database';
import { AppError } from './errorHandler';
import { logger } from '../logger/index';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      idempotencyKey?: string;
    }
  }
}

// TTL for stored idempotency responses (24 hours)
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Middleware: enforce idempotency for booking POST endpoints
 * Attaches the raw key to req.idempotencyKey for the service to store after success.
 */
export function idempotencyMiddleware() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const rawKey = req.headers['idempotency-key'] as string | undefined;

    if (!rawKey) {
      return next(
        new AppError('Idempotency-Key header is required for this endpoint', 400, 'IDEMPOTENCY_KEY_MISSING')
      );
    }

    // Validate format (should be UUID-like, at least 8 chars)
    if (rawKey.length < 8 || rawKey.length > 128) {
      return next(
        new AppError('Idempotency-Key must be 8–128 characters', 400, 'IDEMPOTENCY_KEY_INVALID')
      );
    }

    const userId = (req as Request & { user?: { sub: string } }).user?.sub ?? 'anonymous';
    const hash = crypto
      .createHash('sha256')
      .update(`${rawKey}:${userId}`)
      .digest('hex');

    req.idempotencyKey = rawKey;

    try {
      // Check if we already have a stored response for this key
      const existing = await prisma.idempotencyRecord.findUnique({ where: { key: hash } });

      if (existing) {
        if (existing.expiresAt < new Date()) {
          // Expired — delete and let the request proceed fresh
          await prisma.idempotencyRecord.delete({ where: { key: hash } }).catch(() => null);
        } else {
          // Return the cached response
          logger.info({ key: rawKey.slice(0, 8) + '...', hash: hash.slice(0, 16) }, 'Idempotency hit — returning cached response');
          res.status(existing.statusCode).json(existing.response);
          return;
        }
      }

      // Intercept res.json to capture and store the response
      const originalJson = res.json.bind(res);
      res.json = (body: unknown) => {
        // Only store 2xx responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const expiresAt = new Date(Date.now() + IDEMPOTENCY_TTL_MS);
          prisma.idempotencyRecord
            .create({
              data: {
                key: hash,
                requestHash: hash,
                statusCode: res.statusCode,
                response: body as object,
                expiresAt,
              },
            })
            .catch(err => logger.error({ err }, 'Failed to store idempotency record'));
        }
        return originalJson(body);
      };

      next();
    } catch (err) {
      next(err);
    }
  };
}
