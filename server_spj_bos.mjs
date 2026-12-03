#!/usr/bin/env node
/**
 * Server Lokal Cadangan Berbasis Node.js Murni (Linux, macOS, Windows)
 * Digunakan otomatis bila python3 tidak tersedia di sistem.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_REAL = fs.realpathSync(APP_DIR);
const MAIN_HTML_FILE = 'aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html';
const DATA_DIR = path.join(APP_DIR, 'data_lokal');
const DB_FILE_PATH = path.join(DATA_DIR, 'database_spj_bos.json');
const DB_BAK_FILE_PATH = path.join(DATA_DIR, 'database_spj_bos.bak.json');
const SEC_META_FILE_PATH = path.join(DATA_DIR, 'vault_meta_spj_bos.json');
const MAX_POST_BYTES = 157286400;

const portArgIdx = process.argv.findIndex(a => a === '--port' || a === '-p');
const PORT = portArgIdx >= 0 && process.argv[portArgIdx + 1] ? Number(process.argv[portArgIdx + 1]) : 5784;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.htm': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.pdf': 'application/pdf'
};

function resolveSafeFilePath(rawUrl) {
    const pathOnly = String(rawUrl || '/').split('?')[0].split('#')[0];
    let decoded;
    try {
        decoded = decodeURIComponent(pathOnly);
    } catch {
        return { status: 400, filePath: null };
    }
    if (decoded.includes('\0')) return { status: 403, filePath: null };
    let rel = decoded.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!rel || rel.toLowerCase() === 'index.html') rel = MAIN_HTML_FILE;

    const candidate = path.resolve(APP_DIR, rel);
    if (candidate !== ROOT_REAL && !candidate.startsWith(ROOT_REAL + path.sep)) {
        return { status: 403, filePath: null };
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { status: 200, filePath: candidate };
    }
    return { status: 404, filePath: null };
}

function saveAtomicJsonBytes(targetPath, backupPath, buf) {
    if (!buf || buf.length < 2) return { ok: false, error: 'Payload JSON kosong.' };
    if (buf.length > MAX_POST_BYTES) return { ok: false, error: 'Ukuran database melebihi batas 150 MB.' };
    const text = buf.toString('utf8').trim();
    if (!text.startsWith('{') || !text.endsWith('}')) {
        return { ok: false, error: 'Format bukan objek JSON yang sah.' };
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${targetPath}.tmp`;
    fs.writeFileSync(tmpPath, buf);
    if (backupPath && fs.existsSync(targetPath)) {
        try { fs.copyFileSync(targetPath, backupPath); } catch {}
    }
    fs.renameSync(tmpPath, targetPath);
    return { ok: true, bytes: buf.length };
}

function sendPayload(res, status, contentType, bodyBuf, headOnly = false) {
    res.writeHead(status, {
        'Content-Type': contentType,
        'Content-Length': bodyBuf.length,
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'no-referrer',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Connection': 'close'
    });
    res.end(headOnly ? undefined : bodyBuf);
}

const server = http.createServer((req, res) => {
    const method = (req.method || 'GET').toUpperCase();
    const cleanPath = String(req.url || '/').split('?')[0].toLowerCase();
    const headOnly = method === 'HEAD';

    if (method === 'GET' || headOnly) {
        if (cleanPath === '/health') {
            return sendPayload(res, 200, 'text/plain; charset=utf-8', Buffer.from('SPJ_BOS_OK'), headOnly);
        }
        if (cleanPath === '/api/db') {
            const buf = fs.existsSync(DB_FILE_PATH) ? fs.readFileSync(DB_FILE_PATH) : Buffer.from('{"exists":false}');
            return sendPayload(res, 200, 'application/json; charset=utf-8', buf, headOnly);
        }
        if (cleanPath === '/api/sec-meta') {
            const buf = fs.existsSync(SEC_META_FILE_PATH) ? fs.readFileSync(SEC_META_FILE_PATH) : Buffer.from('{"exists":false}');
            return sendPayload(res, 200, 'application/json; charset=utf-8', buf, headOnly);
        }
        if (cleanPath === '/vendor-status.js') {
            const ready = ['tailwindcss.js', 'xlsx.full.min.js', 'exceljs.min.js', 'pdf.min.js']
                .every(f => fs.existsSync(path.join(APP_DIR, 'vendor', f)));
            const js = Buffer.from(`window.__OFFLINE_VENDOR_READY = ${ready ? 'true' : 'false'};`);
            return sendPayload(res, 200, 'application/javascript; charset=utf-8', js, headOnly);
        }
        const { status, filePath } = resolveSafeFilePath(req.url);
        if (status === 200 && filePath) {
            const ext = path.extname(filePath).toLowerCase();
            const mime = MIME_TYPES[ext] || 'application/octet-stream';
            return sendPayload(res, 200, mime, fs.readFileSync(filePath), headOnly);
        }
        if (cleanPath === '/favicon.ico') {
            return sendPayload(res, 204, 'image/x-icon', Buffer.alloc(0), true);
        }
        const msg = status === 403 ? '403 Forbidden' : (status === 400 ? '400 Bad Request' : '404 Not Found');
        return sendPayload(res, status, 'text/plain; charset=utf-8', Buffer.from(msg), headOnly);
    }

    if (method === 'POST' && (cleanPath === '/api/db' || cleanPath === '/api/sec-meta')) {
        const chunks = [];
        let total = 0;
        req.on('data', chunk => {
            total += chunk.length;
            if (total <= MAX_POST_BYTES + 1024) chunks.push(chunk);
        });
        req.on('end', () => {
            if (total > MAX_POST_BYTES) {
                return sendPayload(res, 400, 'application/json; charset=utf-8', Buffer.from('{"ok":false,"error":"Melebihi 150 MB"}'));
            }
            const buf = Buffer.concat(chunks);
            const isDb = cleanPath === '/api/db';
            const out = saveAtomicJsonBytes(isDb ? DB_FILE_PATH : SEC_META_FILE_PATH, isDb ? DB_BAK_FILE_PATH : null, buf);
            if (!out.ok) {
                return sendPayload(res, 400, 'application/json; charset=utf-8', Buffer.from(JSON.stringify({ ok: false, error: out.error })));
            }
            return sendPayload(res, 200, 'application/json; charset=utf-8', Buffer.from(JSON.stringify({ ok: true, bytes: out.bytes, savedAt: new Date().toISOString() })));
        });
        return;
    }

    return sendPayload(res, 405, 'text/plain; charset=utf-8', Buffer.from('Method Not Allowed'));
});

server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
        console.log(`[INFO] Server di port ${PORT} sudah berjalan.`);
        process.exit(0);
    }
    console.error('[ERROR]', err);
    process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`\n[SPJ BOS TERPADU] Server Node.js aktif di http://localhost:${PORT}/ (Tekan Ctrl+C untuk berhenti)\n`);
});
