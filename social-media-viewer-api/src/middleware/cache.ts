/**
 * 缓存中间件
 */

import { Request, Response, NextFunction } from 'express';
import { CacheService } from '../services/CacheService';
import { logger } from '../utils/logger';

/**
 * 缓存中间件工厂函数
 */
export function cacheMiddleware(ttl: number = 3600) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // 只缓存GET请求
    if (req.method !== 'GET') {
      return next();
    }

    const cacheService = CacheService.getInstance();
    const cacheKey = `api:${req.path}:${JSON.stringify(req.query)}`;

    try {
      // 尝试从缓存获取
      const cached = await cacheService.get(cacheKey);

      if (cached !== null) {
        logger.debug(`Cache hit: ${cacheKey}`);
        res.locals.fromCache = true;
        return res.json(cached);
      }

      // 缓存未命中，拦截res.json方法
      const originalJson = res.json.bind(res);

      res.json = function (body: any) {
        // 只缓存成功的响应
        if (body.success) {
          cacheService.set(cacheKey, body, ttl).catch(err => {
            logger.error(`Cache set error for key ${cacheKey}:`, err);
          });
        }

        return originalJson(body);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error:', error);
      // 缓存错误不应影响正常请求
      next();
    }
  };
}
