import { env } from './config/env.js';
import { logger } from './logger/index.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { cacheService } from './services/cache.service.js';
import { createApp } from './app.js';
import type { Server } from 'node:http';

// ─────────────────────────────────────────────────────────────
// Bootstrap
// ─────────────────────────────────────────────────────────────

const bootstrap = async (): Promise<Server> => {
  // Connect to PostgreSQL via Prisma before accepting traffic
  await connectDatabase();

  // Initialize caching service connection
  await cacheService.connect();

  const app = createApp();

  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        env: env.NODE_ENV,
        pid: process.pid,
      },
      `🚀 Amrutam API is running on http://localhost:${env.PORT}`,
    );
  });

  return server;
};

// ─────────────────────────────────────────────────────────────
// Graceful Shutdown
// ─────────────────────────────────────────────────────────────

const shutdown = (signal: string, server: Server): void => {
  logger.info({ signal }, 'Shutdown signal received — closing server gracefully');

  server.close(async () => {
    logger.info('HTTP server closed');

    try {
      await disconnectDatabase();
      logger.info('Graceful shutdown complete');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error during shutdown');
      process.exit(1);
    }
  });

  // Force exit after 10 s if pending connections do not drain
  setTimeout(() => {
    logger.error('Forceful shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
};

// ─────────────────────────────────────────────────────────────
// Entry Point
// ─────────────────────────────────────────────────────────────

bootstrap()
  .then((server) => {
    process.on('SIGTERM', () => { shutdown('SIGTERM', server); });
    process.on('SIGINT', () => { shutdown('SIGINT', server); });

    process.on('uncaughtException', (err) => {
      logger.fatal({ err }, 'Uncaught exception');
      shutdown('uncaughtException', server);
    });

    process.on('unhandledRejection', (reason) => {
      logger.fatal({ reason }, 'Unhandled promise rejection');
      shutdown('unhandledRejection', server);
    });
  })
  .catch((err: unknown) => {
    logger.fatal({ err }, 'Failed to start server');
    process.exit(1);
  });
