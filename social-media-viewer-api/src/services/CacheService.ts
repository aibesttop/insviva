/**
 * 缓存服务 - 使用Redis或内存缓存
 */

import NodeCache from 'node-cache';
import { logger } from '../utils/logger';

export class CacheService {
  private static instance: CacheService;
  private cache: NodeCache;
  private connected: boolean = false;

  private constructor() {
    // 使用内存缓存作为默认实现
    // 在生产环境中应该使用Redis
    this.cache = new NodeCache({
      stdTTL: 3600, // 默认1小时
      checkperiod: 600, // 每10分钟检查过期项
      useClones: false // 性能优化
    });
  }

  /**
   * 获取单例实例
   */
  static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  /**
   * 连接缓存
   */
  async connect(): Promise<void> {
    try {
      // TODO: 在生产环境中连接到Redis
      // const redisClient = createClient({
      //   url: process.env.REDIS_URL
      // });
      // await redisClient.connect();

      this.connected = true;
      logger.info('Cache service connected (using in-memory cache)');
    } catch (error) {
      logger.error('Failed to connect cache service:', error);
      throw error;
    }
  }

  /**
   * 断开连接
   */
  async disconnect(): Promise<void> {
    try {
      this.cache.close();
      this.connected = false;
      logger.info('Cache service disconnected');
    } catch (error) {
      logger.error('Failed to disconnect cache service:', error);
    }
  }

  /**
   * 获取缓存
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = this.cache.get<T>(key);
      return value !== undefined ? value : null;
    } catch (error) {
      logger.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * 设置缓存
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    try {
      return this.cache.set(key, value, ttl || 3600);
    } catch (error) {
      logger.error(`Cache set error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * 删除缓存
   */
  async del(key: string | string[]): Promise<number> {
    try {
      return this.cache.del(key);
    } catch (error) {
      logger.error(`Cache delete error for key ${key}:`, error);
      return 0;
    }
  }

  /**
   * 检查键是否存在
   */
  async has(key: string): Promise<boolean> {
    try {
      return this.cache.has(key);
    } catch (error) {
      logger.error(`Cache has error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * 清空所有缓存
   */
  async flush(): Promise<void> {
    try {
      this.cache.flushAll();
      logger.info('Cache flushed');
    } catch (error) {
      logger.error('Cache flush error:', error);
    }
  }

  /**
   * 获取缓存统计
   */
  getStats() {
    return this.cache.getStats();
  }

  /**
   * 缓存装饰器
   */
  cached<T>(
    keyGenerator: (...args: any[]) => string,
    ttl: number = 3600
  ) {
    return (
      target: any,
      propertyKey: string,
      descriptor: PropertyDescriptor
    ) => {
      const originalMethod = descriptor.value;

      descriptor.value = async function (...args: any[]): Promise<T> {
        const key = keyGenerator(...args);

        // 尝试从缓存获取
        const cached = await CacheService.getInstance().get<T>(key);
        if (cached !== null) {
          logger.debug(`Cache hit: ${key}`);
          return cached;
        }

        // 调用原始方法
        logger.debug(`Cache miss: ${key}`);
        const result = await originalMethod.apply(this, args);

        // 存入缓存
        await CacheService.getInstance().set(key, result, ttl);

        return result;
      };

      return descriptor;
    };
  }
}
