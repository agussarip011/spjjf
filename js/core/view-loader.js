// ==================== PEMUAT PARSIAL VIEW HTML (LOCALHOST MODULAR) ====================
const APP_VIEW_MODULES = [
    'views/dashboard.html',
    'views/spj.html',
    'views/konsumsi.html',
    'views/honor.html',
    'views/transpor.html',
    'views/profil.html'
];

function renderViewLoaderNotice(title, htmlBody, showRetry = false) {
    const mainEl = document.getElementById('app-main');
    if (!mainEl) return;
    mainEl.innerHTML = `
        <div id="file-protocol-warning" class="max-w-2xl mx-auto my-8 bg-white rounded-2xl shadow-md border border-amber-300 p-6 space-y-3 text-slate-800">
            <div class="flex items-center gap-3 text-amber-700">
                <div class="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                    <i class="fa-solid fa-triangle-exclamation text-lg"></i>
                </div>
                <h2 class="font-extrabold text-base sm:text-lg">${title}</h2>
            </div>
            <div class="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-2">${htmlBody}</div>
            ${showRetry ? '<button type="button" onclick="window.location.reload()" class="px-4 py-2 rounded-xl bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-xs font-bold cursor-pointer"><i class="fa-solid fa-rotate-right mr-1.5"></i>Muat Ulang Halaman</button>' : ''}
        </div>`;
}

async function loadAppViews() {
    if (window.location.protocol === 'file:') {
        renderViewLoaderNotice(
            'Buka Aplikasi Melalui Shortcut Desktop / Localhost',
            `<p>Aplikasi SPJ BOS Terpadu versi modular tidak dapat memuat komponen HTML saat dibuka langsung lewat protokol <code>file:///</code> karena pembatasan keamanan browser.</p>
             <p class="font-semibold text-slate-800">Silakan tutup tab ini lalu jalankan <strong>Buka_SPJ_BOS.bat</strong> (atau shortcut Desktop) agar aplikasi berjalan normal di <code>http://localhost:5784/</code>.</p>`
        );
        return false;
    }

    try {
        const urls = [...APP_VIEW_MODULES, 'views/modals.html'];
        const responses = await Promise.all(urls.map(url => fetch(url, { cache: 'no-store' })));
        responses.forEach((res, idx) => {
            if (!res.ok) throw new Error(`Gagal memuat ${urls[idx]} (HTTP ${res.status})`);
        });
        const htmlTexts = await Promise.all(responses.map(r => r.text()));

        const mainEl = document.getElementById('app-main');
        const shellEl = document.getElementById('app-shell');
        if (!mainEl || !shellEl) throw new Error('Container #app-main atau #app-shell tidak ditemukan.');

        mainEl.innerHTML = '';
        for (let i = 0; i < APP_VIEW_MODULES.length; i++) {
            mainEl.insertAdjacentHTML('beforeend', htmlTexts[i]);
        }
        if (!document.getElementById('modal-pick-draft')) {
            shellEl.insertAdjacentHTML('afterend', htmlTexts[APP_VIEW_MODULES.length]);
        }
        return true;
    } catch (err) {
        renderViewLoaderNotice(
            'Gagal Memuat Tampilan Aplikasi',
            `<p>Pastikan server lokal <strong>server_spj_bos.ps1</strong> berjalan aktif dan folder <code>views/</code> lengkap.</p>
             <p class="font-mono text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">${esc(err?.message || String(err))}</p>`,
            true
        );
        return false;
    }
}
