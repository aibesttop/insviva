# 🚀 快速开始指南

## 5分钟快速部署

### 方法1：本地开发（推荐用于开发）

```bash
# 1. 克隆项目
cd social-media-viewer-api

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env

# 4. 启动开发服务器
npm run dev

# 5. 访问应用
# API: http://localhost:3000
# 文档: http://localhost:3000/api-docs
# Demo: 打开 frontend/index.html
```

### 方法2：Docker部署（推荐用于生产）

```bash
# 1. 确保Docker和Docker Compose已安装
docker --version
docker-compose --version

# 2. 启动所有服务
docker-compose up -d

# 3. 查看日志
docker-compose logs -f api

# 4. 访问应用
# API: http://localhost:3000
# 文档: http://localhost:3000/api-docs
```

## 测试API

### 使用curl

```bash
# 健康检查
curl http://localhost:3000/health

# 获取插件列表
curl http://localhost:3000/api/v1/plugins

# 获取Instagram用户资料
curl http://localhost:3000/api/v1/instagram/user/instagram

# 获取Stories
curl http://localhost:3000/api/v1/instagram/user/instagram/stories

# 获取帖子
curl http://localhost:3000/api/v1/instagram/user/instagram/posts?limit=12
```

### 使用前端Demo

1. 打开 `frontend/index.html` 在浏览器中
2. 选择平台（Instagram）
3. 选择类型（用户资料/Stories/帖子）
4. 输入用户名
5. 点击搜索

## API端点总览

### Instagram

```
GET  /api/v1/instagram/user/:username              # 用户资料
GET  /api/v1/instagram/user/:username/stories      # Stories
GET  /api/v1/instagram/user/:username/posts        # 帖子
GET  /api/v1/instagram/media/:mediaId              # 下载媒体
GET  /api/v1/instagram/search/user?q=keyword       # 搜索用户
GET  /api/v1/instagram/search/hashtag?q=keyword    # 搜索话题
```

### 系统

```
GET  /health                                        # 健康检查
GET  /api/v1/plugins                               # 插件列表
GET  /api/v1/health                                # 插件健康状态
GET  /api-docs                                     # API文档
```

## 响应格式

### 成功响应

```json
{
  "success": true,
  "data": {
    // 实际数据
  },
  "cached": false,
  "timestamp": "2025-01-22T10:00:00.000Z"
}
```

### 错误响应

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "错误信息",
    "details": {}
  },
  "timestamp": "2025-01-22T10:00:00.000Z"
}
```

## 常见问题

### Q: 无法连接到API？

**A: 检查以下几点：**
1. 服务是否已启动：`docker-compose ps` 或检查 `npm run dev` 进程
2. 端口3000是否被占用
3. 防火墙设置

### Q: Instagram API返回错误？

**A: 可能的原因：**
1. 用户名不存在或拼写错误
2. 账户是私密账户
3. Instagram服务暂时不可用
4. 速率限制被触发

### Q: 如何清除缓存？

**A: 两种方法：**
1. 重启服务：`docker-compose restart api`
2. API调用：在开发环境中可以添加缓存清除端点

### Q: 如何查看日志？

**A: 根据部署方式：**
```bash
# Docker
docker-compose logs -f api

# 本地开发
# 日志会直接输出到控制台
# 也会保存到 logs/ 目录
```

## 下一步

1. ✅ 阅读完整文档：[README.md](../README.md)
2. ✅ 了解架构设计：[ARCHITECTURE.md](ARCHITECTURE.md)
3. ✅ 开发新插件：查看 [README.md#开发新插件](../README.md#开发新插件)
4. ✅ 部署到生产：配置环境变量和数据库

## 示例代码

### JavaScript/Node.js

```javascript
const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000/api/v1';

async function getUserProfile(username) {
  try {
    const response = await axios.get(
      `${API_BASE_URL}/instagram/user/${username}`
    );
    return response.data.data;
  } catch (error) {
    console.error('Error:', error.response?.data?.error);
  }
}

// 使用
getUserProfile('instagram').then(profile => {
  console.log(profile);
});
```

### Python

```python
import requests

API_BASE_URL = 'http://localhost:3000/api/v1'

def get_user_profile(username):
    try:
        response = requests.get(
            f'{API_BASE_URL}/instagram/user/{username}'
        )
        response.raise_for_status()
        return response.json()['data']
    except requests.exceptions.RequestException as e:
        print(f'Error: {e}')

# 使用
profile = get_user_profile('instagram')
print(profile)
```

### cURL

```bash
#!/bin/bash

API_BASE_URL="http://localhost:3000/api/v1"
USERNAME="instagram"

# 获取用户资料
curl -s "${API_BASE_URL}/instagram/user/${USERNAME}" | jq .

# 获取Stories
curl -s "${API_BASE_URL}/instagram/user/${USERNAME}/stories" | jq .

# 获取帖子
curl -s "${API_BASE_URL}/instagram/user/${USERNAME}/posts?limit=12" | jq .
```

## 性能建议

1. **启用缓存** - 设置 `CACHE_ENABLED=true`
2. **调整缓存时间** - 根据需求调整 `CACHE_TTL`
3. **使用Redis** - 生产环境使用Redis替代内存缓存
4. **速率限制** - 合理设置 `RATE_LIMIT_MAX`
5. **并发控制** - 使用连接池和请求队列

## 安全建议

1. **使用HTTPS** - 生产环境必须使用HTTPS
2. **API密钥** - 实现API密钥认证（可选）
3. **速率限制** - 防止滥用
4. **输入验证** - 所有输入都要验证
5. **错误信息** - 不要暴露敏感信息

---

需要帮助？查看 [README.md](../README.md) 或提交 Issue。
