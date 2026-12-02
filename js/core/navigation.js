// ==================== NAVIGASI UTAMA, VIEW TRANSITIONS & COMMAND PALETTE PINTAR ====================
const MAIN_NAV_META = {
    dashboard: { label: 'Dashboard', icon: 'fa-table-columns', subtitle: 'Ringkasan eksekutif realisasi BKU, pajak & kesiapan SPJ ARKAS' },
    spj: { label: 'Import BKU & SPJ', icon: 'fa-file-invoice-dollar', subtitle: 'Pindai BKU ARKAS, kelola Data Utama & cetak paket 5 SPJ' },
    konsumsi: { label: 'Konsumsi & Rapat', icon: 'fa-utensils', subtitle: 'Daftar Hadir, Konsumsi Makan/Snack, Notulen & Kolase 4 Grid' },
    honor: { label: 'Honor, Tukang, Ekskul & Kuota', icon: 'fa-money-check-dollar', subtitle: 'Honor Guru/Tendik, Upah Tukang, Pembina Ekskul & Pulsa/Kuota Internet' },
    transpor: { label: 'Transpor & SPPD', icon: 'fa-route', subtitle: 'Bukti Transpor, Kwitansi, SPT & SPPD Visum Otomatis' },
    pendukung: { label: 'Data Pendukung & Penutupan Kas', icon: 'fa-file-invoice', subtitle: 'Rekap Pajak NTPN, Realisasi 8 Standar, Buku Pembantu, BA Kas & Audit BNU' },
    profil: { label: 'Profil & Pegawai', icon: 'fa-gear', subtitle: 'Identitas Sekolah, Kop 2 Logo, Brankas AES-256 & Master PTK' }
};

let dashboardChartMode = 'bulan';
let _smartCmdScope = 'all';
let _smartCmdActiveIdx = 0;
let _smartCmdCurrentItems = [];

function runWithSpaViewTransition(mutatorFn, focusTargetId = null) {
    const mainEl = document.getElementById('app-main');
    const prefersReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || prefersReduced || !mainEl) {
        mutatorFn();
        if (focusTargetId) document.getElementById(focusTargetId)?.focus({ preventScroll: true });
        return;
    }
    mainEl.classList.add('vt-active');
    try {
        const vt = document.startViewTransition(() => {
            mutatorFn();
        });
        vt.finished.finally(() => {
            mainEl.classList.remove('vt-active');
            if (focusTargetId) document.getElementById(focusTargetId)?.focus({ preventScroll: true });
        });
    } catch (e) {
        mainEl.classList.remove('vt-active');
        mutatorFn();
        if (focusTargetId) document.getElementById(focusTargetId)?.focus({ preventScroll: true });
    }
}

function syncHeaderMonthPillUI() {
    const pill = document.getElementById('header-active-month-pill');
    const lbl = document.getElementById('header-active-month-label');
    if (!pill || !lbl || typeof appState === 'undefined') return;
    const mk = appState.activeMonth || 'all';
    const text = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(mk) : mk;
    if (mk === 'all') {
        lbl.textContent = 'Semua Bulan';
        pill.className = 'hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-100/90 hover:bg-emerald-50 border border-slate-200/90 text-slate-700 hover:text-[#107c41] text-[11px] font-bold cursor-pointer transition';
        pill.title = 'Menampilkan Semua Bulan (Klik untuk memilih bulan di Import BKU)';
    } else {
        lbl.innerHTML = `${esc(text)} <i class="fa-solid fa-xmark text-[9px] ml-0.5 opacity-75"></i>`;
        pill.className = 'hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 border border-emerald-700 text-white text-[11px] font-bold cursor-pointer shadow-2xs transition';
        pill.title = `Sedang disaring ke bulan ${text}. Klik untuk kembali menampilkan Semua Bulan.`;
    }
}

function handleHeaderMonthPillClick() {
    if (typeof appState === 'undefined') return;
    if (appState.activeMonth && appState.activeMonth !== 'all') {
        setActiveMonth('all');
    } else {
        switchMainModule('spj');
        switchSpjTab('import');
    }
}

function toggleMainNavMenu(ev = null, forceOpen = null) {
    if (ev) ev.stopPropagation();
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const btn = document.getElementById('nav-hamburger-btn');
    const isDesktop = window.innerWidth >= 1024;

    if (isDesktop) {
        const collapsedNow = document.body.classList.contains('sidebar-collapsed');
        const shouldOpen = forceOpen !== null ? Boolean(forceOpen) : collapsedNow;
        document.body.classList.toggle('sidebar-collapsed', !shouldOpen);
        sidebar?.classList.remove('mobile-open');
        backdrop?.classList.add('hidden');
        btn?.classList.toggle('open', shouldOpen);
        btn?.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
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
    if (!e.target.closest('#wrap-header-fy')) {
        document.getElementById('header-fy-dropdown')?.classList.add('hidden');
    }
});

function _applySwitchMainModuleDOM(mod) {
    ['dashboard', 'spj', 'konsumsi', 'honor', 'transpor', 'pendukung', 'profil'].forEach(m => {
        document.getElementById('mod-' + m)?.classList.toggle('hidden', m !== mod);
        document.getElementById('main-nav-' + m)?.classList.toggle('active', m === mod);
    });
    const meta = MAIN_NAV_META[mod] || MAIN_NAV_META.dashboard;
    const curLbl = document.getElementById('nav-cur-mod-label');
    const curSub = document.getElementById('nav-cur-mod-subtitle');
    const curIcon = document.getElementById('nav-cur-mod-icon');
    if (curLbl) curLbl.textContent = meta.label;
    if (curSub) curSub.textContent = meta.subtitle || '';
    if (curIcon) curIcon.className = `fa-solid ${meta.icon} text-sm`;
    if (window.innerWidth < 1024) toggleMainNavMenu(null, false);
    renderAllMonthBars();
    syncHeaderMonthPillUI();

    if (mod === 'dashboard') refreshDashboardStats();
    else if (mod === 'spj') {
        populateArkasRekeningDatalist();
        renderDraftsTable();
        renderTransactionsTable();
        renderActiveTxToMainSheet();
        renderSpjActivePrintSheets();
        if (typeof renderRkas12View === 'function') renderRkas12View();
    } else if (mod === 'konsumsi') {
        updateKonsumsiHeaderAndFormula();
        renderKonsumsiTable();
        renderKonsumsiActivePrintSheets();
    } else if (mod === 'honor') {
        syncActivePeriodRecipientsToState();
        syncActiveTukangPeriodRecipientsToState();
        syncActiveEkskulPeriodRecipientsToState();
        syncActiveKuotaPeriodRecipientsToState();
        renderEkskulEmpPickDropdown();
        renderKuotaEmpPickDropdown();
        applyHonorModeUI();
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
        renderHonorActivePrintSheets();
    } else if (mod === 'transpor') {
        renderTransporTable();
        renderActiveTransporToMaster();
        renderTransporActivePrintSheets();
    } else if (mod === 'pendukung') {
        const curSheet = appState.pajakConfig?.activeSheet || 'pajak';
        if (typeof switchPendukungSheet === 'function') switchPendukungSheet(curSheet);
        else if (typeof renderPendukungPajakView === 'function') renderPendukungPajakView();
    } else if (mod === 'profil') {
        renderSchoolProfileFields();
        renderEmployeesTable();
    }
}

function switchMainModule(mod) {
    const targetSec = document.getElementById('mod-' + mod);
    const alreadyActive = targetSec && !targetSec.classList.contains('hidden');
    if (alreadyActive) {
        _applySwitchMainModuleDOM(mod);
        return;
    }
    runWithSpaViewTransition(() => _applySwitchMainModuleDOM(mod), 'nav-cur-mod-label');
}

function switchSpjTab(tab) {
    const updateTab = () => {
        ['import', 'transaksi', 'penyedia', 'komponen'].forEach(t => {
            document.getElementById('spj-pane-' + t)?.classList.toggle('hidden', t !== tab);
            document.getElementById('spj-tab-' + t)?.classList.toggle('active', t === tab);
        });
        if (tab === 'transaksi') {
            populateArkasRekeningDatalist();
            renderTransactionsTable();
            renderActiveTxToMainSheet();
            renderSpjActivePrintSheets();
        } else if (tab === 'komponen') {
            if (typeof renderRkas12View === 'function') renderRkas12View();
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
            ? 'cmd-scope-pill px-2.5 py-1 rounded-full bg-[#0d5da6] text-white font-bold cursor-pointer transition whitespace-nowrap'
            : 'cmd-scope-pill px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 font-semibold cursor-pointer transition whitespace-nowrap';
    });
    renderSmartCommandResults();
    document.getElementById('cmd-palette-input')?.focus();
}

function _buildSmartCommandCatalog(qLower) {
    const items = [];
    const actions = [
        { scope: 'action', icon: 'fa-table-columns', color: 'bg-blue-50 text-[#0d5da6]', badge: 'Navigasi', title: 'Buka Dashboard Eksekutif', sub: 'Ringkasan serapan BKU, grafik bulanan & kesiapan SPJ', run: () => switchMainModule('dashboard') },
        { scope: 'action', icon: 'fa-cloud-arrow-up', color: 'bg-blue-50 text-blue-700', badge: 'Aksi Cepat', title: 'Impor & Distribusi BKU ARKAS (1-Klik)', sub: 'Unggah PDF/Excel BKU & sebar otomatis ke seluruh modul', run: () => { switchMainModule('spj'); switchSpjTab('import'); } },
        { scope: 'action', icon: 'fa-print', color: 'bg-indigo-50 text-indigo-700', badge: 'Cetak SPJ', title: 'Daftar Transaksi & Cetak Paket 5 SPJ', sub: 'Kwitansi BOSP, Model A2, Nota, BAST, SHP & Lampiran Foto', run: () => { switchMainModule('spj'); switchSpjTab('transaksi'); } },
        { scope: 'action', icon: 'fa-clipboard-check', color: 'bg-amber-50 text-amber-700', badge: 'Audit', title: 'Audit Kelengkapan Nomor Bukti (BNU)', sub: 'Periksa konsistensi BNU BKU terhadap 7 modul SPJ', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('audit'); } },
        { scope: 'action', icon: 'fa-book-bookmark', color: 'bg-emerald-50 text-[#107c41]', badge: 'Penutupan Kas', title: 'Buku Pembantu (Bank/Tunai/Pajak) & BA Kas', sub: 'Cetak Berita Acara Pemeriksaan Kas Bulanan otomatis klop', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('buku'); } },
        { scope: 'action', icon: 'fa-percent', color: 'bg-rose-50 text-rose-700', badge: 'Pajak NTPN', title: 'Rekap Setoran Pajak & Sinkronisasi NTPN', sub: 'Kelola Kode Billing & NTPN terhubung ke Model A2', run: () => { switchMainModule('pendukung'); if (typeof switchPendukungSheet === 'function') switchPendukungSheet('pajak'); } },
        { scope: 'action', icon: 'fa-chart-pie', color: 'bg-amber-50 text-amber-800', badge: 'RKAS BOSP', title: 'Daya Serap 12 Komponen Juknis BOSP', sub: 'Analisis realisasi RKAS Tahunan per komponen belanja', run: () => { switchMainModule('spj'); switchSpjTab('komponen'); } },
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
