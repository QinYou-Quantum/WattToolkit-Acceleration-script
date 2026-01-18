// ==UserScript==
// @name         Limbus Company
// @namespace    
// @version      0.02
// @description  使用时切记请不要开启其他加速器!!!否则后果自负！优化了Limbus Company相关的网络连接来提升访问速度，如果是从GitHub上下载的，请将该文件命名为.js文件，谢谢
// @author       Qin_Xiaoyou秦晓尤
// @match        *
// @grant        Qin_xmlhttpRequest
// @grant        Qin_download
// @grant        Qin_info
// @connect      steamcommunity.com
// @connect      steampowered.com
// @connect      steamgames.com
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';
    
    const CONFIG = {
        NAME: "Limbus Company",
        VERSION: "0.02",
        HOSTS_SOURCE: "https://raw.hellogithub.com/hosts.json",
        UPDATE_INTERVAL: 3600000,
        DOMAINS: [
            "steamcommunity.com",
            "steampowered.com",
            "steamgames.com",
            "limbuscompany.com",
            "projectmoon.kr",
            "api.steampowered.com",
            "store.steampowered.com",
            "help.steampowered.com",
            "avatars.cloudflare.steamstatic.com",
            "cdn.cloudflare.steamstatic.com",
            "steamusercontent.com",
            "steamuserimages-a.akamaihd.net"
        ]
    };
    
    const Logger = {
        info: (msg) => console.log(`[Limbus] ${msg}`),
        error: (msg) => console.error(`[Limbus] ${msg}`),
        debug: (msg) => console.debug(`[Limbus] ${msg}`)
    };
    
    class LimbusAccelerator {
        constructor() {
            this.hostsCache = null;
            this.lastUpdate = 0;
            this.isAccelerating = false;
            this.originalXHROpen = null;
            this.originalFetch = null;
            this.init();
        }
        
        async init() {
            await this.updateHostsCache();
            this.backupOriginalMethods();
            this.startAccelerate();
            this.setupAutoUpdate();
        }
        
        backupOriginalMethods() {
            this.originalXHROpen = XMLHttpRequest.prototype.open;
            if (window.fetch) {
                this.originalFetch = window.fetch;
            }
        }
        
        async fetchHostsData() {
            try {
                const response = await new Promise((resolve, reject) => {
                    GM_xmlhttpRequest({
                        method: "GET",
                        url: CONFIG.HOSTS_SOURCE,
                        onload: (resp) => resolve(resp),
                        onerror: (error) => reject(error)
                    });
                });
                
                if (response.status === 200) {
                    const data = JSON.parse(response.responseText);
                    return data;
                } else {
                    throw new Error(`HTTP ${response.status}`);
                }
            } catch (error) {
                return null;
            }
        }
        
        async updateHostsCache() {
            const now = Date.now();
            if (now - this.lastUpdate < CONFIG.UPDATE_INTERVAL && this.hostsCache) {
                return this.hostsCache;
            }
            
            const hostsData = await this.fetchHostsData();
            if (hostsData) {
                this.hostsCache = hostsData;
                this.lastUpdate = now;
            }
            return this.hostsCache;
        }
        
        startAccelerate() {
            if (this.isAccelerating) return;
            
            this.isAccelerating = true;
            
            this.interceptRequests();
            this.optimizeDNS();
        }
        
        interceptRequests() {
            XMLHttpRequest.prototype.open = function(method, url, async, username, password) {
                try {
                    const resolvedUrl = this.resolveAcceleratedUrl(url);
                    return this.originalXHROpen.call(this, method, resolvedUrl, async, username, password);
                } catch (e) {
                    return this.originalXHROpen.call(this, method, url, async, username, password);
                }
            }.bind(this);
            
            if (window.fetch) {
                window.fetch = function(input, init) {
                    try {
                        let url, options;
                        
                        if (typeof input === 'string') {
                            url = input;
                            options = init;
                        } else if (input instanceof Request) {
                            url = input.url;
                            options = init || {};
                        } else {
                            url = input.url || '';
                            options = init || {};
                        }
                        
                        const resolvedUrl = this.resolveAcceleratedUrl(url);
                        
                        if (input instanceof Request) {
                            const newRequest = new Request(resolvedUrl, {
                                ...input,
                                ...options
                            });
                            return this.originalFetch.call(window, newRequest);
                        } else {
                            return this.originalFetch.call(window, resolvedUrl, options);
                        }
                    } catch (e) {
                        return this.originalFetch.call(window, input, init);
                    }
                }.bind(this);
            }
            
            const originalImageSrc = Object.getOwnPropertyDescriptor(Image.prototype, 'src');
            if (originalImageSrc) {
                Object.defineProperty(Image.prototype, 'src', {
                    set: function(value) {
                        try {
                            const resolvedUrl = this.resolveAcceleratedUrl(value);
                            originalImageSrc.set.call(this, resolvedUrl);
                        } catch (e) {
                            originalImageSrc.set.call(this, value);
                        }
                    }.bind(this),
                    get: originalImageSrc.get
                });
            }
            
            const originalScriptSrc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
            if (originalScriptSrc) {
                Object.defineProperty(HTMLScriptElement.prototype, 'src', {
                    set: function(value) {
                        try {
                            const resolvedUrl = this.resolveAcceleratedUrl(value);
                            originalScriptSrc.set.call(this, resolvedUrl);
                        } catch (e) {
                            originalScriptSrc.set.call(this, value);
                        }
                    }.bind(this),
                    get: originalScriptSrc.get
                });
            }
            
            const originalLinkHref = Object.getOwnPropertyDescriptor(HTMLLinkElement.prototype, 'href');
            if (originalLinkHref) {
                Object.defineProperty(HTMLLinkElement.prototype, 'href', {
                    set: function(value) {
                        try {
                            const resolvedUrl = this.resolveAcceleratedUrl(value);
                            originalLinkHref.set.call(this, resolvedUrl);
                        } catch (e) {
                            originalLinkHref.set.call(this, value);
                        }
                    }.bind(this),
                    get: originalLinkHref.get
                });
            }
        }
        
        resolveAcceleratedUrl(url) {
            if (!url || !this.hostsCache) return url;
            
            try {
                if (url.startsWith('//')) {
                    url = window.location.protocol + url;
                } else if (url.startsWith('/')) {
                    url = window.location.origin + url;
                } else if (!url.includes('://')) {
                    const baseUrl = new URL(window.location.href);
                    url = new URL(url, baseUrl).href;
                }
                
                const urlObj = new URL(url);
                const hostname = urlObj.hostname;
                
                if (CONFIG.DOMAINS.some(domain => hostname.includes(domain))) {
                    const hostEntry = this.hostsCache.find(item => item.host === hostname);
                    if (hostEntry && hostEntry.ip) {
                        urlObj.hostname = hostEntry.ip;
                    }
                }
                
                return urlObj.toString();
            } catch (e) {
                return url;
            }
        }
        
        optimizeDNS() {
            if (!this.hostsCache) return;
            
            this.hostsCache.forEach(item => {
                if (CONFIG.DOMAINS.some(domain => item.host.includes(domain))) {
                    const dnsLink = document.createElement('link');
                    dnsLink.rel = 'dns-prefetch';
                    dnsLink.href = `//${item.host}`;
                    document.head.appendChild(dnsLink);
                    
                    const preconnectLink = document.createElement('link');
                    preconnectLink.rel = 'preconnect';
                    preconnectLink.href = `https://${item.host}`;
                    document.head.appendChild(preconnectLink);
                }
            });
        }
        
        setupAutoUpdate() {
            setInterval(async () => {
                await this.updateHostsCache();
            }, CONFIG.UPDATE_INTERVAL);
        }
        
        getStatus() {
            return {
                isRunning: this.isAccelerating,
                lastUpdate: new Date(this.lastUpdate).toLocaleString(),
                cacheSize: this.hostsCache ? this.hostsCache.length : 0,
                version: CONFIG.VERSION
            };
        }
        
        restoreOriginalMethods() {
            if (this.originalXHROpen) {
                XMLHttpRequest.prototype.open = this.originalXHROpen;
            }
            if (this.originalFetch) {
                window.fetch = this.originalFetch;
            }
        }
    }
    
    const accelerator = new LimbusAccelerator();
    
    window.LimbusAccelerator = accelerator;
    
    function addControlPanel() {
        if (document.getElementById('limbus-accelerator-panel')) {
            return;
        }
        
        const panel = document.createElement('div');
        panel.id = 'limbus-accelerator-panel';
        panel.innerHTML = `
            <div style="position: fixed; top: 10px; right: 10px; z-index: 999999; 
                        background: #fff; border: 1px solid #ddd; border-radius: 8px; 
                        padding: 15px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); 
                        font-family: Arial, sans-serif; min-width: 250px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">Limbus</h3>
                <div id="accelerator-status" style="margin: 5px 0; font-size: 14px;">
                    <div>状态: <span id="status-text">运行中</span></div>
                    <div>版本: v${CONFIG.VERSION}</div>
                    <div>缓存: <span id="cache-size">0</span> 条记录</div>
                    <div>更新: <span id="last-update">-</span></div>
                </div>
                <div style="margin-top: 10px;">
                    <button id="refresh-btn" style="background: #1b2838; color: white; 
                            border: none; padding: 6px 12px; border-radius: 4px; 
                            cursor: pointer; font-size: 12px; margin-right: 5px;">
                        刷新缓存
                    </button>
                    <button id="toggle-btn" style="background: #00adee; color: white; 
                            border: none; padding: 6px 12px; border-radius: 4px; 
                            cursor: pointer; font-size: 12px;">
                        暂停加速
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(panel);
        
        document.getElementById('refresh-btn').addEventListener('click', async () => {
            const statusText = document.getElementById('status-text');
            statusText.textContent = '刷新中...';
            await accelerator.updateHostsCache();
            updateStatus();
            statusText.textContent = '运行中';
        });
        
        document.getElementById('toggle-btn').addEventListener('click', () => {
            accelerator.isAccelerating = !accelerator.isAccelerating;
            const btn = document.getElementById('toggle-btn');
            btn.textContent = accelerator.isAccelerating ? '暂停加速' : '启动加速';
            const statusText = document.getElementById('status-text');
            statusText.textContent = accelerator.isAccelerating ? '运行中' : '已暂停';
        });
        
        function updateStatus() {
            const status = accelerator.getStatus();
            document.getElementById('cache-size').textContent = status.cacheSize;
            document.getElementById('last-update').textContent = status.lastUpdate;
        }
        
        setInterval(updateStatus, 5000);
        updateStatus();
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addControlPanel);
    } else {
        addControlPanel();
    }
    
})();
