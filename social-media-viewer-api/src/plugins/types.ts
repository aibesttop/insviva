/**
 * 社交媒体插件类型定义
 */

export type PlatformType = 'instagram' | 'tiktok' | 'youtube' | 'twitter' | 'facebook';

export type MediaType = 'image' | 'video' | 'carousel';

export type ContentType = 'story' | 'post' | 'reel' | 'video' | 'short';

/**
 * 分页选项
 */
export interface PaginationOptions {
  limit?: number;
  offset?: number;
  cursor?: string;
  maxId?: string;
}

/**
 * 用户资料
 */
export interface UserProfile {
  id: string;
  username: string;
  fullName: string;
  bio?: string;
  profilePicUrl: string;
  isVerified: boolean;
  isPrivate: boolean;
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
  externalUrl?: string;
  metadata?: Record<string, any>;
}

/**
 * 媒体文件
 */
export interface MediaFile {
  id: string;
  type: MediaType;
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  duration?: number; // 视频时长（秒）
  size?: number; // 文件大小（字节）
}

/**
 * Story内容
 */
export interface Story {
  id: string;
  userId: string;
  username: string;
  media: MediaFile[];
  timestamp: Date;
  expiresAt?: Date;
  viewCount?: number;
  isHighlight?: boolean;
  metadata?: Record<string, any>;
}

/**
 * 帖子内容
 */
export interface Post {
  id: string;
  userId: string;
  username: string;
  caption?: string;
  media: MediaFile[];
  timestamp: Date;
  likeCount?: number;
  commentCount?: number;
  viewCount?: number;
  location?: {
    name: string;
    lat?: number;
    lng?: number;
  };
  hashtags?: string[];
  mentions?: string[];
  metadata?: Record<string, any>;
}

/**
 * 搜索结果
 */
export interface SearchResult {
  type: 'user' | 'hashtag' | 'place';
  id: string;
  title: string;
  subtitle?: string;
  thumbnailUrl?: string;
  metadata?: Record<string, any>;
}

/**
 * 下载选项
 */
export interface DownloadOptions {
  quality?: 'low' | 'medium' | 'high' | 'original';
  format?: 'mp4' | 'jpg' | 'png';
  includeMetadata?: boolean;
}

/**
 * 插件配置
 */
export interface PluginConfig {
  apiKey?: string;
  apiSecret?: string;
  accessToken?: string;
  userAgent?: string;
  proxy?: {
    host: string;
    port: number;
    auth?: {
      username: string;
      password: string;
    };
  };
  rateLimit?: {
    maxRequests: number;
    windowMs: number;
  };
  cache?: {
    enabled: boolean;
    ttl: number;
  };
  options?: Record<string, any>;
}

/**
 * 插件健康状态
 */
export interface HealthStatus {
  healthy: boolean;
  message?: string;
  lastCheck: Date;
  metrics?: {
    uptime: number;
    requestCount: number;
    errorCount: number;
    avgResponseTime: number;
  };
}

/**
 * 社交媒体插件接口
 */
export interface SocialMediaPlugin {
  /**
   * 插件名称
   */
  readonly name: string;

  /**
   * 支持的平台
   */
  readonly platform: PlatformType;

  /**
   * 插件版本
   */
  readonly version: string;

  /**
   * 配置插件
   */
  configure(config: PluginConfig): void;

  /**
   * 初始化插件
   */
  initialize(): Promise<void>;

  /**
   * 获取用户资料
   */
  getUserProfile(username: string): Promise<UserProfile>;

  /**
   * 获取用户Stories
   */
  getStories(username: string): Promise<Story[]>;

  /**
   * 获取用户帖子
   */
  getPosts(username: string, options?: PaginationOptions): Promise<Post[]>;

  /**
   * 下载媒体文件
   */
  downloadMedia(mediaId: string, options?: DownloadOptions): Promise<Buffer | string>;

  /**
   * 搜索
   */
  search(query: string, type: 'user' | 'hashtag' | 'place'): Promise<SearchResult[]>;

  /**
   * 健康检查
   */
  healthCheck(): Promise<HealthStatus>;

  /**
   * 清理资源
   */
  cleanup(): Promise<void>;
}

/**
 * 插件错误类型
 */
export class PluginError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = 'PluginError';
  }
}

/**
 * 插件元数据
 */
export interface PluginMetadata {
  name: string;
  platform: PlatformType;
  version: string;
  description: string;
  author: string;
  capabilities: {
    userProfile: boolean;
    stories: boolean;
    posts: boolean;
    download: boolean;
    search: boolean;
  };
  rateLimit: {
    default: number;
    burst: number;
  };
}
