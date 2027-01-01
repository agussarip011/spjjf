// ==================== KALKULASI & DASHBOARD PINTAR ====================
function calcTxTotals(tx) {
    const bruto = (tx.items || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
    const pajak = (tx.taxes || []).reduce((s, t) => s + Math.round(Number(t.nominal) || 0), 0);
    return { bruto, pajak, netto: bruto - pajak };
}

function calcHonorRecipient(r) {
    const vol = Math.max(0, Number(r.volume) || 0);
    const tarif = Math.max(0, Number(r.tarif) || 0);
    const pph = Math.max(0, Number(r.pphPersen) || 0);
    const bruto = Math.round(vol * tarif);
    const pajak = Math.round(bruto * (pph / 100));
    return { bruto, pajak, netto: bruto - pajak };
}

function getActiveHonorTotals(customRecs = null) {
    const list = Array.isArray(customRecs) ? customRecs : appState.honorRecipients;
    const active = (list || []).filter(r => r.aktif);
    return active.reduce((acc, r) => {
        const c = calcHonorRecipient(r);
        acc.count++; acc.bruto += c.bruto; acc.pajak += c.pajak; acc.netto += c.netto;
        return acc;
    }, { count: 0, bruto: 0, pajak: 0, netto: 0 });
}

function getAvailableMonths() {
    const set = new Set();
    (appState.drafts || []).forEach(d => set.add(getDraftMonthKey(d)));
    (appState.bkuLedger || []).forEach(r => set.add(r?.bulanKey || getMonthKeyFromIso(r?.tanggal)));
    (appState.transactions || []).forEach(t => set.add(getTxMonthKey(t)));
    (appState.meetings || []).forEach(m => set.add(getMeetingMonthKey(m)));
    (appState.honorPeriods || []).forEach(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (mk) set.add(mk);
    });
    (appState.tukangPeriods || []).forEach(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (mk) set.add(mk);
    });
    (appState.ekskulPeriods || []).forEach(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (mk) set.add(mk);
    });
    (appState.kuotaPeriods || []).forEach(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (mk) set.add(mk);
    });
    (appState.listrikPeriods || []).forEach(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (mk) set.add(mk);
    });
    (appState.transporItems || []).forEach(tr => set.add(getTransporMonthKey(tr)));
    return Array.from(set).filter(Boolean).sort();
}

function getFilteredDrafts() {
    const mk = appState.activeMonth || 'all';
    if (mk === 'all') return appState.drafts || [];
    return (appState.drafts || []).filter(d => getDraftMonthKey(d) === mk);
}

function getFilteredTransactions() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.transactions || []) : (appState.transactions || []).filter(t => getTxMonthKey(t) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('spj') : null;
    if (focus) {
        const matched = list.filter(t => String(t.noBukti || '').trim().toUpperCase() === focus.noBukti);
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredMeetings() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.meetings || []) : (appState.meetings || []).filter(m => getMeetingMonthKey(m) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('konsumsi') : null;
    if (focus) {
        const matched = list.filter(m => String(m.nomorBnu || '').trim().toUpperCase() === focus.noBukti);
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredHonorPeriods() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.honorPeriods || []) : (appState.honorPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('guru') : null;
    if (focus && typeof periodHasBnuToken === 'function') {
        const matched = list.filter(p => periodHasBnuToken(p.nomorBnu, focus.noBukti));
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredTukangPeriods() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.tukangPeriods || []) : (appState.tukangPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('tukang') : null;
    if (focus && typeof periodHasBnuToken === 'function') {
        const matched = list.filter(p => periodHasBnuToken(p.nomorBnu, focus.noBukti));
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredEkskulPeriods() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.ekskulPeriods || []) : (appState.ekskulPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('ekskul') : null;
    if (focus && typeof periodHasBnuToken === 'function') {
        const matched = list.filter(p => periodHasBnuToken(p.nomorBnu, focus.noBukti));
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredKuotaPeriods() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.kuotaPeriods || []) : (appState.kuotaPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('kuota') : null;
    if (focus && typeof periodHasBnuToken === 'function') {
        const matched = list.filter(p => periodHasBnuToken(p.nomorBnu, focus.noBukti));
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredListrikPeriods() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.listrikPeriods || []) : (appState.listrikPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('listrik') : null;
    if (focus && typeof periodHasBnuToken === 'function') {
        const matched = list.filter(p => periodHasBnuToken(p.nomorBnu, focus.noBukti));
        if (matched.length > 0) return matched;
    }
    return list;
}

function getFilteredTransporItems() {
    const mk = appState.activeMonth || 'all';
    const list = mk === 'all' ? (appState.transporItems || []) : (appState.transporItems || []).filter(tr => getTransporMonthKey(tr) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('transpor') : null;
    if (focus) {
        const matched = list.filter(tr => String(tr.nomorBnu || '').trim().toUpperCase() === focus.noBukti);
        if (matched.length > 0) return matched;
    }
    return list;
}

function syncStateRecipientsToActivePeriod() {
    const per = appState.honorPeriods[appState.activeHonorPeriodIndex];
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.honorRecipients || []));
    }
}

function syncActivePeriodRecipientsToState() {
    const per = getActiveHonorPeriod();
    if (per && Array.isArray(per.recipients)) {
        appState.honorRecipients = JSON.parse(JSON.stringify(per.recipients));
    }
}

function syncStateTukangRecipientsToActivePeriod() {
    const per = (appState.tukangPeriods || [])[appState.activeTukangPeriodIndex];
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.tukangRecipients || []));
    }
}

function syncActiveTukangPeriodRecipientsToState() {
    const per = getActiveTukangPeriod();
    if (per && Array.isArray(per.recipients)) {
        appState.tukangRecipients = JSON.parse(JSON.stringify(per.recipients));
    }
}

function syncStateEkskulRecipientsToActivePeriod() {
    const per = (appState.ekskulPeriods || [])[appState.activeEkskulPeriodIndex];
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.ekskulRecipients || []));
    }
}

function syncActiveEkskulPeriodRecipientsToState() {
    const per = getActiveEkskulPeriod();
    if (per && Array.isArray(per.recipients)) {
        appState.ekskulRecipients = JSON.parse(JSON.stringify(per.recipients));
    }
}

function syncStateKuotaRecipientsToActivePeriod() {
    const per = (appState.kuotaPeriods || [])[appState.activeKuotaPeriodIndex];
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.kuotaRecipients || []));
    }
}

function syncActiveKuotaPeriodRecipientsToState() {
    const per = getActiveKuotaPeriod();
    if (per && Array.isArray(per.recipients)) {
        appState.kuotaRecipients = JSON.parse(JSON.stringify(per.recipients));
    }
}

function syncStateListrikRecipientsToActivePeriod() {
    const per = (appState.listrikPeriods || [])[appState.activeListrikPeriodIndex];
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.listrikRecipients || []));
    }
}

function syncActiveListrikPeriodRecipientsToState() {
    const per = typeof getActiveListrikPeriod === 'function' ? getActiveListrikPeriod() : null;
    if (per && Array.isArray(per.recipients)) {
        appState.listrikRecipients = JSON.parse(JSON.stringify(per.recipients));
    }
}

function toggleMonthDropdown(menuId, ev) {
    if (ev) ev.stopPropagation();
    if (typeof closeHonorModeDropdown === 'function') closeHonorModeDropdown();
    const target = document.getElementById(menuId);
    const wasHidden = !target || target.classList.contains('hidden');
    document.querySelectorAll('.month-dropdown-menu').forEach(m => m.classList.add('hidden'));
    if (target && wasHidden) target.classList.remove('hidden');
}

function renderMonthBarInto(containerId, countFn) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const months = getAvailableMonths();
    let cur = appState.activeMonth || 'all';
    const isValidIsoMonth = /^\d{4}-\d{2}$/.test(cur);
    if (cur !== 'all' && !isValidIsoMonth && months.length > 0 && !months.includes(cur)) {
        cur = 'all';
        appState.activeMonth = 'all';
    }

    const totalAll = countFn('all');
    const activeLabel = formatMonthKeyLabel(cur);
    const activeCount = countFn(cur);
    const menuId = `dd-${containerId}`;

    let listItems = `
        <button type="button" onclick="setActiveMonth('all')" class="w-full px-3 py-2 text-left hover:bg-emerald-50 flex items-center justify-between gap-2 cursor-pointer ${cur === 'all' ? 'bg-emerald-50/90 text-[#107c41] font-bold' : 'text-slate-700 font-semibold'}">
            <span class="inline-flex items-center gap-2">
                <i class="fa-solid ${cur === 'all' ? 'fa-circle-check text-[#107c41]' : 'fa-layer-group text-slate-400'} text-[11px]"></i>
                <span>Semua Bulan</span>
            </span>
            <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${cur === 'all' ? 'bg-[#107c41] text-white' : 'bg-slate-100 text-slate-600'}">${totalAll}</span>
        </button>`;

    if (months.length > 0) {
        listItems += `<div class="my-1 border-t border-slate-100"></div>`;
        months.forEach(mk => {
            const cnt = countFn(mk);
            const isAct = cur === mk;
            const label = formatMonthKeyLabel(mk);
            listItems += `
            <div class="flex items-center justify-between hover:bg-emerald-50/70 ${isAct ? 'bg-emerald-50/90' : ''}">
                <button type="button" onclick="setActiveMonth('${esc(mk)}')" class="flex-1 px-3 py-2 text-left flex items-center justify-between gap-2 cursor-pointer ${isAct ? 'text-[#107c41] font-bold' : 'text-slate-700 font-medium'}">
                    <span class="inline-flex items-center gap-2">
                        <i class="fa-solid ${isAct ? 'fa-circle-check text-[#107c41]' : 'fa-calendar text-slate-400'} text-[11px]"></i>
                        <span>${esc(label)}</span>
                    </span>
                    <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${isAct ? 'bg-[#107c41] text-white' : 'bg-slate-100 text-slate-600'}">${cnt}</span>
                </button>
                ${months.length > 1 ? `<button type="button" onclick="deleteMonthData('${esc(mk)}', event)" title="Hapus data bulan ${esc(label)}" class="px-2.5 py-2 text-slate-400 hover:text-rose-600 cursor-pointer"><i class="fa-solid fa-trash-can text-[11px]"></i></button>` : ''}
            </div>`;
        });
    }

    el.innerHTML = `
    <div class="month-dropdown-wrap relative inline-block">
        <button type="button" onclick="toggleMonthDropdown('${menuId}', event)" class="min-h-[34px] px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer inline-flex items-center gap-2 border border-slate-300 transition">
            <i class="fa-regular fa-calendar-check text-slate-500"></i>
            <span class="tabular-nums">${esc(activeLabel)} (${activeCount})</span>
            <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 ml-0.5"></i>
        </button>
        <div id="${menuId}" class="month-dropdown-menu spj-modal-card hidden absolute left-0 mt-1.5 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 py-1.5 z-50 text-xs max-h-72 overflow-y-auto">
            <div class="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
                Pilih Bulan Tersimpan (${months.length} Bln)
            </div>
            ${listItems}
        </div>
    </div>`;
}

function renderAllMonthBars() {
    renderMonthBarInto('bku-month-bar', mk => mk === 'all' ? appState.drafts.length : appState.drafts.filter(d => getDraftMonthKey(d) === mk).length);
    renderMonthBarInto('spj-tx-month-bar', mk => mk === 'all' ? appState.transactions.length : appState.transactions.filter(t => getTxMonthKey(t) === mk).length);
    renderMonthBarInto('konsumsi-month-bar', mk => mk === 'all' ? appState.meetings.length : appState.meetings.filter(m => getMeetingMonthKey(m) === mk).length);
    renderMonthBarInto('honor-month-bar', mk => {
        if (mk === 'all') return (appState.honorPeriods || []).length + (appState.tukangPeriods || []).length + (appState.ekskulPeriods || []).length + (appState.kuotaPeriods || []).length + (appState.listrikPeriods || []).length;
        return (appState.honorPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk).length + (appState.tukangPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk).length + (appState.ekskulPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk).length + (appState.kuotaPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk).length + (appState.listrikPeriods || []).filter(p => getHonorPeriodMonthKey(p) === mk).length;
    });
    renderMonthBarInto('transpor-month-bar', mk => mk === 'all' ? (appState.transporItems || []).length : (appState.transporItems || []).filter(tr => getTransporMonthKey(tr) === mk).length);

    const impBadge = document.getElementById('imp-active-month-badge');
    if (impBadge) impBadge.textContent = formatMonthKeyLabel(appState.activeMonth || 'all');
    if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();
}

function setActiveMonth(monthKey, silent = false) {
    if (!window._isJumpingToBnu && typeof clearActiveBnuFocus === 'function') {
        clearActiveBnuFocus(false);
    }
    syncStateRecipientsToActivePeriod();
    syncStateTukangRecipientsToActivePeriod();
    syncStateEkskulRecipientsToActivePeriod();
    syncStateKuotaRecipientsToActivePeriod();
    syncStateListrikRecipientsToActivePeriod();
    appState.activeMonth = monthKey || 'all';

    if (appState.activeMonth !== 'all') {
        const txIdx = appState.transactions.findIndex(t => getTxMonthKey(t) === appState.activeMonth);
        if (txIdx >= 0) appState.activeTxIndex = txIdx;
        const mIdx = appState.meetings.findIndex(m => getMeetingMonthKey(m) === appState.activeMonth);
        if (mIdx >= 0) appState.activeMeetingIndex = mIdx;
        const pIdx = appState.honorPeriods.findIndex(p => getHonorPeriodMonthKey(p) === appState.activeMonth);
        if (pIdx >= 0) appState.activeHonorPeriodIndex = pIdx;
        const tIdx = (appState.tukangPeriods || []).findIndex(p => getHonorPeriodMonthKey(p) === appState.activeMonth);
        if (tIdx >= 0) appState.activeTukangPeriodIndex = tIdx;
        const eIdx = (appState.ekskulPeriods || []).findIndex(p => getHonorPeriodMonthKey(p) === appState.activeMonth);
        if (eIdx >= 0) appState.activeEkskulPeriodIndex = eIdx;
        const kIdx = (appState.kuotaPeriods || []).findIndex(p => getHonorPeriodMonthKey(p) === appState.activeMonth);
        if (kIdx >= 0) appState.activeKuotaPeriodIndex = kIdx;
        const lIdx = (appState.listrikPeriods || []).findIndex(p => getHonorPeriodMonthKey(p) === appState.activeMonth);
        if (lIdx >= 0) appState.activeListrikPeriodIndex = lIdx;
        const trIdx = (appState.transporItems || []).findIndex(tr => getTransporMonthKey(tr) === appState.activeMonth);
        if (trIdx >= 0) appState.activeTransporIndex = trIdx;
    }
    syncActivePeriodRecipientsToState();
    syncActiveTukangPeriodRecipientsToState();
    syncActiveEkskulPeriodRecipientsToState();
    syncActiveKuotaPeriodRecipientsToState();
    syncActiveListrikPeriodRecipientsToState();
    saveState();

    renderAllMonthBars();
    if (typeof syncImportReferensiBannerMonth === 'function') syncImportReferensiBannerMonth(appState.activeMonth);
    renderDraftsTable();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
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
    if (typeof renderListrikPeriodsTable === 'function') renderListrikPeriodsTable();
    if (typeof renderListrikRecipientsTable === 'function') renderListrikRecipientsTable();
    if (typeof renderListrikStrukPhotosList === 'function') renderListrikStrukPhotosList();
    renderHonorActivePrintSheets();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    refreshDashboardStats();

    if (!silent) {
        toast(`Menampilkan cakupan data: ${formatMonthKeyLabel(appState.activeMonth)}`, 'info');
    }
}

function deleteMonthData(monthKey, ev) {
    if (ev) ev.stopPropagation();
    const label = formatMonthKeyLabel(monthKey);
    if (!confirm(`Hapus seluruh data BKU, SPJ, Konsumsi, Honorarium, Upah Tukang, Pembina Ekskul, Kuota & Transpor/SPPD untuk bulan ${label}?`)) return;

    appState.drafts = appState.drafts.filter(d => getDraftMonthKey(d) !== monthKey);
    appState.bkuLedger = (appState.bkuLedger || []).filter(r => (r?.bulanKey || getMonthKeyFromIso(r?.tanggal)) !== monthKey);
    appState.transactions = appState.transactions.filter(t => getTxMonthKey(t) !== monthKey);
    appState.meetings = appState.meetings.filter(m => getMeetingMonthKey(m) !== monthKey);
    appState.honorPeriods = appState.honorPeriods.filter(p => getHonorPeriodMonthKey(p) !== monthKey);
    appState.tukangPeriods = (appState.tukangPeriods || []).filter(p => getHonorPeriodMonthKey(p) !== monthKey);
    appState.ekskulPeriods = (appState.ekskulPeriods || []).filter(p => getHonorPeriodMonthKey(p) !== monthKey);
    appState.kuotaPeriods = (appState.kuotaPeriods || []).filter(p => getHonorPeriodMonthKey(p) !== monthKey);
    appState.listrikPeriods = (appState.listrikPeriods || []).filter(p => getHonorPeriodMonthKey(p) !== monthKey);
    appState.transporItems = (appState.transporItems || []).filter(tr => getTransporMonthKey(tr) !== monthKey);

    const remMonths = getAvailableMonths();
    if (appState.activeMonth === monthKey) {
        appState.activeMonth = remMonths.length > 0 ? remMonths[remMonths.length - 1] : 'all';
    }
    appState.activeTxIndex = 0;
    appState.activeMeetingIndex = 0;
    appState.activeHonorPeriodIndex = 0;
    appState.activeTukangPeriodIndex = 0;
    appState.activeEkskulPeriodIndex = 0;
    appState.activeKuotaPeriodIndex = 0;
    appState.activeListrikPeriodIndex = 0;
    appState.activeTransporIndex = 0;
    syncActivePeriodRecipientsToState();
    syncActiveTukangPeriodRecipientsToState();
    syncActiveEkskulPeriodRecipientsToState();
    syncActiveKuotaPeriodRecipientsToState();
    syncActiveListrikPeriodRecipientsToState();
    saveState();
    initAllViews();
    toast(`Data bulan ${label} berhasil dihapus. Bulan lain tetap aman.`, 'info');
}

function setDashboardChartMode(mode) {
    dashboardChartMode = mode === 'kategori' ? 'kategori' : 'bulan';
    const tabB = document.getElementById('dash-chart-tab-bulan');
    const tabK = document.getElementById('dash-chart-tab-kategori');
    const clsOn = 'min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0d5da6] text-white cursor-pointer transition shadow-2xs';
    const clsOff = 'min-h-[34px] px-3.5 py-1.5 rounded-lg text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 cursor-pointer transition';
    if (tabB) {
        tabB.className = dashboardChartMode === 'bulan' ? clsOn : clsOff;
        tabB.setAttribute('aria-selected', dashboardChartMode === 'bulan' ? 'true' : 'false');
    }
    if (tabK) {
        tabK.className = dashboardChartMode === 'kategori' ? clsOn : clsOff;
        tabK.setAttribute('aria-selected', dashboardChartMode === 'kategori' ? 'true' : 'false');
    }
    const titleEl = document.getElementById('dash-chart-title');
    const subEl = document.getElementById('dash-chart-subtitle');
    if (titleEl) {
        titleEl.textContent = dashboardChartMode === 'bulan' ? 'Realisasi BKU per bulan' : 'Realisasi BKU per kategori';
    }
    if (subEl) {
        subEl.textContent = dashboardChartMode === 'bulan'
            ? 'Oranye: bulan yang dipilih. Angka dalam juta rupiah.'
            : 'Klik kategori untuk langsung membuka modul dokumen terkait.';
    }
    refreshDashboardStats();
}

function toggleDashboardMonthFilter(monthKey) {
    if (!monthKey) return;
    const next = (appState.activeMonth === monthKey) ? 'all' : monthKey;
    setActiveMonth(next, true);
}

function handleGlobalTopSearch(query) {
    const q = String(query || '').trim();
    if (typeof openSmartCommandPalette === 'function' && q) {
        openSmartCommandPalette(q);
        return;
    }
    switchMainModule('spj');
    switchSpjTab('transaksi');
    const inp = document.getElementById('tx-search-input');
    if (inp) {
        inp.value = q;
        renderTransactionsTable();
    }
}

function sumPeriodsNetto(periods) {
    return (periods || []).reduce((acc, p) => {
        const sub = (p?.recipients || []).filter(r => r.aktif).reduce((s, r) => s + calcHonorRecipient(r).netto, 0);
        return acc + sub;
    }, 0);
}

function fmtShortJt(val) {
    const n = Number(val) || 0;
    if (n <= 0) return 'Nihil';
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.', ',') + ' Jt';
    return Math.round(n / 1000) + ' Rb';
}

function _fmtJutaPlain(val) {
    const n = Number(val) || 0;
    if (n <= 0) return 'Nihil';
    if (n >= 100000) return (n / 1000000).toFixed(1).replace('.', ',');
    return (n / 1000000).toFixed(2).replace('.', ',');
}

function _fmtPctId1(val, total) {
    if (!total || total <= 0 || !val || val <= 0) return '0,0%';
    return ((val / total) * 100).toFixed(1).replace('.', ',') + '%';
}

function _fmtShortDayMonthId(iso) {
    const raw = String(iso || '').trim();
    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return raw || '-';
    const shortM = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const moIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
    return `${m[3]} ${shortM[moIdx]}`;
}

function renderDashboardAnalyticsBars(months, drafts, catTotals) {
    const barsEl = document.getElementById('dash-analytics-bars');
    if (!barsEl) return;

    if (dashboardChartMode === 'bulan') {
        const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
        const shortM = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        const mCols = shortM.map((mName, idx) => {
            const mk = `${yr}-${String(idx + 1).padStart(2, '0')}`;
            const mDrafts = drafts.filter(d => getDraftMonthKey(d) === mk);
            const total = mDrafts.reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
            return { mk, short: mName, full: formatMonthKeyLabel(mk), count: mDrafts.length, total };
        });
        const activeCols = mCols.some(c => c.total > 0) ? mCols : months.map(mk => {
            const mDrafts = drafts.filter(d => getDraftMonthKey(d) === mk);
            const mIdx = Math.max(0, (parseInt(String(mk).slice(5, 7), 10) || 1) - 1);
            return { mk, short: shortM[mIdx] || mk, full: formatMonthKeyLabel(mk), count: mDrafts.length, total: mDrafts.reduce((s, d) => s + (Number(d.jumlah) || 0), 0) };
        });
        if (activeCols.length === 0 || activeCols.every(c => c.total === 0)) {
            barsEl.innerHTML = '<div class="py-12 text-center text-xs text-slate-400 italic">Belum ada data realisasi bulanan untuk ditampilkan.</div>';
            return;
        }
        const maxVal = Math.max(1, ...activeCols.map(c => c.total));
        const curMk = appState.activeMonth || 'all';
        barsEl.innerHTML = `
        <div class="overflow-x-auto pb-0.5">
            <div class="flex items-end justify-between gap-2 sm:gap-3 min-w-[520px] h-[276px] pt-2 px-1">
                ${activeCols.map((c, idx) => {
                    const isSelectedMonth = curMk === c.mk;
                    if (c.total <= 0) {
                        return `
                        <button type="button" onclick="toggleDashboardMonthFilter('${esc(c.mk)}')" ondblclick="setActiveMonth('${esc(c.mk)}'); switchMainModule('spj');" title="${esc(c.full)}: Nihil (Rp 0)" class="flex-1 min-w-0 flex flex-col items-center justify-end gap-1.5 cursor-pointer group rounded-lg py-1 hover:bg-slate-50 transition">
                            <span class="text-[11px] font-medium text-slate-400 leading-none mb-0.5">Nihil</span>
                            <span class="text-xs leading-none mt-1 ${isSelectedMonth ? 'font-bold text-[#0f172a]' : 'font-medium text-slate-500 group-hover:text-[#0d5da6]'}">${esc(c.short)}</span>
                        </button>`;
                    }
                    const hPx = Math.max(24, Math.round((c.total / maxVal) * 224));
                    const barCls = isSelectedMonth
                        ? 'bg-[#d97706] group-hover:bg-[#b45309]'
                        : 'bg-[#0d5da6] group-hover:bg-[#0b4f90]';
                    const valCls = isSelectedMonth
                        ? 'text-[#b45309] font-bold'
                        : 'text-slate-700 font-semibold';
                    return `
                    <button type="button" onclick="toggleDashboardMonthFilter('${esc(c.mk)}')" ondblclick="setActiveMonth('${esc(c.mk)}'); switchMainModule('spj');" title="${esc(c.full)}: ${fmtRp(c.total)} (${c.count} baris BKU) — Klik untuk sorot bulan, klik 2x untuk buka SPJ" class="flex-1 min-w-0 flex flex-col items-center justify-end gap-1.5 cursor-pointer group rounded-lg py-1 hover:bg-slate-50/70 transition">
                        <span class="text-[11px] tabular-nums leading-none ${valCls}">${esc(_fmtJutaPlain(c.total))}</span>
                        <div style="height:${hPx}px; --bar-idx:${idx}" class="spj-bar-grow w-full max-w-[42px] rounded-t-[5px] rounded-b-[2px] transition-colors duration-200 ${barCls}"></div>
                        <span class="text-xs leading-none mt-1 ${isSelectedMonth ? 'font-bold text-[#0f172a]' : 'font-medium text-slate-500 group-hover:text-[#0d5da6]'}">${esc(c.short)}</span>
                    </button>`;
                }).join('')}
            </div>
        </div>`;
        return;
    }

    const rows = catTotals.map(c => ({ label: c.label, sub: c.sub || `${c.count} item`, total: c.total, mod: c.mod, color: c.color || '#0d5da6' }));
    if (rows.length === 0) {
        barsEl.innerHTML = '<div class="py-12 text-center text-xs text-slate-400 italic">Belum ada data realisasi untuk ditampilkan.</div>';
        return;
    }
    const maxVal = Math.max(1, ...rows.map(r => r.total));
    const sumAll = Math.max(1, rows.reduce((s, r) => s + r.total, 0));
    barsEl.innerHTML = `<div class="space-y-4 py-2">` + rows.map((r, idx) => {
        const widthPct = r.total > 0 ? Math.max(6, Math.round((r.total / maxVal) * 100)) : 2;
        const shareStr = _fmtPctId1(r.total, sumAll);
        return `
        <button type="button" onclick="switchMainModule('${esc(r.mod)}')" class="w-full text-left block group cursor-pointer rounded-lg p-1.5 -mx-1.5 hover:bg-slate-50 transition">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-[3px] shrink-0" style="background:${r.color}"></span>
                    <span class="font-bold text-[#0f172a] group-hover:text-[#0d5da6] transition truncate">${esc(r.label)}</span>
                    <span class="text-slate-400 hidden sm:inline">&middot; ${esc(r.sub)}</span>
                </div>
                <div class="flex items-center gap-3 tabular-nums shrink-0">
                    <span class="text-xs font-medium text-slate-500">${shareStr}</span>
                    <span class="font-bold text-[#0f172a]">${fmtRp(r.total)}</span>
                </div>
            </div>
            <div class="w-full h-3 bg-slate-100 rounded-[4px] overflow-hidden">
                <div style="width:${widthPct}%; background:${r.color}; --bar-idx:${idx}" class="spj-hbar-grow h-full rounded-[4px]"></div>
            </div>
        </button>`;
    }).join('') + `</div>`;
}

function renderDashboardLiveActivity(txs, meetings, transporList) {
    const el = document.getElementById('dash-live-activity');
    if (!el) return;
    const feed = [];
    txs.forEach(tx => feed.push({
        date: tx.tanggal || '',
        bnu: tx.noBukti || 'BNU',
        uraian: tx.uraian || 'Transaksi SPJ BOS',
        val: calcTxTotals(tx).bruto,
        mod: 'spj'
    }));
    meetings.forEach(m => {
        const rawAg = String(m.agenda || 'Konsumsi Rapat').trim();
        const shortTitle = /^konsumsi\s*\((makan|snack)\)/i.test(rawAg)
            ? rawAg.match(/^konsumsi\s*\((makan|snack)\)/i)[0]
            : rawAg;
        feed.push({
            date: m.tanggalLunas || m.tanggal || '',
            bnu: m.nomorBnu || 'BNU',
            uraian: shortTitle,
            fullTitle: rawAg,
            val: Number(m.nominal) || 0,
            mod: 'konsumsi'
        });
    });
    transporList.forEach(tr => feed.push({
        date: tr.tanggal || '',
        bnu: tr.nomorBnu || 'BNU',
        uraian: tr.maksud || 'Perjalanan Dinas',
        val: calcTransporTotals(tr).total,
        mod: 'transpor'
    }));

    feed.sort((a, b) => {
        const cmpDate = String(b.date).localeCompare(String(a.date));
        if (cmpDate !== 0) return cmpDate;
        return String(b.bnu).localeCompare(String(a.bnu));
    });
    const topItems = feed.slice(0, 3);
    if (topItems.length === 0) {
        el.innerHTML = '<div class="py-8 text-center text-xs text-slate-400 italic">Belum ada aktivitas SPJ.</div>';
        return;
    }
    el.innerHTML = topItems.map(item => `
        <button type="button" onclick="switchMainModule('${esc(item.mod)}')" title="${esc(item.fullTitle || item.uraian)}" class="group w-full text-left py-3 px-1.5 -mx-1.5 rounded-lg hover:bg-slate-50 transition flex items-center justify-between gap-3 cursor-pointer">
            <div class="min-w-0 flex-1">
                <div class="text-[13px] font-semibold text-[#0f172a] group-hover:text-[#0d5da6] truncate transition">${esc(item.uraian)}</div>
                <div class="text-[11.5px] text-slate-500 mt-0.5 tabular-nums truncate">${esc(item.bnu)} &middot; ${esc(_fmtShortDayMonthId(item.date))}</div>
            </div>
            <span class="text-[13px] font-bold text-[#0f172a] tabular-nums shrink-0">${fmtRp(item.val)}</span>
        </button>`).join('');
}

function renderDashboardTopRanking() {
    // Dipertahankan sebagai no-op aman demi kompatibilitas pemanggil lama (ringkasan porsi sudah menyatu di kartu Total Realisasi)
}

function refreshDashboardStats() {
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const setBar = (id, pct) => {
        const el = document.getElementById(id);
        if (!el) return;
        const clamped = Math.max(0, Math.min(100, pct));
        el.style.width = `${clamped}%`;
        el.style.flexGrow = clamped > 0 ? String(Number(clamped.toFixed(3))) : '0';
        el.style.flexShrink = '1';
        el.style.flexBasis = '0%';
        el.classList.toggle('hidden', clamped <= 0);
    };

    const sc = appState.school || {};
    const schoolName = sc.sekolah || 'Sekolah';
    const fiscalYear = sc.tahun || '2026';
    const initials = schoolName.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'BO';

    setTxt('nav-school-name', schoolName);
    setTxt('sb-user-name', sc.kepsekNama || 'Admin Operator BOS');
    setTxt('sb-user-sub', schoolName);
    setTxt('top-avatar-initials', initials);
    setTxt('dash-fiscal-year', `TA ${fiscalYear}`);
    setTxt('dash-realisasi-caption', `Total realisasi TA ${fiscalYear}`);

    let todayStr = `TA ${fiscalYear}`;
    try {
        todayStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (_) {}
    const dashSec = document.getElementById('mod-dashboard');
    if (dashSec && !dashSec.classList.contains('hidden')) {
        const subEl = document.getElementById('nav-cur-mod-subtitle');
        if (subEl) subEl.textContent = `${todayStr} · RKAS BOSP Reguler`;
    }

    const txs = appState.transactions || [];
    const meetings = appState.meetings || [];
    const honorPer = appState.honorPeriods || [];
    const tukangPer = appState.tukangPeriods || [];
    const ekskulPer = appState.ekskulPeriods || [];
    const kuotaPer = appState.kuotaPeriods || [];
    const listrikPer = appState.listrikPeriods || [];
    const transporList = appState.transporItems || [];
    const drafts = appState.drafts || [];
    const employees = appState.employees || [];
    const vendors = appState.vendors || [];
    const pajakItems = appState.pajakItems || [];

    const spjTotal = txs.reduce((s, tx) => s + calcTxTotals(tx).bruto, 0);
    const konsTotal = meetings.reduce((s, m) => s + (Number(m.nominal) || 0), 0);
    const notulenCount = meetings.filter(m => m.cetakResume !== false).length;
    const hTot = getActiveHonorTotals();
    const tTot = getActiveHonorTotals(appState.tukangRecipients);
    const eTot = getActiveHonorTotals(appState.ekskulRecipients);
    const kTot = getActiveHonorTotals(appState.kuotaRecipients);
    const lTot = getActiveHonorTotals(appState.listrikRecipients);
    const honorAllTotal = honorPer.length > 0 ? sumPeriodsNetto(honorPer) : hTot.netto;
    const tukangAllTotal = tukangPer.length > 0 ? sumPeriodsNetto(tukangPer) : tTot.netto;
    const ekskulAllTotal = ekskulPer.length > 0 ? sumPeriodsNetto(ekskulPer) : eTot.netto;
    const kuotaAllTotal = kuotaPer.length > 0 ? sumPeriodsNetto(kuotaPer) : kTot.netto;
    const listrikAllTotal = listrikPer.length > 0 ? sumPeriodsNetto(listrikPer) : lTot.netto;
    const honorCombined = honorAllTotal + tukangAllTotal + ekskulAllTotal + kuotaAllTotal + listrikAllTotal;
    const transporTotal = transporList.reduce((s, tr) => s + calcTransporTotals(tr).total, 0);

    // Pengaman anti-hitung-ganda pada total lintas modul untuk BNU Dual-Dokumen (WiFi+Kuota & Konsumsi PBJ)
    const txBnuKeySet = new Set(txs.map(tx => `${getTxMonthKey(tx)}||${String(tx.noBukti || '').trim().toUpperCase()}`));
    const dualKuotaOverlap = drafts
        .filter(d => d.kategori === 'kuota' && txBnuKeySet.has(`${getDraftMonthKey(d)}||${String(d.noBukti || '').trim().toUpperCase()}`))
        .reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
    const dualKonsOverlap = txs
        .filter(tx => Boolean(tx.isKonsumsiPbj))
        .reduce((s, tx) => s + calcTxTotals(tx).bruto, 0);
    const spjDisplayNet = Math.max(0, spjTotal - dualKonsOverlap - dualKuotaOverlap);
    const grandTotal = Math.max(0, spjDisplayNet + konsTotal + honorCombined + transporTotal);
    const propSum = Math.max(1, spjDisplayNet + konsTotal + honorCombined + transporTotal);

    setTxt('sb-badge-spj', String(txs.length));
    setTxt('sb-badge-konsumsi', String(meetings.length));
    setTxt('sb-badge-honor', String(honorPer.length + tukangPer.length + ekskulPer.length + kuotaPer.length + listrikPer.length));
    setTxt('sb-badge-honor-guru', String(honorPer.length));
    setTxt('sb-badge-honor-tukang', String(tukangPer.length));
    setTxt('sb-badge-honor-ekskul', String(ekskulPer.length));
    setTxt('sb-badge-honor-kuota', String(kuotaPer.length));
    setTxt('sb-badge-honor-listrik', String(listrikPer.length));
    setTxt('sb-badge-transpor', String(transporList.length));
    setTxt('sb-badge-pemeliharaan', String((Array.isArray(appState.maintenancePackages) ? appState.maintenancePackages : []).length));
    setTxt('sb-badge-pendukung', String(pajakItems.length));

    if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();

    // Kartu Total Realisasi + Stacked Proportional Bar + 4 Baris Kategori
    setTxt('dash-grand-total', fmtRp(grandTotal));

    const segSpj = grandTotal > 0 ? (spjDisplayNet / propSum) * 100 : 0;
    const segKons = grandTotal > 0 ? (konsTotal / propSum) * 100 : 0;
    const segHonor = grandTotal > 0 ? (honorCombined / propSum) * 100 : 0;
    const segTranspor = grandTotal > 0 ? (transporTotal / propSum) * 100 : 0;
    setBar('dash-seg-spj', segSpj);
    setBar('dash-seg-kons', segKons);
    setBar('dash-seg-honor', segHonor);
    setBar('dash-seg-transpor', segTranspor);

    setTxt('dash-row-spj-sub', `${txs.length} transaksi · ${vendors.length} toko/CV`);
    setTxt('dash-row-spj-pct', _fmtPctId1(spjDisplayNet, propSum));
    setTxt('dash-row-spj-val', fmtRp(spjDisplayNet));

    setTxt('dash-row-kons-sub', `${meetings.length} baris · ${notulenCount} notulen`);
    setTxt('dash-row-kons-pct', _fmtPctId1(konsTotal, propSum));
    setTxt('dash-row-kons-val', fmtRp(konsTotal));

    setTxt('dash-row-honor-sub', `${honorPer.length} honor · ${tukangPer.length} tukang · ${ekskulPer.length} ekskul · ${kuotaPer.length} kuota · ${listrikPer.length} listrik`);
    setTxt('dash-row-honor-pct', _fmtPctId1(honorCombined, propSum));
    setTxt('dash-row-honor-val', fmtRp(honorCombined));

    setTxt('dash-row-transpor-sub', `${transporList.length} perjalanan dinas · ${employees.length} pegawai`);
    setTxt('dash-row-transpor-pct', _fmtPctId1(transporTotal, propSum));
    setTxt('dash-row-transpor-val', fmtRp(transporTotal));

    // Catatan ringkas bila filter bulan tertentu sedang disorot
    const monthNoteEl = document.getElementById('dash-active-month-note');
    if (monthNoteEl) {
        const curMk = appState.activeMonth || 'all';
        if (curMk !== 'all') {
            const mTotal = drafts.filter(d => getDraftMonthKey(d) === curMk).reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
            monthNoteEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#d97706] shrink-0" aria-hidden="true"></span><span>${esc(formatMonthKeyLabel(curMk))}: <strong class="text-slate-800">${esc(fmtRp(mTotal))}</strong></span>`;
            monthNoteEl.classList.remove('hidden');
        } else {
            monthNoteEl.classList.add('hidden');
        }
    }

    // Kartu Status Pemeriksaan
    const bkuEl = document.getElementById('dash-status-bku');
    if (bkuEl) {
        if (drafts.length > 0) {
            bkuEl.className = 'text-xs font-bold text-[#107c41] tabular-nums';
            bkuEl.textContent = `✓ ${drafts.length} baris klop`;
        } else {
            bkuEl.className = 'text-xs font-semibold text-slate-500 tabular-nums';
            bkuEl.textContent = 'Belum ada BKU';
        }
    }
    const ntpnEl = document.getElementById('dash-status-ntpn');
    if (ntpnEl) {
        const ntpnReady = pajakItems.filter(p => String(p.ntpn || '').trim().length >= 8).length;
        if (pajakItems.length === 0) {
            ntpnEl.className = 'text-xs font-semibold text-slate-500 tabular-nums';
            ntpnEl.textContent = 'Belum ada pajak';
        } else if (ntpnReady === pajakItems.length) {
            ntpnEl.className = 'text-xs font-bold text-[#107c41] tabular-nums';
            ntpnEl.textContent = `✓ ${ntpnReady}/${pajakItems.length} lengkap`;
        } else {
            ntpnEl.className = 'text-xs font-bold text-amber-700 tabular-nums';
            ntpnEl.textContent = `${ntpnReady}/${pajakItems.length} terisi`;
        }
    }
    setTxt('dash-status-vendors', `${vendors.length} terdaftar`);

    // Sinkronkan status tersimpan inline di baris aksi Dashboard bila header sudah terisi
    const hdrDiskLbl = document.getElementById('header-disk-label');
    const dashDiskLbl = document.getElementById('dash-disk-inline-label');
    if (hdrDiskLbl && dashDiskLbl && hdrDiskLbl.textContent) {
        dashDiskLbl.textContent = hdrDiskLbl.textContent;
    }

    const months = getAvailableMonths();
    const catTotals = [
        { label: 'SPJ Barang & Jasa', sub: `${txs.length} transaksi`, total: spjDisplayNet, count: txs.length, mod: 'spj', color: '#0d5da6' },
        { label: 'Konsumsi & Rapat', sub: `${meetings.length} baris`, total: konsTotal, count: meetings.length, mod: 'konsumsi', color: '#d97706' },
        { label: 'Honor, Tukang & Ekskul', sub: `${honorPer.length + tukangPer.length + ekskulPer.length + kuotaPer.length + listrikPer.length} periode`, total: honorCombined, count: honorPer.length + tukangPer.length + ekskulPer.length + kuotaPer.length + listrikPer.length, mod: 'honor', color: '#60a5fa' },
        { label: 'Transpor & SPPD', sub: `${transporList.length} perjalanan`, total: transporTotal, count: transporList.length, mod: 'transpor', color: '#1e293b' }
    ];

    renderDashboardAnalyticsBars(months, drafts, catTotals);
    renderDashboardLiveActivity(txs, meetings, transporList);
}
