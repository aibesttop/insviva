/**
 * 社交媒体插件基类
 */

import axios, { AxiosInstance } from 'axios';
import { EventEmitter } from 'events';
import {
  SocialMediaPlugin,
  PluginConfig,
  PlatformType,
  UserProfile,
  Story,
  Post,
  SearchResult,
  HealthStatus,
  DownloadOptions,
  PaginationOptions,
  PluginError,
  PluginMetadata
} from './types';

export abstract class BasePlugin extends EventEmitter implements SocialMediaPlugin {
  protected config: PluginConfig = {};
  protected httpClient: AxiosInstance;
  protected initialized: boolean = false;
  protected metrics = {
    requestCount: 0,
    errorCount: 0,
    totalResponseTime: 0,
    startTime: Date.now()
  };

  constructor(
    public readonly name: string,
    public readonly platform: PlatformType,
    public readonly version: string
  ) {
    super();
    this.httpClient = this.createHttpClient();
  }

  /**
   * 创建HTTP客户端
   */
  protected createHttpClient(): AxiosInstance {
    const client = axios.create({
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });

    // 请求拦截器 - 记录指标
    client.interceptors.request.use(
      (config) => {
        config.metadata = { startTime: Date.now() };
        this.metrics.requestCount++;
        return config;
      },
      (error) => {
        this.metrics.errorCount++;
        return Promise.reject(error);
      }
    );

    // 响应拦截器 - 记录指标和错误处理
    client.interceptors.response.use(
      (response) => {
        const responseTime = Date.now() - (response.config.metadata?.startTime || 0);
        this.metrics.totalResponseTime += responseTime;
        this.emit('request:success', { url: response.config.url, responseTime });
        return response;
      },
      (error) => {
        this.metrics.errorCount++;
        this.emit('request:error', { error });
        return Promise.reject(this.handleError(error));
      }
    );

    return client;
  }

  /**
   * 配置插件
   */
  configure(config: PluginConfig): void {
    this.config = { ...this.config, ...config };

    // 更新HTTP客户端配置
    if (config.userAgent) {
      this.httpClient.defaults.headers.common['User-Agent'] = config.userAgent;
    }

    if (config.proxy) {
      this.httpClient.defaults.proxy = {
        host: config.proxy.host,
        port: config.proxy.port,
        auth: config.proxy.auth
      };
    }

    this.emit('configured', config);
  }

  /**
   * 初始化插件
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      await this.onInitialize();
      this.initialized = true;
      this.emit('initialized');
    } catch (error) {
      this.emit('error', error);
      throw new PluginError(
        'INITIALIZATION_ERROR',
        `Failed to initialize ${this.name} plugin: ${error.message}`,
        500
      );
    }
  }

  /**
   * 子类实现的初始化逻辑
   */
  protected async onInitialize(): Promise<void> {
    // 子类可以重写此方法
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<HealthStatus> {
    try {
      const healthy = await this.performHealthCheck();
      return {
        healthy,
        lastCheck: new Date(),
        metrics: {
          uptime: Date.now() - this.metrics.startTime,
          requestCount: this.metrics.requestCount,
          errorCount: this.metrics.errorCount,
          avgResponseTime: this.metrics.requestCount > 0
            ? this.metrics.totalResponseTime / this.metrics.requestCount
            : 0
        }
      };
    } catch (error) {
      return {
        healthy: false,
        message: error.message,
        lastCheck: new Date()
      };
    }
  }

  /**
   * 子类实现的健康检查逻辑
   */
  protected async performHealthCheck(): Promise<boolean> {
    // 默认实现：检查是否已初始化
    return this.initialized;
  }

  /**
   * 清理资源
   */
  async cleanup(): Promise<void> {
    await this.onCleanup();
    this.removeAllListeners();
    this.initialized = false;
    this.emit('cleanup');
  }

  /**
   * 子类实现的清理逻辑
   */
  protected async onCleanup(): Promise<void> {
    // 子类可以重写此方法
  }

  /**
   * 错误处理
   */
  protected handleError(error: any): PluginError {
    if (error instanceof PluginError) {
      return error;
    }

    // Axios错误
    if (error.response) {
      const status = error.response.status;
      let code = 'UNKNOWN_ERROR';
      let message = error.message;

      switch (status) {
        case 404:
          code = 'CONTENT_NOT_FOUND';
          message = 'Content not found';
          break;
        case 401:
        case 403:
          code = 'UNAUTHORIZED';
          message = 'Unauthorized access or private account';
          break;
        case 429:
          code = 'RATE_LIMIT_EXCEEDED';
          message = 'Rate limit exceeded';
          break;
        case 500:
        case 502:
        case 503:
          code = 'UPSTREAM_SERVICE_ERROR';
          message = 'Upstream service error';
          break;
      }

      return new PluginError(code, message, status, error.response.data);
    }

    // 网络错误
    if (error.request) {
      return new PluginError(
        'NETWORK_ERROR',
        'Network error occurred',
        503,
        { originalError: error.message }
      );
    }

    // 其他错误
    return new PluginError(
      'PLUGIN_ERROR',
      error.message || 'Unknown plugin error',
      500
    );
  }

  /**
   * 辅助方法：延迟执行
   */
  protected async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 辅助方法：重试逻辑
   */
  protected async retry<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    delayMs: number = 1000
  ): Promise<T> {
    let lastError: any;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        if (i < maxRetries - 1) {
          await this.delay(delayMs * Math.pow(2, i)); // 指数退避
        }
      }
    }

    throw lastError;
  }

  /**
   * 获取插件元数据
   */
  getMetadata(): PluginMetadata {
    return {
      name: this.name,
      platform: this.platform,
      version: this.version,
      description: this.getDescription(),
      author: this.getAuthor(),
      capabilities: this.getCapabilities(),
      rateLimit: this.getRateLimit()
    };
  }

  /**
   * 子类实现：获取描述
   */
  protected getDescription(): string {
    return `${this.platform} plugin`;
  }

  /**
   * 子类实现：获取作者
   */
  protected getAuthor(): string {
    return 'Social Media Viewer API';
  }

  /**
   * 子类实现：获取能力
   */
  protected getCapabilities() {
    return {
      userProfile: true,
      stories: true,
      posts: true,
      download: true,
      search: true
    };
  }

  /**
   * 子类实现：获取速率限制
   */
  protected getRateLimit() {
    return {
      default: 10,
      burst: 20
    };
  }

  // 抽象方法 - 子类必须实现
  abstract getUserProfile(username: string): Promise<UserProfile>;
  abstract getStories(username: string): Promise<Story[]>;
  abstract getPosts(username: string, options?: PaginationOptions): Promise<Post[]>;
  abstract downloadMedia(mediaId: string, options?: DownloadOptions): Promise<Buffer | string>;
  abstract search(query: string, type: 'user' | 'hashtag' | 'place'): Promise<SearchResult[]>;
}
