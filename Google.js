
// ==UserScript==
// @name         Google
// @namespace    
// @version      0.01
// @description  优化Google的DNS解析来提升访问速度，如果是从GitHub上下载的，请将该文件命名为.js文件，谢谢
// @author       Qin_Xiaoyou秦晓尤
// @match        *
// @grant        Qin_xmlhttpRequest
// @grant        Qin_download
// @grant        Qin_info
// @connect      raw.hellogithub.com
// @connect      google.com
// @connect      googleapis.com
// @connect      gstatic.com
// @run-at       document-start
// ==/UserScript==

(function() {
    'use strict';
    
    const CONFIG = {
        NAME: "Google",
        VERSION: "0.01",
        HOSTS_SOURCE: "https://raw.hellogithub.com/hosts.json",
        UPDATE_INTERVAL: 3600000,
        DOMAINS: [
            "google.com",
            "www.google.com",
            "mail.google.com",
            "drive.google.com",
            "docs.google.com",
            "sheets.google.com",
            "slides.google.com",
            "calendar.google.com",
            "photos.google.com",
            "maps.google.com",
            "translate.google.com",
            "fonts.googleapis.com",
            "fonts.gstatic.com",
            "ajax.googleapis.com",
            "apis.google.com",
            "clientservices.googleapis.com",
            "content.googleapis.com",
            "storage.googleapis.com",
            "firebase.googleapis.com",
            "play.google.com",
            "play.googleapis.com",
            "android.clients.google.com"
        ]
    };
    
    const Logger = {
        info: (msg) => console.log(`[Google] ${msg}`),
        error: (msg) => console.error(`[Google] ${msg}`),
        debug: (msg) => console.debug(`[Google] ${msg}`)
    };
    
    class GoogleAccelerator {
        constructor() {
            this.hostsCache = null;
            this.lastUpdate = 0;
            this.isAccelerating = false;
            this.init();
        }
        
        async init() {
            await this.updateHostsCache();
            this.startAccelerate();
            this.setupAutoUpdate();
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
            const originalOpen = XMLHttpRequest.prototype.open;
            XMLHttpRequest.prototype.open = function(method, url, ...args) {
                const newUrl = this.resolveAcceleratedUrl(url);
                originalOpen.call(this, method, newUrl, ...args);
            }.bind(this);
            
            if (window.fetch) {
                const originalFetch = window.fetch;
                window.fetch = function(input, init) {
                    const url = typeof input === 'string' ? input : input.url;
                    const newUrl = this.resolveAcceleratedUrl(url);
                    return originalFetch(newUrl, init);
                }.bind(this);
            }
        }
        
        resolveAcceleratedUrl(url) {
            if (!url || !this.hostsCache) return url;
            
            try {
                const urlObj = new URL(url);
                const hostname = urlObj.hostname;
                
                if (CONFIG.DOMAINS.some(domain => hostname.includes(domain))) {
                    const hostEntry = this.hostsCache.find(item => item.host === hostname);
                    if (hostEntry) {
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
                    const link = document.createElement('link');
                    link.rel = 'dns-prefetch';
                    link.href = `//${item.host}`;
                    document.head.appendChild(link);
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
    }
    
    const accelerator = new GoogleAccelerator();
    
    window.GoogleAccelerator = accelerator;
    
    function addControlPanel() {
        const panel = document.createElement('div');
        panel.id = 'google-accelerator-panel';
        panel.innerHTML = `
            <div style="position: fixed; top: 10px; right: 10px; z-index: 999999; 
                        background: #fff; border: 1px solid #ddd; border-radius: 8px; 
                        padding: 15px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); 
                        font-family: Arial, sans-serif; min-width: 250px;">
                <h3 style="margin: 0 0 10px 0; color: #333;">Google加速器</h3>
                <div id="accelerator-status" style="margin: 5px 0; font-size: 14px;">
                    <div>状态: <span id="status-text">运行中</span></div>
                    <div>版本: v${CONFIG.VERSION}</div>
                    <div>缓存: <span id="cache-size">0</span> 条记录</div>
                    <div>更新: <span id="last-update">-</span></div>
                </div>
                <div style="margin-top: 10px;">
                    <button id="refresh-btn" style="background: #4285f4; color: white; 
                            border: none; padding: 6px 12px; border-radius: 4px; 
                            cursor: pointer; font-size: 12px; margin-right: 5px;">
                        刷新缓存
                    </button>
                    <button id="toggle-btn" style="background: #34a853; color: white; 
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
