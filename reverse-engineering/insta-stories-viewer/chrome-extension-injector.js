/**
 * Chrome 扩展内容脚本
 * 自动注入网络拦截器到目标页面
 *
 * 使用方法:
 * 1. 创建一个Chrome扩展
 * 2. 将此文件作为content script注入到目标网站
 */

(function() {
    'use strict';

    // 检查是否在目标网站
    const targetDomains = [
        'insta-stories-viewer.com',
        // 可以添加其他需要监控的域名
    ];

    const currentDomain = window.location.hostname;
    const shouldInject = targetDomains.some(domain =>
        currentDomain.includes(domain)
    );

    if (!shouldInject) {
        return;
    }

    console.log('[自动注入] 检测到目标网站，正在注入网络拦截器...');

    // 创建脚本元素并注入网络拦截器代码
    const script = document.createElement('script');
    script.textContent = `
        ${networkInterceptorCode}
    `;

    // 在页面加载前注入
    (document.head || document.documentElement).appendChild(script);

    // 创建UI面板
    createControlPanel();

    /**
     * 创建控制面板UI
     */
    function createControlPanel() {
        const panel = document.createElement('div');
        panel.id = 'api-interceptor-panel';
        panel.innerHTML = `
            <style>
                #api-interceptor-panel {
                    position: fixed;
                    bottom: 20px;
                    right: 20px;
                    width: 300px;
                    background: #1e1e1e;
                    color: #fff;
                    border-radius: 8px;
                    padding: 15px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                    font-family: monospace;
                    font-size: 12px;
                    z-index: 999999;
                    transition: transform 0.3s;
                }
                #api-interceptor-panel.minimized {
                    transform: translateX(280px);
                }
                #api-interceptor-panel h3 {
                    margin: 0 0 10px 0;
                    font-size: 14px;
                    color: #4CAF50;
                }
                #api-interceptor-panel button {
                    background: #4CAF50;
                    color: white;
                    border: none;
                    padding: 8px 12px;
                    margin: 5px 5px 5px 0;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                }
                #api-interceptor-panel button:hover {
                    background: #45a049;
                }
                #api-interceptor-panel .stats {
                    margin: 10px 0;
                    padding: 10px;
                    background: #2d2d2d;
                    border-radius: 4px;
                }
                #api-interceptor-panel .toggle-btn {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    background: #666;
                    width: 20px;
                    height: 20px;
                    padding: 0;
                    font-size: 16px;
                }
            </style>
            <button class="toggle-btn" onclick="this.parentElement.classList.toggle('minimized')">-</button>
            <h3>🔍 API 拦截器</h3>
            <div class="stats">
                <div>请求: <span id="request-count">0</span></div>
                <div>响应: <span id="response-count">0</span></div>
                <div>API: <span id="api-count">0</span></div>
            </div>
            <div>
                <button onclick="exportCapturedData()">📥 导出数据</button>
                <button onclick="showStats()">📊 统计</button>
                <button onclick="console.log(getAPIRequests())">🔗 API列表</button>
                <button onclick="window.capturedRequests = []; window.capturedResponses = []; updateStats()">🗑️ 清空</button>
            </div>
        `;

        document.body.appendChild(panel);

        // 定期更新统计信息
        setInterval(updateStats, 1000);
    }

    /**
     * 更新统计信息
     */
    function updateStats() {
        const requestCount = window.capturedRequests?.length || 0;
        const responseCount = window.capturedResponses?.length || 0;
        const apiCount = window.getAPIRequests?.()?.length || 0;

        const requestEl = document.getElementById('request-count');
        const responseEl = document.getElementById('response-count');
        const apiEl = document.getElementById('api-count');

        if (requestEl) requestEl.textContent = requestCount;
        if (responseEl) responseEl.textContent = responseCount;
        if (apiEl) apiEl.textContent = apiCount;
    }

    // 将updateStats函数暴露到全局作用域
    window.updateStats = updateStats;

    console.log('[自动注入] 网络拦截器已激活，控制面板已创建');
})();

// 网络拦截器代码（从network-interceptor.js复制）
const networkInterceptorCode = function() {
    // 这里应该包含network-interceptor.js的完整代码
    // 为了避免重复，这里使用注释标记
    // 实际使用时，需要将network-interceptor.js的代码粘贴到这里
    console.log('网络拦截器代码应该在这里');
}.toString();
