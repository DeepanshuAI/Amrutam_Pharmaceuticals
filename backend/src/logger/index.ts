import pino from 'pino';

// ─────────────────────────────────────────────────────────────
// Pino Logger
// Structured JSON logger in production; human-readable
// pino-pretty transport in development.
// LOG_LEVEL is read directly from process.env here because
// the logger must be available before env.ts validation runs
// (env.ts itself uses the logger on failure).
// ─────────────────────────────────────────────────────────────

const isDevelopment = process.env['NODE_ENV'] !== 'production';
const level = process.env['LOG_LEVEL'] ?? 'info';

export const logger = pino({
  level,
  ...(isDevelopment && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:HH:MM:ss',
        ignore: 'pid,hostname',
        singleLine: false,
      },
    },
  }),
  base: {
    env: process.env['NODE_ENV'] ?? 'development',
    pid: process.pid,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  serializers: {
    err: pino.stdSerializers.err,
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
  },
});

export type Logger = typeof logger;
