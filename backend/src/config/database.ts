import { PrismaClient } from '@prisma/client';
import { env } from './env.js';
import { logger } from '../logger/index.js';

// ─────────────────────────────────────────────────────────────
// Prisma Singleton
// A single PrismaClient instance is shared across the entire
// application lifecycle. In development the global object
// prevents hot-reload from spawning multiple connections.
// ─────────────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

const createPrismaClient = (): PrismaClient => {
  return new PrismaClient({
    log:
      env.NODE_ENV === 'development'
        ? [
            { emit: 'event', level: 'query' },
            { emit: 'event', level: 'error' },
            { emit: 'event', level: 'warn' },
          ]
        : [{ emit: 'event', level: 'error' }],
  });
};

export const prisma: PrismaClient =
  env.NODE_ENV === 'production' ? createPrismaClient() : (globalThis.__prisma ??= createPrismaClient());

// Forward Prisma events to Pino logger
prisma.$on('error' as never, (e: { message: string; target: string }) => {
  logger.error({ target: e.target }, e.message);
});

prisma.$on('warn' as never, (e: { message: string; target: string }) => {
  logger.warn({ target: e.target }, e.message);
});

// ─────────────────────────────────────────────────────────────
// Connection helpers
// ─────────────────────────────────────────────────────────────

export const connectDatabase = async (): Promise<void> => {
  await prisma.$connect();
  logger.info('Database connected');
};

export const disconnectDatabase = async (): Promise<void> => {
  await prisma.$disconnect();
  logger.info('Database disconnected');
};
