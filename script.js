/* ============================================
   SCRIPT.JS — ADITYA OSINT
   Multi‑proxy with real‑time status & broad proxy list
   ============================================ */

// ===== MATRIX BACKGROUND (unchanged) =====
(function initMatrix() {
    const matrixBg = document.getElementById('matrixBg');
    const chars = "01010101010101010101010101ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$+-*/=%\"'#&_(),.;:?!\\|{}<>[]^~";
    const colCount = Math.floor(window.innerWidth / 20);
    for (let i = 0; i < colCount; i++) {
        const col = document.createElement('div');
        col.classList.add('matrix-column');
        col.style.left = `${(i / colCount) * 100}%`;
        const duration = 15 + Math.random() * 20;
        const delay = Math.random() * 5;
        col.style.animationDuration = `${duration}s`;
        col.style.animationDelay = `${delay}s`;
        const charCount = 20 + Math.floor(Math.random() * 20);
        for (let j = 0; j < charCount; j++) {
            const el = document.createElement('div');
            el.classList.add('matrix-char');
            el.textContent = chars[Math.floor(Math.random() * chars.length)];
            el.style.animationDelay = `${Math.random() * 2}s`;
            col.appendChild(el);
        }
        matrixBg.appendChild(col);
    }
    for (let i = 0; i < 60; i++) {
        const p = document.createElement('div');
        p.classList.add('particle');
        const size = Math.random() * 6 + 3;
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.left = Math.random() * 100 + 'vw';
        p.style.animationDuration = Math.random() * 5 + 4 + 's';
        p.style.animationDelay = Math.random() * 5 + 's';
        document.body.appendChild(p);
    }
    for (let i = 0; i < 30; i++) {
        const line = document.createElement('div');
        line.classList.add('matrix-line');
        line.style.left = Math.random() * 100 + 'vw';
        line.style.height = Math.random() * 80 + 40 + 'px';
        line.style.animationDuration = Math.random() * 3 + 3 + 's';
        line.style.animationDelay = Math.random() * 3 + 's';
        document.body.appendChild(line);
    }
})();

// ===== EXPANDED PROXY LIST (8 free proxies) =====
const PROXIES = [
    'https://api.allorigins.win/raw?url=',        // very reliable
    'https://corsproxy.io/?',                      // simple & fast
    'https://cors-anywhere.herokuapp.com/',        // sometimes requires origin header, but we try
    'https://thingproxy.freeboard.io/fetch/',      // often works
    'https://proxy.cors.sh/',                      // newer, works well
    'https://cors.bridged.cc/',                    // another good option
    'https://cors-proxy.htmldriven.com/?url=',    // HTMLDriven proxy
    'https://cors.eu.org/?url='                   // additional fallback
];

// ===== FETCH WITH PROXY FALLBACK & STATUS =====
async function fetchWithProxies(targetUrl) {
    // Shuffle to avoid always hitting the same proxy first
    const shuffled = [...PROXIES].sort(() => Math.random() - 0.5);
    const errors = [];

    for (const proxyBase of shuffled) {
        const proxyUrl = proxyBase + encodeURIComponent(targetUrl);
        // Update status message (shown in the loading area)
        const statusEl = document.querySelector('.loading p');
        if (statusEl) {
            statusEl.textContent = `Trying proxy: ${proxyBase.replace(/^https?:\/\//, '').slice(0, 30)}…`;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout

        try {
            const res = await fetch(proxyUrl, { signal: controller.signal });
            clearTimeout(timeoutId);

            if (!res.ok) {
                throw new Error(`HTTP ${res.status} – ${res.statusText}`);
            }

            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (parseErr) {
                throw new Error(`Proxy returned non‑JSON: ${text.slice(0, 80)}${text.length > 80 ? '…' : ''}`);
            }

            if (data && typeof data === 'object' && data.error) {
                throw new Error(data.error);
            }

            // Success!
            return data;
        } catch (err) {
            clearTimeout(timeoutId);
            console.warn(`Proxy ${proxyBase} failed:`, err.message);
            errors.push(`${proxyBase} → ${err.message}`);
            // Continue to next proxy
        }
    }

    // All proxies failed – build a readable error summary
    const summary = errors.join('\n');
    throw new Error(`All proxies failed.\nLast errors:\n${summary}`);
}

// ===== LOOKUP FUNCTION =====
async function lookup() {
    const input = document.getElementById('mobile');
    const term = input.value.trim();

    if (!term || !/^\d{10}$/.test(term)) {
        alert('Please enter a valid 10-digit number');
        return;
    }

    const resultDiv = document.getElementById('result');
    resultDiv.style.display = 'block';
    // Show loading with a status message container
    resultDiv.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>Connecting to proxy servers…</p>
        </div>
    `;

    const targetApi = `http://69.62.84.105:7000/api/search?num=${term}`;

    try {
        const data = await fetchWithProxies(targetApi);

        // Success
        resultDiv.innerHTML = `
            <div class="result-header">
                <h3 class="result-title">
                    <span>📱</span> Lookup Results for ${term}
                </h3>
                <div class="result-actions">
                    <button onclick="exportData()">📥 Export</button>
                    <button onclick="clearResults()">🗑️ Clear</button>
                </div>
            </div>
            <div class="result-content">
                <pre>${JSON.stringify(data, null, 2)}</pre>
            </div>
        `;
    } catch (err) {
        console.error('Lookup error:', err);
        // Show a user‑friendly error with a retry button
        resultDiv.innerHTML = `
            <div class="result-header">
                <h3 class="result-title">⚠️ Request Failed</h3>
                <div class="result-actions">
                    <button onclick="clearResults()">🗑️ Clear</button>
                </div>
            </div>
            <div class="result-content">
                <p style="color: var(--error);">
                    <strong>Could not fetch data.</strong><br />
                    ${err.message.replace(/\n/g, '<br>') || 'Unknown error.'}
                </p>
                <p style="color: var(--text-secondary); margin-top: 10px; font-size: 0.9rem;">
                    Suggestions:<br />
                    • Check that you entered a valid 10‑digit number.<br />
                    • The API server might be temporarily offline.<br />
                    • If you’re behind a strict firewall, try using a VPN.<br />
                    <button onclick="lookup()" style="margin-top: 12px; padding: 8px 20px; background: var(--primary-dark); color: #fff; border: none; border-radius: 8px; cursor: pointer;">🔄 Retry</button>
                </p>
            </div>
        `;
    }
}

// ===== EXPORT & CLEAR (unchanged) =====
function exportData() {
    const resultDiv = document.getElementById('result');
    const pre = resultDiv.querySelector('pre');
    if (!pre) return;
    const data = pre.textContent;
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `osint-lookup-${document.getElementById('mobile').value}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function clearResults() {
    const resultDiv = document.getElementById('result');
    resultDiv.style.display = 'none';
    resultDiv.innerHTML = '';
    document.getElementById('mobile').value = '';
}

document.getElementById('mobile').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') lookup();
});        }
    }

    // If we get here, all proxies failed
    throw new Error(lastError ? lastError.message : 'All CORS proxies failed. Please check your network or try again later.');
}

// ===== LOOKUP FUNCTION =====
async function lookup() {
    const input = document.getElementById('mobile');
    const term = input.value.trim();

    if (!term || !/^\d{10}$/.test(term)) {
        alert('Please enter a valid 10-digit number');
        return;
    }

    const resultDiv = document.getElementById('result');
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>Scanning databases for information...</p>
        </div>
    `;

    const targetApi = `http://69.62.84.105:7000/api/search?num=${term}`;

    try {
        const data = await fetchWithProxies(targetApi);

        // Success: display the result
        resultDiv.innerHTML = `
            <div class="result-header">
                <h3 class="result-title">
                    <span>📱</span> Lookup Results for ${term}
                </h3>
                <div class="result-actions">
                    <button onclick="exportData()">📥 Export</button>
                    <button onclick="clearResults()">🗑️ Clear</button>
                </div>
            </div>
            <div class="result-content">
                <pre>${JSON.stringify(data, null, 2)}</pre>
            </div>
        `;
    } catch (err) {
        console.error('Lookup error:', err);
        // Show a user‑friendly error with a retry hint
        resultDiv.innerHTML = `
            <div class="result-header">
                <h3 class="result-title">⚠️ Request Failed</h3>
                <div class="result-actions">
                    <button onclick="clearResults()">🗑️ Clear</button>
                </div>
            </div>
            <div class="result-content">
                <p style="color: var(--error);">
                    <strong>Could not fetch data.</strong><br />
                    ${err.message || 'Unknown error.'}
                </p>
                <p style="color: var(--text-secondary); margin-top: 10px; font-size: 0.9rem;">
                    Suggestions:<br />
                    • Double‑check the number and try again.<br />
                    • The API server might be temporarily offline.<br />
                    • If you’re behind a strict firewall, try using a VPN.<br />
                    <button onclick="lookup()" style="margin-top: 12px; padding: 8px 20px; background: var(--primary-dark); color: #fff; border: none; border-radius: 8px; cursor: pointer;">🔄 Retry</button>
                </p>
            </div>
        `;
    }
}

// ===== EXPORT =====
function exportData() {
    const resultDiv = document.getElementById('result');
    const pre = resultDiv.querySelector('pre');
    if (!pre) return;

    const data = pre.textContent;
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `osint-lookup-${document.getElementById('mobile').value}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ===== CLEAR =====
function clearResults() {
    const resultDiv = document.getElementById('result');
    resultDiv.style.display = 'none';
    resultDiv.innerHTML = '';
    document.getElementById('mobile').value = '';
}

// ===== ENTER KEY =====
document.getElementById('mobile').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') lookup();
});
