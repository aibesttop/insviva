# Instagram Stories Viewer 逆向工程指南

这个项目旨在逆向工程 https://insta-stories-viewer.com 网站的核心API功能。

## 目录结构

```
reverse-engineering/insta-stories-viewer/
├── README.md                    # 本文档
├── network-interceptor.js       # 浏览器端网络请求拦截器
├── api-analyzer.js             # API分析工具（Node.js）
├── api-client.js               # API请求模拟器
└── captured-data/              # 捕获的数据存储目录
```

## 快速开始

### 步骤1：捕获网络请求

1. 打开浏览器（推荐Chrome或Firefox）
2. 访问 https://insta-stories-viewer.com
3. 打开开发者工具（F12）
4. 切换到 Console（控制台）标签
5. 复制并粘贴 `network-interceptor.js` 的全部内容到控制台
6. 按回车键运行脚本

你会看到：
```
[网络拦截器] 开始监控...
[网络拦截器] 初始化完成！
```

### 步骤2：使用网站功能

在网站上执行你想要逆向的操作：

- 搜索Instagram用户
- 查看故事
- 下载内容
- 查看个人资料
- 等等...

每个网络请求都会被记录并显示在控制台中：
```
[Fetch] GET https://example.com/api/stories
[XHR] POST https://example.com/api/user
```

### 步骤3：导出捕获的数据

在控制台中运行：

```javascript
exportCapturedData()
```

这会下载一个JSON文件，包含所有捕获的请求和响应。

### 步骤4：分析API

使用Node.js分析捕获的数据：

```bash
cd reverse-engineering/insta-stories-viewer
node api-analyzer.js insta-stories-api-capture-1234567890.json
```

分析工具会生成：
- `*-analysis.json` - 详细的API分析报告
- `*-curl-examples.txt` - curl命令示例

## 浏览器控制台命令

脚本运行后，你可以使用以下命令：

### exportCapturedData()
导出所有捕获的请求和响应数据。

```javascript
exportCapturedData()
```

### getAPIRequests(filter)
获取API相关的请求。

```javascript
// 获取所有API请求
getAPIRequests()

// 获取包含特定关键词的请求
getAPIRequests('instagram')
getAPIRequests('story')
```

### showStats()
显示捕获数据的统计信息。

```javascript
showStats()
```

输出示例：
```
┌─────────────────┬────────┐
│ 总请求数         │ 45     │
│ 总响应数         │ 42     │
│ API请求          │ 15     │
│ 请求方法统计      │ {...}  │
│ 域名统计         │ {...}  │
└─────────────────┴────────┘
```

### findRequests(keyword)
搜索包含特定关键词的请求。

```javascript
// 查找包含"user"的所有请求
findRequests('user')

// 查找包含"token"的所有请求
findRequests('token')
```

### capturedResponses
直接访问所有响应数据。

```javascript
// 查看所有响应
console.log(capturedResponses)

// 查看第一个响应
console.log(capturedResponses[0])
```

## API分析工具功能

`api-analyzer.js` 提供以下分析功能：

### 1. 端点提取
识别所有唯一的API端点，包括：
- HTTP方法
- 完整URL
- 查询参数
- 请求头
- 响应示例

### 2. Instagram API识别
自动识别Instagram相关的API调用：
- instagram.com
- graph.facebook.com
- 包含"story"或"ig"的端点

### 3. 认证分析
检测使用的认证方式：
- Bearer Token
- API Key
- Cookie
- 自定义认证头

### 4. 参数分析
统计所有查询参数及其使用频率和示例值。

### 5. 凭证提取
尝试提取可能的API密钥、令牌等凭证。

### 6. curl命令生成
为每个API请求生成可重现的curl命令。

## 手动网络分析（替代方法）

如果无法使用拦截脚本，可以手动使用浏览器开发者工具：

### Chrome DevTools

1. 打开开发者工具（F12）
2. 切换到 **Network**（网络）标签
3. 确保记录已开启（红色圆点）
4. 使用网站功能
5. 在Network标签中查看所有请求

**重要过滤器：**
- `method:POST` - 只显示POST请求
- `domain:api` - 只显示包含"api"的域名
- `larger-than:1000` - 只显示大于1KB的响应

### 保存HAR文件

1. 在Network标签中右键点击
2. 选择 "Save all as HAR with content"
3. 保存为 `.har` 文件

HAR文件包含所有网络活动，可以稍后分析。

## 识别核心API的技巧

### 1. 寻找模式

观察请求URL的模式：
```
https://example.com/api/v1/user/{username}
https://example.com/api/v1/stories/{user_id}
https://example.com/api/v1/media/{media_id}/download
```

### 2. 检查请求载荷

查看POST请求的请求体：
```javascript
{
  "username": "example_user",
  "count": 50,
  "max_id": "123456789"
}
```

### 3. 分析响应结构

理解响应数据的结构：
```javascript
{
  "data": {
    "user": {...},
    "stories": [...],
    "has_more": true
  },
  "status": "success"
}
```

### 4. 识别认证机制

检查请求头：
```
Authorization: Bearer eyJhbGc...
X-API-Key: abc123xyz...
Cookie: sessionid=...; csrftoken=...
```

### 5. 查看JavaScript源码

在 Sources 标签中：
- 搜索 "api"、"fetch"、"axios"、"xhr"
- 查找API端点定义
- 识别请求构建逻辑

### 6. 反混淆JavaScript

如果代码被混淆：
1. 使用 Chrome DevTools 的 Pretty Print（{}按钮）
2. 在线工具：https://beautifier.io
3. 搜索关键字符串如URL片段

## 常见API端点模式

Instagram相关网站通常使用以下端点：

### 用户信息
```
GET /api/user/{username}
GET /api/user/info?username={username}
POST /api/user/lookup
```

### 故事获取
```
GET /api/stories/{user_id}
GET /api/user/{username}/stories
GET /api/highlights/{user_id}
```

### 媒体下载
```
GET /api/media/{media_id}
GET /api/download?url={media_url}
POST /api/media/download
```

### 搜索
```
GET /api/search?q={query}
POST /api/search
```

## 安全和法律注意事项

### ⚠️ 重要提醒

1. **仅用于学习目的** - 此工具仅供教育和研究使用
2. **遵守服务条款** - 不要违反目标网站的服务条款
3. **尊重API限制** - 不要发送过多请求导致服务器过载
4. **保护隐私** - 不要分享他人的私人信息
5. **合法使用** - 确保你的使用符合当地法律

### Instagram官方API

考虑使用Instagram的官方API：
- **Instagram Basic Display API** - 用于基本的个人资料和媒体访问
- **Instagram Graph API** - 用于商业账户

官方文档：https://developers.facebook.com/docs/instagram

## 故障排除

### 脚本不工作

1. 确保在正确的页面运行脚本
2. 检查浏览器控制台是否有错误
3. 尝试刷新页面后重新运行

### 没有捕获到请求

1. 确保脚本在页面加载前运行
2. 或者运行脚本后再执行操作
3. 检查是否有内容安全策略（CSP）阻止

### 导出失败

1. 检查浏览器的下载权限
2. 尝试手动复制数据：
```javascript
console.log(JSON.stringify(capturedResponses, null, 2))
```

## 进阶技巧

### 1. 使用代理工具

更强大的抓包工具：
- **mitmproxy** - 命令行HTTPS代理
- **Charles Proxy** - GUI代理工具
- **Burp Suite** - 安全测试工具

### 2. 移动应用分析

如果有移动应用：
- **Fiddler** - 拦截移动设备流量
- **Wireshark** - 网络数据包分析
- **Android Studio Profiler** - Android应用分析

### 3. 自动化测试

编写脚本自动化API调用：
```javascript
// 使用api-client.js
const client = new InstagramStoriesClient();
await client.getUserStories('username');
```

### 4. API文档生成

使用工具如 Swagger/OpenAPI 生成API文档：
```yaml
openapi: 3.0.0
info:
  title: Instagram Stories Viewer API
  version: 1.0.0
paths:
  /api/stories/{username}:
    get:
      summary: Get user stories
      parameters:
        - name: username
          in: path
          required: true
```

## 下一步

1. 分析捕获的数据
2. 识别关键API端点
3. 理解认证机制
4. 测试API调用
5. 创建API客户端库

## 资源

- [Chrome DevTools 文档](https://developers.google.com/web/tools/chrome-devtools)
- [HTTP/HTTPS协议](https://developer.mozilla.org/en-US/docs/Web/HTTP)
- [Instagram API文档](https://developers.facebook.com/docs/instagram)
- [REST API设计最佳实践](https://restfulapi.net/)

## 贡献

欢迎提交问题和改进建议！

## 许可

仅供教育和研究目的使用。
