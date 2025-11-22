/**
 * 错误处理中间件
 */

import { Request, Response, NextFunction } from 'express';
import { PluginError } from '../plugins/types';
import { logger } from '../utils/logger';

export function errorHandler(
  err: Error | PluginError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // 记录错误
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method
  });

  // 处理PluginError
  if (err instanceof PluginError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details
      },
      timestamp: new Date().toISOString()
    });
  }

  // 处理验证错误
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message
      },
      timestamp: new Date().toISOString()
    });
  }

  // 默认错误
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'An internal server error occurred'
        : err.message
    },
    timestamp: new Date().toISOString()
  });
}
