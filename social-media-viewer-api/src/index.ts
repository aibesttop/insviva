/**
 * Social Media Viewer API - 主入口
 */

import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { setupRoutes } from './api/routes';
import { PluginManager } from './services/PluginManager';
import { CacheService } from './services/CacheService';

// 加载环境变量
dotenv.config();

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * 创建Express应用
 */
function createApp(): Express {
  const app = express();

  // 基础中间件
  app.use(helmet()); // 安全头
  app.use(cors()); // CORS
  app.use(compression()); // 压缩
  app.use(express.json()); // JSON解析
  app.use(express.urlencoded({ extended: true })); // URL编码解析

  // 日志中间件
  if (NODE_ENV === 'development') {
    app.use(morgan('dev'));
  } else {
    app.use(morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) }
    }));
  }

  // 健康检查
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: NODE_ENV
    });
  });

  // API路由
  setupRoutes(app);

  // 404处理
  app.use(notFoundHandler);

  // 错误处理
  app.use(errorHandler);

  return app;
}

/**
 * 启动服务器
 */
async function startServer() {
  try {
    logger.info('Starting Social Media Viewer API...');

    // 初始化缓存服务
    const cacheService = CacheService.getInstance();
    await cacheService.connect();
    logger.info('Cache service connected');

    // 初始化插件管理器
    const pluginManager = PluginManager.getInstance();
    await pluginManager.initialize();
    logger.info('Plugin manager initialized');

    // 创建应用
    const app = createApp();
    const server = createServer(app);

    // 启动服务器
    server.listen(PORT, () => {
      logger.info(`✨ Server is running on port ${PORT}`);
      logger.info(`📝 Environment: ${NODE_ENV}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
      logger.info(`📚 API Docs: http://localhost:${PORT}/api-docs`);
    });

    // 优雅关闭
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received, starting graceful shutdown...`);

      server.close(async () => {
        logger.info('HTTP server closed');

        // 清理资源
        await pluginManager.cleanup();
        await cacheService.disconnect();

        logger.info('Graceful shutdown completed');
        process.exit(0);
      });

      // 强制退出（30秒后）
      setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(1);
      }, 30000);
    };

    // 监听关闭信号
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // 未捕获的异常
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// 启动服务器
if (require.main === module) {
  startServer();
}

export { createApp };
