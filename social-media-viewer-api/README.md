# 🎬 Social Media Viewer API

一个通用的社交媒体内容查看器API系统，支持Instagram、TikTok、YouTube等多平台内容获取。采用插件化架构设计，易于扩展。

## ✨ 特性

- 🔌 **插件化架构** - 轻松添加新的社交媒体平台
- 🚀 **高性能** - Redis缓存 + 智能请求优化
- 🔒 **安全** - API密钥认证 + 速率限制
- 📊 **可扩展** - 微服务架构，支持水平扩展
- 💰 **成本优化** - 多级缓存策略降低API调用成本
- 📚 **完整文档** - Swagger API文档
- 🐳 **Docker支持** - 一键部署

## 🎯 支持的平台

### 已实现
- ✅ Instagram (用户资料、Stories、Posts)

### 计划支持
- 🔜 TikTok
- 🔜 YouTube
- 🔜 Twitter/X
- 🔜 Facebook

## 📦 快速开始

### 前置要求

- Node.js 18+
- npm 9+
- Docker & Docker Compose (可选)

### 安装

```bash
# 克隆仓库
git clone <repository-url>
cd social-media-viewer-api

# 安装依赖
npm install

# 复制环境变量
cp .env.example .env

# 编辑.env文件，配置必要的环境变量
```

### 开发模式

```bash
# 启动开发服务器
npm run dev

# 服务将运行在 http://localhost:3000
```

### 生产构建

```bash
# 构建
npm run build

# 启动
npm start
```

### Docker部署

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

## 📖 API文档

启动服务后，访问 `http://localhost:3000/api-docs` 查看完整的Swagger API文档。

### 快速示例

#### 获取Instagram用户资料

```bash
curl http://localhost:3000/api/v1/instagram/user/instagram
```

响应：
```json
{
  "success": true,
  "data": {
    "id": "25025320",
    "username": "instagram",
    "fullName": "Instagram",
    "bio": "Discover what's new on Instagram",
    "profilePicUrl": "https://...",
    "isVerified": true,
    "isPrivate": false,
    "followerCount": 600000000,
    "followingCount": 0,
    "postCount": 7500
  },
  "cached": false,
  "timestamp": "2025-01-22T10:00:00.000Z"
}
```

#### 获取Instagram Stories

```bash
curl http://localhost:3000/api/v1/instagram/user/instagram/stories
```

#### 获取Instagram帖子

```bash
curl "http://localhost:3000/api/v1/instagram/user/instagram/posts?limit=12"
```

#### 搜索用户

```bash
curl "http://localhost:3000/api/v1/instagram/search/user?q=instagram"
```

## 🏗️ 架构设计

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
   └────────┘ └────────┘ └────────┘ └────────┘
```

详细架构说明请查看 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## 📁 项目结构

```
social-media-viewer-api/
├── src/
│   ├── api/                    # API路由和控制器
│   │   ├── routes/            # 路由定义
│   │   ├── controllers/       # 控制器
│   │   └── swagger.ts         # Swagger配置
│   ├── plugins/               # 插件系统
│   │   ├── types.ts          # 插件类型定义
│   │   ├── BasePlugin.ts     # 基础插件类
│   │   └── instagram/        # Instagram插件
│   ├── services/              # 服务层
│   │   ├── PluginManager.ts  # 插件管理器
│   │   └── CacheService.ts   # 缓存服务
│   ├── middleware/            # 中间件
│   │   ├── errorHandler.ts   # 错误处理
│   │   ├── rateLimiter.ts    # 速率限制
│   │   ├── cache.ts          # 缓存中间件
│   │   └── validation.ts     # 验证中间件
│   ├── utils/                 # 工具函数
│   │   └── logger.ts         # 日志工具
│   └── index.ts               # 入口文件
├── frontend/                   # 前端示例
│   └── index.html             # Demo页面
├── docs/                       # 文档
│   └── ARCHITECTURE.md        # 架构文档
├── docker/                     # Docker配置
├── Dockerfile                  # Docker构建文件
├── docker-compose.yml          # Docker Compose配置
├── package.json                # 项目配置
├── tsconfig.json              # TypeScript配置
└── README.md                   # 本文件
```

## 🔧 环境变量

```env
# 服务器配置
NODE_ENV=development
PORT=3000

# 缓存配置
CACHE_ENABLED=true
CACHE_TTL=3600

# 速率限制
RATE_LIMIT_MAX=100

# 日志级别
LOG_LEVEL=info
```

完整配置请参考 [.env.example](.env.example)

## 🧪 测试

```bash
# 运行测试
npm test

# 测试覆盖率
npm run test:coverage

# 监视模式
npm run test:watch
```

## 🚀 开发新插件

### 1. 创建插件类

```typescript
import { BasePlugin } from '../BasePlugin';
import { UserProfile, Story, Post } from '../types';

export class TikTokPlugin extends BasePlugin {
  constructor() {
    super('TikTok Plugin', 'tiktok', '1.0.0');
  }

  async getUserProfile(username: string): Promise<UserProfile> {
    // 实现获取用户资料的逻辑
  }

  async getStories(username: string): Promise<Story[]> {
    // 实现获取Stories的逻辑
  }

  // 实现其他必需方法...
}
```

### 2. 注册插件

在 `src/services/PluginManager.ts` 中注册：

```typescript
await this.registerPlugin(new TikTokPlugin());
```

### 3. 添加路由

创建 `src/api/routes/tiktok.ts` 并在 `src/api/routes/index.ts` 中注册路由。

## 📊 性能优化

- **多级缓存**：内存 → Redis → 数据库
- **智能预加载**：热门用户数据预缓存
- **请求合并**：相同请求去重
- **连接池**：数据库连接池优化
- **CDN加速**：静态资源和媒体文件

## 🔒 安全措施

- API密钥认证
- 速率限制
- HTTPS强制
- CORS配置
- SQL注入防护
- XSS防护
- 请求验证

## 📈 监控和日志

- Winston日志系统
- 请求日志
- 错误日志
- 性能指标
- 健康检查端点

## 💼 商业使用

这个API系统可以用于：

1. **内容创作工具** - 帮助创作者管理社交媒体内容
2. **分析平台** - 社交媒体数据分析
3. **营销工具** - 品牌监控和竞品分析
4. **研究项目** - 社交媒体研究
5. **SaaS平台** - 作为服务提供给其他开发者

### 定价建议

| Tier | 请求/月 | 价格/月 |
|------|---------|---------|
| Free | 10,000 | $0 |
| Starter | 100,000 | $29 |
| Pro | 500,000 | $99 |
| Business | 2,000,000 | $299 |
| Enterprise | 定制 | 定制 |

## 🤝 贡献

欢迎贡献！请查看 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE)

## ⚠️ 免责声明

本项目仅供学习和研究使用。使用本API时请遵守各平台的服务条款和使用政策。

## 🔗 相关资源

- [Instagram Graph API](https://developers.facebook.com/docs/instagram-api)
- [TikTok API](https://developers.tiktok.com/)
- [YouTube Data API](https://developers.google.com/youtube/v3)
- [Twitter API](https://developer.twitter.com/en/docs)

## 📞 支持

- 📧 Email: support@example.com
- 💬 Discord: [Join our server](#)
- 📖 Documentation: [docs.example.com](#)
- 🐛 Issues: [GitHub Issues](#)

---

Made with ❤️ by Social Media Viewer Team
