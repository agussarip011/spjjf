// ==================== CLOUDFLARE WORKER: API GUARD & STATIC ASSETS ====================
// Melayani aset statis SPA dari ./dist melalui binding env.ASSETS.
// Seluruh data keuangan sekolah tetap 100% privat di browser pengguna (IndexedDB / Backup JSON),
// tidak ada database publik yang terbuka tanpa autentikasi.

const SECURITY_HEADERS = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};

function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...SECURITY_HEADERS
        }
    });
}

export default {
    async fetch(request, env) {
        try {
            const url = new URL(request.url);
            const path = url.pathname;

            // Health check eksplisit untuk pemantauan & deteksi mode runtime oleh frontend
            if (path === '/health' || path === '/api/health') {
                return jsonResponse({
                    ok: true,
                    service: 'spj-bos-terpadu',
                    mode: 'cloudflare-workers',
                    storage: 'client-indexeddb'
                });
            }

            // Cegah SPA fallback mengembalikan HTML untuk rute /api/* desktop-only
            if (path.startsWith('/api/')) {
                return jsonResponse(
                    {
                        ok: false,
                        mode: 'cloudflare-workers',
                        error: 'Endpoint disk lokal tidak digunakan di mode Cloudflare Web. Penyimpanan aktif otomatis di IndexedDB browser.'
                    },
                    404
                );
            }

            return await env.ASSETS.fetch(request);
        } catch (err) {
            console.error(JSON.stringify({
                level: 'error',
                event: 'worker_fetch_error',
                message: err instanceof Error ? err.message : String(err)
            }));
            return jsonResponse({ ok: false, error: 'Terjadi kesalahan internal pada Worker.' }, 500);
        }
    }
};
