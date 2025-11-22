# Social Media Viewer API - 架构设计

## 项目概述

一个通用的社交媒体内容查看器API系统，支持多平台内容获取，采用插件化架构设计。

## 核心特性

- 🔌 **插件化架构** - 轻松添加新的社交媒体平台
- 🚀 **高性能** - Redis缓存 + 数据库优化
- 🔒 **安全** - API密钥认证 + 速率限制
- 📊 **可扩展** - 微服务架构，支持水平扩展
- 💰 **成本优化** - 智能缓存策略降低API调用成本

## 支持的平台

### 已实现
- ✅ Instagram Stories
- ✅ Instagram Posts
- ✅ Instagram Profiles

### 计划支持
- 🔜 TikTok Videos
- 🔜 YouTube Videos
- 🔜 Twitter/X Posts
- 🔜 Facebook Stories

## 系统架构

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────┐
│         API Gateway                 │
│  - 认证 (API Key)                   │
│  - 速率限制                          │
│  - 请求验证                          │
└──────┬──────────────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│      Plugin Manager                 │
│  - 路由分发                          │
│  - 插件加载                          │
└──────┬──────────────────────────────┘
       │
       ├─────────┬─────────┬──────────┐
       ▼         ▼         ▼          ▼
   ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
   │Instagram│ │TikTok │ │YouTube│ │Twitter │
   │ Plugin │ │Plugin │ │Plugin │ │ Plugin │
   └────┬───┘ └───┬────┘ └───┬────┘ └───┬────┘
        │         │          │          │
        └─────────┴──────────┴──────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │   Cache Layer         │
        │   (Redis)             │
        └──────────────────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │   Database            │
        │   (PostgreSQL/MongoDB)│
        └──────────────────────┘
```

## 技术栈

### 后端
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: PostgreSQL (关系数据) + MongoDB (缓存/日志)
- **Cache**: Redis
- **Queue**: Bull (后台任务)
- **API Doc**: Swagger/OpenAPI

### 前端示例
- **Framework**: React + Vite
- **UI**: Tailwind CSS
- **State**: Zustand
- **HTTP**: Axios

### DevOps
- **Container**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **Monitoring**: Prometheus + Grafana
- **Logging**: Winston + ELK Stack

## 核心模块

### 1. Plugin System (插件系统)

```typescript
interface SocialMediaPlugin {
  name: string;
  platform: 'instagram' | 'tiktok' | 'youtube' | 'twitter';

  // 核心方法
  getUserProfile(username: string): Promise<UserProfile>;
  getStories(username: string): Promise<Story[]>;
  getPosts(username: string, options?: PaginationOptions): Promise<Post[]>;
  downloadMedia(mediaId: string): Promise<MediaFile>;

  // 搜索
  search(query: string, type: 'user' | 'hashtag'): Promise<SearchResult[]>;

  // 配置
  configure(config: PluginConfig): void;

  // 健康检查
  healthCheck(): Promise<boolean>;
}
```

### 2. Cache Strategy (缓存策略)

```typescript
interface CacheStrategy {
  // 用户资料缓存: 1小时
  userProfile: {
    ttl: 3600,
    key: (username: string) => `user:${platform}:${username}`
  };

  // Stories缓存: 5分钟 (实时性要求高)
  stories: {
    ttl: 300,
    key: (username: string) => `stories:${platform}:${username}`
  };

  // 媒体URL缓存: 24小时
  mediaUrl: {
    ttl: 86400,
    key: (mediaId: string) => `media:${platform}:${mediaId}`
  };
}
```

### 3. Rate Limiting (速率限制)

```typescript
interface RateLimitConfig {
  // 免费tier
  free: {
    requestsPerMinute: 10,
    requestsPerDay: 1000
  };

  // 付费tier
  pro: {
    requestsPerMinute: 100,
    requestsPerDay: 50000
  };

  // 企业tier
  enterprise: {
    requestsPerMinute: 1000,
    requestsPerDay: 1000000
  };
}
```

## 数据模型

### User (用户)

```typescript
interface User {
  id: string;
  email: string;
  apiKey: string;
  tier: 'free' | 'pro' | 'enterprise';
  usage: {
    requestsToday: number;
    requestsThisMonth: number;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### Request Log (请求日志)

```typescript
interface RequestLog {
  id: string;
  userId: string;
  platform: string;
  endpoint: string;
  statusCode: number;
  responseTime: number;
  cached: boolean;
  timestamp: Date;
}
```

### Cached Content (缓存内容)

```typescript
interface CachedContent {
  key: string;
  platform: string;
  type: 'profile' | 'stories' | 'posts' | 'media';
  data: any;
  expiresAt: Date;
  createdAt: Date;
}
```

## API端点设计

### 通用格式

```
BASE_URL: https://api.socialmediaviewer.com/v1
```

### 认证

所有请求需要在Header中包含API Key:

```
X-API-Key: your_api_key_here
```

### 端点列表

#### 1. Instagram

```
GET  /instagram/user/:username              # 获取用户资料
GET  /instagram/user/:username/stories      # 获取用户Stories
GET  /instagram/user/:username/posts        # 获取用户帖子
GET  /instagram/user/:username/highlights   # 获取精华Stories
GET  /instagram/media/:mediaId              # 获取媒体详情
GET  /instagram/search/user?q=keyword       # 搜索用户
GET  /instagram/search/hashtag?q=keyword    # 搜索话题
```

#### 2. TikTok

```
GET  /tiktok/user/:username                 # 获取用户资料
GET  /tiktok/user/:username/videos          # 获取用户视频
GET  /tiktok/video/:videoId                 # 获取视频详情
GET  /tiktok/search/user?q=keyword          # 搜索用户
```

#### 3. YouTube

```
GET  /youtube/channel/:channelId            # 获取频道信息
GET  /youtube/channel/:channelId/videos     # 获取频道视频
GET  /youtube/video/:videoId                # 获取视频详情
```

#### 4. 通用端点

```
GET  /stats                                 # API统计
GET  /health                                # 健康检查
POST /webhook                               # Webhook配置
```

## 响应格式

### 成功响应

```json
{
  "success": true,
  "data": {
    // 实际数据
  },
  "cached": true,
  "timestamp": "2025-01-22T10:00:00Z"
}
```

### 错误响应

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "您已超过速率限制",
    "details": {
      "limit": 10,
      "remaining": 0,
      "resetAt": "2025-01-22T10:01:00Z"
    }
  },
  "timestamp": "2025-01-22T10:00:00Z"
}
```

## 错误代码

```typescript
enum ErrorCode {
  // 认证错误 (401)
  INVALID_API_KEY = 'INVALID_API_KEY',
  API_KEY_EXPIRED = 'API_KEY_EXPIRED',

  // 授权错误 (403)
  TIER_LIMIT_EXCEEDED = 'TIER_LIMIT_EXCEEDED',

  // 速率限制 (429)
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',

  // 客户端错误 (400)
  INVALID_USERNAME = 'INVALID_USERNAME',
  INVALID_PLATFORM = 'INVALID_PLATFORM',

  // 服务器错误 (500)
  PLUGIN_ERROR = 'PLUGIN_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  CACHE_ERROR = 'CACHE_ERROR',

  // 外部服务错误 (502)
  UPSTREAM_SERVICE_ERROR = 'UPSTREAM_SERVICE_ERROR',
  CONTENT_NOT_FOUND = 'CONTENT_NOT_FOUND',
  PRIVATE_ACCOUNT = 'PRIVATE_ACCOUNT'
}
```

## 部署架构

### 开发环境

```yaml
docker-compose.yml:
  - api-server (Node.js)
  - postgres
  - redis
  - mongodb
```

### 生产环境

```
┌─────────────────┐
│   Load Balancer │
│   (Nginx/ALB)   │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼───┐ ┌──▼────┐
│API 1  │ │API 2  │ ... (水平扩展)
└───┬───┘ └──┬────┘
    │        │
    └────┬───┘
         │
    ┌────▼──────────────┐
    │ Redis Cluster     │
    └───────────────────┘
    ┌───────────────────┐
    │ PostgreSQL Master │
    │   + Replicas      │
    └───────────────────┘
```

## 性能优化

### 1. 缓存优化
- 多级缓存：内存 → Redis → 数据库
- 智能预加载：热门用户数据预缓存
- CDN加速：静态资源和媒体文件

### 2. 数据库优化
- 索引优化：username, platform, timestamp
- 分区策略：按时间分区日志表
- 读写分离：主从复制

### 3. 并发处理
- 请求队列：Bull Queue处理异步任务
- 连接池：数据库连接池优化
- Worker进程：Cluster模式多进程

## 安全措施

### 1. API安全
- API Key轮换
- IP白名单
- HTTPS强制
- CORS配置

### 2. 数据安全
- 敏感数据加密
- SQL注入防护
- XSS防护
- CSRF Token

### 3. 访问控制
- 基于角色的访问控制(RBAC)
- 速率限制
- 请求签名验证

## 监控和日志

### 监控指标

```typescript
interface Metrics {
  // API性能
  responseTime: number;
  requestsPerSecond: number;
  errorRate: number;

  // 缓存性能
  cacheHitRate: number;
  cacheSize: number;

  // 资源使用
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;

  // 业务指标
  activeUsers: number;
  totalRequests: number;
  platformBreakdown: Record<string, number>;
}
```

### 告警规则

- 错误率 > 5%
- 响应时间 > 1秒
- 缓存命中率 < 70%
- CPU使用率 > 80%
- 内存使用率 > 85%

## 成本优化策略

### 1. 智能缓存
- 热门内容长缓存
- 冷门内容短缓存或不缓存
- 过期内容自动清理

### 2. 请求合并
- 批量请求支持
- 相同请求去重
- 请求队列优化

### 3. 资源调度
- 按需扩容/缩容
- 低峰期资源释放
- Spot实例使用

## 商业模式

### 定价层级

| Tier | 请求/月 | 价格/月 | 特性 |
|------|---------|---------|------|
| Free | 10,000 | $0 | 基础功能 |
| Starter | 100,000 | $29 | + 优先支持 |
| Pro | 500,000 | $99 | + Webhook |
| Business | 2,000,000 | $299 | + 专属支持 |
| Enterprise | 定制 | 定制 | + SLA保证 |

### 收入来源

1. API订阅费用
2. 超额使用费
3. 企业定制服务
4. 数据分析报告
5. White Label方案

## 开发路线图

### Phase 1 (MVP - 1-2个月)
- ✅ 核心API框架
- ✅ Instagram插件
- ✅ 基础缓存
- ✅ API文档
- ✅ 前端Demo

### Phase 2 (扩展 - 2-3个月)
- 🔜 TikTok插件
- 🔜 YouTube插件
- 🔜 用户管理系统
- 🔜 计费系统
- 🔜 监控和告警

### Phase 3 (优化 - 3-4个月)
- 🔜 高级缓存策略
- 🔜 自动扩容
- 🔜 数据分析功能
- 🔜 Webhook系统
- 🔜 移动SDK

### Phase 4 (商业化 - 持续)
- 🔜 营销网站
- 🔜 支付集成
- 🔜 客户支持系统
- 🔜 合作伙伴计划

## 参考资源

- Instagram Graph API: https://developers.facebook.com/docs/instagram-api
- TikTok API: https://developers.tiktok.com/
- YouTube Data API: https://developers.google.com/youtube/v3
- Twitter API: https://developer.twitter.com/en/docs
