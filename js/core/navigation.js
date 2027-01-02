// ==================== NAVIGASI UTAMA, VIEW TRANSITIONS & COMMAND PALETTE PINTAR ====================
const MAIN_NAV_META = {
    dashboard: { label: 'Dashboard', icon: 'fa-table-columns', subtitle: 'Ringkasan realisasi BKU & kesiapan SPJ' },
    spj: { label: 'Import BKU & SPJ', icon: 'fa-file-invoice-dollar', subtitle: 'Impor BKU ARKAS & kelola paket SPJ' },
    konsumsi: { label: 'Konsumsi & Rapat', icon: 'fa-utensils', subtitle: 'Undangan, daftar hadir, notulen & foto' },
    honor: { label: 'Honor, Jasa & Daya', icon: 'fa-money-check-dollar', subtitle: 'Guru, Tukang, Ekskul, Kuota & Listrik' },
    transpor: { label: 'Transpor & SPPD', icon: 'fa-route', subtitle: 'Bukti transpor, SPT & SPPD Visum' },
    pemeliharaan: { label: 'Paket Pemeliharaan', icon: 'fa-screwdriver-wrench', subtitle: 'Upah tukang, bahan & dokumentasi' },
    pendukung: { label: 'Data Pendukung', icon: 'fa-file-invoice', subtitle: 'Rekap pajak NTPN & 12 Komponen BOSP' },
    profil: { label: 'Profil & Pegawai', icon: 'fa-gear', subtitle: 'Kop 2 logo, guru, ekskul & keamanan' }
};

let dashboardChartMode = 'bulan';
let _smartCmdScope = 'all';
let _smartCmdActiveIdx = 0;
let _smartCmdCurrentItems = [];

function runWithSpaViewTransition(mutatorFn, focusTargetId = null) {
    // Eksekusi instan & bersih tanpa ghosting overlap antar modul
    mutatorFn();
    if (focusTargetId) document.getElementById(focusTargetId)?.focus({ preventScroll: true });
}

const HEADER_MONTH_SCOPED_MODULES = new Set(['spj', 'konsumsi', 'honor', 'transpor']);

function _detectActiveMainModule() {
    const mods = ['dashboard', 'spj', 'konsumsi', 'honor', 'transpor', 'pemeliharaan', 'pendukung', 'profil'];
    for (const m of mods) {
        const el = document.getElementById('mod-' + m);
        if (el && !el.classList.contains('hidden')) return m;
    }
    return 'dashboard';
}

function syncHeaderMonthPillUI(forcedMod = '') {
    const wrap = document.getElementById('wrap-header-month');
    const pill = document.getElementById('header-active-month-pill');
    const lbl = document.getElementById('header-active-month-label');
    const dd = document.getElementById('header-month-dropdown');
    const listEl = document.getElementById('header-month-dropdown-list');
    if (!pill || !lbl || typeof appState === 'undefined') return;

    const activeMod = forcedMod || _detectActiveMainModule();
    const showInHeader = HEADER_MONTH_SCOPED_MODULES.has(activeMod);
    if (wrap) {
        wrap.className = showInHeader ? 'relative hidden xl:inline-block' : 'relative hidden';
    }
    if (!showInHeader) {
        dd?.classList.add('hidden');
        pill.setAttribute('aria-expanded', 'false');
        return;
    }

    const mk = appState.activeMonth || 'all';
    const text = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(mk) : mk;
    lbl.textContent = mk === 'all' ? 'Semua Bulan' : text;
    if (mk === 'all') {
        pill.className = 'inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 text-[11.5px] font-semibold cursor-pointer transition';
        pill.title = 'Menampilkan Semua Bulan di modul kerja (Klik untuk ganti bulan)';
    } else {
        pill.className = 'inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-blue-50/70 hover:bg-blue-50 border border-[#0d5da6]/35 text-[#0d5da6] text-[11.5px] font-semibold cursor-pointer transition';
        pill.title = `Modul kerja sedang disaring ke ${text} (Klik untuk ganti bulan atau kembali ke Semua Bulan)`;
    }

    if (listEl && typeof getAvailableMonths === 'function') {
        const months = getAvailableMonths();
        const itemsHtml = [
            `<button type="button" onclick="selectHeaderMonthFilter('all')" class="w-full px-3 py-1.5 text-left flex items-center justify-between gap-2 cursor-pointer transition ${mk === 'all' ? 'bg-blue-50 text-[#0d5da6] font-bold' : 'text-slate-700 hover:bg-slate-50 font-medium'}"><span>Semua Bulan</span>${mk === 'all' ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}</button>`
        ];
        if (months.length > 0) {
            itemsHtml.push('<div class="my-1 border-t border-slate-100"></div>');
            months.forEach(mKey => {
                const isAct = mk === mKey;
                const mLbl = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(mKey) : mKey;
                itemsHtml.push(
                    `<button type="button" onclick="selectHeaderMonthFilter('${esc(mKey)}')" class="w-full px-3 py-1.5 text-left flex items-center justify-between gap-2 cursor-pointer transition ${isAct ? 'bg-blue-50 text-[#0d5da6] font-bold' : 'text-slate-700 hover:bg-slate-50 font-medium'}"><span>${esc(mLbl)}</span>${isAct ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}</button>`
                );
            });
        }
        listEl.innerHTML = itemsHtml.join('');
    }
}

function toggleHeaderMonthDropdown(ev = null) {
    if (ev) ev.stopPropagation();
    const dd = document.getElementById('header-month-dropdown');
    const pill = document.getElementById('header-active-month-pill');
    if (!dd) return;
    const willOpen = dd.classList.contains('hidden');
    document.getElementById('header-fy-dropdown')?.classList.add('hidden');
    document.getElementById('header-theme-dropdown')?.classList.add('hidden');
    if (willOpen) syncHeaderMonthPillUI();
    dd.classList.toggle('hidden', !willOpen);
    pill?.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function selectHeaderMonthFilter(monthKey) {
    document.getElementById('header-month-dropdown')?.classList.add('hidden');
    document.getElementById('header-active-month-pill')?.setAttribute('aria-expanded', 'false');
    if (typeof setActiveMonth === 'function') setActiveMonth(monthKey || 'all');
}

function handleHeaderMonthPillClick(ev = null) {
    toggleHeaderMonthDropdown(ev);
}

const SIDEBAR_PIN_KEY = 'spj_bos_sidebar_pinned_v1';
let _sidebarPeekTimer = null;
let _sidebarSuppressPeekUntil = 0;

function syncSidebarPinButtonUI() {
    const btn = document.getElementById('btn-sidebar-pin');
    const icon = document.getElementById('icon-sidebar-pin');
    if (!btn || !icon) return;
    const isPinned = !document.body.classList.contains('sidebar-collapsed');
    btn.setAttribute('aria-pressed', isPinned ? 'true' : 'false');
    if (isPinned) {
        btn.className = 'hidden lg:flex w-7 h-7 rounded-lg bg-white text-[#0d5da6] hover:bg-sky-50 items-center justify-center cursor-pointer transition shadow-sm';
        btn.title = 'Sidebar terkunci selalu muncul — klik untuk ubah ke mode Auto-Muncul';
        icon.style.transform = 'rotate(0deg)';
    } else {
        btn.className = 'hidden lg:flex w-7 h-7 rounded-lg bg-white/15 text-white hover:bg-white/25 items-center justify-center cursor-pointer transition';
        btn.title = 'Mode Auto-Muncul aktif — klik untuk mengunci agar selalu muncul';
        icon.style.transform = 'rotate(45deg)';
    }
    icon.style.transition = 'transform 0.18s ease';
}

function toggleSidebarPin(ev = null) {
    if (ev) ev.stopPropagation();
    const isPinnedNow = !document.body.classList.contains('sidebar-collapsed');
    const nextPinned = !isPinnedNow;
    try { localStorage.setItem(SIDEBAR_PIN_KEY, nextPinned ? '1' : '0'); } catch (_) {}
    toggleMainNavMenu(null, nextPinned);
    syncSidebarPinButtonUI();
    if (typeof toast === 'function') {
        toast(nextPinned ? 'Sidebar dikunci: selalu muncul.' : 'Mode Auto-Muncul aktif: arahkan kursor ke tepi kiri atau tombol titik tiga.', 'info');
    }
}

function setSidebarPeek(open) {
    if (window.innerWidth < 1024) return;
    if (open) {
        if (!document.body.classList.contains('sidebar-collapsed')) return;
        if (document.body.classList.contains('vault-locked')) return;
        if (Date.now() < _sidebarSuppressPeekUntil) return;
        if (_sidebarPeekTimer) { clearTimeout(_sidebarPeekTimer); _sidebarPeekTimer = null; }
        document.body.classList.add('sidebar-peek');
    } else {
        if (_sidebarPeekTimer) clearTimeout(_sidebarPeekTimer);
        _sidebarPeekTimer = setTimeout(() => {
            _sidebarPeekTimer = null;
            document.body.classList.remove('sidebar-peek');
        }, 260);
    }
}

function initSidebarHoverPeek() {
    if (window.__spjSidebarPeekBound) return;
    window.__spjSidebarPeekBound = true;

    try {
        const saved = localStorage.getItem(SIDEBAR_PIN_KEY);
        if (window.innerWidth >= 1024 && saved === '0') {
            document.body.classList.add('sidebar-collapsed');
        }
    } catch (_) {}

    let zone = document.getElementById('sidebar-hover-zone');
    if (!zone) {
        zone = document.createElement('div');
        zone.id = 'sidebar-hover-zone';
        zone.className = 'no-print';
        zone.title = 'Arahkan kursor ke sini untuk menampilkan menu';
        zone.setAttribute('aria-hidden', 'true');
        document.body.appendChild(zone);
    }

    const sidebar = document.getElementById('app-sidebar');
    const navBtn = document.getElementById('nav-hamburger-btn');

    zone.addEventListener('mouseenter', () => setSidebarPeek(true));
    navBtn?.addEventListener('mouseenter', () => setSidebarPeek(true));
    navBtn?.addEventListener('mouseleave', () => setSidebarPeek(false));
    sidebar?.addEventListener('mouseenter', () => {
        if (document.body.classList.contains('sidebar-collapsed')) {
            if (_sidebarPeekTimer) { clearTimeout(_sidebarPeekTimer); _sidebarPeekTimer = null; }
            document.body.classList.add('sidebar-peek');
        }
    });
    sidebar?.addEventListener('mouseleave', () => {
        if (document.body.classList.contains('sidebar-collapsed')) setSidebarPeek(false);
    });
    sidebar?.addEventListener('click', (e) => {
        if (document.body.classList.contains('sidebar-collapsed') && document.body.classList.contains('sidebar-peek')) {
            if (!e.target || !e.target.closest) return;
            const clickedParentSpj = e.target.closest('#main-nav-spj');
            if (clickedParentSpj) return;
            if (e.target.closest('.sidebar-nav-item') || e.target.closest('.sidebar-subnav-item')) {
                setTimeout(() => document.body.classList.remove('sidebar-peek'), 160);
            }
        }
    });
    syncSidebarPinButtonUI();
}

function toggleMainNavMenu(ev = null, forceOpen = null) {
    if (ev) ev.stopPropagation();
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const btn = document.getElementById('nav-hamburger-btn');
    const isDesktop = window.innerWidth >= 1024;

    if (isDesktop) {
        if (_sidebarPeekTimer) { clearTimeout(_sidebarPeekTimer); _sidebarPeekTimer = null; }
        const collapsedNow = document.body.classList.contains('sidebar-collapsed');
        const shouldOpen = forceOpen !== null ? Boolean(forceOpen) : collapsedNow;
        document.body.classList.remove('sidebar-peek');
        if (!shouldOpen) _sidebarSuppressPeekUntil = Date.now() + 600;
        document.body.classList.toggle('sidebar-collapsed', !shouldOpen);
        try { localStorage.setItem(SIDEBAR_PIN_KEY, shouldOpen ? '1' : '0'); } catch (_) {}
        sidebar?.classList.remove('mobile-open');
        backdrop?.classList.add('hidden');
        btn?.classList.toggle('open', shouldOpen);
        btn?.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
        syncSidebarPinButtonUI();
    } else {
        const openNow = Boolean(sidebar?.classList.contains('mobile-open'));
        const shouldOpen = forceOpen !== null ? Boolean(forceOpen) : !openNow;
        sidebar?.classList.toggle('mobile-open', shouldOpen);
        backdrop?.classList.toggle('hidden', !shouldOpen);
        btn?.classList.toggle('open', shouldOpen);
        btn?.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    }
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('#wrap-menu-cetak')) {
        document.getElementById('menu-cetak-dokumen')?.classList.add('hidden');
    }
    if (!e.target.closest('.month-dropdown-wrap')) {
        document.querySelectorAll('.month-dropdown-menu').forEach(m => m.classList.add('hidden'));
    }
    if (!e.target.closest('.honor-mode-dropdown-wrap')) {
        if (typeof closeHonorModeDropdown === 'function') closeHonorModeDropdown();
    }
    if (!e.target.closest('#wrap-header-month')) {
        document.getElementById('header-month-dropdown')?.classList.add('hidden');
        document.getElementById('header-active-month-pill')?.setAttribute('aria-expanded', 'false');
    }
    if (!e.target.closest('#wrap-header-fy')) {
        document.getElementById('header-fy-dropdown')?.classList.add('hidden');
    }
    if (!e.target.closest('#wrap-header-theme')) {
        document.getElementById('header-theme-dropdown')?.classList.add('hidden');
        document.getElementById('btn-header-theme')?.setAttribute('aria-expanded', 'false');
    }
});

// ==================== PEMILIH 6 TEMA RUANG KERJA (3 FIGMA + 3 ANTIGRAVITY) ====================
const SPJ_UI_THEME_KEY = 'spj_bos_ui_theme_v1';
const SPJ_UI_THEMES = [
    {
        id: 'figma-ui3',
        group: 'figma',
        name: 'Figma UI3 Clean',
        short: 'Figma UI3',
        desc: 'Default modern, biru institusi & kanvas netral',
        swatches: ['#0d5da6', '#f3f6fb', '#dbeafe'],
        metaColor: '#0d5da6'
    },
    {
        id: 'figma-figjam',
        group: 'figma',
        name: 'Figma Warm Canvas',
        short: 'Warm Paper',
        desc: 'Kertas hangat FigJam & sidebar charcoal lembut',
        swatches: ['#2b3446', '#f5f2eb', '#3b5bdb'],
        metaColor: '#2b3446'
    },
    {
        id: 'figma-blueprint',
        group: 'figma',
        name: 'Figma Dev Blueprint',
        short: 'Blueprint',
        desc: 'Mist teal bertekstur titik halus untuk audit teliti',
        swatches: ['#0f5f68', '#edf4f6', '#0e7490'],
        metaColor: '#0f5f68'
    },
    {
        id: 'agy-emerald',
        group: 'antigravity',
        name: 'Nusantara Sage',
        short: 'Sage Hijau',
        desc: 'Sejuk hijau bendahara, adem untuk hitung angka',
        swatches: ['#0f6b47', '#f0f6f3', '#107c41'],
        metaColor: '#0f6b47'
    },
    {
        id: 'agy-aurora',
        group: 'antigravity',
        name: 'Indigo Horizon',
        short: 'Indigo',
        desc: 'Lavender lembut & indigo eksekutif yang segar',
        swatches: ['#313b8e', '#f2f3fa', '#4338ca'],
        metaColor: '#313b8e'
    },
    {
        id: 'agy-dusk',
        group: 'antigravity',
        name: 'Twilight Lembur',
        short: 'Twilight',
        desc: 'Anti-silau lembut, nyaman mata untuk kerja malam',
        swatches: ['#182338', '#dfe6ef', '#1d5fa7'],
        metaColor: '#182338'
    }
];

function getActiveSpjUiThemeId() {
    let saved = '';
    try { saved = localStorage.getItem(SPJ_UI_THEME_KEY) || ''; } catch (_) {}
    const attr = document.documentElement?.getAttribute('data-spj-theme') || '';
    const candidate = saved || attr || 'figma-ui3';
    return SPJ_UI_THEMES.some(t => t.id === candidate) ? candidate : 'figma-ui3';
}

function renderHeaderThemeMenu() {
    const listEl = document.getElementById('header-theme-list');
    const curId = getActiveSpjUiThemeId();
    const curMeta = SPJ_UI_THEMES.find(t => t.id === curId) || SPJ_UI_THEMES[0];

    const swEl = document.getElementById('header-theme-swatch');
    if (swEl) swEl.style.background = curMeta.swatches[0];
    const badgeEl = document.getElementById('header-theme-active-badge');
    if (badgeEl) badgeEl.textContent = curMeta.short;
    if (!listEl) return;

    const renderGroup = (title, items) => `
        <div>
            <div class="px-1.5 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">${esc(title)}</div>
            <div class="space-y-1">
                ${items.map(t => {
                    const isAct = t.id === curId;
                    return `
                    <button type="button" onclick="applySpjUiTheme('${esc(t.id)}')" class="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 cursor-pointer transition border ${isAct ? 'bg-slate-50 border-slate-300 shadow-2xs' : 'bg-white hover:bg-slate-50 border-transparent hover:border-slate-200'}">
                        <span class="inline-flex items-center shrink-0 rounded-lg overflow-hidden border border-black/10 shadow-2xs" aria-hidden="true">
                            <span class="w-3.5 h-7" style="background:${t.swatches[0]}"></span>
                            <span class="w-3.5 h-7" style="background:${t.swatches[1]}"></span>
                            <span class="w-2.5 h-7" style="background:${t.swatches[2]}"></span>
                        </span>
                        <span class="min-w-0 flex-1">
                            <span class="block text-[12px] font-bold text-slate-800 leading-tight">${esc(t.name)}</span>
                            <span class="block text-[10.5px] text-slate-500 truncate mt-0.5">${esc(t.desc)}</span>
                        </span>
                        ${isAct ? '<i class="fa-solid fa-circle-check text-[#107c41] text-sm shrink-0"></i>' : '<span class="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"></span>'}
                    </button>`;
                }).join('')}
            </div>
        </div>`;

    const figmaThemes = SPJ_UI_THEMES.filter(t => t.group === 'figma');
    const agyThemes = SPJ_UI_THEMES.filter(t => t.group === 'antigravity');
    listEl.innerHTML = renderGroup('Referensi Figma (3 Tema)', figmaThemes)
        + renderGroup('Rekomendasi Antigravity (3 Tema)', agyThemes);
}

function applySpjUiTheme(themeId, silent = false) {
    const valid = SPJ_UI_THEMES.find(t => t.id === themeId) || SPJ_UI_THEMES[0];
    document.documentElement.setAttribute('data-spj-theme', valid.id);
    try { localStorage.setItem(SPJ_UI_THEME_KEY, valid.id); } catch (_) {}
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', valid.metaColor);
    renderHeaderThemeMenu();
    document.getElementById('header-theme-dropdown')?.classList.add('hidden');
    document.getElementById('btn-header-theme')?.setAttribute('aria-expanded', 'false');
    if (!silent && typeof toast === 'function') {
        toast(`Tema aktif: ${valid.name}.`, 'info');
    }
}

function toggleHeaderThemeDropdown(ev = null) {
    if (ev) ev.stopPropagation();
    document.getElementById('header-fy-dropdown')?.classList.add('hidden');
    const dd = document.getElementById('header-theme-dropdown');
    if (!dd) return;
    const willOpen = dd.classList.contains('hidden');
    if (willOpen) renderHeaderThemeMenu();
    dd.classList.toggle('hidden', !willOpen);
    document.getElementById('btn-header-theme')?.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function initSpjUiTheme() {
    applySpjUiTheme(getActiveSpjUiThemeId(), true);
}

const SPJ_SUBMENU_META = {
    import: { title: 'Smart Import BKU', icon: 'fa-cloud-arrow-up', sub: 'Unggah BKU & RKAS tahunan, distribusi 1-klik' },
    referensi: { title: 'Referensi BKU', icon: 'fa-table-list', sub: 'Filter Belanja/Pajak, kategori & Smart BNU' },
    transaksi: { title: 'Data Pendukung SIPLah', icon: 'fa-file-shield', sub: 'Workplan & paket pengadaan (7 sheet)' },
    penyedia: { title: 'Data Penyedia / Toko', icon: 'fa-store', sub: 'Daftar rekanan toko & CV penyedia SPJ' },
    rekonsiliasi: { title: 'Cek Sisa RKAS', icon: 'fa-magnifying-glass-dollar', sub: 'Deteksi kegiatan terlewat & sisa anggaran' }
};

let _activeSpjSubTab = 'import';

function setSpjSidebarSubmenuOpen(open) {
    const sub = document.getElementById('sidebar-spj-submenu');
    const btn = document.getElementById('main-nav-spj');
    const caret = document.getElementById('icon-spj-submenu-caret');
    if (sub) sub.classList.toggle('hidden', !open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (caret) caret.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
}

function toggleSpjSidebarMenu(ev = null) {
    if (ev) ev.stopPropagation();
    const spjSec = document.getElementById('mod-spj');
    const sub = document.getElementById('sidebar-spj-submenu');
    const isSpjVisible = Boolean(spjSec && !spjSec.classList.contains('hidden'));
    const isSubOpen = Boolean(sub && !sub.classList.contains('hidden'));
    if (!isSpjVisible) {
        setSpjSidebarSubmenuOpen(true);
        switchMainModule('spj');
        switchSpjTab(_activeSpjSubTab || 'import');
    } else {
        setSpjSidebarSubmenuOpen(!isSubOpen);
    }
}

function openSpjSubmenu(tab) {
    if (!window._isJumpingToBnu && typeof clearActiveBnuFocus === 'function') {
        clearActiveBnuFocus(false);
    }
    const validTabs = ['import', 'referensi', 'transaksi', 'penyedia', 'rekonsiliasi'];
    if (validTabs.includes(tab)) _activeSpjSubTab = tab;
    setSpjSidebarSubmenuOpen(true);
    const spjSec = document.getElementById('mod-spj');
    const isSpjVisible = Boolean(spjSec && !spjSec.classList.contains('hidden'));
    if (!isSpjVisible) {
        switchMainModule('spj');
    }
    switchSpjTab(tab);
    if (window.innerWidth < 1024) toggleMainNavMenu(null, false);
}

const HONOR_SUBMENU_META = {
    guru: { title: 'Honor Guru & Tendik', icon: 'fa-chalkboard-user', sub: 'Daftar penerimaan honorarium Guru/Tendik Honorer & SK Honor (1 Tahun)' },
    tukang: { title: 'Upah Tukang / Pekerja', icon: 'fa-hammer', sub: 'Daftar pembayaran upah tukang & pekerja pemeliharaan sekolah' },
    ekskul: { title: 'Honor Pembina Ekskul', icon: 'fa-medal', sub: 'Daftar honorarium pembina ekstrakurikuler, SK/Surat Tugas, jadwal, foto & sertifikat' },
    kuota: { title: 'Pulsa & Kuota Internet', icon: 'fa-wifi', sub: 'Bukti penerimaan & pengisian paket data / pulsa internet sekolah' },
    listrik: { title: 'Pembayaran Listrik (PLN)', icon: 'fa-bolt', sub: 'Tagihan listrik PLN (Pascabayar/Token), rincian kWh & lampiran bukti struk resmi' }
};

function setHonorSidebarSubmenuOpen(open) {
    const sub = document.getElementById('sidebar-honor-submenu');
    const btn = document.getElementById('main-nav-honor');
    const caret = document.getElementById('icon-honor-submenu-caret');
    if (sub) sub.classList.toggle('hidden', !open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (caret) caret.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
}

function syncHonorSidebarSubmenuUI(modeOverride = null) {
    const mode = ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(modeOverride || appState?.activeHonorMode)
        ? (modeOverride || appState.activeHonorMode)
        : 'guru';
    ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].forEach(k => {
        document.getElementById('honor-subnav-' + k)?.classList.toggle('active', k === mode);
    });
    const honorSec = document.getElementById('mod-honor');
    if (honorSec && !honorSec.classList.contains('hidden')) {
        const meta = HONOR_SUBMENU_META[mode] || HONOR_SUBMENU_META.guru;
        const curLbl = document.getElementById('nav-cur-mod-label');
        const curSub = document.getElementById('nav-cur-mod-subtitle');
        const curIcon = document.getElementById('nav-cur-mod-icon');
        if (curLbl) curLbl.textContent = meta.title;
        if (curSub) curSub.textContent = meta.sub;
        if (curIcon) curIcon.className = 'hidden';
    }
}

function toggleHonorSidebarMenu(ev = null) {
    if (ev) ev.stopPropagation();
    const honorSec = document.getElementById('mod-honor');
    const sub = document.getElementById('sidebar-honor-submenu');
    const isHonorVisible = Boolean(honorSec && !honorSec.classList.contains('hidden'));
    const isSubOpen = Boolean(sub && !sub.classList.contains('hidden'));
    if (!isHonorVisible) {
        setHonorSidebarSubmenuOpen(true);
        switchMainModule('honor');
        syncHonorSidebarSubmenuUI(appState.activeHonorMode || 'guru');
    } else {
        setHonorSidebarSubmenuOpen(!isSubOpen);
    }
}

function openHonorSubmenu(mode) {
    if (!window._isJumpingToBnu && typeof clearActiveBnuFocus === 'function') {
        clearActiveBnuFocus(false);
    }
    const valid = ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(mode) ? mode : 'guru';
    setHonorSidebarSubmenuOpen(true);
    const honorSec = document.getElementById('mod-honor');
    const isHonorVisible = Boolean(honorSec && !honorSec.classList.contains('hidden'));
    appState.activeHonorMode = valid;
    if (!isHonorVisible) {
        switchMainModule('honor');
    }
    if (typeof switchHonorMode === 'function') {
        switchHonorMode(valid);
    } else {
        syncHonorSidebarSubmenuUI(valid);
    }
    if (window.innerWidth < 1024) toggleMainNavMenu(null, false);
}

function _applySwitchMainModuleDOM(mod, preserveFocus = false) {
    if (!preserveFocus && !window._isJumpingToBnu && typeof clearActiveBnuFocus === 'function') {
        clearActiveBnuFocus(false);
    }
    ['dashboard', 'spj', 'konsumsi', 'honor', 'transpor', 'pemeliharaan', 'pendukung', 'profil'].forEach(m => {
        document.getElementById('mod-' + m)?.classList.toggle('hidden', m !== mod);
        const navBtn = document.getElementById('main-nav-' + m);
        if (navBtn) {
            if (m === 'spj' || m === 'honor') {
                navBtn.classList.remove('active');
                navBtn.classList.toggle('spj-parent-active', mod === m);
            } else {
                navBtn.classList.toggle('active', m === mod);
            }
        }
    });
    if (document.body) document.body.classList.toggle('mod-dashboard-active', mod === 'dashboard');
    setSpjSidebarSubmenuOpen(mod === 'spj');
    setHonorSidebarSubmenuOpen(mod === 'honor');
    const meta = MAIN_NAV_META[mod] || MAIN_NAV_META.dashboard;
    const curLbl = document.getElementById('nav-cur-mod-label');
    const curSub = document.getElementById('nav-cur-mod-subtitle');
    const curIcon = document.getElementById('nav-cur-mod-icon');
    if (curLbl) curLbl.textContent = meta.label;
    if (curSub) {
        if (mod === 'dashboard') {
            try {
                const todayId = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
                curSub.textContent = `${todayId} · RKAS BOSP Reguler`;
            } catch (_) {
                curSub.textContent = meta.subtitle || '';
            }
        } else {
            curSub.textContent = meta.subtitle || '';
        }
    }
    if (curIcon) curIcon.className = 'hidden';
    if (window.innerWidth < 1024 && mod !== 'spj' && mod !== 'honor') toggleMainNavMenu(null, false);
    renderAllMonthBars();
    syncHeaderMonthPillUI(mod);

    if (mod === 'dashboard') {
        if (typeof resetDashboardInspectMonth === 'function') resetDashboardInspectMonth();
        refreshDashboardStats();
    }
    else if (mod === 'spj') {
        const sMeta = SPJ_SUBMENU_META[_activeSpjSubTab || 'import'] || SPJ_SUBMENU_META.import;
        if (curLbl) curLbl.textContent = sMeta.title;
        if (curSub) curSub.textContent = sMeta.sub;
        populateArkasRekeningDatalist();
        renderDraftsTable();
        renderTransactionsTable();
        renderActiveTxToMainSheet();
        renderSpjActivePrintSheets();
        if (typeof renderRkas12View === 'function') renderRkas12View();
        if (typeof renderRkasReconcileSummaryBanner === 'function') renderRkasReconcileSummaryBanner();
        if (typeof renderRkasReconcileView === 'function') renderRkasReconcileView();
    } else if (mod === 'konsumsi') {
        updateKonsumsiHeaderAndFormula();
        renderKonsumsiTable();
        renderKonsumsiActivePrintSheets();
    } else if (mod === 'honor') {
        syncActivePeriodRecipientsToState();
        syncActiveTukangPeriodRecipientsToState();
        syncActiveEkskulPeriodRecipientsToState();
        syncActiveKuotaPeriodRecipientsToState();
        if (typeof syncActiveListrikPeriodRecipientsToState === 'function') syncActiveListrikPeriodRecipientsToState();
        renderEkskulEmpPickDropdown();
        renderKuotaEmpPickDropdown();
        applyHonorModeUI();
        syncHonorSidebarSubmenuUI();
        updateHonorHeaderAndFormula();
        renderHonorPeriodsTable();
        renderHonorRecipientsTable();
        renderTukangPeriodsTable();
        renderTukangRecipientsTable();
        renderEkskulPeriodsTable();
        renderEkskulRecipientsTable();
        renderEkskulScheduleTable();
        renderEkskulPhotosList();
        renderKuotaPeriodsTable();
        renderKuotaRecipientsTable();
        if (typeof renderListrikConfigFields === 'function') renderListrikConfigFields();
        if (typeof renderListrikPeriodsTable === 'function') renderListrikPeriodsTable();
        if (typeof renderListrikRecipientsTable === 'function') renderListrikRecipientsTable();
        if (typeof renderListrikStrukPhotosList === 'function') renderListrikStrukPhotosList();
        renderHonorActivePrintSheets();
    } else if (mod === 'transpor') {
        renderTransporTable();
        renderActiveTransporToMaster();
        renderTransporActivePrintSheets();
    } else if (mod === 'pemeliharaan') {
        if (typeof renderMaintenanceModule === 'function') renderMaintenanceModule();
        if (typeof switchMaintSheet === 'function') switchMaintSheet(appState.activeMaintSheet || 'master');
    } else if (mod === 'pendukung') {
        const curSheet = appState.pajakConfig?.activeSheet || 'pajak';
        if (typeof switchPendukungSheet === 'function') switchPendukungSheet(curSheet);
        else if (typeof renderPendukungPajakView === 'function') renderPendukungPajakView();
    } else if (mod === 'profil') {
        renderSchoolProfileFields();
        renderEmployeesTable();
        if (typeof renderEkskulTrainersTable === 'function') renderEkskulTrainersTable();
        if (typeof switchProfilTab === 'function') switchProfilTab(typeof _activeProfilTab === 'string' ? _activeProfilTab : 'sekolah');
    }
    if (typeof syncSpjReturnBannerVisibility === 'function') {
        const sub = mod === 'spj' ? (_activeSpjSubTab || 'import') : (mod === 'pendukung' ? (appState.pajakConfig?.activeSheet || 'pajak') : '');
        syncSpjReturnBannerVisibility(mod, sub);
    }
}

function switchMainModule(mod, opts = null) {
    const preserveFocus = Boolean(opts && opts.preserveFocus);
    const targetSec = document.getElementById('mod-' + mod);
    const alreadyActive = targetSec && !targetSec.classList.contains('hidden');
    if (alreadyActive) {
        _applySwitchMainModuleDOM(mod, preserveFocus);
        return;
    }
    runWithSpaViewTransition(() => _applySwitchMainModuleDOM(mod, preserveFocus), 'nav-cur-mod-label');
}

function switchSpjTab(tab) {
    if (tab === 'komponen') {
        switchMainModule('pendukung');
        if (typeof switchPendukungSheet === 'function') switchPendukungSheet('komponen');
        return;
    }
    const validTabs = ['import', 'referensi', 'transaksi', 'penyedia', 'rekonsiliasi'];
    if (!validTabs.includes(tab)) tab = 'import';
    _activeSpjSubTab = tab;
    const updateTab = () => {
        validTabs.forEach(t => {
            document.getElementById('spj-pane-' + t)?.classList.toggle('hidden', t !== tab);
            document.getElementById('spj-tab-' + t)?.classList.toggle('active', t === tab);
        });
        setSpjSidebarSubmenuOpen(true);
        const sMeta = SPJ_SUBMENU_META[tab] || SPJ_SUBMENU_META.import;
        const paneTitle = document.getElementById('spj-active-pane-title');
        const paneSub = document.getElementById('spj-active-pane-sub');
        const paneIcon = document.getElementById('spj-active-pane-icon');
        if (paneTitle) paneTitle.textContent = sMeta.title;
        if (paneSub) paneSub.textContent = sMeta.sub;
        if (paneIcon) paneIcon.className = `fa-solid ${sMeta.icon}`;
        const curLbl = document.getElementById('nav-cur-mod-label');
        const curSub = document.getElementById('nav-cur-mod-subtitle');
        if (curLbl && !document.getElementById('mod-spj')?.classList.contains('hidden')) {
            curLbl.textContent = sMeta.title;
        }
        if (curSub && !document.getElementById('mod-spj')?.classList.contains('hidden')) {
            curSub.textContent = sMeta.sub;
        }

        if (tab === 'import' || tab === 'referensi') {
            if (typeof renderDraftsTable === 'function') renderDraftsTable();
        } else if (tab === 'transaksi') {
            populateArkasRekeningDatalist();
            renderTransactionsTable();
            renderActiveTxToMainSheet();
            renderSpjActivePrintSheets();
        } else if (tab === 'rekonsiliasi') {
            if (typeof renderRkasReconcileView === 'function') renderRkasReconcileView();
        }
        if (typeof syncSpjReturnBannerVisibility === 'function') {
            syncSpjReturnBannerVisibility('spj', tab);
        }
    };
    const pane = document.getElementById('spj-pane-' + tab);
    if (pane && !pane.classList.contains('hidden')) {
        updateTab();
        return;
    }
    runWithSpaViewTransition(updateTab);
}

// ==================== COMMAND PALETTE PINTAR (CTRL + K) ====================
function _initCommandPaletteDialogFallback() {
    const dlg = document.getElementById('smart-cmd-palette');
    if (!dlg || dlg._spjCmdReady) return;
    dlg._spjCmdReady = true;
    dlg.addEventListener('close', () => { dlg.returnValue = ''; });
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (e) => {
            const r = dlg.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        dlg.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
        dlg.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e)) dlg.close(); });
    }
}

function openSmartCommandPalette(initialQuery = '') {
    if (document.body.classList.contains('vault-locked')) return;
    const dlg = document.getElementById('smart-cmd-palette');
    if (!dlg) return;
    _initCommandPaletteDialogFallback();
    const inp = document.getElementById('cmd-palette-input');
    if (inp && typeof initialQuery === 'string') {
        inp.value = initialQuery;
    }
    _smartCmdActiveIdx = 0;
    renderSmartCommandResults();
    if (!dlg.open && typeof dlg.showModal === 'function') {
        dlg.showModal();
    }
    setTimeout(() => inp?.focus(), 20);
}

function closeSmartCommandPalette() {
    const dlg = document.getElementById('smart-cmd-palette');
    if (dlg && dlg.open) dlg.close();
}

function setSmartCommandScope(scope) {
    _smartCmdScope = scope || 'all';
    _smartCmdActiveIdx = 0;
    document.querySelectorAll('.cmd-scope-pill').forEach(btn => {
        const on = btn.getAttribute('data-cmd-scope') === _smartCmdScope;
        btn.className = on
            ? 'cmd-scope-pill px-2.5 py-1 rounded-md bg-[#0d5da6] text-white font-semibold cursor-pointer transition whitespace-nowrap'
            : 'cmd-scope-pill px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium cursor-pointer transition whitespace-nowrap';
    });
    renderSmartCommandResults();
    document.getElementById('cmd-palette-input')?.focus();
}

function _buildSmartCommandCatalog(qLower) {
    const items = [];
    const actions = [
        { scope: 'action', icon: 'fa-table-columns', color: 'bg-blue-50 text-[#0d5da6]', badge: 'Navigasi', title: 'Buka Dashboard Eksekutif', sub: 'Ringkasan serapan BKU, grafik bulanan & kesiapan SPJ', run: () => switchMainModule('dashboard') },
        { scope: 'action', icon: 'fa-cloud-arrow-up', color: 'bg-blue-50 text-blue-700', badge: 'Aksi Cepat', title: 'Impor & Distribusi BKU ARKAS (1-Klik)', sub: 'Unggah PDF/Excel BKU & sebar otomatis ke seluruh modul', run: () => { switchMainModule('spj'); switchSpjTab('import'); } },
        { scope: 'action', icon: 'fa-table-list', color: 'bg-sky-50 text-[#0d5da6]', badge: 'Referensi', title: 'Referensi BKU (Daftar Belanja & Pajak)', sub: 'Cari transaksi, ubah kategori BNU & filter Belanja/Pajak BKU', run: () => { switchMainModule('spj'); switchSpjTab('referensi'); } },
        { scope: 'action', icon: 'fa-magnifying-glass-dollar', color: 'bg-amber-50 text-amber-800', badge: 'Audit RKAS', title: 'Cek Sisa Anggaran RKAS & Dana Mengendap di Bank', sub: 'Sisir kegiatan terlewat (0%) & sisa eceran RKAS yang belum naik ke BKU', run: () => { switchMainModule('spj'); switchSpjTab('rekonsiliasi'); } },
        { scope: 'action', icon: 'fa-print', color: 'bg-indigo-50 text-indigo-700', badge: 'SIPLah', title: 'Data Pendukung SIPLah (7 Sheet)', sub: 'Workplan, Pembandingan, Negosiasi, Surat Pesanan, Pemeriksaan & BAST', run: () => { switchMainModule('spj'); switchSpjTab('transaksi'); } },
        { scope: 'action', icon: 'fa-clipboard-check', color: 'bg-emerald-50 text-emerald-700', badge: 'Pre-Audit', title: 'Validator Pre-Audit SPJ (Cek Hari Minggu/Libur, Tanggal & Nomor Surat)', sub: 'Deteksi tanggal jatuh hari libur, urutan SP vs BAST terbalik, nomor ganda & NTPN', run: () => { if (typeof openSpjPreAuditModal === 'function') openSpjPreAuditModal(); } },
        { scope: 'action', icon: 'fa-clock-rotate-left', color: 'bg-sky-50 text-sky-700', badge: 'Titik Pulih', title: 'Riwayat Titik Pulih Otomatis (Snapshots) & Optimasi Media Foto', sub: 'Pulihkan kondisi data sebelumnya atau pindahkan foto ke folder data_lokal/media/', run: () => { if (typeof openDiskSnapshotsModal === 'function') openDiskSnapshotsModal(); } },
        { scope: 'action', icon: 'fa-clipboard-check', color: 'bg-amber-50 text-amber-700', badge: 'Audit', title: 'Audit Kelengkapan Nomor Bukti (BNU)', sub: 'Periksa konsistensi BNU BKU terhadap 7 modul SPJ', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('audit'); } },
        { scope: 'action', icon: 'fa-book-bookmark', color: 'bg-emerald-50 text-[#107c41]', badge: 'Penutupan Kas', title: 'Buku Pembantu (Bank/Tunai/Pajak) & BA Kas', sub: 'Cetak Berita Acara Pemeriksaan Kas Bulanan otomatis klop', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('buku'); } },
        { scope: 'action', icon: 'fa-percent', color: 'bg-rose-50 text-rose-700', badge: 'Pajak NTPN', title: 'Rekap Setoran Pajak & Sinkronisasi NTPN', sub: 'Kelola Kode Billing & NTPN terhubung ke Model A2', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('pajak'); } },
        { scope: 'action', icon: 'fa-screwdriver-wrench', color: 'bg-amber-50 text-amber-800', badge: '2027+', title: 'Paket Pemeliharaan (Upah + Barjas + Modal)', sub: 'Susun rincian pemeliharaan per paket, impor Excel Barjas & Modal, cetak F4/A4', run: () => switchMainModule('pemeliharaan') },
        { scope: 'action', icon: 'fa-chart-pie', color: 'bg-amber-50 text-amber-800', badge: 'RKAS BOSP', title: 'Daya Serap 12 Komponen Juknis BOSP', sub: 'Analisis realisasi RKAS Tahunan per komponen belanja', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('komponen'); } },
        { scope: 'action', icon: 'fa-robot', color: 'bg-teal-50 text-teal-700', badge: 'AI Offline', title: 'Tanya AI Konsultan Operator BOS', sub: 'Bantuan aturan pajak BOSP, audit SPJ & panduan ARKAS', run: () => toggleAiAgentDrawer(true) },
        { scope: 'action', icon: 'fa-download', color: 'bg-slate-100 text-slate-700', badge: 'Cadangan', title: 'Unduh File Backup JSON Lengkap', sub: 'Simpan salinan cadangan eksternal seluruh data sekolah', run: () => exportAllBackupJson() }
    ];
    actions.forEach(a => items.push(a));

    if (typeof appState !== 'undefined' && appState) {
        (appState.transactions || []).forEach((tx, idx) => {
            const tot = typeof calcTxTotals === 'function' ? calcTxTotals(tx).bruto : 0;
            items.push({
                scope: 'spj', icon: 'fa-file-invoice-dollar', color: 'bg-blue-50 text-[#0d5da6]',
                badge: tx.noBukti || `SPJ #${idx + 1}`,
                title: tx.uraian || 'Transaksi SPJ Barang/Jasa',
                sub: `${tx.tanggal || '-'} • ${tx.rekening || '-'} • ${fmtRp(tot)}`,
                run: () => {
                    if (appState.activeMonth !== 'all' && typeof getTxMonthKey === 'function' && getTxMonthKey(tx) !== appState.activeMonth) setActiveMonth('all', true);
                    switchMainModule('spj'); switchSpjTab('transaksi'); selectTransactionById(tx.id);
                }
            });
        });
        (appState.meetings || []).forEach((m, idx) => {
            items.push({
                scope: 'konsumsi', icon: 'fa-utensils', color: 'bg-emerald-50 text-[#107c41]',
                badge: m.nomorBnu || `Rapat #${idx + 1}`,
                title: m.agenda || 'Kegiatan Rapat & Konsumsi',
                sub: `${m.tanggal || '-'} • ${m.tempat || 'Sekolah'} • ${fmtRp(m.nominal || 0)}`,
                run: () => {
                    if (appState.activeMonth !== 'all' && typeof getMeetingMonthKey === 'function' && getMeetingMonthKey(m) !== appState.activeMonth) setActiveMonth('all', true);
                    appState.activeMeetingIndex = idx; switchMainModule('konsumsi');
                }
            });
        });
        const pushPeriods = (arr, modeKey, modeLabel, iconCls) => {
            (arr || []).forEach((p, idx) => {
                items.push({
                    scope: 'honor', icon: iconCls, color: 'bg-amber-50 text-amber-700',
                    badge: p.nomorBnu || modeLabel,
                    title: p.uraian || `${modeLabel} — ${p.bulanTahun || ''}`,
                    sub: `${modeLabel} • ${p.bulanTahun || p.tanggal || '-'} • ${p.kodeRekening || '-'}`,
                    run: () => {
                        if (appState.activeMonth !== 'all') setActiveMonth('all', true);
                        if (modeKey === 'guru') appState.activeHonorPeriodIndex = idx;
                        else if (modeKey === 'tukang') appState.activeTukangPeriodIndex = idx;
                        else if (modeKey === 'ekskul') appState.activeEkskulPeriodIndex = idx;
                        else if (modeKey === 'kuota') appState.activeKuotaPeriodIndex = idx;
                        switchMainModule('honor');
                        if (typeof switchHonorMode === 'function') switchHonorMode(modeKey);
                    }
                });
            });
        };
        pushPeriods(appState.honorPeriods, 'guru', 'Honor Guru', 'fa-chalkboard-user');
        pushPeriods(appState.tukangPeriods, 'tukang', 'Upah Tukang', 'fa-hammer');
        pushPeriods(appState.ekskulPeriods, 'ekskul', 'Honor Ekskul', 'fa-medal');
        pushPeriods(appState.kuotaPeriods, 'kuota', 'Pulsa/Kuota', 'fa-wifi');

        (appState.transporItems || []).forEach((tr, idx) => {
            const tot = typeof calcTransporTotals === 'function' ? calcTransporTotals(tr).total : 0;
            items.push({
                scope: 'honor', icon: 'fa-route', color: 'bg-teal-50 text-teal-700',
                badge: tr.nomorBnu || `SPPD #${idx + 1}`,
                title: tr.maksud || 'Perjalanan Dinas / SPPD',
                sub: `${tr.tanggal || '-'} • Tujuan: ${tr.tempatTujuan || '-'} • ${fmtRp(tot)}`,
                run: () => {
                    if (appState.activeMonth !== 'all') setActiveMonth('all', true);
                    appState.activeTransporIndex = idx; switchMainModule('transpor');
                }
            });
        });

        (appState.pajakItems || []).forEach((pj) => {
            items.push({
                scope: 'pajak', icon: 'fa-percent', color: 'bg-rose-50 text-rose-700',
                badge: pj.noBukti || pj.jenisPajak || 'PAJAK',
                title: `${pj.jenisPajak || 'Pajak'} — ${pj.uraian || 'Setoran Pajak BOSP'}`,
                sub: `${pj.tanggalBayar || pj.tanggal || '-'} • NTPN: ${pj.ntpn || 'Belum diisi'} • ${fmtRp(pj.jumlah || pj.kredit || 0)}`,
                run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('pajak'); }
            });
        });

        if (qLower.length >= 2) {
            (appState.drafts || []).forEach((d) => {
                items.push({
                    scope: 'spj', icon: 'fa-receipt', color: 'bg-slate-100 text-slate-700',
                    badge: d.noBukti || 'BKU',
                    title: `[Draf BKU] ${d.uraian || '-'}`,
                    sub: `${d.tanggal || '-'} • ${d.kodeRekening || '-'} • ${fmtRp(d.jumlah || 0)}`,
                    run: () => {
                        if (appState.activeMonth !== 'all') setActiveMonth('all', true);
                        switchMainModule('spj'); switchSpjTab('import');
                        const sInp = document.getElementById('draft-search-input');
                        if (sInp) { sInp.value = d.noBukti || d.uraian || ''; renderDraftsTable(); }
                    }
                });
            });
        }
    }

    return items.filter(it => {
        if (_smartCmdScope !== 'all' && it.scope !== _smartCmdScope) return false;
        if (!qLower) return true;
        const hay = `${it.badge} ${it.title} ${it.sub}`.toLowerCase();
        return qLower.split(/\s+/).every(tok => hay.includes(tok));
    }).slice(0, 28);
}

function renderSmartCommandResults() {
    const box = document.getElementById('cmd-palette-results');
    const cnt = document.getElementById('cmd-palette-count');
    if (!box) return;
    const q = String(document.getElementById('cmd-palette-input')?.value || '').trim().toLowerCase();
    _smartCmdCurrentItems = _buildSmartCommandCatalog(q);
    if (_smartCmdActiveIdx >= _smartCmdCurrentItems.length) _smartCmdActiveIdx = 0;
    if (cnt) cnt.textContent = `${_smartCmdCurrentItems.length} hasil siap dibuka`;

    if (_smartCmdCurrentItems.length === 0) {
        box.innerHTML = `<div class="py-10 text-center text-xs text-slate-400"><i class="fa-solid fa-magnifying-glass text-lg mb-2 block text-slate-300"></i>Tidak ditemukan hasil untuk pencarian tersebut.</div>`;
        return;
    }
    box.innerHTML = _smartCmdCurrentItems.map((it, idx) => `
        <button type="button" role="option" aria-selected="${idx === _smartCmdActiveIdx ? 'true' : 'false'}" onclick="executeSmartCommandItem(${idx})" onmouseenter="_updateSmartCmdHover(${idx})" class="cmd-item-btn w-full text-left px-3 py-2.5 rounded-xl border border-transparent flex items-center justify-between gap-3 cursor-pointer transition">
            <div class="flex items-center gap-3 min-w-0 flex-1">
                <span class="w-8 h-8 rounded-xl ${it.color} flex items-center justify-center text-xs shrink-0"><i class="fa-solid ${it.icon}"></i></span>
                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                        <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold shrink-0">${esc(it.badge)}</span>
                        <span class="text-xs font-bold text-slate-900 truncate">${esc(it.title)}</span>
                    </div>
                    <div class="text-[11px] text-slate-500 truncate mt-0.5">${esc(it.sub)}</div>
                </div>
            </div>
            <span class="cmd-enter-hint opacity-0 text-[10px] font-mono font-bold text-[#0d5da6] bg-white px-2 py-0.5 rounded-md border border-blue-200 shrink-0 transition">Buka &crarr;</span>
        </button>`).join('');
}

function _updateSmartCmdHover(idx) {
    _smartCmdActiveIdx = idx;
    document.querySelectorAll('#cmd-palette-results .cmd-item-btn').forEach((el, i) => {
        el.setAttribute('aria-selected', i === idx ? 'true' : 'false');
    });
}

function executeSmartCommandItem(idx) {
    const item = _smartCmdCurrentItems[idx];
    if (!item) return;
    closeSmartCommandPalette();
    item.run();
}

function handleSmartCommandKeydown(e) {
    const len = _smartCmdCurrentItems.length;
    if (!len) return;
    if (e.key === 'ArrowDown') {
        e.preventDefault();
        _smartCmdActiveIdx = (_smartCmdActiveIdx + 1) % len;
        renderSmartCommandResults();
        document.querySelector('#cmd-palette-results .cmd-item-btn[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        _smartCmdActiveIdx = (_smartCmdActiveIdx - 1 + len) % len;
        renderSmartCommandResults();
        document.querySelector('#cmd-palette-results .cmd-item-btn[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
        e.preventDefault();
        executeSmartCommandItem(_smartCmdActiveIdx);
    }
}

// ==================== PANGGUNG PRATINJAU KERTAS F4/A4, KONTROL ZOOM & AKSESIBILITAS TAB ====================
const SPJ_DOC_ZOOM_KEY = 'spj_bos_doc_zoom_v1';
let _spjDocZoomMode = '1';

function _buildSpjZoomGroupHtml(isDark = false) {
    const cls = isDark ? 'spj-zoom-group is-dark' : 'spj-zoom-group';
    return `
    <div class="${cls}" role="group" aria-label="Skala tampilan pratinjau kertas di layar">
        <button type="button" data-spj-zoom="0.75" onclick="setSpjDocPreviewZoom('0.75')" class="spj-zoom-pill" title="Perkecil tampilan layar 75% (ukuran cetak tetap 100%)">75%</button>
        <button type="button" data-spj-zoom="0.9" onclick="setSpjDocPreviewZoom('0.9')" class="spj-zoom-pill" title="Tampilan layar 90% (ukuran cetak tetap 100%)">90%</button>
        <button type="button" data-spj-zoom="1" onclick="setSpjDocPreviewZoom('1')" class="spj-zoom-pill active" title="Ukuran asli 100%">100%</button>
        <button type="button" data-spj-zoom="fit" onclick="setSpjDocPreviewZoom('fit')" class="spj-zoom-pill" title="Sesuaikan otomatis dengan lebar layar"><i class="fa-solid fa-arrows-left-right mr-1 text-[10px]"></i>Pas Lebar</button>
    </div>`;
}

function _computeSpjFitZoomRatio() {
    const modal = document.getElementById('modal-doc-preview');
    if (modal && !modal.classList.contains('hidden')) {
        const scrollBox = document.getElementById('doc-preview-scroll');
        const paper = scrollBox?.querySelector('.preview-paper');
        if (scrollBox && paper) {
            const avail = Math.max(320, scrollBox.clientWidth - 48);
            const isLand = paper.classList.contains('landscape');
            const targetPx = isLand ? 1250 : 825;
            return Math.min(1, Math.max(0.55, Number((avail / targetPx).toFixed(3))));
        }
    }
    const stages = document.querySelectorAll('.spj-doc-stage');
    for (const st of stages) {
        if (st.offsetParent === null) continue;
        const avail = Math.max(300, st.clientWidth - 28);
        const hasLandscape = Boolean(
            st.querySelector('.doc-page.is-landscape, .preview-paper.landscape, [class*="1120px"], [class*="1080px"], [class*="297mm"], [class*="330mm"]')
        );
        const targetPx = hasLandscape ? 1140 : 825;
        return Math.min(1, Math.max(0.58, Number((avail / targetPx).toFixed(3))));
    }
    return 1;
}

function refreshSpjDocFitZoom() {
    const ratio = _spjDocZoomMode === 'fit' ? _computeSpjFitZoomRatio() : (parseFloat(_spjDocZoomMode) || 1);
    document.documentElement.style.setProperty('--spj-doc-zoom', String(ratio));
    const pctText = `${Math.round(ratio * 100)}%`;
    document.querySelectorAll('.spj-zoom-active-label').forEach(el => {
        el.textContent = _spjDocZoomMode === 'fit' ? `Pas Lebar (${pctText})` : pctText;
    });
    document.querySelectorAll('.spj-zoom-pill[data-spj-zoom]').forEach(btn => {
        const active = btn.getAttribute('data-spj-zoom') === _spjDocZoomMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}

function setSpjDocPreviewZoom(mode) {
    const allowed = ['0.75', '0.9', '1', 'fit'];
    _spjDocZoomMode = allowed.includes(String(mode)) ? String(mode) : '1';
    try { localStorage.setItem(SPJ_DOC_ZOOM_KEY, _spjDocZoomMode); } catch (_) {}
    refreshSpjDocFitZoom();
}

function syncAriaTabsState(root = document) {
    root.querySelectorAll('[role="tablist"]').forEach(list => {
        list.querySelectorAll('.sheet-tab, .subtab-btn').forEach(tab => {
            if (!tab.hasAttribute('role')) tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
        });
    });
}

function initDocumentPreviewStages() {
    try {
        const saved = localStorage.getItem(SPJ_DOC_ZOOM_KEY);
        if (saved && ['0.75', '0.9', '1', 'fit'].includes(saved)) _spjDocZoomMode = saved;
    } catch (_) {}

    const targets = document.querySelectorAll('[id^="render-"][id$="-single"], #render-rkas12-preview');
    targets.forEach(target => {
        if (target.closest('.spj-doc-stage')) return;
        const parent = target.parentElement;
        if (!parent) return;

        const stage = document.createElement('div');
        stage.className = 'spj-doc-stage';

        const bar = document.createElement('div');
        bar.className = 'spj-zoom-bar no-print';
        bar.innerHTML = `
            <div class="flex items-center gap-2 text-[11px] text-slate-600 font-semibold">
                <i class="fa-regular fa-file-lines text-[#0d5da6]"></i>
                <span>Pratinjau Kertas Resmi</span>
                <span class="text-slate-300">|</span>
                <span class="text-[10px] text-slate-500">Skala Layar: <strong class="spj-zoom-active-label text-slate-700">100%</strong> (Ukuran cetak 100% presisi F4/A4)</span>
            </div>
            ${_buildSpjZoomGroupHtml(false)}
        `;

        const canvas = document.createElement('div');
        canvas.className = 'spj-doc-zoom-canvas';

        parent.insertBefore(stage, target);
        canvas.appendChild(target);
        stage.appendChild(bar);
        stage.appendChild(canvas);
    });

    const modalHeaderActions = document.querySelector('#modal-doc-preview > div:first-child > div:last-child');
    if (modalHeaderActions && !modalHeaderActions.querySelector('.spj-zoom-group')) {
        const wrap = document.createElement('div');
        wrap.className = 'inline-flex items-center mr-1';
        wrap.innerHTML = _buildSpjZoomGroupHtml(true);
        modalHeaderActions.insertBefore(wrap, modalHeaderActions.firstChild);
    }

    if (!window.__spjTabsEnhancerBound) {
        window.__spjTabsEnhancerBound = true;
        document.addEventListener('click', (e) => {
            const tab = e.target && e.target.closest ? e.target.closest('.sheet-tab, .subtab-btn, .sidebar-nav-item') : null;
            if (!tab) return;
            requestAnimationFrame(() => {
                syncAriaTabsState();
                if (tab.classList.contains('sheet-tab') || tab.classList.contains('subtab-btn')) {
                    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
                }
                if (_spjDocZoomMode === 'fit') refreshSpjDocFitZoom();
            });
        });

        let resizeTimer = null;
        window.addEventListener('resize', () => {
            if (_spjDocZoomMode !== 'fit') return;
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(refreshSpjDocFitZoom, 110);
        });
    }

    syncAriaTabsState();
    refreshSpjDocFitZoom();
}
