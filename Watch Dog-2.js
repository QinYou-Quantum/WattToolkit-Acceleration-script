// ==UserScript==
// @name         UbSoft_WatchDogs2_Accelerator
// @namespace    
// @version      0.01
// @description  Watch Dog-2
// @author       Qin_Xiaoyou秦晓尤
// @match        *
// @enable       true
// @grant        Eb_xmlhttpRequest
// @grant        Eb_addStyle
// @grant        Eb_getValue
// @grant        Eb_setValue
// @grant        Eb_log
// ==/UserScript==

var unsafeWindow = this;
function Eb_registerMenuCommand() {
}
function Eb_unregisterMenuCommand() {
}
function Eb_openInTab() {
}
function Eb_notification() {
}
function Eb_setClipboard(val) {
    if (navigator?.clipboard) {
        navigator.clipboard.writeText(val);
    } else {
        const textArea = document.createElement("textarea");
        textArea.value = val;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
    }
}
function Eb_xmlhttpRequest(option) {
    if (String(option) !== '[object Object]') return undefined
    option.method = option.method ? option.method.toUpperCase() : 'GET'
    option.data = option.data || {}
    if (typeof option.data != 'string') {
        var formData = []
        for (var key in option.data) {
            formData.push(''.concat(key, '=', option.data[key]))
        }
        option.data = formData.join('&')
    }
    if (option.method === 'GET' && option.data != null && option.data.length > 0) {
        option.url += location.search.length === 0 ? ''.concat('?', option.data) : ''.concat('&', option.data)
    }
    var url = option.ignoreCros ? option.url : 'https://local.ebsoft.net/?request=' + encodeURIComponent(option.url);
    option.url = url;
    var xhr = new XMLHttpRequest();
    xhr.timeout = option.timeout || 10000;
    xhr.responseType = option.responseType || 'text'
    xhr.onerror = option.onerror;
    xhr.ontimeout = option.ontimeout;
    xhr.open(option.method, option.url, true);
    xhr.setRequestHeader('requestType', 'xhr');
    xhr.setRequestHeader('game', 'watchdogs2');
    if (option.headers) {
        Object.keys(option.headers).forEach(function (key) {
            let keyL = key.toLowerCase();
            try {
                if (!option.ignoreCros && Eb_HeaderQuery(keyL))
                    xhr.setRequestHeader(keyL + '-ebTool', option.headers[key]);
                else
                    xhr.setRequestHeader(key, option.headers[key]);
            } catch { }
        });
    } else if (option.method === 'POST') {
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded')
    }
    if (option.responseType == 'json') {
        xhr.setRequestHeader('Content-Type', 'application/json; charset=' + document.charset)
    }
    xhr.onload = (e) => {
        Eb_log(`WatchDogs2 Request: ${option.url} | Status: ${e.target.status}`);
        if (option.onload && typeof option.onload === 'function') {
            option.onload(e.target)
        }
    };
    xhr.send(option.method === 'POST' ? option.data : null)
}
function Eb_HeaderQuery(key) {
    switch (key) {
        case 'referer':
        case 'cookie':
        case 'authorization':
        case 'x-game-token':
            return true;
        default:
            return false;
    }
}
function Eb_addStyle(css) {
    try {
        let style = document.createElement('style');
        style.textContent = css;
        (document.head || document.body || document.documentElement || document).appendChild(style);
    } catch (e) {
        Eb_log("Error: env: adding style " + e);
    }
}
function Eb_getValue(name, defaultValue) {
    let value = window.localStorage.getItem(`wd2_${name}`)
    if (!value) return defaultValue;
    let type = value[0];
    value = value.substring(1);
    switch (type) {
        case 'b': return value == 'true';
        case 'n': return Number(value);
        case 'o':
            try { return JSON.parse(value); }
            catch (e) { Eb_log("Error: Eb_getValue " + e); return defaultValue; }
        default: return value;
    }
}
function Eb_setValue(name, value) {
    let type = (typeof value)[0];
    switch (type) {
        case 'o':
            try { value = type + JSON.stringify(value); }
            catch (e) { Eb_log("Error: Eb_setValue " + e); return; }
            break;
        default: value = type + value;
    }
    try {
        if (typeof name !== 'string') JSON.stringify(name)
        localStorage.setItem(`wd2_${name}`, value);
    } catch (e) {
        Eb_log("Error: Eb_setValue saveing" + e);
    }
}
function Eb_log(message) {
    const logPrefix = '[WatchDogs2_Accelerator] ';
    if (window.console) console.log(logPrefix + message);
}
function Eb_listValues() {
    var names = [];
    for (var i = 0, len = localStorage.length; i < len; i++) {
        let key = localStorage.key(i);
        if (key.startsWith('wd2_')) names.push(key);
    }
    return names;
}
function onlyWatchDogs2() {
    var el = document.getElementById('wd2_global_actions');
    if (el == null) {
        var box = document.getElementById("footer") || document.body;
        if (box != null) {
            var html = '<div id="wd2_global_actions"><div id="wd2_global_action_menu"></div></div>';
            var item = document.createElement('div');
            item.innerHTML = html;
            box.append(item);
        }
    }
}
onlyWatchDogs2();
Eb_addStyle(`
    #wd2_global_actions {
        position: fixed;
        z-index: 9999;
        top: 10px;
        right: 10px;
        padding: 8px;
        background: #2c3e50;
        color: #fff;
        border-radius: 4px;
    }
`);
if (!Eb_getValue('accelerate_enable', true)) {
    Eb_setValue('accelerate_enable', true);
    Eb_log('WatchDogs2 accelerator enabled by default');
}