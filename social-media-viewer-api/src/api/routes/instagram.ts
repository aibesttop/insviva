/**
 * Instagram API路由
 */

import { Router } from 'express';
import { InstagramController } from '../controllers/InstagramController';
import { validateUsername, validateMediaId } from '../../middleware/validation';
import { rateLimiter } from '../../middleware/rateLimiter';
import { cacheMiddleware } from '../../middleware/cache';

export const instagramRouter = Router();
const controller = new InstagramController();

// 应用速率限制
instagramRouter.use(rateLimiter);

/**
 * @swagger
 * /api/v1/instagram/user/{username}:
 *   get:
 *     summary: 获取用户资料
 *     tags: [Instagram]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *         description: Instagram用户名
 *     responses:
 *       200:
 *         description: 用户资料
 *       404:
 *         description: 用户未找到
 */
instagramRouter.get(
  '/user/:username',
  validateUsername,
  cacheMiddleware(3600), // 缓存1小时
  controller.getUserProfile.bind(controller)
);

/**
 * @swagger
 * /api/v1/instagram/user/{username}/stories:
 *   get:
 *     summary: 获取用户Stories
 *     tags: [Instagram]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Stories列表
 */
instagramRouter.get(
  '/user/:username/stories',
  validateUsername,
  cacheMiddleware(300), // 缓存5分钟
  controller.getStories.bind(controller)
);

/**
 * @swagger
 * /api/v1/instagram/user/{username}/posts:
 *   get:
 *     summary: 获取用户帖子
 *     tags: [Instagram]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: 帖子列表
 */
instagramRouter.get(
  '/user/:username/posts',
  validateUsername,
  cacheMiddleware(1800), // 缓存30分钟
  controller.getPosts.bind(controller)
);

/**
 * @swagger
 * /api/v1/instagram/media/{mediaId}:
 *   get:
 *     summary: 下载媒体文件
 *     tags: [Instagram]
 *     parameters:
 *       - in: path
 *         name: mediaId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 媒体文件
 *         content:
 *           image/jpeg:
 *             schema:
 *               type: string
 *               format: binary
 *           video/mp4:
 *             schema:
 *               type: string
 *               format: binary
 */
instagramRouter.get(
  '/media/:mediaId',
  validateMediaId,
  cacheMiddleware(86400), // 缓存24小时
  controller.downloadMedia.bind(controller)
);

/**
 * @swagger
 * /api/v1/instagram/search/user:
 *   get:
 *     summary: 搜索用户
 *     tags: [Instagram]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 搜索结果
 */
instagramRouter.get(
  '/search/user',
  cacheMiddleware(1800),
  controller.searchUsers.bind(controller)
);

/**
 * @swagger
 * /api/v1/instagram/search/hashtag:
 *   get:
 *     summary: 搜索话题
 *     tags: [Instagram]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: 搜索结果
 */
instagramRouter.get(
  '/search/hashtag',
  cacheMiddleware(1800),
  controller.searchHashtags.bind(controller)
);
