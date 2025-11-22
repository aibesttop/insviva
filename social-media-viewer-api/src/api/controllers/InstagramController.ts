/**
 * Instagram控制器
 */

import { Request, Response, NextFunction } from 'express';
import { PluginManager } from '../../services/PluginManager';
import { InstagramPlugin } from '../../plugins/instagram/InstagramPlugin';
import { PluginError } from '../../plugins/types';
import { logger } from '../../utils/logger';

export class InstagramController {
  private getPlugin(): InstagramPlugin {
    const pluginManager = PluginManager.getInstance();
    return pluginManager.getPlugin('instagram') as InstagramPlugin;
  }

  /**
   * 获取用户资料
   */
  async getUserProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const { username } = req.params;
      const plugin = this.getPlugin();

      logger.info(`Fetching profile for user: ${username}`);

      const profile = await plugin.getUserProfile(username);

      res.json({
        success: true,
        data: profile,
        cached: res.locals.fromCache || false,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 获取用户Stories
   */
  async getStories(req: Request, res: Response, next: NextFunction) {
    try {
      const { username } = req.params;
      const plugin = this.getPlugin();

      logger.info(`Fetching stories for user: ${username}`);

      const stories = await plugin.getStories(username);

      res.json({
        success: true,
        data: stories,
        count: stories.length,
        cached: res.locals.fromCache || false,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 获取用户帖子
   */
  async getPosts(req: Request, res: Response, next: NextFunction) {
    try {
      const { username } = req.params;
      const { limit, offset, maxId } = req.query;
      const plugin = this.getPlugin();

      logger.info(`Fetching posts for user: ${username}`);

      const posts = await plugin.getPosts(username, {
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
        maxId: maxId as string
      });

      res.json({
        success: true,
        data: posts,
        count: posts.length,
        cached: res.locals.fromCache || false,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 下载媒体文件
   */
  async downloadMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const { mediaId } = req.params;
      const { quality, format } = req.query;
      const plugin = this.getPlugin();

      logger.info(`Downloading media: ${mediaId}`);

      const buffer = await plugin.downloadMedia(mediaId, {
        quality: quality as any,
        format: format as any
      });

      // 设置响应头
      const contentType = format === 'mp4' ? 'video/mp4' : 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${mediaId}.${format || 'jpg'}"`);

      res.send(buffer);
    } catch (error) {
      next(error);
    }
  }

  /**
   * 搜索用户
   */
  async searchUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_QUERY',
            message: 'Query parameter "q" is required'
          }
        });
      }

      const plugin = this.getPlugin();
      logger.info(`Searching users: ${q}`);

      const results = await plugin.search(q as string, 'user');

      res.json({
        success: true,
        data: results,
        count: results.length,
        cached: res.locals.fromCache || false,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * 搜索话题
   */
  async searchHashtags(req: Request, res: Response, next: NextFunction) {
    try {
      const { q } = req.query;

      if (!q) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_QUERY',
            message: 'Query parameter "q" is required'
          }
        });
      }

      const plugin = this.getPlugin();
      logger.info(`Searching hashtags: ${q}`);

      const results = await plugin.search(q as string, 'hashtag');

      res.json({
        success: true,
        data: results,
        count: results.length,
        cached: res.locals.fromCache || false,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
}
