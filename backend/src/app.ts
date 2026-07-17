import express, { type Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './logger/index.js';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { globalRateLimiter } from './middleware/rateLimiter.js';

// ─────────────────────────────────────────────────────────────
// Application Factory
// Returns a fully-configured Express application.
// Separating the app from server.ts allows it to be imported
// in tests without binding to a port.
// ─────────────────────────────────────────────────────────────

export const createApp = (): Application => {
  const app = express();

  // Trust proxy headers (needed for rate limiting and IP detection behind Nginx/load balancers)
  app.set('trust proxy', 1);

  // ── Security ────────────────────────────────────────────────
  app.use(helmet());

  // ── Global Rate Limiter ──────────────────────────────────────
  app.use(globalRateLimiter);

  // ── CORS ────────────────────────────────────────────────────
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS: Origin '${origin}' is not allowed`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
    }),
  );

  // ── Compression ─────────────────────────────────────────────
  app.use(compression());

  // ── HTTP Request Logger ──────────────────────────────────────
  app.use(
    pinoHttp({
      logger,
      customLogLevel: (_req, res) => {
        if (res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
    }),
  );

  // ── Body Parsing ─────────────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // ── Static Files ─────────────────────────────────────────────
  app.use(express.static('public'));

  // ── API Routes ───────────────────────────────────────────────
  app.use('/api/v1', apiRouter);

  // ── 404 Catch-all ────────────────────────────────────────────
  app.use(notFound);

  // ── Global Error Handler (must be last) ──────────────────────
  app.use(errorHandler);

  return app;
};
