/**
 * Instagram Stories Viewer - 网络请求拦截器
 * 使用方法：在浏览器开发者工具的Console中粘贴并运行此脚本
 */

(function() {
    'use strict';

    console.log('%c[网络拦截器] 开始监控...', 'color: #00ff00; font-weight: bold;');

    // 存储所有捕获的请求
    window.capturedRequests = [];
    window.capturedResponses = [];

    // 拦截 XMLHttpRequest
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function(method, url, ...args) {
        this._requestMethod = method;
        this._requestURL = url;
        this._requestHeaders = {};
        return originalXHROpen.call(this, method, url, ...args);
    };

    XMLHttpRequest.prototype.send = function(data) {
        const requestInfo = {
            type: 'XMLHttpRequest',
            method: this._requestMethod,
            url: this._requestURL,
            headers: this._requestHeaders,
            body: data,
            timestamp: new Date().toISOString()
        };

        this.addEventListener('load', function() {
            const responseInfo = {
                ...requestInfo,
                status: this.status,
                statusText: this.statusText,
                responseHeaders: this.getAllResponseHeaders(),
                response: this.responseText,
                responseType: this.responseType
            };

            window.capturedResponses.push(responseInfo);
            console.log('%c[XHR] ' + requestInfo.method + ' ' + requestInfo.url,
                       'color: #00aaff;', responseInfo);
        });

        window.capturedRequests.push(requestInfo);
        return originalXHRSend.call(this, data);
    };

    // 拦截 Fetch API
    const originalFetch = window.fetch;
    window.fetch = async function(...args) {
        const [resource, config = {}] = args;
        const url = typeof resource === 'string' ? resource : resource.url;

        const requestInfo = {
            type: 'Fetch',
            method: config.method || 'GET',
            url: url,
            headers: config.headers || {},
            body: config.body,
            timestamp: new Date().toISOString()
        };

        window.capturedRequests.push(requestInfo);
        console.log('%c[Fetch] ' + requestInfo.method + ' ' + url, 'color: #ffaa00;');

        try {
            const response = await originalFetch.apply(this, args);
            const clonedResponse = response.clone();

            // 尝试解析响应
            let responseData;
            const contentType = response.headers.get('content-type');

            try {
                if (contentType && contentType.includes('application/json')) {
                    responseData = await clonedResponse.json();
                } else {
                    responseData = await clonedResponse.text();
                }
            } catch (e) {
                responseData = '[无法解析响应]';
            }

            const responseInfo = {
                ...requestInfo,
                status: response.status,
                statusText: response.statusText,
                headers: Object.fromEntries(response.headers.entries()),
                response: responseData
            };

            window.capturedResponses.push(responseInfo);
            console.log('%c[Fetch Response] ' + response.status + ' ' + url,
                       'color: #00ff00;', responseInfo);

            return response;
        } catch (error) {
            console.error('%c[Fetch Error] ' + url, 'color: #ff0000;', error);
            throw error;
        }
    };

    // 导出捕获的数据
    window.exportCapturedData = function() {
        const data = {
            requests: window.capturedRequests,
            responses: window.capturedResponses,
            exportTime: new Date().toISOString(),
            totalRequests: window.capturedRequests.length,
            totalResponses: window.capturedResponses.length
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'insta-stories-api-capture-' + Date.now() + '.json';
        a.click();
        URL.revokeObjectURL(url);

        console.log('%c[导出] 已导出 ' + data.totalResponses + ' 个请求',
                   'color: #00ff00; font-weight: bold;');
        return data;
    };

    // 过滤API请求
    window.getAPIRequests = function(filter = '') {
        return window.capturedResponses.filter(r => {
            const url = r.url.toLowerCase();
            return url.includes('api') ||
                   url.includes('instagram') ||
                   url.includes('graph') ||
                   url.includes(filter.toLowerCase());
        });
    };

    // 显示统计信息
    window.showStats = function() {
        const stats = {
            总请求数: window.capturedRequests.length,
            总响应数: window.capturedResponses.length,
            API请求: window.getAPIRequests().length,
            请求方法统计: {},
            域名统计: {}
        };

        window.capturedResponses.forEach(r => {
            // 统计方法
            stats.请求方法统计[r.method] = (stats.请求方法统计[r.method] || 0) + 1;

            // 统计域名
            try {
                const domain = new URL(r.url).hostname;
                stats.域名统计[domain] = (stats.域名统计[domain] || 0) + 1;
            } catch (e) {}
        });

        console.table(stats);
        return stats;
    };

    // 辅助函数：查找包含特定关键词的请求
    window.findRequests = function(keyword) {
        return window.capturedResponses.filter(r => {
            const searchStr = JSON.stringify(r).toLowerCase();
            return searchStr.includes(keyword.toLowerCase());
        });
    };

    console.log('%c[网络拦截器] 初始化完成！', 'color: #00ff00; font-weight: bold;');
    console.log('%c使用以下命令:', 'color: #ffaa00;');
    console.log('  exportCapturedData() - 导出捕获的数据');
    console.log('  getAPIRequests() - 获取API请求');
    console.log('  showStats() - 显示统计信息');
    console.log('  findRequests("关键词") - 搜索包含关键词的请求');
    console.log('  capturedResponses - 查看所有响应');
})();
