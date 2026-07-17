import { createClient } from 'redis';
import { logger } from '../logger/index.js';

// ─────────────────────────────────────────────────────────────
// Cache Service
// Resilient caching with Redis & local in-memory fallbacks.
// ─────────────────────────────────────────────────────────────

class CacheService {
  private redisClient: ReturnType<typeof createClient> | null = null;
  private isRedisConnected = false;
  private memoryStore = new Map<string, { value: string; expiresAt: number }>();

  constructor() {
    // Attempt Redis initialization
    const redisUrl = process.env['REDIS_URL'] || 'redis://localhost:6379';
    
    this.redisClient = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries) => {
          if (retries > 3) {
            logger.warn('Redis reconnection failed. Continuing with in-memory caching fallback.');
            this.isRedisConnected = false;
            return false; // Stop reconnecting
          }
          return Math.min(retries * 500, 2000);
        },
      },
    });

    this.redisClient.on('error', (err) => {
      // Catch errors silently so server startup is not blocked
      if (this.isRedisConnected) {
        logger.error({ err }, 'Redis connection error');
        this.isRedisConnected = false;
      }
    });

    this.redisClient.on('connect', () => {
      logger.info('Connecting to Redis...');
    });

    this.redisClient.on('ready', () => {
      logger.info('Redis cache client is connected and ready');
      this.isRedisConnected = true;
    });
  }

  /**
   * Connect to Redis (non-blocking)
   */
  public async connect(): Promise<void> {
    try {
      await this.redisClient?.connect();
    } catch (err) {
      logger.warn('Failed to connect to Redis. Caching will fall back to local in-memory storage.');
      this.isRedisConnected = false;
    }
  }

  /**
   * Get cached key value
   */
  public async get(key: string): Promise<string | null> {
    if (this.isRedisConnected && this.redisClient) {
      try {
        return await this.redisClient.get(key);
      } catch (err) {
        logger.error({ err, key }, 'Failed to get key from Redis');
      }
    }

    // In-memory fallback
    const cached = this.memoryStore.get(key);
    if (!cached) return null;

    if (Date.now() > cached.expiresAt) {
      this.memoryStore.delete(key);
      return null;
    }

    return cached.value;
  }

  /**
   * Set cache key with TTL (seconds)
   */
  public async set(key: string, value: string, ttlSeconds = 300): Promise<void> {
    if (this.isRedisConnected && this.redisClient) {
      try {
        await this.redisClient.set(key, value, { EX: ttlSeconds });
        return;
      } catch (err) {
        logger.error({ err, key }, 'Failed to set key in Redis');
      }
    }

    // In-memory fallback
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.memoryStore.set(key, { value, expiresAt });
  }

  /**
   * Delete key from cache
   */
  public async del(key: string): Promise<void> {
    if (this.isRedisConnected && this.redisClient) {
      try {
        await this.redisClient.del(key);
        return;
      } catch (err) {
        logger.error({ err, key }, 'Failed to delete key from Redis');
      }
    }

    // In-memory fallback
    this.memoryStore.delete(key);
  }

  /**
   * Invalidate multiple keys matching a pattern (e.g. invalidating search cache on doctor profile edits)
   */
  public async invalidatePattern(pattern: string): Promise<void> {
    if (this.isRedisConnected && this.redisClient) {
      try {
        const keys = await this.redisClient.keys(pattern);
        if (keys.length > 0) {
          await this.redisClient.del(keys);
        }
        return;
      } catch (err) {
        logger.error({ err, pattern }, 'Failed to invalidate pattern in Redis');
      }
    }

    // In-memory fallback
    const regexPattern = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    for (const key of this.memoryStore.keys()) {
      if (regexPattern.test(key)) {
        this.memoryStore.delete(key);
      }
    }
  }
}

export const cacheService = new CacheService();
