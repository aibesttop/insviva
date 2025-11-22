/**
 * API分析器 - 分析捕获的网络请求数据
 * 使用 Node.js 运行: node api-analyzer.js <captured-data.json>
 */

const fs = require('fs');
const path = require('path');

class APIAnalyzer {
    constructor(capturedData) {
        this.data = capturedData;
        this.responses = capturedData.responses || [];
        this.requests = capturedData.requests || [];
    }

    // 提取所有API端点
    extractEndpoints() {
        const endpoints = new Map();

        this.responses.forEach(response => {
            try {
                const url = new URL(response.url);
                const baseURL = `${url.origin}${url.pathname}`;
                const method = response.method;
                const key = `${method} ${baseURL}`;

                if (!endpoints.has(key)) {
                    endpoints.set(key, {
                        method,
                        url: baseURL,
                        fullURL: response.url,
                        queryParams: Object.fromEntries(url.searchParams),
                        headers: response.headers,
                        requestBody: response.body,
                        responseStatus: response.status,
                        responseSample: this.truncateResponse(response.response),
                        count: 1,
                        timestamps: [response.timestamp]
                    });
                } else {
                    const endpoint = endpoints.get(key);
                    endpoint.count++;
                    endpoint.timestamps.push(response.timestamp);
                }
            } catch (e) {
                // 忽略无效的URL
            }
        });

        return Array.from(endpoints.values());
    }

    // 截断响应以便于查看
    truncateResponse(response, maxLength = 500) {
        if (typeof response === 'string') {
            return response.length > maxLength
                ? response.substring(0, maxLength) + '...'
                : response;
        }
        return JSON.stringify(response, null, 2).substring(0, maxLength);
    }

    // 查找Instagram相关的API
    findInstagramAPIs() {
        return this.responses.filter(r => {
            const url = r.url.toLowerCase();
            return url.includes('instagram') ||
                   url.includes('graph.facebook') ||
                   url.includes('ig') ||
                   url.includes('story') ||
                   url.includes('stories');
        });
    }

    // 分析API认证方式
    analyzeAuthentication() {
        const authMethods = {
            bearerToken: [],
            apiKey: [],
            cookie: [],
            custom: []
        };

        this.responses.forEach(response => {
            const headers = response.headers || {};
            const headerStr = JSON.stringify(headers).toLowerCase();

            if (headerStr.includes('bearer')) {
                authMethods.bearerToken.push({
                    url: response.url,
                    headers: headers
                });
            }

            if (headerStr.includes('api-key') || headerStr.includes('apikey')) {
                authMethods.apiKey.push({
                    url: response.url,
                    headers: headers
                });
            }

            if (headerStr.includes('cookie')) {
                authMethods.cookie.push({
                    url: response.url,
                    headers: headers
                });
            }
        });

        return authMethods;
    }

    // 提取可能的API密钥或令牌
    extractCredentials() {
        const credentials = new Set();
        const patterns = [
            /[a-zA-Z0-9_-]{32,}/g,  // 长字符串（可能是令牌）
            /Bearer\s+([a-zA-Z0-9_-]+)/gi,  // Bearer令牌
            /api[-_]?key["\s:=]+([a-zA-Z0-9_-]+)/gi,  // API密钥
            /token["\s:=]+([a-zA-Z0-9_-]+)/gi  // Token
        ];

        this.responses.forEach(response => {
            const searchText = JSON.stringify(response);

            patterns.forEach(pattern => {
                const matches = searchText.match(pattern);
                if (matches) {
                    matches.forEach(match => credentials.add(match));
                }
            });
        });

        return Array.from(credentials);
    }

    // 分析请求参数
    analyzeParameters() {
        const parameterAnalysis = {};

        this.responses.forEach(response => {
            try {
                const url = new URL(response.url);
                url.searchParams.forEach((value, key) => {
                    if (!parameterAnalysis[key]) {
                        parameterAnalysis[key] = {
                            examples: new Set(),
                            count: 0
                        };
                    }
                    parameterAnalysis[key].examples.add(value);
                    parameterAnalysis[key].count++;
                });
            } catch (e) {}
        });

        // 转换Set为数组
        Object.keys(parameterAnalysis).forEach(key => {
            parameterAnalysis[key].examples = Array.from(
                parameterAnalysis[key].examples
            ).slice(0, 5);  // 只保留前5个示例
        });

        return parameterAnalysis;
    }

    // 生成API文档
    generateAPIDocumentation() {
        const endpoints = this.extractEndpoints();
        const instagramAPIs = this.findInstagramAPIs();
        const auth = this.analyzeAuthentication();
        const params = this.analyzeParameters();
        const credentials = this.extractCredentials();

        const doc = {
            summary: {
                totalRequests: this.requests.length,
                totalResponses: this.responses.length,
                uniqueEndpoints: endpoints.length,
                instagramAPIs: instagramAPIs.length,
                exportTime: new Date().toISOString()
            },
            endpoints: endpoints,
            instagramSpecific: instagramAPIs.map(api => ({
                url: api.url,
                method: api.method,
                status: api.status,
                headers: api.headers,
                response: this.truncateResponse(api.response, 1000)
            })),
            authentication: auth,
            commonParameters: params,
            potentialCredentials: credentials.slice(0, 20)  // 限制数量
        };

        return doc;
    }

    // 生成curl命令示例
    generateCurlExamples() {
        const examples = [];

        this.responses.slice(0, 10).forEach(response => {
            let curl = `curl -X ${response.method} '${response.url}'`;

            if (response.headers) {
                Object.entries(response.headers).forEach(([key, value]) => {
                    if (typeof value === 'string') {
                        curl += ` \\\n  -H '${key}: ${value}'`;
                    }
                });
            }

            if (response.body) {
                const body = typeof response.body === 'string'
                    ? response.body
                    : JSON.stringify(response.body);
                curl += ` \\\n  -d '${body.substring(0, 200)}'`;
            }

            examples.push({
                description: `${response.method} ${response.url}`,
                curl: curl
            });
        });

        return examples;
    }
}

// 主函数
function main() {
    const args = process.argv.slice(2);

    if (args.length === 0) {
        console.log('使用方法: node api-analyzer.js <captured-data.json>');
        console.log('');
        console.log('示例:');
        console.log('  node api-analyzer.js insta-stories-api-capture-1234567890.json');
        return;
    }

    const inputFile = args[0];

    if (!fs.existsSync(inputFile)) {
        console.error('错误: 文件不存在:', inputFile);
        return;
    }

    console.log('正在读取:', inputFile);
    const data = JSON.parse(fs.readFileSync(inputFile, 'utf8'));

    console.log('正在分析API...');
    const analyzer = new APIAnalyzer(data);

    const documentation = analyzer.generateAPIDocumentation();
    const curlExamples = analyzer.generateCurlExamples();

    // 保存文档
    const outputFile = inputFile.replace('.json', '-analysis.json');
    fs.writeFileSync(outputFile, JSON.stringify(documentation, null, 2));
    console.log('分析结果已保存到:', outputFile);

    // 保存curl示例
    const curlFile = inputFile.replace('.json', '-curl-examples.txt');
    const curlContent = curlExamples.map(ex =>
        `# ${ex.description}\n${ex.curl}\n\n`
    ).join('');
    fs.writeFileSync(curlFile, curlContent);
    console.log('curl示例已保存到:', curlFile);

    // 打印摘要
    console.log('\n=== 分析摘要 ===');
    console.log('总请求数:', documentation.summary.totalRequests);
    console.log('总响应数:', documentation.summary.totalResponses);
    console.log('唯一端点数:', documentation.summary.uniqueEndpoints);
    console.log('Instagram相关API:', documentation.summary.instagramAPIs);

    console.log('\n=== 认证方式 ===');
    console.log('Bearer Token:', documentation.authentication.bearerToken.length);
    console.log('API Key:', documentation.authentication.apiKey.length);
    console.log('Cookie:', documentation.authentication.cookie.length);

    console.log('\n=== 常见参数 ===');
    Object.entries(documentation.commonParameters)
        .slice(0, 10)
        .forEach(([key, info]) => {
            console.log(`  ${key}: ${info.count}次, 示例: ${info.examples[0]}`);
        });

    // 打印Instagram相关的API
    if (documentation.instagramSpecific.length > 0) {
        console.log('\n=== Instagram API端点 ===');
        documentation.instagramSpecific.slice(0, 5).forEach(api => {
            console.log(`\n${api.method} ${api.url}`);
            console.log(`状态: ${api.status}`);
        });
    }
}

if (require.main === module) {
    main();
}

module.exports = APIAnalyzer;
