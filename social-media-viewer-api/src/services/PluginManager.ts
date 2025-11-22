/**
 * 插件管理器 - 负责加载和管理所有社交媒体插件
 */

import { SocialMediaPlugin, PlatformType } from '../plugins/types';
import { InstagramPlugin } from '../plugins/instagram/InstagramPlugin';
import { logger } from '../utils/logger';

export class PluginManager {
  private static instance: PluginManager;
  private plugins: Map<PlatformType, SocialMediaPlugin> = new Map();
  private initialized: boolean = false;

  private constructor() {}

  /**
   * 获取单例实例
   */
  static getInstance(): PluginManager {
    if (!PluginManager.instance) {
      PluginManager.instance = new PluginManager();
    }
    return PluginManager.instance;
  }

  /**
   * 初始化所有插件
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    logger.info('Initializing plugin manager...');

    try {
      // 注册Instagram插件
      await this.registerPlugin(new InstagramPlugin());

      // TODO: 注册其他平台插件
      // await this.registerPlugin(new TikTokPlugin());
      // await this.registerPlugin(new YouTubePlugin());
      // await this.registerPlugin(new TwitterPlugin());

      this.initialized = true;
      logger.info(`Plugin manager initialized with ${this.plugins.size} plugins`);
    } catch (error) {
      logger.error('Failed to initialize plugin manager:', error);
      throw error;
    }
  }

  /**
   * 注册插件
   */
  private async registerPlugin(plugin: SocialMediaPlugin): Promise<void> {
    try {
      logger.info(`Registering plugin: ${plugin.name}`);

      // 配置插件
      plugin.configure({
        cache: {
          enabled: process.env.CACHE_ENABLED === 'true',
          ttl: parseInt(process.env.CACHE_TTL || '3600')
        }
      });

      // 初始化插件
      await plugin.initialize();

      // 健康检查
      const health = await plugin.healthCheck();
      if (!health.healthy) {
        logger.warn(`Plugin ${plugin.name} health check failed: ${health.message}`);
      }

      // 添加到插件列表
      this.plugins.set(plugin.platform, plugin);

      logger.info(`✓ Plugin registered: ${plugin.name} (${plugin.platform})`);
    } catch (error) {
      logger.error(`Failed to register plugin ${plugin.name}:`, error);
      throw error;
    }
  }

  /**
   * 获取插件
   */
  getPlugin(platform: PlatformType): SocialMediaPlugin {
    const plugin = this.plugins.get(platform);

    if (!plugin) {
      throw new Error(`Plugin for platform "${platform}" not found`);
    }

    return plugin;
  }

  /**
   * 检查插件是否可用
   */
  hasPlugin(platform: PlatformType): boolean {
    return this.plugins.has(platform);
  }

  /**
   * 获取所有插件
   */
  getAllPlugins(): SocialMediaPlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * 获取插件列表
   */
  getPluginList(): Array<{ platform: PlatformType; name: string; version: string }> {
    return Array.from(this.plugins.values()).map(plugin => ({
      platform: plugin.platform,
      name: plugin.name,
      version: plugin.version
    }));
  }

  /**
   * 健康检查所有插件
   */
  async healthCheckAll(): Promise<Record<string, any>> {
    const results: Record<string, any> = {};

    for (const [platform, plugin] of this.plugins.entries()) {
      try {
        results[platform] = await plugin.healthCheck();
      } catch (error) {
        results[platform] = {
          healthy: false,
          message: error.message,
          lastCheck: new Date()
        };
      }
    }

    return results;
  }

  /**
   * 清理所有插件
   */
  async cleanup(): Promise<void> {
    logger.info('Cleaning up plugins...');

    for (const [platform, plugin] of this.plugins.entries()) {
      try {
        await plugin.cleanup();
        logger.info(`✓ Plugin cleaned up: ${platform}`);
      } catch (error) {
        logger.error(`Failed to cleanup plugin ${platform}:`, error);
      }
    }

    this.plugins.clear();
    this.initialized = false;

    logger.info('All plugins cleaned up');
  }
}
