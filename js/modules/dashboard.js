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

function _getWritableActivePeriod(periods, activeIdx, filteredList) {
    const per = (periods || [])[activeIdx];
    if (!per) return null;
    if (!Array.isArray(filteredList) || filteredList.length === 0) return null;
    if (!filteredList.some(p => p && p.id === per.id)) return null;
    return per;
}

function syncStateRecipientsToActivePeriod() {
    const per = _getWritableActivePeriod(appState.honorPeriods, appState.activeHonorPeriodIndex, getFilteredHonorPeriods());
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.honorRecipients || []));
    }
}

function syncActivePeriodRecipientsToState() {
    const per = getActiveHonorPeriod();
    appState.honorRecipients = (per && Array.isArray(per.recipients)) ? JSON.parse(JSON.stringify(per.recipients)) : [];
}

function syncStateTukangRecipientsToActivePeriod() {
    const per = _getWritableActivePeriod(appState.tukangPeriods, appState.activeTukangPeriodIndex, getFilteredTukangPeriods());
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.tukangRecipients || []));
    }
}

function syncActiveTukangPeriodRecipientsToState() {
    const per = getActiveTukangPeriod();
    appState.tukangRecipients = (per && Array.isArray(per.recipients)) ? JSON.parse(JSON.stringify(per.recipients)) : [];
}

function syncStateEkskulRecipientsToActivePeriod() {
    const per = _getWritableActivePeriod(appState.ekskulPeriods, appState.activeEkskulPeriodIndex, getFilteredEkskulPeriods());
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.ekskulRecipients || []));
    }
}

function syncActiveEkskulPeriodRecipientsToState() {
    const per = getActiveEkskulPeriod();
    appState.ekskulRecipients = (per && Array.isArray(per.recipients)) ? JSON.parse(JSON.stringify(per.recipients)) : [];
}

function syncStateKuotaRecipientsToActivePeriod() {
    const per = _getWritableActivePeriod(appState.kuotaPeriods, appState.activeKuotaPeriodIndex, getFilteredKuotaPeriods());
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.kuotaRecipients || []));
    }
}

function syncActiveKuotaPeriodRecipientsToState() {
    const per = getActiveKuotaPeriod();
    appState.kuotaRecipients = (per && Array.isArray(per.recipients)) ? JSON.parse(JSON.stringify(per.recipients)) : [];
}

function syncStateListrikRecipientsToActivePeriod() {
    const per = _getWritableActivePeriod(appState.listrikPeriods, appState.activeListrikPeriodIndex, getFilteredListrikPeriods());
    if (per) {
        per.recipients = JSON.parse(JSON.stringify(appState.listrikRecipients || []));
    }
}

function syncActiveListrikPeriodRecipientsToState() {
    const per = typeof getActiveListrikPeriod === 'function' ? getActiveListrikPeriod() : null;
    appState.listrikRecipients = (per && Array.isArray(per.recipients)) ? JSON.parse(JSON.stringify(per.recipients)) : [];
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
        <button type="button" onclick="toggleMonthDropdown('${menuId}', event)" class="h-9 px-3 rounded-[10px] bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer inline-flex items-center gap-2 border border-slate-200 shadow-2xs transition">
            <i class="fa-regular fa-calendar-check text-slate-500"></i>
            <span class="tabular-nums">${esc(activeLabel)} (${activeCount})</span>
            <i class="fa-solid fa-chevron-down text-[10px] text-slate-400 ml-0.5"></i>
        </button>
        <div id="${menuId}" class="month-dropdown-menu spj-modal-card hidden absolute left-0 mt-1.5 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 py-1.5 z-50 text-xs max-h-72 overflow-y-auto">
            <div class="px-3 py-1.5 text-[11px] font-semibold tracking-[0.01em] text-slate-500 border-b border-slate-100 mb-1">
                Pilih bulan tersimpan (${months.length} bln)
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
        titleEl.textContent = dashboardChartMode === 'bulan'
            ? 'Realisasi BKU per bulan'
            : 'Proporsi kategori ARKAS & kesesuaian BKU';
    }
    if (subEl) {
        subEl.textContent = dashboardChartMode === 'bulan'
            ? 'Oranye: bulan yang dipilih. Angka dalam juta rupiah.'
            : 'Perbandingan 8 kategori resmi RKAS Pertahun terhadap realisasi BKU.';
    }
    refreshDashboardStats();
}

let dashboardInspectMonth = ''; // Cakupan sorotan lokal khusus Dashboard (terpisah dari appState.activeMonth modul kerja)

function resetDashboardInspectMonth() {
    dashboardInspectMonth = '';
    if (typeof dashboardDonutScope !== 'undefined') dashboardDonutScope = 'year';
}

function toggleDashboardMonthFilter(monthKey) {
    if (!monthKey) return;
    dashboardInspectMonth = (dashboardInspectMonth === monthKey) ? '' : String(monthKey);
    if (!dashboardInspectMonth && typeof dashboardDonutScope !== 'undefined') {
        dashboardDonutScope = 'year';
    }
    refreshDashboardStats();
}

function openMonthInReferensiBku(monthKey) {
    if (!monthKey) return;
    setActiveMonth(monthKey, true);
    if (typeof switchMainModule === 'function') switchMainModule('spj');
    if (typeof switchSpjTab === 'function') switchSpjTab('referensi');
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

// ==================== GRAFIK DONUT 8 KATEGORI RESMI ARKAS & KESESUAIAN RKAS VS BKU ====================
let dashboardDonutSource = 'rkas'; // 'rkas' | 'bku'
let dashboardDonutScope = 'year';  // 'year' | 'month'
let dashboardDonutSelectedCat = '';
let _lastDashArkasData = null;

const ARKAS_BELANJA_CATEGORIES = [
    { key: 'honorarium',        label: 'Honorarium',               color: '#9fa3c7', hoverColor: '#868bb6', strokeColor: '#7277a6', col: 'left' },
    { key: 'barang',            label: 'Barang',                   color: '#b8d8be', hoverColor: '#9bc7a4', strokeColor: '#6ca478', col: 'left' },
    { key: 'jasa',              label: 'Jasa',                     color: '#e8a88a', hoverColor: '#dd916d', strokeColor: '#c7754e', col: 'left' },
    { key: 'pemeliharaan',      label: 'Pemeliharaan',             color: '#f48a9c', hoverColor: '#ec6e84', strokeColor: '#d9536d', col: 'left' },
    { key: 'perjalanan_dinas',  label: 'Perjalanan Dinas',         color: '#fce09b', hoverColor: '#f7d173', strokeColor: '#d5a021', col: 'right' },
    { key: 'modal_peralatan',   label: 'Modal Peralatan Mesin',    color: '#f9ccd6', hoverColor: '#f3b2c1', strokeColor: '#db859a', col: 'right' },
    { key: 'modal_aset_lain',   label: 'Modal Aset Tetap Lainnya', color: '#9bc7e2', hoverColor: '#7bb4d7', strokeColor: '#5090b8', col: 'right' },
    { key: 'belum_dianggarkan', label: 'Belum Dianggarkan',        color: '#d4d6db', hoverColor: '#c0c4cc', strokeColor: '#94a3b8', col: 'right', isRemainder: true }
];

const ARKAS_HONORARIUM_REKENING_SET = new Set([
    '5.1.02.02.01.0003',
    '5.1.02.02.01.0004',
    '5.1.02.02.01.0006',
    '5.1.02.02.01.0007',
    '5.1.02.02.01.0008',
    '5.1.02.02.01.0009',
    '5.1.02.02.01.0011',
    '5.1.02.02.01.0013'
]);

function classifyArkasBelanjaCategory(rekening, program = '', uraian = '', kategori = '') {
    const r = String(rekening || '').replace(/\s+/g, '').replace(/\.$/, '');
    const p = String(program || '').trim();
    const k = String(kategori || '').toLowerCase().trim();
    const isProgHonor = /^\d{1,2}\.12(?:\.|$)/.test(p);

    if (r.startsWith('5.2.02')) return 'modal_peralatan';
    if (r.startsWith('5.2.05') || r.startsWith('5.2.01') || r.startsWith('5.2.03') || r.startsWith('5.2.04')) return 'modal_aset_lain';
    if (r.startsWith('5.2.')) return 'modal_peralatan';
    if (r.startsWith('5.1.02.04') || k === 'transpor') return 'perjalanan_dinas';
    if (r.startsWith('5.1.02.03')) return 'pemeliharaan';
    if (r.startsWith('5.1.02.01')) return 'barang';
    if (r.startsWith('5.1.02.02')) {
        if (ARKAS_HONORARIUM_REKENING_SET.has(r) || isProgHonor || k === 'honor') return 'honorarium';
        return 'jasa';
    }
    if (k === 'honor' || isProgHonor) return 'honorarium';
    if (k === 'konsumsi') return 'barang';
    if (k === 'tukang' || k === 'ekskul' || k === 'kuota' || k === 'listrik') return 'jasa';
    const u = String(uraian || '').toLowerCase();
    if (/\b(perjalanan\s+dinas|transpor|sppd)\b/.test(u)) return 'perjalanan_dinas';
    if (/\b(pemeliharaan|servis|perbaikan)\b/.test(u)) return 'pemeliharaan';
    if (/\b(honorarium|honor\s+guru|honor\s+tendik)\b/.test(u)) return 'honorarium';
    return 'barang';
}

function _fmtPctArkas(pct) {
    const n = Number(pct);
    if (!Number.isFinite(n) || n <= 0) return '0%';
    const rounded = Math.round(n * 100) / 100;
    const str = rounded.toFixed(2).replace(/\.?0+$/, '');
    return str.replace('.', ',') + '%';
}

function computeArkasCategoryReconciliation(options = {}) {
    const st = options.state || (typeof appState !== 'undefined' ? appState : {});
    const fiscalYear = String(st?.school?.tahun || '2026').trim();
    const activeMonth = options.activeMonth !== undefined ? options.activeMonth : (dashboardInspectMonth || 'all');
    const useMonthScope = (options.scope || dashboardDonutScope) === 'month' && activeMonth && activeMonth !== 'all';

    const rr = st?.rkasRincian || {};
    const r12 = st?.rkas12 || {};
    const rkasItems = Array.isArray(rr.items) ? rr.items : [];
    const rkasKegiatan = Array.isArray(rr.kegiatan) ? rr.kegiatan : [];
    const allDrafts = Array.isArray(options.drafts) ? options.drafts : (Array.isArray(st?.drafts) ? st.drafts : []);
    const scopedDrafts = useMonthScope
        ? allDrafts.filter(d => (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : String(d?.bulanKey || d?.tanggal || '').slice(0, 7)) === activeMonth)
        : allDrafts;

    const hasRkasItems = rkasItems.length > 0;
    const rkas12Pagu = Math.max(0, Math.round(Number(r12.pagu) || 0));
    const rkasRincianPagu = Math.max(0, Math.round(Number(rr.pagu) || 0));
    const hasRkasMeta = hasRkasItems || rkasKegiatan.length > 0 || rkas12Pagu > 0;
    const rawPagu = hasRkasMeta ? (rkasRincianPagu || rkas12Pagu) : 0;

    const buckets = {};
    ARKAS_BELANJA_CATEGORIES.forEach(c => {
        buckets[c.key] = { rkas: 0, rkasCount: 0, bku: 0, bkuCount: 0 };
    });

    // Hitung RKAS Pertahun per 8 kategori + agregasi 3 indikator Juknis BOSP (Komp. 12, 08, 02)
    let juknisHonor = 0;
    let juknisSarpras = 0;
    let juknisBuku = 0;
    let sumRkas = 0;
    rkasItems.forEach(it => {
        const jml = Math.max(0, Math.round(Number(it?.jumlah) || ((Number(it?.operasi) || 0) + (Number(it?.modal) || 0))));
        if (!jml) return;
        const cat = classifyArkasBelanjaCategory(it?.rekening, it?.program, it?.uraian, '');
        if (buckets[cat]) {
            buckets[cat].rkas += jml;
            buckets[cat].rkasCount += 1;
        }
        sumRkas += jml;
        const pm = String(it?.program || '').trim().match(/^\d{1,2}\.(\d{1,2})(?:\.|$)/);
        const komp = pm ? pm[1].padStart(2, '0') : '';
        if (komp === '12' || cat === 'honorarium') juknisHonor += jml;
        if (komp === '08') juknisSarpras += jml;
        if (komp === '02') juknisBuku += jml;
    });

    // Fallback indikator Juknis dari rkas12 bila rincian item tidak membawa kode program lengkap
    if (Array.isArray(r12.items) && r12.items.length > 0) {
        const getR12Tot = (kode) => {
            const f = r12.items.find(x => String(x?.kode || '').padStart(2, '0') === kode);
            return f ? Math.max(0, Math.round((Number(f.operasi) || 0) + (Number(f.modal) || 0))) : 0;
        };
        if (juknisHonor === 0) juknisHonor = getR12Tot('12');
        if (juknisSarpras === 0) juknisSarpras = getR12Tot('08');
        if (juknisBuku === 0) juknisBuku = getR12Tot('02');
    }

    let sumBku = 0;
    scopedDrafts.forEach(d => {
        const jml = Math.max(0, Math.round(Number(d?.jumlah) || 0));
        if (!jml) return;
        const cat = classifyArkasBelanjaCategory(d?.rekening, d?.program, d?.uraian, d?.kategori);
        if (buckets[cat]) {
            buckets[cat].bku += jml;
            buckets[cat].bkuCount += 1;
        }
        sumBku += jml;
    });

    const effectivePagu = rawPagu > 0 ? rawPagu : (sumRkas > 0 ? sumRkas : 0);
    const denomRkas = Math.max(effectivePagu, sumRkas);
    const denomBku = (!useMonthScope && effectivePagu > 0) ? Math.max(effectivePagu, sumBku) : sumBku;

    const belumRkas = (hasRkasItems && effectivePagu > 0) ? Math.max(0, effectivePagu - sumRkas) : 0;
    const belumBku = (!useMonthScope && effectivePagu > 0) ? Math.max(0, effectivePagu - sumBku) : 0;
    buckets.belum_dianggarkan.rkas = belumRkas;
    buckets.belum_dianggarkan.bku = belumBku;

    let matchCount = 0;
    let remainingCount = 0;
    let overCount = 0;
    let activeCatCount = 0;

    const rows = ARKAS_BELANJA_CATEGORIES.map(meta => {
        const b = buckets[meta.key];
        const pctRkas = denomRkas > 0 ? (b.rkas / denomRkas) * 100 : 0;
        const pctBku = denomBku > 0 ? (b.bku / denomBku) * 100 : 0;
        const diff = b.rkas - b.bku;
        const serapPct = b.rkas > 0 ? (b.bku / b.rkas) * 100 : (b.bku > 0 ? 100 : 0);

        let status = 'nil';
        let statusLabel = 'Nihil';
        if (meta.isRemainder) {
            if (!hasRkasItems) {
                status = 'nil';
                statusLabel = '—';
            } else if (useMonthScope) {
                status = 'nil';
                statusLabel = 'Cakupan bulanan';
            } else if (b.rkas === 0 && b.bku === 0) {
                status = 'match';
                statusLabel = 'Terserap penuh';
            } else if (b.bku > 0) {
                status = 'remaining';
                statusLabel = `Sisa ${_fmtPctArkas(pctBku)}`;
            } else {
                status = 'remaining';
                statusLabel = 'Belum dianggarkan';
            }
        } else {
            if (b.rkas > 0 || b.bku > 0) activeCatCount += 1;
            if (!hasRkasItems) {
                status = b.bku > 0 ? 'no_rkas' : 'nil';
                statusLabel = b.bku > 0 ? 'Belum ada RKAS' : 'Nihil';
            } else if (b.rkas === 0 && b.bku === 0) {
                status = 'nil';
                statusLabel = 'Nihil';
            } else if (diff === 0) {
                status = 'match';
                statusLabel = 'Sesuai';
                matchCount += 1;
            } else if (diff > 0) {
                status = 'remaining';
                statusLabel = b.bku === 0 ? 'Belum terserap' : `Sisa ${_fmtPctArkas((diff / b.rkas) * 100)}`;
                remainingCount += 1;
            } else {
                status = 'over';
                statusLabel = b.rkas === 0 ? 'Di luar RKAS' : 'Melebihi';
                overCount += 1;
            }
        }

        return {
            ...meta,
            rkas: b.rkas,
            rkasCount: b.rkasCount,
            bku: b.bku,
            bkuCount: b.bkuCount,
            pctRkas,
            pctBku,
            diff,
            serapPct,
            status,
            statusLabel
        };
    });

    const requestedSrc = options.source || dashboardDonutSource;
    const effectiveSource = !hasRkasItems ? 'bku' : requestedSrc;

    const hasAnyData = hasRkasItems || sumBku > 0 || allDrafts.length > 0;
    const juknisBase = effectivePagu > 0 ? effectivePagu : sumRkas;
    const juknis = (hasRkasItems && juknisBase > 0) ? {
        honorPct: (juknisHonor / juknisBase) * 100,
        honorOk: (juknisHonor / juknisBase) * 100 <= 20.001,
        sarprasPct: (juknisSarpras / juknisBase) * 100,
        sarprasOk: (juknisSarpras / juknisBase) * 100 <= 20.001,
        bukuPct: (juknisBuku / juknisBase) * 100,
        bukuOk: (juknisBuku / juknisBase) * 100 >= 9.999
    } : null;

    const allMatch = hasRkasItems && sumRkas > 0 && overCount === 0 && remainingCount === 0 && matchCount === activeCatCount;
    return {
        fiscalYear,
        activeMonth,
        useMonthScope,
        hasRkasItems,
        hasAnyData,
        sourceLabel: rr.sourceLabel || `RKAS TA ${fiscalYear}`,
        pagu: effectivePagu,
        totalRkas: sumRkas,
        totalBku: sumBku,
        totalDiff: sumRkas - sumBku,
        serapTotalPct: effectivePagu > 0 ? (sumBku / effectivePagu) * 100 : (sumRkas > 0 ? (sumBku / sumRkas) * 100 : 0),
        denomRkas,
        denomBku,
        effectiveSource,
        rows,
        counts: { matchCount, remainingCount, overCount, activeCatCount },
        allMatch,
        juknis
    };
}

function buildArkasDonutSvg(recon, activeSource, selectedKey = '') {
    const W = 460;
    const H = 248;
    const cx = 230;
    const cy = 124;
    const outerR = 82;
    const innerR = 45;
    const midR = (outerR + innerR) / 2;
    const ringThick = outerR - innerR;

    const isBku = activeSource === 'bku';
    const rawSlices = recon.rows.map(r => ({
        key: r.key,
        label: (r.isRemainder && isBku) ? 'Belum Terealisasi' : r.label,
        color: r.color,
        strokeColor: r.strokeColor,
        val: isBku ? r.bku : r.rkas,
        pct: isBku ? r.pctBku : r.pctRkas,
        rkas: r.rkas,
        bku: r.bku,
        diff: r.diff,
        statusLabel: r.statusLabel
    }));

    const positiveSlices = rawSlices.filter(s => s.val > 0 && s.pct > 0);
    const totalShown = isBku ? recon.totalBku : recon.totalRkas;
    const kickerDefault = isBku
        ? (recon.useMonthScope ? formatMonthKeyLabel(recon.activeMonth) : `Realisasi BKU`)
        : `RKAS TA ${recon.fiscalYear}`;
    const valDefault = totalShown > 0 ? fmtShortJt(totalShown) : 'Rp 0';
    const subDefault = isBku && recon.hasRkasItems && !recon.useMonthScope
        ? `Serapan ${_fmtPctArkas(recon.serapTotalPct)}`
        : `${recon.counts.activeCatCount} kategori aktif`;

    if (positiveSlices.length === 0) {
        return `
        <svg class="dash-arkas-donut-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik proporsi kategori ARKAS kosong">
            <circle cx="${cx}" cy="${cy}" r="${midR}" fill="none" stroke="var(--spj-table-border, #e2e8f0)" stroke-width="${ringThick}" />
            <text id="dash-donut-center-kicker" x="${cx}" y="${cy - 10}" text-anchor="middle" class="dash-donut-c-kicker">${esc(kickerDefault)}</text>
            <text id="dash-donut-center-val" x="${cx}" y="${cy + 9}" text-anchor="middle" class="dash-donut-c-val">Rp 0</text>
            <text id="dash-donut-center-sub" x="${cx}" y="${cy + 24}" text-anchor="middle" class="dash-donut-c-sub">Belum ada nilai</text>
        </svg>`;
    }

    const totalPctSum = positiveSlices.reduce((s, x) => s + x.pct, 0) || 100;
    const isSingleFull = positiveSlices.length === 1;
    let curAngle = -Math.PI / 2; // Mulai jam 12 searah jarum jam (persis gaya ARKAS)
    const sliceSvgParts = [];
    const calloutsLeft = [];
    const calloutsRight = [];

    positiveSlices.forEach(s => {
        const sweep = isSingleFull ? Math.PI * 2 : (s.pct / totalPctSum) * Math.PI * 2;
        const startA = curAngle;
        const endA = curAngle + sweep;
        const midA = startA + sweep / 2;
        curAngle = endA;

        const isSel = selectedKey && selectedKey === s.key;
        const dimCls = selectedKey && !isSel ? ' is-dimmed' : (isSel ? ' is-selected' : '');
        const tip = `${s.label}: ${fmtRp(s.val)} (${_fmtPctArkas(s.pct)})`;

        if (isSingleFull) {
            sliceSvgParts.push(
                `<circle class="dash-donut-slice${dimCls}" data-cat-key="${esc(s.key)}" cx="${cx}" cy="${cy}" r="${midR}" fill="none" stroke="${s.color}" stroke-width="${ringThick}" onmouseenter="hoverDashboardArkasCategory('${esc(s.key)}')" onmouseleave="hoverDashboardArkasCategory('')" onclick="toggleSelectDashboardArkasCategory('${esc(s.key)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleSelectDashboardArkasCategory('${esc(s.key)}');}" tabindex="0" role="button" aria-label="${esc(tip)}"><title>${esc(tip)}</title></circle>`
            );
        } else {
            const x1 = cx + outerR * Math.cos(startA);
            const y1 = cy + outerR * Math.sin(startA);
            const x2 = cx + outerR * Math.cos(endA);
            const y2 = cy + outerR * Math.sin(endA);
            const ix1 = cx + innerR * Math.cos(endA);
            const iy1 = cy + innerR * Math.sin(endA);
            const ix2 = cx + innerR * Math.cos(startA);
            const iy2 = cy + innerR * Math.sin(startA);
            const largeArc = sweep > Math.PI ? 1 : 0;
            const d = [
                `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
                `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
                `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
                `A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
                'Z'
            ].join(' ');
            sliceSvgParts.push(
                `<path class="dash-donut-slice${dimCls}" data-cat-key="${esc(s.key)}" d="${d}" fill="${s.color}" stroke="var(--spj-card-bg, #ffffff)" stroke-width="1.35" style="transform-origin:${cx}px ${cy}px" onmouseenter="hoverDashboardArkasCategory('${esc(s.key)}')" onmouseleave="hoverDashboardArkasCategory('')" onclick="toggleSelectDashboardArkasCategory('${esc(s.key)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleSelectDashboardArkasCategory('${esc(s.key)}');}" tabindex="0" role="button" aria-label="${esc(tip)}"><title>${esc(tip)}</title></path>`
            );
        }

        // Garis penunjuk persentase di sekeliling ring (untuk irisan >= 0.4%)
        if (s.pct >= 0.4) {
            const ax = cx + (outerR + 1) * Math.cos(midA);
            const ay = cy + (outerR + 1) * Math.sin(midA);
            const bx = cx + (outerR + 15) * Math.cos(midA);
            const by = cy + (outerR + 15) * Math.sin(midA);
            const isRight = Math.cos(midA) >= -0.02;
            const item = {
                key: s.key,
                pctText: _fmtPctArkas(s.pct),
                ax, ay, bx, by,
                y: by,
                isRight
            };
            if (isRight) calloutsRight.push(item);
            else calloutsLeft.push(item);
        }
    });

    // Algoritma relaksasi jarak vertikal 2-arah agar label irisan kecil tidak pernah saling menimpa
    const relaxSide = (list) => {
        if (list.length <= 1) {
            if (list.length === 1) list[0].y = Math.max(16, Math.min(H - 14, list[0].y));
            return;
        }
        list.sort((a, b) => a.by - b.by);
        const minGap = 18.5;
        const minY = 16;
        const maxY = H - 14;
        for (let i = 0; i < list.length; i++) {
            list[i].y = Math.max(minY, Math.min(maxY, list[i].by));
            if (i > 0 && list[i].y - list[i - 1].y < minGap) {
                list[i].y = list[i - 1].y + minGap;
            }
        }
        if (list[list.length - 1].y > maxY) {
            list[list.length - 1].y = maxY;
            for (let i = list.length - 2; i >= 0; i--) {
                if (list[i + 1].y - list[i].y < minGap) {
                    list[i].y = Math.max(minY, list[i + 1].y - minGap);
                }
            }
        }
    };
    relaxSide(calloutsRight);
    relaxSide(calloutsLeft);

    const calloutParts = [...calloutsRight, ...calloutsLeft].map(c => {
        const elbowX = c.isRight ? Math.max(c.bx, cx + 18) : Math.min(c.bx, cx - 18);
        const tailX = c.isRight ? Math.min(W - 58, elbowX + 16) : Math.max(58, elbowX - 16);
        const textX = c.isRight ? (tailX + 4) : (tailX - 4);
        const anchor = c.isRight ? 'start' : 'end';
        const isSel = selectedKey && selectedKey === c.key;
        const dimCls = selectedKey && !isSel ? ' is-dimmed' : (isSel ? ' is-selected' : '');
        return `
        <g class="dash-donut-callout${dimCls}" data-cat-key="${esc(c.key)}" onmouseenter="hoverDashboardArkasCategory('${esc(c.key)}')" onmouseleave="hoverDashboardArkasCategory('')" onclick="toggleSelectDashboardArkasCategory('${esc(c.key)}')">
            <polyline points="${c.ax.toFixed(1)},${c.ay.toFixed(1)} ${elbowX.toFixed(1)},${c.y.toFixed(1)} ${tailX.toFixed(1)},${c.y.toFixed(1)}" fill="none" stroke="var(--spj-text-muted, #64748b)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" />
            <text x="${textX.toFixed(1)}" y="${(c.y + 3.5).toFixed(1)}" text-anchor="${anchor}" class="dash-donut-pct-lbl">${esc(c.pctText)}</text>
        </g>`;
    });

    return `
    <svg class="dash-arkas-donut-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik Donut Proporsi 8 Kategori ARKAS">
        <g class="dash-donut-slices">${sliceSvgParts.join('')}</g>
        <g class="dash-donut-callouts">${calloutParts.join('')}</g>
        <g class="dash-donut-center" pointer-events="none">
            <text id="dash-donut-center-kicker" x="${cx}" y="${cy - 12}" text-anchor="middle" class="dash-donut-c-kicker">${esc(kickerDefault)}</text>
            <text id="dash-donut-center-val" x="${cx}" y="${cy + 7}" text-anchor="middle" class="dash-donut-c-val">${esc(valDefault)}</text>
            <text id="dash-donut-center-sub" x="${cx}" y="${cy + 22}" text-anchor="middle" class="dash-donut-c-sub">${esc(subDefault)}</text>
        </g>
    </svg>`;
}

function setDashboardDonutSource(src) {
    dashboardDonutSource = src === 'bku' ? 'bku' : 'rkas';
    dashboardDonutSelectedCat = '';
    refreshDashboardStats();
}

function setDashboardDonutScope(scope) {
    dashboardDonutScope = scope === 'month' ? 'month' : 'year';
    dashboardDonutSelectedCat = '';
    refreshDashboardStats();
}

function _applyDashboardArkasHighlight(catKey) {
    const root = document.getElementById('dash-arkas-cat-root');
    const recon = _lastDashArkasData;
    if (!root || !recon) return;

    const effectiveKey = catKey || dashboardDonutSelectedCat || '';
    root.querySelectorAll('[data-cat-key]').forEach(el => {
        const k = el.getAttribute('data-cat-key');
        if (!effectiveKey) {
            el.classList.remove('is-selected', 'is-dimmed');
        } else if (k === effectiveKey) {
            el.classList.add('is-selected');
            el.classList.remove('is-dimmed');
        } else {
            el.classList.remove('is-selected');
            el.classList.add('is-dimmed');
        }
    });

    const isBku = recon.effectiveSource === 'bku';
    const kickerEl = document.getElementById('dash-donut-center-kicker');
    const valEl = document.getElementById('dash-donut-center-val');
    const subEl = document.getElementById('dash-donut-center-sub');
    const stripEl = document.getElementById('dash-arkas-hover-strip');

    if (effectiveKey) {
        const row = recon.rows.find(r => r.key === effectiveKey);
        if (row) {
            const dispLabel = (row.isRemainder && isBku) ? 'Belum Terealisasi' : row.label;
            const shortLbl = dispLabel.length > 16 ? (dispLabel.slice(0, 15) + '…') : dispLabel;
            const shownVal = isBku ? row.bku : row.rkas;
            const shownPct = isBku ? row.pctBku : row.pctRkas;
            if (kickerEl) kickerEl.textContent = shortLbl;
            if (valEl) valEl.textContent = _fmtPctArkas(shownPct);
            if (subEl) subEl.textContent = shownVal > 0 ? fmtShortJt(shownVal) : 'Rp 0';
            if (stripEl) {
                const diffTxt = !recon.hasRkasItems
                    ? 'RKAS belum diimpor'
                    : (row.diff === 0 ? 'Selisih Rp 0 (Sesuai)' : (row.diff > 0 ? `Sisa ${fmtRp(row.diff)}` : `Melebihi ${fmtRp(Math.abs(row.diff))}`));
                stripEl.innerHTML = `<span class="inline-block w-2.5 h-2.5 rounded-[3px] shrink-0" style="background:${row.color}"></span><strong class="text-slate-900">${esc(dispLabel)}</strong><span class="text-slate-400">&middot;</span><span>RKAS: <strong class="tabular-nums">${esc(fmtRp(row.rkas))}</strong></span><span class="text-slate-400">&middot;</span><span>BKU: <strong class="tabular-nums">${esc(fmtRp(row.bku))}</strong></span><span class="text-slate-400">&middot;</span><span class="font-semibold">${esc(diffTxt)}</span>`;
            }
            return;
        }
    }

    const totalShown = isBku ? recon.totalBku : recon.totalRkas;
    if (kickerEl) kickerEl.textContent = isBku ? (recon.useMonthScope ? formatMonthKeyLabel(recon.activeMonth) : 'Realisasi BKU') : `RKAS TA ${recon.fiscalYear}`;
    if (valEl) valEl.textContent = totalShown > 0 ? fmtShortJt(totalShown) : 'Rp 0';
    if (subEl) subEl.textContent = isBku && recon.hasRkasItems && !recon.useMonthScope ? `Serapan ${_fmtPctArkas(recon.serapTotalPct)}` : `${recon.counts.activeCatCount} kategori aktif`;
    if (stripEl) {
        stripEl.innerHTML = `<span class="text-slate-500">Arahkan kursor atau klik kategori untuk detail RKAS vs BKU.</span>`;
    }
}

function hoverDashboardArkasCategory(catKey) {
    _applyDashboardArkasHighlight(catKey || '');
}

function toggleSelectDashboardArkasCategory(catKey) {
    dashboardDonutSelectedCat = (dashboardDonutSelectedCat === catKey) ? '' : String(catKey || '');
    _applyDashboardArkasHighlight(dashboardDonutSelectedCat);
}

function openRkasReconcileFromDashboard() {
    switchMainModule('spj');
    if (typeof switchSpjTab === 'function') switchSpjTab('rekonsiliasi');
}

function renderDashboardArkasCategoryView(drafts) {
    const barsEl = document.getElementById('dash-analytics-bars');
    if (!barsEl) return;

    const recon = computeArkasCategoryReconciliation({ drafts });
    _lastDashArkasData = recon;

    if (!recon.hasAnyData) {
        barsEl.innerHTML = `
        <div class="py-10 px-4 text-center space-y-2.5">
            <div class="text-xs font-semibold text-slate-600">Belum ada data RKAS Pertahun maupun BKU untuk TA ${esc(recon.fiscalYear)}.</div>
            <p class="text-[11.5px] text-slate-400 max-w-md mx-auto">Unggah Kertas Kerja RKAS Pertahun atau BKU terlebih dahulu agar grafik proporsi 8 kategori ARKAS dan pengecekan kesesuaian tampil otomatis.</p>
            <div class="pt-1">
                <button type="button" onclick="switchMainModule('spj'); switchSpjTab('import');" class="min-h-[34px] px-3.5 py-1.5 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-xs font-semibold cursor-pointer transition">
                    Impor BKU / RKAS
                </button>
            </div>
        </div>`;
        return;
    }

    const activeSrc = recon.effectiveSource;
    const isBku = activeSrc === 'bku';
    const hasMonthFilter = Boolean(recon.activeMonth && recon.activeMonth !== 'all');

    // Status keseluruhan kesesuaian RKAS vs BKU
    let summaryBadgeHtml = '';
    if (!recon.hasRkasItems) {
        summaryBadgeHtml = `<button type="button" onclick="openRkasReconcileFromDashboard()" class="dash-arkas-badge dash-arkas-badge-warn cursor-pointer" title="Klik untuk mengunggah Kertas Kerja RKAS Pertahun">RKAS Pertahun belum diimpor &rarr;</button>`;
    } else if (recon.useMonthScope) {
        summaryBadgeHtml = `<span class="dash-arkas-badge dash-arkas-badge-nil">BKU ${esc(formatMonthKeyLabel(recon.activeMonth))} vs RKAS Setahun</span>`;
    } else if (recon.allMatch) {
        summaryBadgeHtml = `<span class="dash-arkas-badge dash-arkas-badge-ok">&#10003; ${recon.counts.matchCount}/${recon.counts.activeCatCount} kategori sesuai RKAS</span>`;
    } else if (recon.counts.overCount > 0) {
        summaryBadgeHtml = `<span class="dash-arkas-badge dash-arkas-badge-over">! ${recon.counts.overCount} kategori melebihi RKAS</span>`;
    } else {
        summaryBadgeHtml = `<span class="dash-arkas-badge dash-arkas-badge-warn">${recon.counts.remainingCount} kategori masih sisa (${esc(_fmtPctArkas(recon.serapTotalPct))} terserap)</span>`;
    }

    const leftLegend = recon.rows.filter(r => r.col === 'left');
    const rightLegend = recon.rows.filter(r => r.col === 'right');
    const renderLegendCol = (list) => list.map(r => {
        const lbl = (r.isRemainder && isBku) ? 'Belum Terealisasi' : r.label;
        const pct = isBku ? r.pctBku : r.pctRkas;
        const val = isBku ? r.bku : r.rkas;
        const isSel = dashboardDonutSelectedCat === r.key;
        const dimCls = dashboardDonutSelectedCat && !isSel ? ' is-dimmed' : (isSel ? ' is-selected' : '');
        return `
        <button type="button" class="dash-arkas-legend-item${dimCls}" data-cat-key="${esc(r.key)}" title="${esc(lbl)}: ${esc(fmtRp(val))} (${esc(_fmtPctArkas(pct))})" onmouseenter="hoverDashboardArkasCategory('${esc(r.key)}')" onmouseleave="hoverDashboardArkasCategory('')" onclick="toggleSelectDashboardArkasCategory('${esc(r.key)}')">
            <span class="dash-arkas-legend-swatch" style="background:${r.color}" aria-hidden="true"></span>
            <span class="dash-arkas-legend-text">${esc(lbl)} <span class="tabular-nums text-slate-500">(${esc(_fmtPctArkas(pct))})</span></span>
        </button>`;
    }).join('');

    const statusBadgeClass = (st) => {
        if (st === 'match') return 'dash-arkas-badge dash-arkas-badge-ok';
        if (st === 'over') return 'dash-arkas-badge dash-arkas-badge-over';
        if (st === 'remaining' || st === 'no_rkas') return 'dash-arkas-badge dash-arkas-badge-warn';
        return 'dash-arkas-badge dash-arkas-badge-nil';
    };

    const tableRowsHtml = recon.rows.map(r => {
        const isRem = Boolean(r.isRemainder);
        const lbl = isRem ? (isBku ? 'Belum Terealisasi' : 'Belum Dianggarkan') : r.label;
        const diffVal = isRem ? (recon.pagu > 0 ? Math.max(0, recon.pagu - recon.totalBku) : 0) : r.diff;
        const diffStr = !recon.hasRkasItems || (isRem && recon.useMonthScope)
            ? '—'
            : (isRem
                ? fmtRp(diffVal)
                : (r.diff === 0 ? 'Rp 0' : (r.diff > 0 ? `+${fmtRp(r.diff)}` : `-${fmtRp(Math.abs(r.diff))}`)));
        const diffTone = !recon.hasRkasItems || isRem || r.diff === 0
            ? 'text-slate-500'
            : (r.diff > 0 ? 'dash-arkas-num-warn' : 'dash-arkas-num-over');
        const subItemsInfo = isRem
            ? (recon.pagu > 0 ? `Pagu ${fmtShortJt(recon.pagu)}` : '')
            : `${r.rkasCount} RKAS · ${r.bkuCount} BKU`;
        const isSel = dashboardDonutSelectedCat === r.key;
        const dimCls = dashboardDonutSelectedCat && !isSel ? ' is-dimmed' : (isSel ? ' is-selected' : '');

        return `
        <tr class="dash-arkas-recon-row${dimCls}" data-cat-key="${esc(r.key)}" onmouseenter="hoverDashboardArkasCategory('${esc(r.key)}')" onmouseleave="hoverDashboardArkasCategory('')" onclick="toggleSelectDashboardArkasCategory('${esc(r.key)}')">
            <td class="py-1.5 pl-2.5 pr-2">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-[3px] shrink-0" style="background:${r.color}" aria-hidden="true"></span>
                    <div class="min-w-0">
                        <div class="font-semibold text-[12px] text-slate-800 leading-tight truncate">${esc(lbl)}</div>
                        ${subItemsInfo ? `<div class="text-[10.5px] text-slate-400 leading-tight">${esc(subItemsInfo)}</div>` : ''}
                    </div>
                </div>
            </td>
            <td class="py-1.5 px-2 text-right tabular-nums whitespace-nowrap">
                ${recon.hasRkasItems
                    ? `<div class="text-[12px] font-semibold text-slate-800">${esc(fmtRp(r.rkas))}</div><div class="text-[10.5px] text-slate-400">${esc(_fmtPctArkas(r.pctRkas))}</div>`
                    : `<span class="text-[11px] text-slate-400 italic">—</span>`}
            </td>
            <td class="py-1.5 px-2 text-right tabular-nums whitespace-nowrap">
                <div class="text-[12px] font-semibold text-slate-800">${esc(fmtRp(r.bku))}</div>
                <div class="text-[10.5px] text-slate-400">${esc(_fmtPctArkas(r.pctBku))}</div>
            </td>
            <td class="py-1.5 px-2 text-right tabular-nums whitespace-nowrap text-[11.5px] font-semibold ${diffTone}">${esc(diffStr)}</td>
            <td class="py-1.5 pl-2 pr-2.5 text-right whitespace-nowrap">
                <span class="${statusBadgeClass(r.status)}">${r.status === 'match' ? '&#10003; ' : ''}${esc(r.statusLabel)}</span>
            </td>
        </tr>`;
    }).join('');

    const totalDiffStr = !recon.hasRkasItems
        ? '—'
        : (recon.totalDiff === 0 ? 'Rp 0' : (recon.totalDiff > 0 ? `+${fmtRp(recon.totalDiff)}` : `-${fmtRp(Math.abs(recon.totalDiff))}`));

    let juknisHtml = '';
    if (recon.juknis) {
        const j = recon.juknis;
        const allJuknisOk = j.honorOk && j.sarprasOk && j.bukuOk;
        juknisHtml = `
        <div class="dash-arkas-juknis ${allJuknisOk ? 'dash-arkas-juknis-ok' : 'dash-arkas-juknis-warn'}">
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11.5px]">
                <span class="font-bold">${allJuknisOk ? '&#10003; Proporsi RKAS sesuai rambu Juknis BOSP' : '! Cek rambu proporsi Juknis BOSP'}</span>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums text-[11px]">
                    <span>Honorarium: <strong>${esc(_fmtPctArkas(j.honorPct))}</strong> <span class="opacity-75">(maks 20%)</span></span>
                    <span>Sarpras Komp.08: <strong>${esc(_fmtPctArkas(j.sarprasPct))}</strong> <span class="opacity-75">(maks 20%)</span></span>
                    <span>Perpustakaan: <strong>${esc(_fmtPctArkas(j.bukuPct))}</strong> <span class="opacity-75">(min 10%)</span></span>
                </div>
            </div>
        </div>`;
    }

    const rkasBtnCls = !isBku
        ? 'dash-arkas-pill is-active'
        : (recon.hasRkasItems ? 'dash-arkas-pill' : 'dash-arkas-pill opacity-50 cursor-not-allowed');
    const bkuBtnCls = isBku ? 'dash-arkas-pill is-active' : 'dash-arkas-pill';

    barsEl.innerHTML = `
    <div id="dash-arkas-cat-root" class="dash-arkas-wrap space-y-3.5">
        <!-- Baris Kontrol Sumber Donut & Ringkasan Kesesuaian -->
        <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div class="flex flex-wrap items-center gap-2">
                <div class="dash-arkas-seg" role="group" aria-label="Sumber grafik donut">
                    <button type="button" onclick="setDashboardDonutSource('rkas')" ${!recon.hasRkasItems ? 'disabled title="Unggah RKAS Pertahun terlebih dahulu"' : ''} class="${rkasBtnCls}">RKAS Pertahun</button>
                    <button type="button" onclick="setDashboardDonutSource('bku')" class="${bkuBtnCls}">Realisasi BKU</button>
                </div>
                ${hasMonthFilter ? `
                <div class="dash-arkas-seg" role="group" aria-label="Cakupan periode BKU">
                    <button type="button" onclick="setDashboardDonutScope('year')" class="dash-arkas-pill${!recon.useMonthScope ? ' is-active' : ''}">Setahun penuh</button>
                    <button type="button" onclick="setDashboardDonutScope('month')" class="dash-arkas-pill${recon.useMonthScope ? ' is-active' : ''}">${esc(formatMonthKeyLabel(recon.activeMonth))}</button>
                </div>` : ''}
            </div>
            <div class="shrink-0">${summaryBadgeHtml}</div>
        </div>

        <!-- Area Grafik Donut + Legenda 2 Kolom (Persis Gaya ARKAS) -->
        <div class="dash-arkas-chart-stage">
            <div class="dash-arkas-donut-holder">
                ${buildArkasDonutSvg(recon, activeSrc, dashboardDonutSelectedCat)}
            </div>
            <div class="dash-arkas-legend-grid" aria-label="Legenda 8 kategori ARKAS">
                <div class="dash-arkas-legend-col">${renderLegendCol(leftLegend)}</div>
                <div class="dash-arkas-legend-col">${renderLegendCol(rightLegend)}</div>
            </div>
            <div id="dash-arkas-hover-strip" class="dash-arkas-hover-strip">
                <span class="text-slate-500">Arahkan kursor atau klik kategori untuk detail RKAS vs BKU.</span>
            </div>
        </div>

        <!-- Tabel Ringkas Kesesuaian 8 Kategori: RKAS Pertahun vs Realisasi BKU -->
        <div class="dash-arkas-recon-box">
            <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200/70">
                <span class="text-[11.5px] font-bold text-slate-700">Kesesuaian RKAS Pertahun vs Realisasi BKU (8 Kategori)</span>
                <button type="button" onclick="openRkasReconcileFromDashboard()" class="text-[11px] font-semibold text-[#0d5da6] hover:underline cursor-pointer">
                    Buka Cek Sisa RKAS &rarr;
                </button>
            </div>
            <div class="overflow-x-auto">
                <table class="dash-arkas-recon-table w-full text-left border-collapse">
                    <thead>
                        <tr>
                            <th class="py-1.5 pl-2.5 pr-2">Kategori ARKAS</th>
                            <th class="py-1.5 px-2 text-right">RKAS Pertahun</th>
                            <th class="py-1.5 px-2 text-right">Realisasi BKU</th>
                            <th class="py-1.5 px-2 text-right">Selisih</th>
                            <th class="py-1.5 pl-2 pr-2.5 text-right">Status</th>
                        </tr>
                    </thead>
                    <tbody>${tableRowsHtml}</tbody>
                    <tfoot>
                        <tr>
                            <td class="py-2 pl-2.5 pr-2 font-bold text-[12px]">Total TA ${esc(recon.fiscalYear)}</td>
                            <td class="py-2 px-2 text-right font-bold text-[12px] tabular-nums whitespace-nowrap">${recon.hasRkasItems ? esc(fmtRp(recon.totalRkas)) : '—'}</td>
                            <td class="py-2 px-2 text-right font-bold text-[12px] tabular-nums whitespace-nowrap">${esc(fmtRp(recon.totalBku))}</td>
                            <td class="py-2 px-2 text-right font-bold text-[11.5px] tabular-nums whitespace-nowrap">${esc(totalDiffStr)}</td>
                            <td class="py-2 pl-2 pr-2.5 text-right whitespace-nowrap">
                                <span class="text-[11px] font-bold tabular-nums">${recon.hasRkasItems ? esc(_fmtPctArkas(recon.serapTotalPct)) : '—'}</span>
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>

        ${juknisHtml}
    </div>`;

    if (dashboardDonutSelectedCat) {
        _applyDashboardArkasHighlight(dashboardDonutSelectedCat);
    }
}

function renderDashboardAnalyticsBars(months, drafts) {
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
        const curMk = dashboardInspectMonth || 'all';
        barsEl.innerHTML = `
        <div class="overflow-x-auto pb-0.5">
            <div class="flex items-end justify-between gap-2 sm:gap-3 min-w-[520px] h-[276px] pt-2 px-1">
                ${activeCols.map((c, idx) => {
                    const isSelectedMonth = curMk === c.mk;
                    if (c.total <= 0) {
                        return `
                        <button type="button" onclick="toggleDashboardMonthFilter('${esc(c.mk)}')" ondblclick="openMonthInReferensiBku('${esc(c.mk)}')" title="${esc(c.full)}: Nihil (Rp 0) — Klik 2x untuk buka Referensi BKU" class="flex-1 min-w-0 flex flex-col items-center justify-end gap-1.5 cursor-pointer group rounded-lg py-1 hover:bg-slate-50 transition">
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
                    <button type="button" onclick="toggleDashboardMonthFilter('${esc(c.mk)}')" ondblclick="openMonthInReferensiBku('${esc(c.mk)}')" title="${esc(c.full)}: ${fmtRp(c.total)} (${c.count} baris BKU) — Klik untuk sorot di Dashboard, klik 2x untuk buka Referensi BKU" class="flex-1 min-w-0 flex flex-col items-center justify-end gap-1.5 cursor-pointer group rounded-lg py-1 hover:bg-slate-50/70 transition">
                        <span class="text-[11px] tabular-nums leading-none ${valCls}">${esc(_fmtJutaPlain(c.total))}</span>
                        <div style="height:${hPx}px; --bar-idx:${idx}" class="spj-bar-grow w-full max-w-[42px] rounded-t-[5px] rounded-b-[2px] transition-colors duration-200 ${barCls}"></div>
                        <span class="text-xs leading-none mt-1 ${isSelectedMonth ? 'font-bold text-[#0f172a]' : 'font-medium text-slate-500 group-hover:text-[#0d5da6]'}">${esc(c.short)}</span>
                    </button>`;
                }).join('')}
            </div>
        </div>`;
        return;
    }

    renderDashboardArkasCategoryView(drafts);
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
    if (dashboardInspectMonth && !String(dashboardInspectMonth).startsWith(`${fiscalYear}-`)) {
        resetDashboardInspectMonth();
    }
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
    const honorAllTotal = honorPer.length > 0 ? sumPeriodsNetto(honorPer) : 0;
    const tukangAllTotal = tukangPer.length > 0 ? sumPeriodsNetto(tukangPer) : 0;
    const ekskulAllTotal = ekskulPer.length > 0 ? sumPeriodsNetto(ekskulPer) : 0;
    const kuotaAllTotal = kuotaPer.length > 0 ? sumPeriodsNetto(kuotaPer) : 0;
    const listrikAllTotal = listrikPer.length > 0 ? sumPeriodsNetto(listrikPer) : 0;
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

    // Catatan ringkas bila 1 bulan sedang disorot secara lokal di Dashboard (terpisah dari filter modul kerja)
    const monthNoteEl = document.getElementById('dash-active-month-note');
    if (monthNoteEl) {
        const curMk = dashboardInspectMonth || '';
        if (curMk) {
            const mTotal = drafts.filter(d => getDraftMonthKey(d) === curMk).reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
            monthNoteEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-[#d97706] shrink-0" aria-hidden="true"></span><span>${esc(formatMonthKeyLabel(curMk))}: <strong class="text-slate-800">${esc(fmtRp(mTotal))}</strong></span><button type="button" onclick="openMonthInReferensiBku('${esc(curMk)}')" class="ml-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[#0d5da6] text-[11px] font-semibold cursor-pointer transition">Buka BKU &nearr;</button><button type="button" onclick="toggleDashboardMonthFilter('${esc(curMk)}')" title="Kembali ke tampilan setahun penuh" aria-label="Hapus sorotan bulan" class="w-5 h-5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 inline-flex items-center justify-center cursor-pointer transition"><i class="fa-solid fa-xmark text-[10px]"></i></button>`;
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
    renderDashboardAnalyticsBars(months, drafts);
    renderDashboardLiveActivity(txs, meetings, transporList);
}
