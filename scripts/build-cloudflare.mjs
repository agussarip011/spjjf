// ==================== SKRIP BUILD AMAN UNTUK CLOUDFLARE WORKERS ====================
// Menyalin HANYA aset frontend publik (allowlist ketat) ke folder ./dist
// dan memastikan ZERO berkas sensitif sekolah (data_lokal/, backup_arsip/, *.exe, *.json) ikut terunggah.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const MAX_ASSET_BYTES = 25 * 1024 * 1024; // Batas maksimum 25 MiB per file Workers Static Assets

const ALLOWLIST_FILES = [
    { src: 'aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html', dest: 'index.html' },
    { src: 'vendor-status.js', dest: 'vendor-status.js' },
    { src: '_headers', dest: '_headers' }
];

const ALLOWLIST_DIRS = ['css', 'js', 'views', 'vendor'];

const FORBIDDEN_PATTERNS = [
    /data_lokal/i,
    /backup_arsip/i,
    /\.git(\/|\\|$)/i,
    /\.agents(\/|\\|$)/i,
    /\.env/i,
    /\.dev\.vars/i,
    /\.exe$/i,
    /\.rs$/i,
    /\.ps1$/i,
    /\.bat$/i,
    /\.sh$/i,
    /\.py$/i,
    /\.tmp$/i,
    /\.log$/i,
    /\.json$/i,
    /database_spj_bos/i
];

function copyDirRecursive(srcDir, destDir) {
    if (!fs.existsSync(srcDir)) {
        throw new Error(`Direktori sumber wajib tidak ditemukan: ${srcDir}`);
    }
    fs.mkdirSync(destDir, { recursive: true });
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
        const srcPath = path.join(srcDir, entry.name);
        const destPath = path.join(destDir, entry.name);
        if (entry.isDirectory()) {
            copyDirRecursive(srcPath, destPath);
        } else if (entry.isFile()) {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function collectFiles(dir, baseDir = dir, acc = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            collectFiles(full, baseDir, acc);
        } else if (entry.isFile()) {
            const rel = path.relative(baseDir, full).replace(/\\/g, '/');
            const size = fs.statSync(full).size;
            acc.push({ rel, size });
        }
    }
    return acc;
}

function runVerify(files) {
    const violations = [];
    let totalBytes = 0;
    let largest = { rel: '', size: 0 };

    for (const f of files) {
        totalBytes += f.size;
        if (f.size > largest.size) largest = f;
        if (f.size > MAX_ASSET_BYTES) {
            violations.push(`Ukuran melebihi batas 25 MiB Cloudflare: ${f.rel} (${(f.size / 1048576).toFixed(2)} MiB)`);
        }
        for (const pat of FORBIDDEN_PATTERNS) {
            if (pat.test(f.rel)) {
                violations.push(`Berkas terlarang/sensitif terdeteksi di dist/: ${f.rel}`);
                break;
            }
        }
    }

    const required = ['index.html', '_headers', 'vendor-status.js', 'css/app.css', 'views/dashboard.html', 'js/boot.js', 'js/core/web-storage-adapter.js'];
    const relSet = new Set(files.map(f => f.rel));
    for (const r of required) {
        if (!relSet.has(r)) violations.push(`Berkas wajib hilang dari dist/: ${r}`);
    }

    if (violations.length > 0) {
        console.error('AUDIT DIST GAGAL:');
        violations.forEach(v => console.error(' - ' + v));
        process.exit(1);
    }

    console.log(JSON.stringify({
        ok: true,
        distDir: DIST,
        fileCount: files.length,
        totalMB: Number((totalBytes / 1048576).toFixed(2)),
        largestFile: largest.rel,
        largestMB: Number((largest.size / 1048576).toFixed(3)),
        privacyAudit: 'PASSED (0 berkas sensitif)'
    }, null, 2));
}

const verifyOnly = process.argv.includes('--verify-only');
if (!verifyOnly) {
    fs.rmSync(DIST, { recursive: true, force: true });
    fs.mkdirSync(DIST, { recursive: true });

    for (const item of ALLOWLIST_FILES) {
        const srcPath = path.join(ROOT, item.src);
        if (!fs.existsSync(srcPath)) {
            throw new Error(`Berkas sumber wajib tidak ditemukan: ${item.src}`);
        }
        fs.copyFileSync(srcPath, path.join(DIST, item.dest));
    }
    for (const dirName of ALLOWLIST_DIRS) {
        copyDirRecursive(path.join(ROOT, dirName), path.join(DIST, dirName));
    }
}

if (!fs.existsSync(DIST)) {
    console.error('Folder dist/ belum ada. Jalankan `npm run build` terlebih dahulu.');
    process.exit(1);
}

runVerify(collectFiles(DIST));
