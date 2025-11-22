/**
 * 验证中间件
 */

import { Request, Response, NextFunction } from 'express';

/**
 * 验证用户名
 */
export function validateUsername(req: Request, res: Response, next: NextFunction) {
  const { username } = req.params;

  if (!username) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_USERNAME',
        message: 'Username is required'
      }
    });
  }

  // 验证用户名格式（字母、数字、下划线、点）
  const usernameRegex = /^[a-zA-Z0-9._]{1,30}$/;
  if (!usernameRegex.test(username)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_USERNAME',
        message: 'Invalid username format'
      }
    });
  }

  next();
}

/**
 * 验证媒体ID
 */
export function validateMediaId(req: Request, res: Response, next: NextFunction) {
  const { mediaId } = req.params;

  if (!mediaId) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_MEDIA_ID',
        message: 'Media ID is required'
      }
    });
  }

  next();
}
