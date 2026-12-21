// ==================== AUTO-COMMIT & AUTO-PUSH AMAN KE GITHUB ====================
// Memeriksa sintaks JS, memblokir berkas sensitif/secret, lalu commit & push ke origin/main.
// Dipanggil lewat: `npm run push` atau klik dua kali `Push_GitHub.bat`.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const FORBIDDEN_PATHS = [
    /^data_lokal\//i,
    /^backup_arsip\//i,
    /^dist\//i,
    /^node_modules\//i,
    /^\.wrangler\//i,
    /^\.env/i,
    /^\.dev\.vars/i
];

const SECRET_REGEX = /(AIza[0-9A-Za-z\-_]{35}|sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{36}|CLOUDFLARE_API_TOKEN\s*=\s*['"]?[A-Za-z0-9_\-]{20,})/;

function run(cmd, args, extraEnv = {}) {
    return spawnSync(cmd, args, {
        cwd: ROOT,
        encoding: 'utf8',
        env: { ...process.env, ...extraEnv }
    });
}

function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function main() {
    const customMsg = process.argv.slice(2).join(' ').trim();
    const branchRes = run('git', ['branch', '--show-current']);
    const branch = (branchRes.stdout || '').trim() || 'main';

    console.log(`[1/5] Memeriksa perubahan di branch "${branch}"...`);
    const preStatus = run('git', ['status', '--porcelain']);
    if (preStatus.status !== 0) {
        console.error('Gagal memeriksa status Git:', preStatus.stderr);
        process.exit(1);
    }

    if (!(preStatus.stdout || '').trim()) {
        // Pastikan tidak ada commit lokal yang belum ter-push
        const ahead = run('git', ['rev-list', '--count', `origin/${branch}..HEAD`]);
        if (ahead.status === 0 && Number((ahead.stdout || '0').trim()) > 0) {
            console.log(`Ada ${ahead.stdout.trim()} commit lokal belum di-push. Mengirim ke GitHub...`);
            const p = run('git', ['push', 'origin', branch]);
            if (p.status !== 0) {
                console.error('Gagal push:', p.stderr || p.stdout);
                process.exit(1);
            }
            console.log('Selesai! Semua commit lokal kini sudah tersinkron di GitHub.');
            return;
        }
        console.log('Sudah sinkron dengan GitHub — tidak ada perubahan baru untuk di-push.');
        return;
    }

    console.log('[2/5] Memilih berkas perubahan (sesuai .gitignore)...');
    const addRes = run('git', ['add', '-A']);
    if (addRes.status !== 0) {
        console.error('Gagal staging berkas:', addRes.stderr);
        process.exit(1);
    }

    console.log('[3/5] Audit privasi, secret & sintaks JS...');
    const stagedList = (run('git', ['diff', '--cached', '--diff-filter=AM', '--name-only']).stdout || '')
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean);

    const violations = [];
    for (const rel of stagedList) {
        if (FORBIDDEN_PATHS.some(re => re.test(rel))) {
            violations.push(`Berkas terlarang ikut ter-stage: ${rel}`);
            continue;
        }
        const full = path.join(ROOT, rel);
        if (!fs.existsSync(full) || !fs.statSync(full).isFile()) continue;

        if (/\.(js|mjs)$/i.test(rel) && !rel.startsWith('vendor/') && !rel.endsWith('.min.js')) {
            const chk = run(process.execPath, ['--check', full]);
            if (chk.status !== 0) {
                violations.push(`Error sintaks JS di ${rel}: ${(chk.stderr || '').trim().split('\n')[0]}`);
            }
        }

        if (!rel.startsWith('vendor/') && !/\.(exe|woff2?|ttf|png|jpe?g|ico|min\.js)$/i.test(rel) && rel !== 'package-lock.json') {
            if (fs.statSync(full).size < 2_000_000) {
                const txt = fs.readFileSync(full, 'utf8');
                if (SECRET_REGEX.test(txt)) {
                    violations.push(`Terdeteksi kemungkinan API key / secret di ${rel}`);
                }
            }
        }
    }

    if (violations.length > 0) {
        run('git', ['reset']);
        console.error('\nPUSH DIBATALKAN DEMI KEAMANAN:');
        violations.forEach(v => console.error(' - ' + v));
        process.exit(1);
    }

    const msg = customMsg || `update: sinkron otomatis ${nowStamp()}`;
    console.log(`[4/5] Commit: "${msg}"...`);
    const cRes = run('git', ['commit', '-m', msg], { SKIP_AUTO_PUSH_HOOK: '1' });
    if (cRes.status !== 0) {
        console.error('Gagal commit:', cRes.stderr || cRes.stdout);
        process.exit(1);
    }

    console.log(`[5/5] Push ke origin/${branch}...`);
    const pRes = run('git', ['push', 'origin', branch]);
    if (pRes.status !== 0) {
        console.error('Gagal push ke GitHub:', pRes.stderr || pRes.stdout);
        console.error('Periksa koneksi internet atau login GitHub Anda. Commit lokal sudah aman tersimpan.');
        process.exit(1);
    }

    const head = (run('git', ['log', '-n', '1', '--oneline']).stdout || '').trim();
    console.log(`\nBERHASIL! Ter-push ke GitHub: ${head}`);
}

main();
