// ============================================
// VPN CONFIG MANAGER - RAILWAY GATEWAY
// UI + Backend dalam 1 File (Node.js)
// ============================================

const http = require('http');
const url = require('url');
const crypto = require('crypto');
const net = require('net');
const { URL } = url;

// Mengaktifkan global fetch jika versi node di bawah 18 (Railway umumnya menggunakan Node v18+)
const fetch = globalThis.fetch || require('node-fetch');

// ==================== KONSTANTA ====================
const vmessUUID = "3b01a777-55e7-49f6-8637-d94ee69607c6";
const PROXY_LIST_URL = "https://raw.githubusercontent.com/FoolVPN-ID/Nautica/refs/heads/main/proxyList.txt";
const CHECK_API_URL = "https://cprx.pages.dev/api/check";
const PORT = process.env.PORT || 3000;

// ==================== UI HTML ====================
const UI_HTML = `<!DOCTYPE html>
<html lang="en" id="htmlRoot">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">
    <title>VPN Config Manager</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        * { transition: background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease; }
        
        .cloud-blur {
            position: fixed;
            border-radius: 50%;
            filter: blur(80px);
            pointer-events: none;
            z-index: 0;
            animation: floatCloud 20s ease-in-out infinite;
        }
        
        @keyframes floatCloud {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(30px, -30px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        
        body {
            background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
            color: #f1f5f9;
        }
        
        body.light {
            background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
            color: #0f172a;
        }
        
        body.light .glass-deep {
            background: rgba(255, 255, 255, 0.7);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.3);
        }
        
        .glass-deep {
            background: rgba(15, 23, 42, 0.5);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .dropdown-menu {
            display: none;
            position: absolute;
            right: 0;
            top: 100%;
            margin-top: 0.5rem;
            width: 220px;
            z-index: 50;
            background: rgba(30, 41, 59, 0.95);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 8px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
        }

        body.light .dropdown-menu {
            background: rgba(255, 255, 255, 0.95);
            border: 1px solid rgba(0, 0, 0, 0.05);
        }

        .dropdown-menu.show {
            display: block;
            animation: fadeIn 0.2s ease-out;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .action-btn { transition: all 0.2s ease; }
        .action-btn:active { transform: scale(0.95); }
        
        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 2px 8px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: bold;
        }
        
        .status-active {
            background: rgba(16, 185, 129, 0.2);
            color: #10b981;
            border: 1px solid rgba(16, 185, 129, 0.3);
        }
        
        .status-inactive {
            background: rgba(239, 68, 68, 0.2);
            color: #ef4444;
            border: 1px solid rgba(239, 68, 68, 0.3);
        }
        
        .status-checking {
            background: rgba(59, 130, 246, 0.2);
            color: #60a5fa;
            border: 1px solid rgba(59, 130, 246, 0.3);
        }
        
        .tooltip {
            position: relative;
            cursor: help;
        }
        
        .tooltip:hover::after {
            content: attr(data-tooltip);
            position: absolute;
            bottom: 100%;
            left: 50%;
            transform: translateX(-50%);
            background: rgba(0,0,0,0.9);
            color: white;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 10px;
            white-space: nowrap;
            z-index: 100;
            margin-bottom: 5px;
        }
    </style>
</head>
<body class="min-h-screen py-4 md:py-8 px-3 md:px-6 relative transition-colors duration-300">
    
    <div class="cloud-blur w-[500px] h-[500px] top-[-150px] left-[-150px]" style="background: radial-gradient(circle, rgba(59,130,246,0.4) 0%, rgba(139,92,246,0.2) 100%);"></div>
    <div class="cloud-blur w-[600px] h-[600px] bottom-[-200px] right-[-200px]" style="background: radial-gradient(circle, rgba(6,182,212,0.3) 0%, rgba(59,130,246,0.15) 100%);"></div>

    <div class="max-w-7xl mx-auto relative z-10">
        
        <div class="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
            <div class="text-center md:text-left">
                <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-deep text-xs font-semibold mb-3" style="color: #60a5fa;">
                    <i class="fas fa-shield-alt text-[10px]"></i> 
                    <span>NETWORK SECURE</span>
                    <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse ml-1"></span>
                </div>
                <h1 class="text-3xl md:text-5xl font-black tracking-tight bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
                    VPN Config Manager
                </h1>
            </div>
            <button id="themeToggle" class="fixed top-4 right-4 z-50 w-10 h-10 rounded-full glass-deep flex items-center justify-center text-lg hover:scale-110 transition-all">
                <i class="fas fa-moon"></i>
            </button>
        </div>

        <div class="glass-deep rounded-2xl overflow-hidden shadow-2xl">
            <div class="p-4 md:p-6 border-b" style="border-color: rgba(255,255,255,0.1);">
                <div class="relative group">
                    <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <i class="fas fa-search text-slate-500 group-focus-within:text-blue-400 transition-colors"></i>
                    </div>
                    <input type="text" id="searchInput" 
                        placeholder="Search country or ISP..."
                        class="w-full bg-white/10 backdrop-blur-sm border rounded-xl py-3 pl-12 pr-4 focus:outline-none focus:ring-2 transition-all">
                </div>
            </div>

            <div class="overflow-x-auto p-2 md:p-4">
                <table class="w-full border-collapse">
                    <thead>
                        <tr class="border-b" style="border-color: rgba(255,255,255,0.05);">
                            <th class="py-4 px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Location</th>
                            <th class="py-4 px-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">Provider</th>
                            <th class="py-4 px-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">Status</th>
                            <th class="py-4 px-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">Action</th>
                        </tr>
                    </thead>
                    <tbody id="proxyTableBody"></tbody>
                </table>
            </div>

            <div id="loading" class="py-24 text-center flex flex-col items-center gap-4">
                <div class="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
                <p class="text-slate-400 text-sm">Fetching proxy list...</p>
            </div>

            <div class="p-4 md:p-6 border-t flex flex-col md:flex-row justify-between items-center gap-4" style="border-color: rgba(255,255,255,0.1);">
                <div id="paginationInfo" class="text-slate-400 text-xs font-mono"></div>
                <div class="flex gap-3 items-center" id="paginationControls"></div>
            </div>
        </div>
    </div>

    <script>
        const themeToggleBtn = document.getElementById('themeToggle');
        const bodyElement = document.body;
        
        themeToggleBtn.addEventListener('click', () => {
            bodyElement.classList.toggle('light');
            const isLight = bodyElement.classList.contains('light');
            themeToggleBtn.innerHTML = isLight ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
            localStorage.setItem('theme', isLight ? 'light' : 'dark');
        });

        if (localStorage.getItem('theme') === 'light') {
            bodyElement.classList.add('light');
            themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
        }

        const uuid = atob('M2IwMWE3NzctNTVlNy00OWY2LTg2MzctZDk0ZWU2OTYwN2M2');
        const host = window.location.host; // otomatis mendukung port non-standard jika ada
        const proxyListUrl = '/api/proxy-list'; // Menggunakan internal proxy agar terhindar dari CORS lokal
        const CHECK_API_URL = 'https://cprx.pages.dev/api/check';
        const VMS_PRE = atob('dm1lc3M6Ly8=');
        const VLS_PRE = atob('dmxlc3M6Ly8=');
        const TRJ_PRE = atob('dHJvamFuOi8v');
        const VMS_LBL = atob('W1ZNZXNzLVRMU10=');
        const VLS_LBL = atob('W1ZMRVNTLVRMU10=');
        const TRJ_LBL = atob('W1Ryb2phbi1UTFNd');
        const SS_LBL = atob('dW5kZWZpbmVk');

        const countryNameFormatter = new Intl.DisplayNames(['en'], { type: 'region' });
        
        function getCountryFullName(countryCode) {
            if (!countryCode) return 'Unknown';
            try {
                const upperCode = countryCode.toUpperCase();
                const fullName = countryNameFormatter.of(upperCode);
                return fullName || countryCode;
            } catch (error) {
                return countryCode;
            }
        }

        let allProxies = [];
        let filteredProxies = [];
        let currentPage = 1;
        const itemsPerPage = 10;
        let statusCache = new Map();

        async function checkProxyStatus(ip, port) {
            const cacheKey = ip + ':' + port;
            
            if (statusCache.has(cacheKey)) {
                return statusCache.get(cacheKey);
            }
            
            try {
                const apiUrl = CHECK_API_URL + '?ip=' + ip + ':' + port;
                const response = await fetch(apiUrl);
                const data = await response.json();
                
                const isActive = data.proxyip === true;
                
                const result = {
                    status: isActive ? 'ACTIVE' : 'INACTIVE',
                    delay: data.delay || 'N/A',
                    speed: data.delay || 'N/A',
                    isp: data.asOrganization || '',
                    country: data.country || '',
                    asn: data.asn || '',
                    colo: data.colo ? data.colo.iata : '',
                    proxyip: data.ip || '',
                    hostname: data.hostname || ''
                };
                
                statusCache.set(cacheKey, result);
                return result;
            } catch (error) {
                console.error('Error checking proxy:', error);
                const errorResult = { status: 'ERROR', delay: 'N/A', speed: 'N/A' };
                statusCache.set(cacheKey, errorResult);
                return errorResult;
            }
        }

        async function fetchProxies() {
            try {
                const response = await fetch(proxyListUrl);
                const text = await response.text();
                const lines = text.trim().split('\\n');
                allProxies = lines.map(line => {
                    const [ip, port, country, isp] = line.split(',');
                    return { 
                        ip, 
                        port, 
                        country: getCountryFullName(country), 
                        isp, 
                        countryCode: country,
                        status: null,
                        delay: null,
                        speed: null
                    };
                }).filter(p => p.ip && p.port);
                filteredProxies = [...allProxies];
                renderTable();
                document.getElementById('loading').classList.add('hidden');
                
                checkAllProxyStatuses();
            } catch (error) {
                console.error('Error:', error);
            }
        }
        
        async function checkAllProxyStatuses() {
            const batchSize = 5;
            for (let i = 0; i < filteredProxies.length; i += batchSize) {
                const batch = filteredProxies.slice(i, i + batchSize);
                await Promise.all(batch.map(async (proxy, idx) => {
                    const globalIdx = i + idx;
                    const statusData = await checkProxyStatus(proxy.ip, proxy.port);
                    proxy.status = statusData.status;
                    proxy.delay = statusData.delay;
                    proxy.speed = statusData.speed;
                    proxy.checkInfo = statusData;
                    
                    updateProxyRowInTable(globalIdx, proxy);
                }));
            }
        }
        
        function updateProxyRowInTable(proxyIndex, proxy) {
            const start = (currentPage - 1) * itemsPerPage;
            const end = start + itemsPerPage;
            
            if (proxyIndex >= start && proxyIndex < end) {
                const rowIndex = proxyIndex - start;
                const tbody = document.getElementById('proxyTableBody');
                const rows = tbody.getElementsByTagName('tr');
                
                if (rows[rowIndex]) {
                    const statusCell = rows[rowIndex].querySelector('.status-cell');
                    if (statusCell) {
                        statusCell.innerHTML = getStatusHtml(proxy);
                    }
                }
            }
        }

        function generateVmess(proxy) {
            const path = '/' + proxy.ip + '=' + proxy.port;
            const vmessObj = { v: "2", ps: VMS_LBL + " " + proxy.country + " - " + proxy.isp, add: host.split(':')[0], port: host.split(':')[1] || 80, id: uuid, aid: "0", scy: "zero", net: "ws", type: "none", host: host.split(':')[0], path: path, tls: "", sni: "" };
            return VMS_PRE + btoa(JSON.stringify(vmessObj));
        }

        function generateVless(proxy) {
            const path = encodeURIComponent('/' + proxy.ip + '=' + proxy.port);
            return VLS_PRE + uuid + "@" + host + "?encryption=none&security=none&type=ws&host=" + host.split(':')[0] + "&path=" + path + "#" + encodeURIComponent(VLS_LBL + " " + proxy.country);
        }

        function generateTrojan(proxy) {
            const path = encodeURIComponent('/' + proxy.ip + '=' + proxy.port);
            return TRJ_PRE + uuid + "@" + host + "?security=none&type=ws&host=" + host.split(':')[0] + "&path=" + path + "#" + encodeURIComponent(TRJ_LBL + " " + proxy.country);
        }

        function generateShadowsocks(proxy) {
            const method = "none";
            const password = uuid;
            const encodedAuth = btoa(method + ':' + password);
            const path = encodeURIComponent('/' + proxy.ip + '=' + proxy.port);
            return 'ss://' + encodedAuth + '@' + host + '?path=' + path + '&security=none&host=' + host.split(':')[0] + '&type=ws#' + encodeURIComponent(SS_LBL + " " + proxy.country);
        }

        function toggleDropdown(id) {
            document.querySelectorAll('.dropdown-menu').forEach(el => {
                if(el.id !== 'drop-' + id) el.classList.remove('show');
            });
            document.getElementById('drop-' + id).classList.toggle('show');
        }

        window.onclick = function(event) {
            if (!event.target.closest('.dropdown-container')) {
                document.querySelectorAll('.dropdown-menu').forEach(el => el.classList.remove('show'));
            }
        }

        function copyToClipboard(text, btn) {
            navigator.clipboard.writeText(text).then(() => {
                const original = btn.innerHTML;
                btn.innerHTML = '<i class="fas fa-check"></i> Copied';
                setTimeout(() => { btn.innerHTML = original; }, 1500);
            });
        }
        
        function getStatusHtml(proxy) {
            if (!proxy.status) {
                return '<div class="status-badge status-checking"><i class="fas fa-spinner fa-pulse"></i><span>Checking...</span></div>';
            }
            
            const isActive = proxy.status === 'ACTIVE';
            const checkInfo = proxy.checkInfo || {};
            const tooltipText = 'Delay: ' + proxy.delay + ' | Speed: ' + proxy.speed + 
                              (checkInfo.proxyip ? ' | IP: ' + checkInfo.proxyip : '') +
                              (checkInfo.hostname ? ' | Host: ' + checkInfo.hostname : '');
            
            if (isActive) {
                return '<div class="status-badge status-active tooltip" data-tooltip="' + tooltipText + '"><i class="fas fa-check-circle animate-pulse text-green-500"></i><span class="animate-pulse text-green-500 font-semibold">ACTIVE</span></div>';
            } else if (proxy.status === 'ERROR') {
                return '<div class="status-badge status-inactive tooltip" data-tooltip="Connection failed"><i class="fas fa-exclamation-triangle"></i><span>ERROR</span></div>';
            } else {
                return '<div class="status-badge status-inactive"><i class="fas fa-times-circle"></i><span>INACTIVE</span></div>';
            }
        }

        function renderTable() {
            const start = (currentPage - 1) * itemsPerPage;
            const paged = filteredProxies.slice(start, start + itemsPerPage);
            const tbody = document.getElementById('proxyTableBody');
            tbody.innerHTML = '';

            paged.forEach((proxy, idx) => {
                const id = start + idx;
                const vmess = generateVmess(proxy);
                const vless = generateVless(proxy);
                const trojan = generateTrojan(proxy);
                const shadowsocks = generateShadowsocks(proxy);
                const checkInfo = proxy.checkInfo || {};

                tbody.innerHTML += '<tr class="border-b border-white/5 hover:bg-white/5 transition-all">' +
                    '<td class="py-4 px-4"><div class="flex items-center gap-3"><span class="text-2xl">' + getFlagEmoji(proxy.countryCode) + '</span><div><div class="font-bold text-sm md:text-base">' + proxy.country + '</div><div class="text-[11px] text-slate-400 font-mono">' + proxy.ip + ':' + proxy.port + 
                    (checkInfo.proxyip ? '<br><span class="text-[10px] text-cyan-400">→ ' + checkInfo.proxyip + '</span>' : '') + 
                    '</div></div></div></td>' +
                    '<td class="py-4 px-4"><div class="text-sm">' + (proxy.isp || '-') + 
                    (checkInfo.colo ? '<br><span class="text-[10px] text-slate-400">Colo: ' + checkInfo.colo + '</span>' : '') + 
                    '</div></td>' +
                    '<td class="py-4 px-4 text-center status-cell">' + getStatusHtml(proxy) + '</td>' +
                    '<td class="py-4 px-4 text-right relative dropdown-container">' +
                    '<button onclick="toggleDropdown(\\'' + id + '\\')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-2"><i class="fas fa-cog"></i> Config <i class="fas fa-chevron-down text-[10px]"></i></button>' +
                    '<div id="drop-' + id + '" class="dropdown-menu"><div class="grid grid-cols-2 gap-2">' +
                    '<button onclick="copyToClipboard(\\'' + vless + '\\', this)" class="bg-indigo-600 hover:bg-indigo-700 p-2 rounded-md text-[10px] font-bold text-white flex flex-col items-center gap-1"><i class="fas fa-link"></i> VLESS</button>' +
                    '<button onclick="copyToClipboard(\\'' + trojan + '\\', this)" class="bg-purple-600 hover:bg-purple-700 p-2 rounded-md text-[10px] font-bold text-white flex flex-col items-center gap-1"><i class="fas fa-shield-halved"></i> TROJAN</button>' +
                    '<button onclick="copyToClipboard(\\'' + shadowsocks + '\\', this)" class="bg-cyan-600 hover:bg-cyan-700 p-2 rounded-md text-[10px] font-bold text-white flex flex-col items-center gap-1"><i class="fas fa-lock"></i> SS GatchaNG</button>' +
                    '<button onclick="copyToClipboard(\\'' + vmess + '\\', this)" class="bg-emerald-600 hover:bg-emerald-700 p-2 rounded-md text-[10px] font-bold text-white flex flex-col items-center gap-1"><i class="fas fa-bolt"></i> VMESS</button>' +
                    '</div></div></td></tr>';
            });
            updatePagination();
        }

        function updatePagination() {
            const totalPages = Math.ceil(filteredProxies.length / itemsPerPage);
            document.getElementById('paginationInfo').innerText = 'Page ' + currentPage + ' of ' + totalPages;
            const controls = document.getElementById('paginationControls');
            controls.innerHTML = '';
            
            const btnClass = "px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs hover:bg-white/10 disabled:opacity-30";
            
            const prev = document.createElement('button');
            prev.className = btnClass;
            prev.innerHTML = '<i class="fas fa-chevron-left"></i> Prev';
            prev.disabled = currentPage === 1;
            prev.onclick = () => { currentPage--; renderTable(); };
            
            const next = document.createElement('button');
            next.className = btnClass;
            next.innerHTML = 'Next <i class="fas fa-chevron-right"></i>';
            next.disabled = currentPage === totalPages;
            next.onclick = () => { currentPage++; renderTable(); };
            
            controls.append(prev, next);
        }

        function getFlagEmoji(countryCode) {
            if (!countryCode || countryCode.length !== 2) return '🌐';
            const codePoints = countryCode.toUpperCase().split('').map(char => 127397 + char.charCodeAt());
            return String.fromCodePoint(...codePoints);
        }

        document.getElementById('searchInput').oninput = (e) => {
            const query = e.target.value.toLowerCase();
            filteredProxies = allProxies.filter(p => p.country.toLowerCase().includes(query) || p.isp.toLowerCase().includes(query));
            currentPage = 1;
            renderTable();
        };

        fetchProxies();
    </script>
</body>
</html>`;

// ==================== BACKEND LOGIC ====================
const str2arr = (str) => new TextEncoder().encode(str);
const arr2str = (arr) => new TextDecoder().decode(arr);
const concat = (...arrays) => {
    const result = new Uint8Array(arrays.reduce((sum, arr) => sum + arr.length, 0));
    let offset = 0;
    for (const arr of arrays) {
        result.set(arr, offset);
        offset += arr.length;
    }
    return result;
};
const alloc = (size, fill = 0) => {
    const arr = new Uint8Array(size);
    if (fill) arr.fill(fill);
    return arr;
};

const KDFSALT_CONST_VMESS_HEADER_PAYLOAD_LENGTH_AEAD_KEY = str2arr("VMess Header AEAD Key_Length");
const KDFSALT_CONST_VMESS_HEADER_PAYLOAD_LENGTH_AEAD_IV = str2arr("VMess Header AEAD Nonce_Length");
const KDFSALT_CONST_VMESS_HEADER_PAYLOAD_AEAD_KEY = str2arr("VMess Header AEAD Key");
const KDFSALT_CONST_VMESS_HEADER_PAYLOAD_AEAD_IV = str2arr("VMess Header AEAD Nonce");
const KDFSALT_CONST_AEAD_RESP_HEADER_LEN_KEY = str2arr("AEAD Resp Header Len Key");
const KDFSALT_CONST_AEAD_RESP_HEADER_LEN_IV = str2arr("AEAD Resp Header Len IV");
const KDFSALT_CONST_AEAD_RESP_HEADER_KEY = str2arr("AEAD Resp Header Key");
const KDFSALT_CONST_AEAD_RESP_HEADER_IV = str2arr("AEAD Resp Header IV");

const DNS_PORT = 53;

const PROTOCOLS = {
    P1: Buffer.from('VHJvamFu', 'base64').toString(),
    P2: Buffer.from('VkxFU1M=', 'base64').toString(),
    P3: Buffer.from('U2hhZG93c29ja3M=', 'base64').toString(),
    P4: Buffer.from('Vk1lc3M=', 'base64').toString()
};

const DETECTION_PATTERNS = {
    DELIMITER_P1: [0x0d, 0x0a],
    DELIMITER_P1_CHECK: [0x01, 0x03, 0x7f],
    UUID_V4_REGEX: /^\w{8}\w{4}4\w{3}[89ab]\w{3}\w{12}$/,
    BUFFER_MIN_SIZE: 62,
    DELIMITER_OFFSET: 56
};

const ADDRESS_TYPES = {
    IPV4: 1,
    DOMAIN: 2,
    IPV6: 3,
    DOMAIN_ALT: 3
};
const COMMAND_TYPES = {
    TCP: 1,
    UDP: 2,
    UDP_ALT: 3
};

let prxIP = "";
let cachedProxyList = null;
let cacheTime = 0;
const CACHE_TTL = 300000;

const REGIONS = {
    "ASIA": ["ID", "SG", "MY", "PH", "TH", "VN", "JP", "KR", "CN", "HK", "TW", "IN"],
    "ASIA2": ["ID", "SG", "MY", "PH", "TH", "VN"],
    "ASIA3": ["JP", "KR", "CN", "HK", "TW"],
    "ASEAN": ["ID", "SG", "MY", "PH", "TH", "VN"],
    "SEA": ["ID", "SG", "MY", "PH", "TH", "VN"],
    "EASTASIA": ["JP", "KR", "CN", "HK", "TW"],
    "SOUTHASIA": ["IN", "BD", "PK", "LK", "NP"],
    "EUROPE": ["GB", "FR", "DE", "NL", "IT", "ES", "RU", "UA", "PL", "SE", "NO", "DK", "FI", "CH", "BE", "AT", "CZ", "GR", "PT", "IE", "HU", "RO"],
    "EU": ["GB", "FR", "DE", "NL", "IT", "ES"],
    "EUW": ["GB", "FR", "DE", "NL"],
    "EUE": ["PL", "CZ", "HU", "RO"],
    "AMERICA": ["US", "CA", "MX", "BR", "AR", "CL", "CO", "PE", "VE"],
    "USA": ["US"],
    "US": ["US"],
    "NORTHAMERICA": ["US", "CA", "MX"],
    "SOUTHAMERICA": ["BR", "AR", "CL", "CO", "PE", "VE"],
    "LATAM": ["MX", "BR", "AR", "CL", "CO", "PE", "VE"],
    "AFRICA": ["ZA", "NG", "EG", "MA", "KE", "DZ", "TN"],
    "OCEANIA": ["AU", "NZ"],
    "AUSTRALIA": ["AU"],
    "MIDDLEEAST": ["AE", "SA", "IL", "TR", "IR"],
    "GLOBAL": []
};

const MANUAL_PROXY = {
    "SG": ["178.128.80.43:443", "91.192.81.154:2053", "51.79.158.58:8443", "34.143.159.175:443"],
    "ID": ["103.6.207.108:8080"],
    "JP": ["18.179.45.123:443", "52.194.12.34:8443"],
    "US": ["167.172.234.12:443", "159.203.182.32:2053"],
    "AE": ["176.97.66.175:443", "152.32.181.246:44070", "193.123.90.82:12648", "139.185.50.5:14594"]
};

async function fetchProxyList() {
    const now = Date.now();
    if (cachedProxyList && (now - cacheTime) < CACHE_TTL) {
        return cachedProxyList;
    }
    
    try {
        const response = await fetch(PROXY_LIST_URL);
        const text = await response.text();
        const lines = text.split('\n');
        const proxyMap = new Map();
        
        for (const line of lines) {
            if (line.trim() && !line.startsWith('#')) {
                const parts = line.split(',');
                if (parts.length >= 3) {
                    const ip = parts[0].trim();
                    const port = parts[1].trim();
                    const country = parts[2].trim();
                    const proxyString = ip + ':' + port;
                    
                    if (!proxyMap.has(country)) {
                        proxyMap.set(country, []);
                    }
                    proxyMap.get(country).push(proxyString);
                }
            }
        }
        
        cachedProxyList = proxyMap;
        cacheTime = now;
        return proxyMap;
    } catch (error) {
        return cachedProxyList || new Map();
    }
}

async function getProxyFromPath(pathname) {
    if (!pathname || pathname === '/') return null;
    
    const parts = pathname.substring(1).split('/');
    const command = parts[0].toUpperCase();
    
    const proxyMap = await fetchProxyList();
    
    for (const [country, proxies] of Object.entries(MANUAL_PROXY)) {
        if (!proxyMap.has(country)) {
            proxyMap.set(country, []);
        }
        for (const proxy of proxies) {
            if (!proxyMap.get(country).includes(proxy)) {
                proxyMap.get(country).push(proxy);
            }
        }
    }
    
    if (proxyMap.has(command)) {
        const proxies = proxyMap.get(command);
        if (proxies && proxies.length > 0) {
            return proxies[Math.floor(Math.random() * proxies.length)];
        }
    }
    
    const matchIndex = command.match(/^([A-Z]{2})(\d+)$/);
    if (matchIndex && proxyMap.has(matchIndex[1])) {
        const country = matchIndex[1];
        const index = parseInt(matchIndex[2]) - 1;
        const proxies = proxyMap.get(country);
        if (proxies && proxies[index]) {
            return proxies[index];
        }
    }
    
    if (command === "ALL") {
        const allProxies = [];
        for (const proxies of proxyMap.values()) {
            allProxies.push(...proxies);
        }
        if (allProxies.length > 0) {
            return allProxies[Math.floor(Math.random() * allProxies.length)];
        }
    }
    
    if (command.startsWith("REGION_")) {
        const regionName = command.replace("REGION_", "");
        if (REGIONS[regionName]) {
            const regionProxies = [];
            for (const country of REGIONS[regionName]) {
                if (proxyMap.has(country)) {
                    regionProxies.push(...proxyMap.get(country));
                }
            }
            if (regionProxies.length > 0) {
                return regionProxies[Math.floor(Math.random() * regionProxies.length)];
            }
        }
    }
    
    if (REGIONS[command]) {
        const regionProxies = [];
        for (const country of REGIONS[command]) {
            if (proxyMap.has(country)) {
                regionProxies.push(...proxyMap.get(country));
            }
        }
        if (regionProxies.length > 0) {
            return regionProxies[Math.floor(Math.random() * regionProxies.length)];
        }
    }
    
    const ipPortMatch = pathname.match(/^\/([\d\.]+)[:=:-](\d+)$/);
    if (ipPortMatch) {
        return ipPortMatch[1] + ':' + ipPortMatch[2];
    }
    
    return null;
}

function sha256(message) {
    return crypto.createHash('sha256').update(message).digest();
}

function md5(data, salt) {
    let msg = data instanceof Uint8Array ? data : str2arr(data);
    if (salt) {
        const s = salt instanceof Uint8Array ? salt : str2arr(salt);
        msg = concat(msg, s);
    }
    return crypto.createHash('md5').update(msg).digest();
}

function createRecursiveHash(key, underlyingHashFn) {
    const ipad = alloc(64, 0x36);
    const opad = alloc(64, 0x5c);
    const keyBuf = key instanceof Uint8Array ? key : str2arr(key);
    for (let i = 0; i < keyBuf.length; i++) {
        ipad[i] ^= keyBuf[i];
        opad[i] ^= keyBuf[i];
    }
    return (data) => underlyingHashFn(concat(opad, underlyingHashFn(concat(ipad, data))));
}

function kdf(key, path) {
    let fn = sha256;
    fn = createRecursiveHash(str2arr("VMess AEAD KDF"), fn);
    for (const p of path) fn = createRecursiveHash(p, fn);
    return fn(key);
}

function toBuffer(uuidStr) {
    const hex = uuidStr.replace(/-/g, '');
    const arr = new Uint8Array(16);
    for (let i = 0; i < 16; i++) arr[i] = parseInt(hex.substr(i * 2, 2), 16);
    return arr;
}

async function aesGcmDecrypt(key, iv, data, aad) {
    const cryptoKey = await crypto.webcrypto.subtle.importKey('raw', key, { name: 'AES-GCM' }, false, ['decrypt']);
    const decrypted = await crypto.webcrypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad || new Uint8Array(0), tagLength: 128 }, cryptoKey, data);
    return new Uint8Array(decrypted);
}

async function aesGcmEncrypt(key, iv, data, aad) {
    const cryptoKey = await crypto.webcrypto.subtle.importKey('raw', key, { name: 'AES-GCM' }, false, ['encrypt']);
    const encrypted = await crypto.webcrypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad || new Uint8Array(0), tagLength: 128 }, cryptoKey, data);
    return new Uint8Array(encrypted);
}

async function detectProtocol(buffer) {
    if (await isVMess(buffer)) return PROTOCOLS.P4;
    if (buffer.byteLength >= DETECTION_PATTERNS.BUFFER_MIN_SIZE) {
        const delimiter = buffer.slice(DETECTION_PATTERNS.DELIMITER_OFFSET, DETECTION_PATTERNS.DELIMITER_OFFSET + 4);
        if (delimiter[0] === DETECTION_PATTERNS.DELIMITER_P1[0] && delimiter[1] === DETECTION_PATTERNS.DELIMITER_P1[1]) {
            if (DETECTION_PATTERNS.DELIMITER_P1_CHECK.includes(delimiter[2]) && DETECTION_PATTERNS.DELIMITER_P1_CHECK.concat([0x04]).includes(delimiter[3])) return PROTOCOLS.P1;
        }
    }
    const uuidCheck = buffer.slice(1, 17);
    const hexString = arrayBufferToHex(uuidCheck.buffer);
    if (DETECTION_PATTERNS.UUID_V4_REGEX.test(hexString)) return PROTOCOLS.P2;
    return PROTOCOLS.P3;
}

async function isVMess(buffer) {
    if (buffer.length < 42) return false;
    try {
        const uuidBytes = toBuffer(vmessUUID);
        const auth_id = buffer.subarray(0, 16);
        const len_encrypted = buffer.subarray(16, 34);
        const nonce = buffer.subarray(34, 42);
        const key = md5(uuidBytes, str2arr("c48619fe-8f02-49e0-b9e9-edf763e17e21"));
        const header_length_key = kdf(key, [KDFSALT_CONST_VMESS_HEADER_PAYLOAD_LENGTH_AEAD_KEY, auth_id, nonce]).subarray(0, 16);
        const header_length_nonce = kdf(key, [KDFSALT_CONST_VMESS_HEADER_PAYLOAD_LENGTH_AEAD_IV, auth_id, nonce]).subarray(0, 12);
        const decryptedLen = await aesGcmDecrypt(header_length_key, header_length_nonce, len_encrypted, auth_id);
        const header_length = (decryptedLen[0] << 8) | decryptedLen[1];
        return header_length > 0 && header_length < 4096;
    } catch (e) {
        return false;
    }
}

async function parseP4Header(buffer) {
    const uuidBytes = toBuffer(vmessUUID);
    if (buffer.length < 16) throw new Error("Data too short for VMess AuthID");
    const auth_id = buffer.subarray(0, 16);
    let remaining = buffer.subarray(16);
    if (remaining.length < 18) throw new Error("Data too short for VMess LenEnc");
    const len_encrypted = remaining.subarray(0, 18);
    remaining = remaining.subarray(18);
    if (remaining.length < 8) throw new Error("Data too short for VMess Nonce");
    const nonce = remaining.subarray(0, 8);
    remaining = remaining.subarray(8);
    const key = md5(uuidBytes, str2arr("c48619fe-8f02-49e0-b9e9-edf763e17e21"));
    const mainKey = key;
    const header_length_key = kdf(key, [KDFSALT_CONST_VMESS_HEADER_PAYLOAD_LENGTH_AEAD_KEY, auth_id, nonce]).subarray(0, 16);
    const header_length_nonce = kdf(key, [KDFSALT_CONST_VMESS_HEADER_PAYLOAD_LENGTH_AEAD_IV, auth_id, nonce]).subarray(0, 12);
    const decryptedLen = await aesGcmDecrypt(header_length_key, header_length_nonce, len_encrypted, auth_id);
    const header_length = (decryptedLen[0] << 8) | decryptedLen[1];
    if (remaining.length < header_length + 16) throw new Error("Data too short for VMess Cmd");
    const cmd_encrypted = remaining.subarray(0, header_length + 16);
    const rawClientData = remaining.subarray(header_length + 16);
    const payload_key = kdf(mainKey, [KDFSALT_CONST_VMESS_HEADER_PAYLOAD_AEAD_KEY, auth_id, nonce]).subarray(0, 16);
    const payload_nonce = kdf(mainKey, [KDFSALT_CONST_VMESS_HEADER_PAYLOAD_AEAD_IV, auth_id, nonce]).subarray(0, 12);
    const cmdBuf = await aesGcmDecrypt(payload_key, payload_nonce, cmd_encrypted, auth_id);
    if (cmdBuf[0] !== 1) throw new Error("Invalid VMess version");
    const iv = cmdBuf.subarray(1, 17);
    const keyResp = cmdBuf.subarray(17, 33);
    const responseAuth = cmdBuf[33];
    const command = cmdBuf[37];
    const portRemote = (cmdBuf[38] << 8) | cmdBuf[39];
    const addrType = cmdBuf[40];
    let addrEnd = 41, addressRemote = "";
    if (addrType === 1) {
        addressRemote = cmdBuf[41] + '.' + cmdBuf[42] + '.' + cmdBuf[43] + '.' + cmdBuf[44];
        addrEnd += 4;
    } else if (addrType === 2) {
        const len = cmdBuf[41];
        addressRemote = arr2str(cmdBuf.subarray(42, 42 + len));
        addrEnd += 1 + len;
    } else if (addrType === 3) {
        const parts = [];
        for (let i = 0; i < 8; i++) parts.push(((cmdBuf[41 + i * 2] << 8) | cmdBuf[41 + i * 2 + 1]).toString(16));
        addressRemote = parts.join(':');
        addrEnd += 16;
    }
    const respKeyBase = sha256(keyResp).subarray(0, 16);
    const respIvBase = sha256(iv).subarray(0, 16);
    const length_key = kdf(respKeyBase, [KDFSALT_CONST_AEAD_RESP_HEADER_LEN_KEY]).subarray(0, 16);
    const length_iv = kdf(respIvBase, [KDFSALT_CONST_AEAD_RESP_HEADER_LEN_IV]).subarray(0, 12);
    const encryptedLength = await aesGcmEncrypt(length_key, length_iv, new Uint8Array([0, 4]));
    const payload_key_resp = kdf(respKeyBase, [KDFSALT_CONST_AEAD_RESP_HEADER_KEY]).subarray(0, 16);
    const payload_iv_resp = kdf(respIvBase, [KDFSALT_CONST_AEAD_RESP_HEADER_IV]).subarray(0, 12);
    const encryptedHeaderPayload = await aesGcmEncrypt(payload_key_resp, payload_iv_resp, new Uint8Array([responseAuth, 0, 0, 0]));
    return {
        hasError: false,
        addressRemote,
        portRemote,
        rawClientData,
        version: concat(encryptedLength, encryptedHeaderPayload),
        isUDP: portRemote === DNS_PORT
    };
}

function parseP3Header(buffer) {
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const addressType = view.getUint8(0);
    let addressLength = 0, addressValueIndex = 1, addressValue = "";
    switch (addressType) {
        case ADDRESS_TYPES.IPV4:
            addressLength = 4;
            addressValue = new Uint8Array(buffer.slice(addressValueIndex, addressValueIndex + addressLength)).join(".");
            break;
        case ADDRESS_TYPES.DOMAIN_ALT:
            addressLength = buffer[addressValueIndex];
            addressValueIndex += 1;
            addressValue = arr2str(buffer.slice(addressValueIndex, addressValueIndex + addressLength));
            break;
        case ADDRESS_TYPES.IPV6:
            addressLength = 16;
            const dv = new DataView(buffer.slice(addressValueIndex, addressValueIndex + addressLength).buffer);
            const ipv6 = [];
            for (let i = 0; i < 8; i++) ipv6.push(dv.getUint16(i * 2).toString(16));
            addressValue = ipv6.join(":");
            break;
        default:
            return { hasError: true, message: 'Invalid addressType for P3: ' + addressType };
    }
    if (!addressValue) return { hasError: true, message: 'Destination address empty' };
    const portIndex = addressValueIndex + addressLength;
    const portBuffer = buffer.slice(portIndex, portIndex + 2);
    const portRemote = new DataView(portBuffer.buffer, portBuffer.byteOffset, 2).getUint16(0);
    return {
        hasError: false,
        addressRemote: addressValue,
        addressType,
        portRemote,
        rawDataIndex: portIndex + 2,
        rawClientData: buffer.slice(portIndex + 2),
        version: null,
        isUDP: portRemote == DNS_PORT
    };
}

function parseP2Header(buffer) {
    const version = buffer[0];
    let isUDP = false;
    const optLength = buffer[17];
    const cmd = buffer[18 + optLength];
    if (cmd === COMMAND_TYPES.TCP) {} else if (cmd === COMMAND_TYPES.UDP) isUDP = true;
    else return { hasError: true, message: 'Command ' + cmd + ' not supported for P2' };
    const portIndex = 18 + optLength + 1;
    const portBuffer = buffer.slice(portIndex, portIndex + 2);
    const portRemote = new DataView(portBuffer.buffer, portBuffer.byteOffset, 2).getUint16(0);
    let addressIndex = portIndex + 2;
    const addressType = buffer[addressIndex];
    let addressLength = 0, addressValueIndex = addressIndex + 1, addressValue = "";
    switch (addressType) {
        case ADDRESS_TYPES.IPV4:
            addressLength = 4;
            addressValue = new Uint8Array(buffer.slice(addressValueIndex, addressValueIndex + addressLength)).join(".");
            break;
        case ADDRESS_TYPES.DOMAIN:
            addressLength = buffer[addressValueIndex];
            addressValueIndex += 1;
            addressValue = arr2str(buffer.slice(addressValueIndex, addressValueIndex + addressLength));
            break;
        case ADDRESS_TYPES.IPV6:
            addressLength = 16;
            const dv = new DataView(buffer.slice(addressValueIndex, addressValueIndex + addressLength).buffer);
            const ipv6 = [];
            for (let i = 0; i < 8; i++) ipv6.push(dv.getUint16(i * 2).toString(16));
            addressValue = ipv6.join(":");
            break;
        default:
            return { hasError: true, message: 'Invalid addressType: ' + addressType };
    }
    if (!addressValue) return { hasError: true, message: 'addressValue is empty' };
    return {
        hasError: false,
        addressRemote: addressValue,
        addressType,
        portRemote,
        rawDataIndex: addressValueIndex + addressLength,
        rawClientData: buffer.slice(addressValueIndex + addressLength),
        version: new Uint8Array([version, 0]),
        isUDP
    };
}

function parseP1Header(buffer) {
    const dataBuffer = buffer.slice(58);
    if (dataBuffer.byteLength < 6) return { hasError: true, message: "Invalid request data for P1" };
    let isUDP = false;
    const view = new DataView(dataBuffer.buffer, dataBuffer.byteOffset, dataBuffer.byteLength);
    const cmd = view.getUint8(0);
    if (cmd == COMMAND_TYPES.UDP_ALT) isUDP = true;
    else if (cmd != COMMAND_TYPES.TCP) throw new Error("Unsupported command type for P1!");
    let addressType = view.getUint8(1);
    let addressLength = 0, addressValueIndex = 2, addressValue = "";
    switch (addressType) {
        case ADDRESS_TYPES.IPV4:
            addressLength = 4;
            addressValue = new Uint8Array(dataBuffer.slice(addressValueIndex, addressValueIndex + addressLength)).join(".");
            break;
        case ADDRESS_TYPES.DOMAIN_ALT:
            addressLength = dataBuffer[addressValueIndex];
            addressValueIndex += 1;
            addressValue = arr2str(dataBuffer.slice(addressValueIndex, addressValueIndex + addressLength));
            break;
        case ADDRESS_TYPES.IPV6:
            addressLength = 16;
            const dv = new DataView(dataBuffer.slice(addressValueIndex, addressValueIndex + addressLength).buffer);
            const ipv6 = [];
            for (let i = 0; i < 8; i++) ipv6.push(dv.getUint16(i * 2).toString(16));
            addressValue = ipv6.join(":");
            break;
        default:
            return { hasError: true, message: 'Invalid addressType: ' + addressType };
    }
    if (!addressValue) return { hasError: true, message: 'Address is empty' };
    const portIndex = addressValueIndex + addressLength;
    const portBuffer = dataBuffer.slice(portIndex, portIndex + 2);
    const portRemote = new DataView(portBuffer.buffer, portBuffer.byteOffset, 2).getUint16(0);
    return {
        hasError: false,
        addressRemote: addressValue,
        addressType,
        portRemote,
        rawDataIndex: portIndex + 4,
        rawClientData: dataBuffer.slice(portIndex + 4),
        version: null,
        isUDP
    };
}

function arrayBufferToHex(buffer) {
    return [...new Uint8Array(buffer)].map(x => x.toString(16).padStart(2, "0")).join("");
}

// ==================== OUTBOUND HANDLERS (NODE.JS NET) ====================
function handleTCPOutbound(addressRemote, portRemote, rawClientData, ws, responseHeader, log) {
    const targetHost = (prxIP ? prxIP.split(/[:=-]/)[0] : addressRemote);
    const targetPort = (prxIP ? parseInt(prxIP.split(/[:=-]/)[1]) : portRemote);

    // Gunakan proxyip global jika disematkan di URL parameter routing global
    const finalHost = globalThis.pxip?.split(/[:=-]/)[0] || targetHost;
    const finalPort = globalThis.pxip?.split(/[:=-]/)[1] || targetPort;

    log(`Connecting outbound TCP to target proxy server: ${finalHost}:${finalPort}`);

    const tcpSocket = net.connect({ host: finalHost, port: finalPort }, () => {
        log('Connected to outbound target destination successfully.');
        tcpSocket.write(Buffer.from(rawClientData));
    });

    let isHeaderSent = false;
    tcpSocket.on('data', (chunk) => {
        if (ws.readyState === 1) { // OPEN
            if (responseHeader && !isHeaderSent) {
                ws.send(Buffer.concat([Buffer.from(responseHeader), chunk]));
                isHeaderSent = true;
            } else {
                ws.send(chunk);
            }
        }
    });

    tcpSocket.on('end', () => {
        log('Outbound connection TCP transmission end.');
        ws.close();
    });

    tcpSocket.on('error', (err) => {
        console.error('Outbound TCP socket execution encounter error:', err.message);
        ws.close();
    });

    ws.on('message', (data) => {
        if (tcpSocket.writable) {
            tcpSocket.write(data);
        }
    });

    ws.on('close', () => {
        tcpSocket.destroy();
    });
}

async function handleUDPOutbound(chunk, ws, responseHeader, log) {
    let isHeaderSent = false;
    
    async function processDnsQuery(udpPacket) {
        try {
            const resp = await fetch("https://1.1.1.1/dns-query", {
                method: "POST",
                headers: { "content-type": "application/dns-message" },
                body: udpPacket
            });
            const dnsQueryResult = await resp.arrayBuffer();
            const udpSize = dnsQueryResult.byteLength;
            const udpSizeBuffer = Buffer.from([(udpSize >> 8) & 0xff, udpSize & 0xff]);
            
            if (ws.readyState === 1) { // OPEN
                log('DoH success, DNS length: ' + udpSize);
                if (isHeaderSent || !responseHeader) {
                    ws.send(Buffer.concat([udpSizeBuffer, Buffer.from(dnsQueryResult)]));
                } else {
                    ws.send(Buffer.concat([Buffer.from(responseHeader), udpSizeBuffer, Buffer.from(dnsQueryResult)]));
                    isHeaderSent = true;
                }
            }
        } catch (e) {
            log("DNS UDP query handling error: " + e.message);
        }
    }

    // Parsing struktur VLESS/Trojan UDP packet chunk length format 
    let index = 0;
    while (index < chunk.byteLength) {
        if (index + 2 > chunk.byteLength) break;
        const udpPacketLength = chunk.readUint16BE(index);
        if (index + 2 + udpPacketLength > chunk.byteLength) break;
        const udpPacket = chunk.slice(index + 2, index + 2 + udpPacketLength);
        await processDnsQuery(udpPacket);
        index += 2 + udpPacketLength;
    }
}

// ==================== HTTP SERVER IMPLEMENTATION ====================
const server = http.createServer(async (req, res) => {
    try {
        const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
        
        // === UI ROUTE ===
        if (parsedUrl.pathname === "/" || parsedUrl.pathname === "/index.html") {
            res.writeHead(200, {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "public, max-age=3600"
            });
            return res.end(UI_HTML);
        }

        // === API PROXY-LIST ROUTE ===
        if (parsedUrl.pathname === "/api/proxy-list") {
            try {
                const response = await fetch(PROXY_LIST_URL);
                const text = await response.text();
                res.writeHead(200, { "Content-Type": "text/plain", "Access-Control-Allow-Origin": "*" });
                return res.end(text);
            } catch (err) {
                res.writeHead(500, { "Content-Type": "text/plain" });
                return res.end("Error fetching upstream list");
            }
        }
        
        // === 404 ===
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
        
    } catch (err) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end('Error: ' + err.toString());
    }
});

// ==================== WEBSOCKET SERVER ATTACHMENT ====================
const WebSocket = require('ws');
const wss = new WebSocket.Server({ noServer: true });

server.on('upgrade', async (request, socket, head) => {
    const parsedUrl = new URL(request.url, `http://${request.headers.host}`);
    
    // Validasi route proxy berdasarkan path
    const proxyFromPath = await getProxyFromPath(parsedUrl.pathname);
    if (proxyFromPath) {
        prxIP = proxyFromPath;
    }
    
    const pxipMatch = parsedUrl.pathname.match(/^\/(.+[:=-]\d+)$/);
    if (pxipMatch) globalThis.pxip = pxipMatch[1];

    wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
    });
});

wss.on('connection', (ws, request) => {
    let addressLog = "", portLog = "";
    const log = (info, event) => console.log(`[${addressLog}:${portLog}] ${info}`, event || "");

    let hasParsedHeader = false;
    let isDNS = false;

    // Membaca initial data protocol jika disematkan di Sec-WebSocket-Protocol header (Early Data)
    const earlyDataHeader = request.headers['sec-websocket-protocol'] || "";
    if (earlyDataHeader) {
        try {
            const decoded = Buffer.from(earlyDataHeader.replace(/-/g, "+").replace(/_/g, "/"), 'base64');
            if (decoded.length > 0) {
                processClientChunk(decoded);
            }
        } catch (e) {
            console.error("Early data extraction error:", e.message);
        }
    }

    async function processClientChunk(chunk) {
        const bufferChunk = new Uint8Array(chunk);
        
        if (!hasParsedHeader) {
            try {
                const protocol = await detectProtocol(bufferChunk);
                let protocolHeader;

                if (protocol === PROTOCOLS.P1) protocolHeader = parseP1Header(bufferChunk);
                else if (protocol === PROTOCOLS.P2) protocolHeader = parseP2Header(bufferChunk);
                else if (protocol === PROTOCOLS.P4) protocolHeader = await parseP4Header(bufferChunk);
                else if (protocol === PROTOCOLS.P3) protocolHeader = parseP3Header(bufferChunk);
                else throw new Error("Unknown Protocol!");

                addressLog = protocolHeader.addressRemote;
                portLog = protocolHeader.portRemote + ' -> ' + (protocolHeader.isUDP ? "UDP" : "TCP");
                if (protocolHeader.hasError) throw new Error(protocolHeader.message);

                if (protocolHeader.isUDP) {
                    if (protocolHeader.portRemote === DNS_PORT) isDNS = true;
                    else throw new Error("UDP only support for DNS port 53");
                }

                hasParsedHeader = true;

                if (isDNS) {
                    handleUDPOutbound(Buffer.from(protocolHeader.rawClientData), ws, protocolHeader.version, log);
                } else {
                    handleTCPOutbound(protocolHeader.addressRemote, protocolHeader.portRemote, protocolHeader.rawClientData, ws, protocolHeader.version, log);
                }
            } catch (err) {
                log("Header routing compilation error: " + err.message);
                ws.close();
            }
        } else {
            if (isDNS) {
                handleUDPOutbound(chunk, ws, null, log);
            }
        }
    }

    ws.on('message', (message) => {
        const chunk = Buffer.isBuffer(message) ? message : Buffer.from(message);
        processClientChunk(chunk);
    });

    ws.on('error', (err) => {
        log("WebSocket transmission link failure: " + err.message);
    });
});

// Jalankan Gateway server
server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Gateway server running on port ${PORT}`);
});
