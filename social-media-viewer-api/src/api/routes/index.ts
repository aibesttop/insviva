/**
 * API路由配置
 */

import { Express, Router } from 'express';
import { instagramRouter } from './instagram';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from '../swagger';
import { PluginManager } from '../../services/PluginManager';

export function setupRoutes(app: Express): void {
  const apiRouter = Router();

  // API版本前缀
  const API_PREFIX = '/api/v1';

  // Instagram路由
  apiRouter.use('/instagram', instagramRouter);

  // TODO: 其他平台路由
  // apiRouter.use('/tiktok', tiktokRouter);
  // apiRouter.use('/youtube', youtubeRouter);
  // apiRouter.use('/twitter', twitterRouter);

  // 插件信息
  apiRouter.get('/plugins', async (req, res) => {
    try {
      const pluginManager = PluginManager.getInstance();
      const plugins = pluginManager.getPluginList();

      res.json({
        success: true,
        data: plugins,
        count: plugins.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'PLUGIN_ERROR',
          message: error.message
        }
      });
    }
  });

  // 健康检查
  apiRouter.get('/health', async (req, res) => {
    try {
      const pluginManager = PluginManager.getInstance();
      const health = await pluginManager.healthCheckAll();

      const allHealthy = Object.values(health).every((h: any) => h.healthy);

      res.status(allHealthy ? 200 : 503).json({
        success: allHealthy,
        data: health,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'HEALTH_CHECK_ERROR',
          message: error.message
        }
      });
    }
  });

  // 挂载API路由
  app.use(API_PREFIX, apiRouter);

  // Swagger文档
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // 根路径
  app.get('/', (req, res) => {
    res.json({
      name: 'Social Media Viewer API',
      version: '1.0.0',
      description: 'Universal Social Media Content Viewer API',
      documentation: '/api-docs',
      endpoints: {
        health: `${API_PREFIX}/health`,
        plugins: `${API_PREFIX}/plugins`,
        instagram: `${API_PREFIX}/instagram`
      }
    });
  });
}
