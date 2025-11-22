/**
 * Instagram 插件实现
 */

import { BasePlugin } from '../BasePlugin';
import {
  UserProfile,
  Story,
  Post,
  SearchResult,
  PaginationOptions,
  DownloadOptions,
  PluginError,
  MediaFile
} from '../types';
import * as cheerio from 'cheerio';

export class InstagramPlugin extends BasePlugin {
  private static readonly BASE_URL = 'https://www.instagram.com';
  private static readonly GRAPHQL_URL = 'https://www.instagram.com/graphql/query';

  constructor() {
    super('Instagram Plugin', 'instagram', '1.0.0');
  }

  protected getDescription(): string {
    return 'Instagram Stories and Posts Viewer Plugin';
  }

  protected async onInitialize(): Promise<void> {
    // 可以在这里进行初始化，比如获取session等
    this.emit('info', 'Instagram plugin initialized');
  }

  /**
   * 获取用户资料
   */
  async getUserProfile(username: string): Promise<UserProfile> {
    try {
      const url = `${InstagramPlugin.BASE_URL}/${username}/?__a=1&__d=dis`;

      const response = await this.retry(async () => {
        return await this.httpClient.get(url, {
          headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
          }
        });
      });

      const userData = response.data?.graphql?.user || response.data?.user;

      if (!userData) {
        throw new PluginError(
          'USER_NOT_FOUND',
          `User ${username} not found`,
          404
        );
      }

      return this.parseUserProfile(userData);
    } catch (error) {
      if (error instanceof PluginError) throw error;

      // 备用方案：爬取HTML
      return await this.getUserProfileFromHTML(username);
    }
  }

  /**
   * 从HTML页面解析用户资料（备用方案）
   */
  private async getUserProfileFromHTML(username: string): Promise<UserProfile> {
    try {
      const response = await this.httpClient.get(`${InstagramPlugin.BASE_URL}/${username}/`);
      const $ = cheerio.load(response.data);

      // 查找包含用户数据的script标签
      const scripts = $('script[type="application/ld+json"]').toArray();

      for (const script of scripts) {
        try {
          const data = JSON.parse($(script).html() || '{}');
          if (data['@type'] === 'Person') {
            return {
              id: data.identifier || '',
              username: data.alternateName?.replace('@', '') || username,
              fullName: data.name || '',
              bio: data.description || '',
              profilePicUrl: data.image || '',
              isVerified: false,
              isPrivate: false,
              externalUrl: data.url,
              metadata: data
            };
          }
        } catch (e) {
          continue;
        }
      }

      // 尝试从meta标签获取
      const ogTitle = $('meta[property="og:title"]').attr('content') || '';
      const ogDescription = $('meta[property="og:description"]').attr('content') || '';
      const ogImage = $('meta[property="og:image"]').attr('content') || '';

      return {
        id: username,
        username,
        fullName: ogTitle.split('(')[0].trim(),
        bio: ogDescription,
        profilePicUrl: ogImage,
        isVerified: false,
        isPrivate: false
      };
    } catch (error) {
      throw new PluginError(
        'USER_NOT_FOUND',
        `Failed to fetch user profile for ${username}`,
        404
      );
    }
  }

  /**
   * 解析用户资料数据
   */
  private parseUserProfile(data: any): UserProfile {
    return {
      id: data.id || data.pk || '',
      username: data.username || '',
      fullName: data.full_name || data.fullName || '',
      bio: data.biography || data.bio || '',
      profilePicUrl: data.profile_pic_url || data.profilePicUrl || data.profile_pic_url_hd || '',
      isVerified: data.is_verified || data.isVerified || false,
      isPrivate: data.is_private || data.isPrivate || false,
      followerCount: data.edge_followed_by?.count || data.followerCount,
      followingCount: data.edge_follow?.count || data.followingCount,
      postCount: data.edge_owner_to_timeline_media?.count || data.mediaCount,
      externalUrl: data.external_url || data.externalUrl,
      metadata: {
        category: data.category_name || data.category,
        businessCategory: data.business_category_name
      }
    };
  }

  /**
   * 获取用户Stories
   */
  async getStories(username: string): Promise<Story[]> {
    try {
      // 首先获取用户ID
      const profile = await this.getUserProfile(username);

      // 获取Stories数据
      const url = `${InstagramPlugin.BASE_URL}/api/v1/feed/user/${profile.id}/story/`;

      const response = await this.retry(async () => {
        return await this.httpClient.get(url, {
          headers: {
            'X-Requested-With': 'XMLHttpRequest'
          }
        });
      });

      const items = response.data?.items || response.data?.reel?.items || [];

      return items.map((item: any) => this.parseStory(item, username));
    } catch (error) {
      if (error instanceof PluginError) throw error;

      // 如果API失败，返回空数组（可能用户没有Stories）
      this.emit('warning', `Failed to fetch stories for ${username}: ${error.message}`);
      return [];
    }
  }

  /**
   * 解析Story数据
   */
  private parseStory(data: any, username: string): Story {
    const media: MediaFile[] = [];

    if (data.image_versions2) {
      media.push({
        id: data.id,
        type: 'image',
        url: data.image_versions2.candidates[0]?.url || '',
        width: data.original_width,
        height: data.original_height
      });
    }

    if (data.video_versions) {
      media.push({
        id: data.id,
        type: 'video',
        url: data.video_versions[0]?.url || '',
        thumbnailUrl: data.image_versions2?.candidates[0]?.url,
        width: data.original_width,
        height: data.original_height,
        duration: data.video_duration
      });
    }

    return {
      id: data.id || data.pk,
      userId: data.user?.pk || '',
      username: username,
      media,
      timestamp: new Date(data.taken_at * 1000 || data.device_timestamp),
      expiresAt: data.expiring_at ? new Date(data.expiring_at * 1000) : undefined,
      viewCount: data.view_count,
      metadata: {
        caption: data.caption?.text,
        hasAudio: data.has_audio,
        storyType: data.story_type
      }
    };
  }

  /**
   * 获取用户帖子
   */
  async getPosts(username: string, options: PaginationOptions = {}): Promise<Post[]> {
    try {
      const profile = await this.getUserProfile(username);

      const limit = options.limit || 12;
      const maxId = options.maxId || '';

      const url = `${InstagramPlugin.BASE_URL}/api/v1/feed/user/${profile.id}/?count=${limit}${maxId ? `&max_id=${maxId}` : ''}`;

      const response = await this.retry(async () => {
        return await this.httpClient.get(url, {
          headers: {
            'X-Requested-With': 'XMLHttpRequest'
          }
        });
      });

      const items = response.data?.items || [];

      return items.map((item: any) => this.parsePost(item, username));
    } catch (error) {
      if (error instanceof PluginError) throw error;

      // 备用方案：从HTML解析
      return await this.getPostsFromHTML(username, options);
    }
  }

  /**
   * 从HTML解析帖子（备用方案）
   */
  private async getPostsFromHTML(username: string, options: PaginationOptions = {}): Promise<Post[]> {
    try {
      const response = await this.httpClient.get(`${InstagramPlugin.BASE_URL}/${username}/`);
      const $ = cheerio.load(response.data);

      const posts: Post[] = [];

      // 查找包含帖子数据的script标签
      $('script').each((_, element) => {
        const scriptContent = $(element).html() || '';

        if (scriptContent.includes('window._sharedData')) {
          try {
            const jsonMatch = scriptContent.match(/window\._sharedData\s*=\s*({.+?});/);
            if (jsonMatch) {
              const data = JSON.parse(jsonMatch[1]);
              const edges = data?.entry_data?.ProfilePage?.[0]?.graphql?.user?.edge_owner_to_timeline_media?.edges || [];

              edges.slice(0, options.limit || 12).forEach((edge: any) => {
                const node = edge.node;
                posts.push({
                  id: node.id,
                  userId: node.owner.id,
                  username: username,
                  caption: node.edge_media_to_caption?.edges?.[0]?.node?.text || '',
                  media: [{
                    id: node.id,
                    type: node.is_video ? 'video' : 'image',
                    url: node.display_url,
                    thumbnailUrl: node.thumbnail_src,
                    width: node.dimensions.width,
                    height: node.dimensions.height
                  }],
                  timestamp: new Date(node.taken_at_timestamp * 1000),
                  likeCount: node.edge_liked_by?.count,
                  commentCount: node.edge_media_to_comment?.count,
                  metadata: {
                    shortcode: node.shortcode,
                    isVideo: node.is_video
                  }
                });
              });
            }
          } catch (e) {
            // 继续尝试其他script标签
          }
        }
      });

      return posts;
    } catch (error) {
      throw new PluginError(
        'POSTS_FETCH_ERROR',
        `Failed to fetch posts for ${username}`,
        500
      );
    }
  }

  /**
   * 解析帖子数据
   */
  private parsePost(data: any, username: string): Post {
    const media: MediaFile[] = [];

    // 处理轮播
    if (data.carousel_media) {
      data.carousel_media.forEach((item: any) => {
        media.push({
          id: item.id,
          type: item.media_type === 2 ? 'video' : 'image',
          url: item.image_versions2?.candidates?.[0]?.url || item.video_versions?.[0]?.url || '',
          thumbnailUrl: item.image_versions2?.candidates?.[0]?.url,
          width: item.original_width,
          height: item.original_height,
          duration: item.video_duration
        });
      });
    } else {
      // 单个媒体
      media.push({
        id: data.id,
        type: data.media_type === 2 ? 'video' : 'image',
        url: data.image_versions2?.candidates?.[0]?.url || data.video_versions?.[0]?.url || '',
        thumbnailUrl: data.image_versions2?.candidates?.[0]?.url,
        width: data.original_width,
        height: data.original_height,
        duration: data.video_duration
      });
    }

    return {
      id: data.id || data.pk,
      userId: data.user?.pk || '',
      username: username,
      caption: data.caption?.text || '',
      media,
      timestamp: new Date(data.taken_at * 1000 || data.device_timestamp),
      likeCount: data.like_count,
      commentCount: data.comment_count,
      viewCount: data.view_count || data.play_count,
      location: data.location ? {
        name: data.location.name,
        lat: data.location.lat,
        lng: data.location.lng
      } : undefined,
      metadata: {
        code: data.code,
        mediaType: data.media_type
      }
    };
  }

  /**
   * 下载媒体文件
   */
  async downloadMedia(mediaId: string, options: DownloadOptions = {}): Promise<Buffer | string> {
    try {
      // 获取媒体URL
      const url = `${InstagramPlugin.BASE_URL}/p/${mediaId}/?__a=1&__d=dis`;

      const response = await this.retry(async () => {
        return await this.httpClient.get(url, {
          headers: {
            'X-Requested-With': 'XMLHttpRequest'
          }
        });
      });

      const mediaData = response.data?.items?.[0] || response.data?.graphql?.shortcode_media;

      if (!mediaData) {
        throw new PluginError('MEDIA_NOT_FOUND', 'Media not found', 404);
      }

      // 获取媒体URL
      let mediaUrl = '';
      if (mediaData.video_url) {
        mediaUrl = mediaData.video_url;
      } else if (mediaData.display_url) {
        mediaUrl = mediaData.display_url;
      } else if (mediaData.image_versions2) {
        mediaUrl = mediaData.image_versions2.candidates[0]?.url || '';
      }

      if (!mediaUrl) {
        throw new PluginError('MEDIA_URL_NOT_FOUND', 'Media URL not found', 404);
      }

      // 下载文件
      const downloadResponse = await this.httpClient.get(mediaUrl, {
        responseType: 'arraybuffer'
      });

      return Buffer.from(downloadResponse.data);
    } catch (error) {
      if (error instanceof PluginError) throw error;
      throw this.handleError(error);
    }
  }

  /**
   * 搜索
   */
  async search(query: string, type: 'user' | 'hashtag' | 'place'): Promise<SearchResult[]> {
    try {
      const url = `${InstagramPlugin.BASE_URL}/web/search/topsearch/?query=${encodeURIComponent(query)}`;

      const response = await this.retry(async () => {
        return await this.httpClient.get(url, {
          headers: {
            'X-Requested-With': 'XMLHttpRequest'
          }
        });
      });

      const results: SearchResult[] = [];

      if (type === 'user' && response.data.users) {
        response.data.users.forEach((item: any) => {
          const user = item.user;
          results.push({
            type: 'user',
            id: user.pk || user.id,
            title: user.username,
            subtitle: user.full_name,
            thumbnailUrl: user.profile_pic_url,
            metadata: {
              isVerified: user.is_verified,
              isPrivate: user.is_private,
              followerCount: user.follower_count
            }
          });
        });
      }

      if (type === 'hashtag' && response.data.hashtags) {
        response.data.hashtags.forEach((item: any) => {
          const hashtag = item.hashtag;
          results.push({
            type: 'hashtag',
            id: hashtag.id,
            title: `#${hashtag.name}`,
            subtitle: `${hashtag.media_count} posts`,
            metadata: {
              mediaCount: hashtag.media_count
            }
          });
        });
      }

      if (type === 'place' && response.data.places) {
        response.data.places.forEach((item: any) => {
          const place = item.place;
          results.push({
            type: 'place',
            id: place.location.pk,
            title: place.title,
            subtitle: place.subtitle,
            metadata: {
              location: place.location
            }
          });
        });
      }

      return results;
    } catch (error) {
      if (error instanceof PluginError) throw error;
      throw this.handleError(error);
    }
  }

  /**
   * 健康检查
   */
  protected async performHealthCheck(): Promise<boolean> {
    try {
      // 尝试访问Instagram主页
      const response = await this.httpClient.get(InstagramPlugin.BASE_URL, {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      return false;
    }
  }
}
