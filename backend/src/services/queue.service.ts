/**
 * Queue Service — BullMQ with in-process fallback
 *
 * BullMQ bundles its own ioredis. We use connection options (host/port object)
 * instead of a Redis instance to avoid version conflicts between standalone
 * ioredis and BullMQ's bundled ioredis.
 *
 * When Redis is unavailable, falls back to setTimeout-based timers so local
 * dev works without Redis.
 */

import { logger } from '../logger/index';

type JobHandler = (data: Record<string, unknown>) => Promise<void>;

// ── In-process timer fallback ────────────────────────────────────
class InProcessQueue {
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  static handlers = new Map<string, JobHandler>();

  static register(name: string, handler: JobHandler) {
    InProcessQueue.handlers.set(name, handler);
  }

  async add(jobName: string, data: Record<string, unknown>, opts?: { delay?: number }) {
    const jobId = `${jobName}-${Date.now()}-${Math.random()}`;
    const delay = opts?.delay ?? 0;
    const timer = setTimeout(() => {
      this.processJob(jobName, data);
      this.timers.delete(jobId);
    }, delay);
    this.timers.set(jobId, timer);
    return { id: jobId };
  }

  private processJob(jobName: string, data: Record<string, unknown>) {
    const handler = InProcessQueue.handlers.get(jobName);
    if (handler) {
      handler(data).catch(err =>
        logger.error({ err, jobName }, 'In-process job failed')
      );
    }
  }
}

// ── Queue Manager ────────────────────────────────────────────────
class QueueService {
  private fallback: InProcessQueue;
  private bullQueue: import('bullmq').Queue | null = null;
  private worker: import('bullmq').Worker | null = null;
  private useBull = false;

  constructor() {
    this.fallback = new InProcessQueue();
    this.initBullMQ().catch(() => {
      logger.warn('BullMQ unavailable. Using in-process fallback queue.');
    });
  }

  private async initBullMQ() {
    const redisHost = process.env['REDIS_HOST'] ?? 'localhost';
    const redisPort = parseInt(process.env['REDIS_PORT'] ?? '6379');

    // Use plain connection options — BullMQ creates its own ioredis internally
    // This avoids type conflicts between standalone ioredis and BullMQ's bundled version
    const connection = { host: redisHost, port: redisPort, maxRetriesPerRequest: 1 };

    // Probe Redis first with a raw net connection to avoid hanging
    await new Promise<void>((resolve, reject) => {
      const net = require('net') as typeof import('net');
      const socket = net.createConnection(redisPort, redisHost);
      socket.once('connect', () => { socket.destroy(); resolve(); });
      socket.once('error', reject);
      setTimeout(() => { socket.destroy(); reject(new Error('timeout')); }, 1500);
    });

    const { Queue, Worker } = await import('bullmq');

    this.bullQueue = new Queue('amrutam', { connection });

    this.worker = new Worker(
      'amrutam',
      async (job) => {
        const handler = InProcessQueue.handlers.get(job.name);
        if (handler) await handler(job.data as Record<string, unknown>);
      },
      { connection }
    );

    this.worker.on('failed', (job, err) =>
      logger.error({ err, job: job?.name }, 'BullMQ job failed')
    );

    this.useBull = true;
    logger.info('BullMQ queue service initialized with Redis');
  }

  async addJob(jobName: string, data: Record<string, unknown>, opts?: { delay?: number }) {
    if (this.useBull && this.bullQueue) {
      return this.bullQueue.add(jobName, data, opts);
    }
    return this.fallback.add(jobName, data, opts);
  }

  registerHandler(name: string, handler: JobHandler) {
    InProcessQueue.register(name, handler);
  }

  async close() {
    await this.worker?.close();
    await this.bullQueue?.close();
  }
}

export const queueService = new QueueService();
