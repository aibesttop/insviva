# 快速开始指南

## 5分钟快速逆向Instagram Stories Viewer

### 步骤1：准备工具（1分钟）

打开终端，确保已安装Node.js：

```bash
node --version  # 应该显示 v12.0.0 或更高版本
```

### 步骤2：捕获网络请求（2分钟）

1. **打开浏览器**
   - 推荐使用Chrome或Firefox
   - 访问：https://insta-stories-viewer.com

2. **打开开发者工具**
   - 按 `F12` 或右键点击 → 检查

3. **注入拦截器**
   - 切换到 `Console` 标签
   - 打开文件：`network-interceptor.js`
   - 复制全部内容
   - 粘贴到控制台
   - 按回车

   你会看到：
   ```
   [网络拦截器] 开始监控...
   [网络拦截器] 初始化完成！
   ```

4. **使用网站**
   - 搜索Instagram用户
   - 查看故事
   - 每个请求都会在控制台显示

5. **导出数据**
   ```javascript
   exportCapturedData()
   ```
   会自动下载JSON文件

### 步骤3：分析API（2分钟）

```bash
# 进入项目目录
cd reverse-engineering/insta-stories-viewer

# 分析捕获的数据
node api-analyzer.js insta-stories-api-capture-*.json
```

输出：
- `*-analysis.json` - 详细分析报告
- `*-curl-examples.txt` - curl命令示例

### 查看结果

```bash
# 查看分析报告
cat *-analysis.json | jq .

# 查看curl示例
cat *-curl-examples.txt
```

## 关键API端点识别清单

使用捕获的数据，查找以下内容：

### ✓ API基础URL
```javascript
// 在控制台运行
getAPIRequests().map(r => new URL(r.url).origin)
```

### ✓ 认证方式
```javascript
// 查看请求头
capturedResponses[0].headers
```

常见模式：
- `Authorization: Bearer xxx`
- `X-API-Key: xxx`
- `Cookie: sessionid=xxx`

### ✓ 核心端点

搜索关键词：
```javascript
findRequests('user')      // 用户信息
findRequests('story')     // 故事
findRequests('search')    // 搜索
findRequests('download')  // 下载
```

### ✓ 请求参数
```javascript
// 显示所有查询参数
showStats()
```

### ✓ 响应格式
```javascript
// 查看第一个API响应
console.log(JSON.stringify(getAPIRequests()[0].response, null, 2))
```

## 常见问题快速解决

### Q: 脚本运行后没有捕获到请求？

**A: 两个解决方案：**

1. 先运行脚本，再刷新页面
2. 或者先使用网站，再运行 `capturedResponses` 查看

### Q: 导出失败？

**A: 手动复制数据：**
```javascript
copy(JSON.stringify({
    requests: capturedRequests,
    responses: capturedResponses
}, null, 2))
```
然后粘贴到文本文件中

### Q: 如何测试捕获到的API？

**A: 使用curl命令：**

从 `*-curl-examples.txt` 复制命令，直接在终端运行：
```bash
curl -X GET 'https://example.com/api/user/instagram' \
  -H 'User-Agent: Mozilla/5.0' \
  -H 'Accept: application/json'
```

### Q: 如何找到API密钥？

**A: 搜索常见模式：**
```javascript
// 在控制台运行
findRequests('token')
findRequests('key')
findRequests('auth')

// 或查看所有请求头
capturedResponses.forEach(r => {
    console.log(r.url, r.headers)
})
```

## 下一步行动

### 1. 创建API客户端

编辑 `api-client.js`，填入你发现的端点：

```javascript
// 示例：填入实际的API端点
async getUserInfo(username) {
    const endpoint = `https://api.example.com/v1/user/${username}`;
    const response = await this.get(endpoint);
    return response.data;
}
```

### 2. 测试API

```bash
# 设置基础URL
export API_BASE_URL="https://api.example.com"

# 测试端点
node api-client.js user instagram
node api-client.js stories instagram
```

### 3. 自动化

创建脚本自动获取数据：

```javascript
const { InstagramStoriesAPIClient } = require('./api-client');

const client = new InstagramStoriesAPIClient({
    baseURL: 'https://api.example.com',
    headers: {
        'Authorization': 'Bearer YOUR_TOKEN'
    }
});

async function getStories(username) {
    try {
        const stories = await client.getUserStories(username);
        console.log(stories);
    } catch (error) {
        console.error(error);
    }
}

getStories('instagram');
```

## 逆向工程技巧

### 技巧1：跟踪JavaScript执行

在 Sources 标签中：
1. 按 `Ctrl+Shift+F` 搜索代码
2. 搜索关键词：`fetch`、`axios`、`api`、`xhr`
3. 设置断点查看变量值

### 技巧2：查看网络请求详情

在 Network 标签中：
1. 点击任意请求
2. 查看 Headers（请求头）
3. 查看 Payload（请求体）
4. 查看 Response（响应）
5. 右键 → Copy as cURL

### 技巧3：反混淆代码

如果JS代码被混淆：
1. 点击代码底部的 `{}` 按钮格式化
2. 使用 https://beautifier.io 在线格式化
3. 搜索字符串字面量找到API端点

### 技巧4：监控WebSocket

如果网站使用WebSocket：
```javascript
// 在控制台运行
const originalWebSocket = window.WebSocket;
window.WebSocket = function(...args) {
    console.log('WebSocket created:', args);
    const ws = new originalWebSocket(...args);
    ws.addEventListener('message', e => console.log('WS Message:', e.data));
    return ws;
};
```

## 成功案例模板

当你成功逆向后，记录以下信息：

```markdown
## Instagram Stories Viewer API文档

### 基础信息
- 基础URL: https://api.example.com
- 认证方式: Bearer Token
- 速率限制: 100请求/分钟

### 端点1: 获取用户信息
- URL: GET /api/v1/user/{username}
- 参数:
  - username (string, required): Instagram用户名
- 响应:
  {
    "id": "123456",
    "username": "example",
    "full_name": "Example User",
    ...
  }

### 端点2: 获取故事
- URL: GET /api/v1/stories/{user_id}
- 参数:
  - user_id (string, required): 用户ID
- 响应:
  {
    "stories": [...],
    "has_more": false
  }
```

## 法律和道德提醒

- ✓ 仅用于教育和研究
- ✓ 不要滥用API导致服务器过载
- ✓ 尊重隐私和数据保护法规
- ✓ 考虑使用Instagram官方API
- ✗ 不要用于商业目的
- ✗ 不要分享他人私密信息

## 需要帮助？

1. 查看 `README.md` 获取详细文档
2. 运行 `node api-analyzer.js` 获取帮助
3. 运行 `node api-client.js` 查看命令

祝你逆向成功！🎉
