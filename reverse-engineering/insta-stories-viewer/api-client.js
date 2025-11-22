/**
 * Instagram Stories Viewer API 客户端
 * 基于逆向工程结果的API请求模拟器
 */

const https = require('https');
const http = require('http');
const { URL } = require('url');

class InstagramStoriesAPIClient {
    constructor(config = {}) {
        this.baseURL = config.baseURL || '';
        this.headers = config.headers || {};
        this.timeout = config.timeout || 30000;
        this.debug = config.debug || false;
    }

    /**
     * 发送HTTP请求
     */
    async request(options) {
        return new Promise((resolve, reject) => {
            const url = new URL(options.url);
            const isHTTPS = url.protocol === 'https:';
            const client = isHTTPS ? https : http;

            const requestOptions = {
                hostname: url.hostname,
                port: url.port || (isHTTPS ? 443 : 80),
                path: url.pathname + url.search,
                method: options.method || 'GET',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    'Accept': 'application/json, text/plain, */*',
                    'Accept-Language': 'en-US,en;q=0.9',
                    ...this.headers,
                    ...options.headers
                },
                timeout: this.timeout
            };

            if (this.debug) {
                console.log('请求:', requestOptions);
            }

            const req = client.request(requestOptions, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    const response = {
                        status: res.statusCode,
                        statusText: res.statusMessage,
                        headers: res.headers,
                        data: data
                    };

                    // 尝试解析JSON
                    try {
                        response.data = JSON.parse(data);
                    } catch (e) {
                        // 保持原始文本
                    }

                    if (this.debug) {
                        console.log('响应:', response);
                    }

                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(response);
                    } else {
                        reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
                    }
                });
            });

            req.on('error', (error) => {
                reject(error);
            });

            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Request timeout'));
            });

            // 发送请求体
            if (options.data) {
                const body = typeof options.data === 'string'
                    ? options.data
                    : JSON.stringify(options.data);
                req.write(body);
            }

            req.end();
        });
    }

    /**
     * GET 请求
     */
    async get(url, config = {}) {
        return this.request({
            url,
            method: 'GET',
            ...config
        });
    }

    /**
     * POST 请求
     */
    async post(url, data, config = {}) {
        return this.request({
            url,
            method: 'POST',
            data,
            headers: {
                'Content-Type': 'application/json',
                ...config.headers
            },
            ...config
        });
    }

    // ==================== Instagram Stories API方法 ====================
    // 以下方法需要根据实际逆向结果填充

    /**
     * 获取用户信息
     * @param {string} username - Instagram用户名
     */
    async getUserInfo(username) {
        // TODO: 填入实际的API端点
        const endpoint = `${this.baseURL}/api/user/${username}`;

        try {
            const response = await this.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('获取用户信息失败:', error.message);
            throw error;
        }
    }

    /**
     * 获取用户故事
     * @param {string} username - Instagram用户名
     */
    async getUserStories(username) {
        // TODO: 填入实际的API端点
        const endpoint = `${this.baseURL}/api/stories/${username}`;

        try {
            const response = await this.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('获取用户故事失败:', error.message);
            throw error;
        }
    }

    /**
     * 搜索用户
     * @param {string} query - 搜索关键词
     */
    async searchUsers(query) {
        // TODO: 填入实际的API端点
        const endpoint = `${this.baseURL}/api/search?q=${encodeURIComponent(query)}`;

        try {
            const response = await this.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('搜索用户失败:', error.message);
            throw error;
        }
    }

    /**
     * 下载媒体
     * @param {string} mediaId - 媒体ID
     */
    async downloadMedia(mediaId) {
        // TODO: 填入实际的API端点
        const endpoint = `${this.baseURL}/api/media/${mediaId}`;

        try {
            const response = await this.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('下载媒体失败:', error.message);
            throw error;
        }
    }

    /**
     * 从分析结果加载API端点
     * @param {string} analysisFile - API分析结果文件路径
     */
    loadFromAnalysis(analysisFile) {
        const fs = require('fs');
        const analysis = JSON.parse(fs.readFileSync(analysisFile, 'utf8'));

        console.log('从分析结果加载API端点...');
        console.log('找到', analysis.endpoints.length, '个端点');

        // 打印端点摘要
        analysis.endpoints.forEach((endpoint, index) => {
            console.log(`${index + 1}. ${endpoint.method} ${endpoint.url}`);
        });

        return analysis;
    }
}

/**
 * API测试工具
 */
class APITester {
    constructor(client) {
        this.client = client;
        this.results = [];
    }

    /**
     * 测试单个端点
     */
    async testEndpoint(endpoint) {
        console.log(`\n测试: ${endpoint.method} ${endpoint.url}`);

        const startTime = Date.now();
        let result = {
            endpoint: `${endpoint.method} ${endpoint.url}`,
            success: false,
            duration: 0,
            error: null
        };

        try {
            const response = await this.client.request({
                url: endpoint.url,
                method: endpoint.method,
                headers: endpoint.headers,
                data: endpoint.requestBody
            });

            result.success = true;
            result.status = response.status;
            result.duration = Date.now() - startTime;

            console.log(`✓ 成功 (${result.duration}ms) - 状态: ${response.status}`);
        } catch (error) {
            result.error = error.message;
            result.duration = Date.now() - startTime;

            console.log(`✗ 失败 (${result.duration}ms) - ${error.message}`);
        }

        this.results.push(result);
        return result;
    }

    /**
     * 从分析结果测试所有端点
     */
    async testFromAnalysis(analysisFile) {
        const fs = require('fs');
        const analysis = JSON.parse(fs.readFileSync(analysisFile, 'utf8'));

        console.log(`开始测试 ${analysis.endpoints.length} 个端点...`);

        for (const endpoint of analysis.endpoints) {
            await this.testEndpoint(endpoint);
            // 添加延迟避免请求过快
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        this.printSummary();
    }

    /**
     * 打印测试摘要
     */
    printSummary() {
        const total = this.results.length;
        const successful = this.results.filter(r => r.success).length;
        const failed = total - successful;
        const avgDuration = this.results.reduce((sum, r) => sum + r.duration, 0) / total;

        console.log('\n' + '='.repeat(50));
        console.log('测试摘要');
        console.log('='.repeat(50));
        console.log(`总计: ${total}`);
        console.log(`成功: ${successful}`);
        console.log(`失败: ${failed}`);
        console.log(`平均响应时间: ${avgDuration.toFixed(2)}ms`);
        console.log('='.repeat(50));
    }

    /**
     * 导出测试结果
     */
    exportResults(filename) {
        const fs = require('fs');
        const report = {
            timestamp: new Date().toISOString(),
            summary: {
                total: this.results.length,
                successful: this.results.filter(r => r.success).length,
                failed: this.results.filter(r => !r.success).length
            },
            results: this.results
        };

        fs.writeFileSync(filename, JSON.stringify(report, null, 2));
        console.log(`测试结果已保存到: ${filename}`);
    }
}

// ==================== 命令行界面 ====================

function printUsage() {
    console.log(`
Instagram Stories Viewer API 客户端

使用方法:
  node api-client.js <command> [options]

命令:
  test <analysis-file>     测试分析结果中的所有API端点
  info <analysis-file>     显示API端点信息
  user <username>          获取用户信息（需要配置baseURL）
  stories <username>       获取用户故事（需要配置baseURL）
  search <query>           搜索用户（需要配置baseURL）

示例:
  node api-client.js test api-analysis.json
  node api-client.js info api-analysis.json
  node api-client.js user instagram
  node api-client.js stories instagram

环境变量:
  API_BASE_URL    API基础URL
  API_KEY         API密钥（如果需要）
  DEBUG           启用调试模式（设置为1）
`);
}

async function main() {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        printUsage();
        return;
    }

    const command = args[0];
    const config = {
        baseURL: process.env.API_BASE_URL || '',
        headers: {},
        debug: process.env.DEBUG === '1'
    };

    if (process.env.API_KEY) {
        config.headers['X-API-Key'] = process.env.API_KEY;
    }

    const client = new InstagramStoriesAPIClient(config);

    try {
        switch (command) {
            case 'test':
                if (args.length < 2) {
                    console.error('错误: 需要提供分析文件路径');
                    return;
                }
                const tester = new APITester(client);
                await tester.testFromAnalysis(args[1]);
                tester.exportResults('api-test-results.json');
                break;

            case 'info':
                if (args.length < 2) {
                    console.error('错误: 需要提供分析文件路径');
                    return;
                }
                client.loadFromAnalysis(args[1]);
                break;

            case 'user':
                if (args.length < 2) {
                    console.error('错误: 需要提供用户名');
                    return;
                }
                const userInfo = await client.getUserInfo(args[1]);
                console.log(JSON.stringify(userInfo, null, 2));
                break;

            case 'stories':
                if (args.length < 2) {
                    console.error('错误: 需要提供用户名');
                    return;
                }
                const stories = await client.getUserStories(args[1]);
                console.log(JSON.stringify(stories, null, 2));
                break;

            case 'search':
                if (args.length < 2) {
                    console.error('错误: 需要提供搜索关键词');
                    return;
                }
                const searchResults = await client.searchUsers(args[1]);
                console.log(JSON.stringify(searchResults, null, 2));
                break;

            default:
                console.error('错误: 未知命令:', command);
                printUsage();
        }
    } catch (error) {
        console.error('执行失败:', error.message);
        if (config.debug) {
            console.error(error);
        }
    }
}

if (require.main === module) {
    main();
}

module.exports = {
    InstagramStoriesAPIClient,
    APITester
};
