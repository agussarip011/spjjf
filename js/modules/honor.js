// ==================== MODUL HONORARIUM, UPAH TUKANG & PEMBINA EKSTRAKURIKULER (TERPISAH LENGKAP) ====================
function getPayModeConfig(modeOverride = null) {
    const raw = modeOverride || appState.activeHonorMode;
    const mode = ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(raw) ? raw : 'guru';
    if (mode === 'listrik') {
        return {
            mode: 'listrik',
            periodKey: 'listrikPeriods',
            recKey: 'listrikRecipients',
            activeIdxKey: 'activeListrikPeriodIndex',
            periodTbodyId: 'listrik-periods-tbody',
            recTbodyId: 'listrik-recipients-tbody',
            recTfootId: 'listrik-recipients-tfoot',
            rowPrefix: 'lst',
            perPrefix: 'lper',
            idPfx: 'lrec',
            accentClass: 'accent-[#0d5da6]',
            textAccent: 'spj-theme-text-accent',
            bgActiveRow: 'spj-theme-row-active',
            bgBtnActive: 'spj-theme-btn-active',
            bgTfoot: 'spj-theme-tfoot',
            badgeCls: 'spj-theme-badge',
            shortLabel: 'LISTRIK (PLN)',
            defaultProgram: '06.07.01.',
            defaultRekening: '5.1.02.02.01.0061',
            defaultBnuPrefix: 'BNU-PLN',
            defaultJabatan: 'Pascabayar',
            defaultSatuan: 'Bulan',
            defaultNama: 'Tagihan Listrik PLN',
            defaultTarif: 120000,
            satuanOptions: ['Bulan', 'Token', 'kWh', 'Tagihan'],
            uraianPrefix: 'Pembayaran Tagihan Listrik PLN',
            docTitleDaftar: 'BUKTI PEMBAYARAN TAGIHAN LISTRIK (PLN)',
            docTitleRekap: 'REKAPITULASI PEMBAYARAN TAGIHAN LISTRIK (PLN)',
            docTitleRekapPlain: 'REKAPITULASI PEMBAYARAN TAGIHAN LISTRIK (PLN)',
            excelPrefix: 'Pembayaran_Listrik_PLN',
            colNama: 'Uraian / Bulan Tagihan',
            colId: 'ID Pel / No. Token',
            colJabatan: 'Layanan / Pemakaian (kWh)',
            colVol: 'Vol',
            colTarif: 'Tagihan (Rp)',
            colPenerimaUnit: 'Tagihan',
            emptyPerMsg: 'Belum ada periode pembayaran listrik PLN pada bulan ini. Upload BKU kode 5.1.02.02.01.0061 atau klik "+ Tambah Periode Listrik".'
        };
    }
    if (mode === 'tukang') {
        return {
            mode: 'tukang',
            periodKey: 'tukangPeriods',
            recKey: 'tukangRecipients',
            activeIdxKey: 'activeTukangPeriodIndex',
            periodTbodyId: 'tukang-periods-tbody',
            recTbodyId: 'tukang-recipients-tbody',
            recTfootId: 'tukang-recipients-tfoot',
            rowPrefix: 'tkg',
            perPrefix: 'tper',
            idPfx: 'trec',
            accentClass: 'accent-[#0d5da6]',
            textAccent: 'spj-theme-text-accent',
            bgActiveRow: 'spj-theme-row-active',
            bgBtnActive: 'spj-theme-btn-active',
            bgTfoot: 'spj-theme-tfoot',
            badgeCls: 'spj-theme-badge',
            shortLabel: 'UPAH TUKANG',
            defaultProgram: '05.08.01.',
            defaultRekening: '5.1.02.02.01.0016',
            defaultBnuPrefix: 'BNU11',
            defaultJabatan: 'TUKANG / PEKERJA',
            defaultSatuan: 'HOK',
            defaultNama: 'NAMA TUKANG / PEKERJA BARU',
            defaultTarif: 150000,
            satuanOptions: ['HOK', 'OH', 'Hari', 'Minggu', 'Kegiatan'],
            uraianPrefix: 'Pembayaran Upah Tukang / Pekerja Pemeliharaan Sekolah',
            docTitleDaftar: 'DAFTAR PENERIMAAN UPAH TUKANG / TENAGA KERJA PEMELIHARAAN SEKOLAH',
            docTitleRekap: 'REKAPITULASI PEMBAYARAN UPAH TUKANG &amp; PEKERJA PEMELIHARAAN',
            docTitleRekapPlain: 'REKAPITULASI PEMBAYARAN UPAH TUKANG & PEKERJA PEMELIHARAAN',
            excelPrefix: 'Upah_Tukang',
            colNama: 'Nama Tukang / Pekerja',
            colId: 'NIK / Ket',
            colJabatan: 'Keahlian / Kerja',
            colVol: 'Hari',
            colTarif: 'Upah Satuan (Rp)',
            colPenerimaUnit: 'Tukang',
            emptyPerMsg: 'Belum ada periode upah tukang pada bulan ini. Upload BKU bulan terkait atau klik "+ Tambah Periode Upah".'
        };
    }
    if (mode === 'ekskul') {
        return {
            mode: 'ekskul',
            periodKey: 'ekskulPeriods',
            recKey: 'ekskulRecipients',
            activeIdxKey: 'activeEkskulPeriodIndex',
            periodTbodyId: 'ekskul-periods-tbody',
            recTbodyId: 'ekskul-recipients-tbody',
            recTfootId: 'ekskul-recipients-tfoot',
            rowPrefix: 'eks',
            perPrefix: 'eper',
            idPfx: 'erec',
            accentClass: 'accent-[#0d5da6]',
            textAccent: 'spj-theme-text-accent',
            bgActiveRow: 'spj-theme-row-active',
            bgBtnActive: 'spj-theme-btn-active',
            bgTfoot: 'spj-theme-tfoot',
            badgeCls: 'spj-theme-badge',
            shortLabel: 'HONOR EKSKUL',
            defaultProgram: '03.03.13.',
            defaultRekening: '5.1.02.02.01.0029',
            defaultBnuPrefix: 'BNU12',
            defaultJabatan: 'PEMBINA EKSTRAKURIKULER',
            defaultSatuan: 'OB',
            defaultNama: 'PEMBINA EKSTRAKURIKULER',
            defaultTarif: 250000,
            satuanOptions: ['OB', 'Kegiatan', 'Pertemuan', 'Jam'],
            uraianPrefix: 'Pembayaran Honorarium Pembina Ekstrakurikuler Sekolah',
            docTitleDaftar: 'DAFTAR PENERIMAAN HONORARIUM PEMBINA EKSTRAKURIKULER',
            docTitleRekap: 'REKAPITULASI PEMBAYARAN HONORARIUM PEMBINA EKSTRAKURIKULER',
            docTitleRekapPlain: 'REKAPITULASI PEMBAYARAN HONORARIUM PEMBINA EKSTRAKURIKULER',
            excelPrefix: 'Honor_Pembina_Ekskul',
            colNama: 'Nama Pembina',
            colId: 'NIP/NUPTK/NIK',
            colJabatan: 'Bidang Ekskul',
            colVol: 'Hadir',
            colTarif: 'Tarif (Rp)',
            colPenerimaUnit: 'Pembina',
            emptyPerMsg: 'Belum ada periode honor pembina ekstrakurikuler pada bulan ini. Upload BKU bulan terkait atau klik "+ Tambah Periode Ekskul".'
        };
    }
    if (mode === 'kuota') {
        return {
            mode: 'kuota',
            periodKey: 'kuotaPeriods',
            recKey: 'kuotaRecipients',
            activeIdxKey: 'activeKuotaPeriodIndex',
            periodTbodyId: 'kuota-periods-tbody',
            recTbodyId: 'kuota-recipients-tbody',
            recTfootId: 'kuota-recipients-tfoot',
            rowPrefix: 'kta',
            perPrefix: 'kper',
            idPfx: 'krec',
            accentClass: 'accent-[#0d5da6]',
            textAccent: 'spj-theme-text-accent',
            bgActiveRow: 'spj-theme-row-active',
            bgBtnActive: 'spj-theme-btn-active',
            bgTfoot: 'spj-theme-tfoot',
            badgeCls: 'spj-theme-badge',
            shortLabel: 'PULSA / KUOTA',
            defaultProgram: '06.07.05.',
            defaultRekening: '5.1.02.02.01.0063',
            defaultBnuPrefix: 'BNU13',
            defaultJabatan: 'GURU / TENDIK',
            defaultSatuan: 'Paket',
            defaultNama: 'NAMA PENERIMA KUOTA',
            defaultTarif: 100000,
            satuanOptions: ['Paket', 'Bulan', 'GB', 'Voucher'],
            uraianPrefix: 'Pengisian / Penerimaan Pulsa & Kuota Internet',
            docTitleDaftar: 'BUKTI PENERIMAAN / PENGISIAN PULSA & KUOTA INTERNET',
            docTitleRekap: 'REKAPITULASI BUKTI PENERIMAAN / PENGISIAN PULSA &amp; KUOTA INTERNET',
            docTitleRekapPlain: 'REKAPITULASI BUKTI PENERIMAAN / PENGISIAN PULSA & KUOTA INTERNET',
            excelPrefix: 'Bukti_Kuota_Internet',
            colNama: 'Nama Penerima',
            colId: 'No. HP / Provider',
            colJabatan: 'Jabatan',
            colVol: 'Vol',
            colTarif: 'Nominal (Rp)',
            colPenerimaUnit: 'Penerima',
            emptyPerMsg: 'Belum ada periode bukti penerimaan pulsa / kuota internet pada bulan ini. Upload BKU bulan terkait atau klik "+ Tambah Periode Kuota".'
        };
    }
    return {
        mode: 'guru',
        periodKey: 'honorPeriods',
        recKey: 'honorRecipients',
        activeIdxKey: 'activeHonorPeriodIndex',
        periodTbodyId: 'honor-periods-tbody',
        recTbodyId: 'honor-recipients-tbody',
        recTfootId: 'honor-recipients-tfoot',
        rowPrefix: 'rec',
        perPrefix: 'per',
        idPfx: 'rec',
        accentClass: 'accent-[#0d5da6]',
        textAccent: 'spj-theme-text-accent',
        bgActiveRow: 'spj-theme-row-active',
        bgBtnActive: 'spj-theme-btn-active',
        bgTfoot: 'spj-theme-tfoot',
        badgeCls: 'spj-theme-badge',
        shortLabel: 'HONOR GURU/TENDIK',
        defaultProgram: '07.12.02.',
        defaultRekening: '5.1.02.02.01.0013',
        defaultBnuPrefix: 'BNU10',
        defaultJabatan: 'GURU HONORER',
        defaultSatuan: 'OB',
        defaultNama: 'NAMA PENERIMA BARU',
        defaultTarif: 1000000,
        satuanOptions: ['OB', 'Bulan', 'Jam', 'Kegiatan'],
        uraianPrefix: 'Pembayaran Honorarium Guru & Tendik Honorer',
        docTitleDaftar: 'DAFTAR PENERIMAAN HONORARIUM GURU DAN TENAGA KEPENDIDIKAN HONORER',
        docTitleRekap: 'REKAPITULASI PEMBAYARAN HONORARIUM GURU &amp; TENDIK HONORER',
        docTitleRekapPlain: 'REKAPITULASI PEMBAYARAN HONORARIUM GURU & TENDIK HONORER',
        excelPrefix: 'Honorarium',
        colNama: 'Nama',
        colId: 'NUPTK/NIK',
        colJabatan: 'Jabatan',
        colVol: 'Vol',
        colTarif: 'Tarif (Rp)',
        colPenerimaUnit: 'Orang',
        emptyPerMsg: 'Belum ada periode honorarium guru/tendik pada bulan ini. Upload BKU bulan terkait atau klik "+ Tambah Periode".'
    };
}

function syncStateByPayMode(mode) {
    if (mode === 'tukang') syncStateTukangRecipientsToActivePeriod();
    else if (mode === 'ekskul') syncStateEkskulRecipientsToActivePeriod();
    else if (mode === 'kuota') syncStateKuotaRecipientsToActivePeriod();
    else if (mode === 'listrik') syncStateListrikRecipientsToActivePeriod();
    else syncStateRecipientsToActivePeriod();
}

function syncActiveByPayMode(mode) {
    if (mode === 'tukang') syncActiveTukangPeriodRecipientsToState();
    else if (mode === 'ekskul') syncActiveEkskulPeriodRecipientsToState();
    else if (mode === 'kuota') syncActiveKuotaPeriodRecipientsToState();
    else if (mode === 'listrik') syncActiveListrikPeriodRecipientsToState();
    else syncActivePeriodRecipientsToState();
}

function getFilteredPeriodsByMode(mode = null) {
    const cfg = getPayModeConfig(mode);
    const mk = appState.activeMonth || 'all';
    const rawList = appState[cfg.periodKey] || [];
    const list = mk === 'all' ? rawList : rawList.filter(p => getHonorPeriodMonthKey(p) === mk);
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus(cfg.mode) : null;
    if (focus && typeof periodHasBnuToken === 'function') {
        const matched = list.filter(p => periodHasBnuToken(p.nomorBnu, focus.noBukti));
        if (matched.length > 0) return matched;
    }
    return list;
}

function getActivePeriodByMode(mode = null) {
    const cfg = getPayModeConfig(mode);
    const allList = appState[cfg.periodKey] || [];
    const filtered = getFilteredPeriodsByMode(cfg.mode);
    if (!filtered || filtered.length === 0) return null;
    const cur = allList[appState[cfg.activeIdxKey]];
    if (cur && filtered.some(p => p.id === cur.id)) return cur;
    const firstIdx = allList.findIndex(p => p.id === filtered[0].id);
    appState[cfg.activeIdxKey] = firstIdx >= 0 ? firstIdx : 0;
    if (filtered[0] && Array.isArray(filtered[0].recipients)) {
        appState[cfg.recKey] = JSON.parse(JSON.stringify(filtered[0].recipients));
    }
    return filtered[0];
}

function getActiveHonorPeriod() { return getActivePeriodByMode('guru'); }
function getActiveTukangPeriod() { return getActivePeriodByMode('tukang'); }
function getActiveEkskulPeriod() { return getActivePeriodByMode('ekskul'); }
function getActiveKuotaPeriod() { return getActivePeriodByMode('kuota'); }
function getActiveListrikPeriod() { return getActivePeriodByMode('listrik'); }
function getActivePayPeriod() { return getActivePeriodByMode(appState.activeHonorMode); }

function closeHonorModeDropdown() {
    const menu = document.getElementById('dd-honor-mode');
    const trigger = document.getElementById('btn-honor-mode-dropdown');
    if (menu) menu.classList.add('hidden');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function toggleHonorModeDropdown(ev = null) {
    if (ev) ev.stopPropagation();
    document.querySelectorAll('.month-dropdown-menu').forEach(m => m.classList.add('hidden'));
    const menu = document.getElementById('dd-honor-mode');
    const trigger = document.getElementById('btn-honor-mode-dropdown');
    const willOpen = Boolean(menu && menu.classList.contains('hidden'));
    if (menu) menu.classList.toggle('hidden', !willOpen);
    if (trigger) trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

function applyHonorModeUI() {
    const mode = ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(appState.activeHonorMode) ? appState.activeHonorMode : 'guru';
    const isGuru = mode === 'guru';
    const isTukang = mode === 'tukang';
    const isEkskul = mode === 'ekskul';
    const isKuota = mode === 'kuota';
    const isListrik = mode === 'listrik';

    const btnGuru = document.getElementById('btn-honor-mode-guru');
    const btnTukang = document.getElementById('btn-honor-mode-tukang');
    const btnEkskul = document.getElementById('btn-honor-mode-ekskul');
    const btnKuota = document.getElementById('btn-honor-mode-kuota');
    const btnListrik = document.getElementById('btn-honor-mode-listrik');
    const badgeGuru = document.getElementById('badge-active-mode-guru');
    const badgeTukang = document.getElementById('badge-active-mode-tukang');
    const badgeEkskul = document.getElementById('badge-active-mode-ekskul');
    const badgeKuota = document.getElementById('badge-active-mode-kuota');
    const badgeListrik = document.getElementById('badge-active-mode-listrik');
    const secGuru = document.getElementById('master-guru-section');
    const secTukang = document.getElementById('master-tukang-section');
    const secEkskul = document.getElementById('master-ekskul-section');
    const secKuota = document.getElementById('master-kuota-section');
    const secListrik = document.getElementById('master-listrik-section');
    const tabMasterLbl = document.getElementById('honor-tab-master-label');
    const tabDaftarLbl = document.getElementById('honor-tab-daftar-label');
    const tabSkHonor = document.getElementById('honor-tab-sk_honor');
    const tabSk = document.getElementById('honor-tab-sk');
    const tabJadwal = document.getElementById('honor-tab-jadwal');
    const tabFoto = document.getElementById('honor-tab-foto');
    const tabSertifikat = document.getElementById('honor-tab-sertifikat');
    const tabStrukListrik = document.getElementById('honor-tab-struk_listrik');
    const ribbonTitle = document.getElementById('honor-ribbon-title');

    const guruPer = getActiveHonorPeriod();
    const tukangPer = getActiveTukangPeriod();
    const ekskulPer = getActiveEkskulPeriod();
    const kuotaPer = getActiveKuotaPeriod();
    const guruCnt = getActiveHonorTotals(guruPer ? guruPer.recipients : appState.honorRecipients).count;
    const tukangCnt = getActiveHonorTotals(tukangPer ? tukangPer.recipients : appState.tukangRecipients).count;
    const ekskulCnt = getActiveHonorTotals(ekskulPer ? ekskulPer.recipients : appState.ekskulRecipients).count;
    const kuotaCnt = getActiveHonorTotals(kuotaPer ? kuotaPer.recipients : appState.kuotaRecipients).count;

    const calmTriggerCls = 'h-9 px-3 rounded-[10px] bg-white hover:bg-slate-50 text-slate-900 text-xs font-semibold cursor-pointer inline-flex items-center gap-2 border border-slate-200 shadow-2xs transition';
    const calmCaretCls = 'fa-solid fa-chevron-down text-[10px] text-slate-400 ml-0.5';
    const calmRowActive = 'w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer bg-[#eff6ff] text-[#0d5da6] font-semibold';
    const calmRowInactive = 'w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer text-slate-700 font-medium';
    const calmBadgeActive = 'px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0d5da6] text-white tabular-nums';

    const modeMetaMap = {
        guru: {
            active: isGuru,
            sec: secGuru,
            secBase: 'space-y-4',
            btn: btnGuru,
            iconEl: document.getElementById('icon-mode-guru'),
            iconInactive: 'fa-chalkboard-user',
            badge: badgeGuru,
            countEl: document.getElementById('badge-mode-guru-count'),
            countText: `${guruCnt} Org`,
            fullLabel: 'Honor Guru & Tendik Honorer',
            triggerCls: calmTriggerCls,
            caretCls: calmCaretCls,
            rowActiveCls: calmRowActive,
            rowInactiveCls: calmRowInactive,
            badgeActiveCls: calmBadgeActive,
            iconColorCls: 'text-[#0d5da6]',
            hint: 'Menampilkan khusus Data Master Honor Guru & Tendik.'
        },
        tukang: {
            active: isTukang,
            sec: secTukang,
            secBase: 'space-y-4',
            btn: btnTukang,
            iconEl: document.getElementById('icon-mode-tukang'),
            iconInactive: 'fa-hammer',
            badge: badgeTukang,
            countEl: document.getElementById('badge-mode-tukang-count'),
            countText: `${tukangCnt} Org`,
            fullLabel: 'Pembayaran Upah Tukang / Pekerja',
            triggerCls: calmTriggerCls,
            caretCls: calmCaretCls,
            rowActiveCls: calmRowActive,
            rowInactiveCls: calmRowInactive,
            badgeActiveCls: calmBadgeActive,
            iconColorCls: 'text-[#0d5da6]',
            hint: 'Menampilkan khusus Data Master Upah Tukang / Pekerja.'
        },
        ekskul: {
            active: isEkskul,
            sec: secEkskul,
            secBase: 'space-y-4',
            btn: btnEkskul,
            iconEl: document.getElementById('icon-mode-ekskul'),
            iconInactive: 'fa-medal',
            badge: badgeEkskul,
            countEl: document.getElementById('badge-mode-ekskul-count'),
            countText: `${ekskulCnt} Pmb`,
            fullLabel: 'Honor Pembina Ekstrakurikuler',
            triggerCls: calmTriggerCls,
            caretCls: calmCaretCls,
            rowActiveCls: calmRowActive,
            rowInactiveCls: calmRowInactive,
            badgeActiveCls: calmBadgeActive,
            iconColorCls: 'text-[#0d5da6]',
            hint: 'Menampilkan khusus Data Master Pembina Ekstrakurikuler, Jadwal & Foto.'
        },
        kuota: {
            active: isKuota,
            sec: secKuota,
            secBase: 'space-y-4',
            btn: btnKuota,
            iconEl: document.getElementById('icon-mode-kuota'),
            iconInactive: 'fa-wifi',
            badge: badgeKuota,
            countEl: document.getElementById('badge-mode-kuota-count'),
            countText: `${kuotaCnt} Org`,
            fullLabel: 'Pulsa & Kuota Internet',
            triggerCls: calmTriggerCls,
            caretCls: calmCaretCls,
            rowActiveCls: calmRowActive,
            rowInactiveCls: calmRowInactive,
            badgeActiveCls: calmBadgeActive,
            iconColorCls: 'text-[#0d5da6]',
            hint: 'Menampilkan khusus Bukti Penerimaan Pulsa & Kuota Internet.'
        },
        listrik: {
            active: isListrik,
            sec: secListrik,
            secBase: 'space-y-4',
            btn: btnListrik,
            iconEl: document.getElementById('icon-mode-listrik'),
            iconInactive: 'fa-bolt',
            badge: badgeListrik,
            countEl: document.getElementById('badge-mode-listrik-count'),
            countText: `${(appState.listrikPeriods || []).length} Bln`,
            fullLabel: 'Pembayaran Listrik (PLN)',
            triggerCls: calmTriggerCls,
            caretCls: calmCaretCls,
            rowActiveCls: calmRowActive,
            rowInactiveCls: calmRowInactive,
            badgeActiveCls: calmBadgeActive,
            iconColorCls: 'text-[#0d5da6]',
            hint: 'Menampilkan khusus pencatatan tagihan listrik PLN & lampiran struk.'
        }
    };

    Object.values(modeMetaMap).forEach(item => {
        if (item.countEl) {
            item.countEl.textContent = item.countText;
            item.countEl.className = item.active ? item.badgeActiveCls : 'px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 tabular-nums';
        }
        if (item.btn) item.btn.className = item.active ? item.rowActiveCls : item.rowInactiveCls;
        if (item.iconEl) item.iconEl.className = `fa-solid ${item.active ? 'fa-circle-check ' + item.iconColorCls : item.iconInactive + ' text-slate-400'} text-[11px]`;
        item.badge?.classList.toggle('hidden', !item.active);
        if (item.sec) item.sec.className = item.active ? item.secBase : `${item.secBase} hidden`;
    });

    const activeMeta = modeMetaMap[mode];
    const ddTrigger = document.getElementById('btn-honor-mode-dropdown');
    const ddIcon = document.getElementById('honor-mode-trigger-icon');
    const ddLabel = document.getElementById('honor-mode-trigger-label');
    const ddCaret = document.getElementById('honor-mode-trigger-caret');
    const hintEl = document.getElementById('honor-mode-hint');
    if (ddTrigger) ddTrigger.className = activeMeta.triggerCls;
    if (ddIcon) ddIcon.className = `fa-solid ${activeMeta.iconInactive} text-[#0d5da6]`;
    if (ddLabel) ddLabel.textContent = `${activeMeta.fullLabel} (${activeMeta.countText})`;
    if (ddCaret) ddCaret.className = activeMeta.caretCls;
    if (hintEl) hintEl.textContent = activeMeta.hint;

    tabSkHonor?.classList.toggle('hidden', !isGuru);
    tabSk?.classList.toggle('hidden', !isEkskul);
    tabJadwal?.classList.toggle('hidden', !isEkskul);
    tabFoto?.classList.toggle('hidden', !isEkskul);
    tabSertifikat?.classList.toggle('hidden', !isEkskul);
    tabStrukListrik?.classList.toggle('hidden', !isListrik);

    if (tabMasterLbl) {
        tabMasterLbl.textContent = isListrik ? 'Data Pembayaran Listrik' : (isKuota ? 'Data Penerima Kuota' : (isTukang ? 'Data Pekerja / Tukang' : 'Data Penerima'));
    }
    if (tabDaftarLbl) {
        tabDaftarLbl.textContent = isListrik ? 'Bukti Pembayaran Listrik' : (isTukang ? 'Daftar Upah Tukang' : (isEkskul ? 'Daftar Honor Ekskul' : (isKuota ? 'Bukti Penerima Kuota' : 'Daftar Penerimaan Honor')));
    }
    if (ribbonTitle) {
        ribbonTitle.textContent = isListrik ? 'Pembayaran Tagihan Listrik (PLN)' : (isTukang ? 'Pembayaran Upah Tukang / Pekerja' : (isEkskul ? 'Honor Pembina Ekstrakurikuler' : (isKuota ? 'Pulsa & Kuota Internet' : 'Honorarium Guru & Tendik')));
    }
    document.getElementById('btn-honor-open-kuota-pbj')?.classList.toggle('hidden', !isKuota);
    document.getElementById('honor-listrik-daftar-bar')?.classList.toggle('hidden', !isListrik);
    document.getElementById('honor-daftar-landscape-bar')?.classList.toggle('hidden', isListrik);
    if (isListrik) {
        if (typeof renderListrikConfigFields === 'function') renderListrikConfigFields();
        if (typeof renderListrikStrukPhotosList === 'function') renderListrikStrukPhotosList();
    }
    if (typeof syncHonorSidebarSubmenuUI === 'function') syncHonorSidebarSubmenuUI(mode);
}

function switchHonorMode(mode) {
    appState.activeHonorMode = ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(mode) ? mode : 'guru';
    closeHonorModeDropdown();
    if (appState.activeHonorMode !== 'ekskul' && ['sk', 'jadwal', 'foto', 'sertifikat'].includes(appState.activeHonorSheet)) {
        appState.activeHonorSheet = 'master';
    }
    if (appState.activeHonorMode !== 'guru' && appState.activeHonorSheet === 'sk_honor') {
        appState.activeHonorSheet = 'master';
    }
    if (appState.activeHonorMode !== 'listrik' && appState.activeHonorSheet === 'struk_listrik') {
        appState.activeHonorSheet = 'master';
    }
    saveState();
    applyHonorModeUI();
    updateHonorHeaderAndFormula();
    switchHonorSheet(appState.activeHonorSheet || 'master');
    if (appState.activeHonorMode === 'ekskul') {
        renderEkskulScheduleTable();
        renderEkskulPhotosList();
    } else if (appState.activeHonorMode === 'listrik') {
        renderListrikConfigFields();
        renderListrikPeriodsTable();
        renderListrikRecipientsTable();
        renderListrikStrukPhotosList();
    }
    syncHonorWrapTextareasInContainer(document.getElementById('master-' + appState.activeHonorMode + '-section'));
    renderHonorActivePrintSheets();
}

function switchHonorSheet(sheetName) {
    const valid = ['master', 'daftar', 'sk_honor', 'sk', 'jadwal', 'foto', 'sertifikat', 'struk_listrik'];
    if (!valid.includes(sheetName)) sheetName = 'master';
    if (sheetName === 'sk_honor' && appState.activeHonorMode !== 'guru') {
        appState.activeHonorMode = 'guru';
        applyHonorModeUI();
    }
    if (['sk', 'jadwal', 'foto', 'sertifikat'].includes(sheetName) && appState.activeHonorMode !== 'ekskul') {
        appState.activeHonorMode = 'ekskul';
        applyHonorModeUI();
    }
    if (sheetName === 'struk_listrik' && appState.activeHonorMode !== 'listrik') {
        appState.activeHonorMode = 'listrik';
        applyHonorModeUI();
    }
    appState.activeHonorSheet = sheetName;
    saveState();

    valid.forEach(s => {
        document.getElementById('honor-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        document.getElementById('honor-tab-' + s)?.classList.toggle('active', s === sheetName);
    });
    if (appState.activeHonorMode === 'listrik') {
        renderListrikConfigFields();
        renderListrikStrukPhotosList();
    }
    if (sheetName !== 'master') renderHonorActivePrintSheets();
}

function updateHonorHeaderAndFormula() {
    const cfg = getPayModeConfig();
    const filtered = getFilteredPeriodsByMode(cfg.mode);
    const per = getActivePeriodByMode(cfg.mode);
    const total = filtered.length;
    const idx = (total > 0 && per) ? (filtered.findIndex(p => p.id === per.id) + 1) : 0;
    const lbl = document.getElementById('nav-period-label');
    const sum = document.getElementById('active-period-summary');
    const totals = getActiveHonorTotals(per ? per.recipients : appState[cfg.recKey]);

    applyHonorModeUI();
    const navLabelMap = { tukang: 'Upah', ekskul: 'Ekskul', kuota: 'Kuota', listrik: 'Listrik', guru: 'Honor' };
    if (lbl) lbl.textContent = `${navLabelMap[cfg.mode] || 'Honor'} #${idx} / ${total}`;
    if (sum) {
        if (!per) sum.textContent = `Belum ada data periode (${formatMonthKeyLabel(appState.activeMonth || 'all')}).`;
        else {
            const tglDok = per.tanggal || per.tanggalLunas || '';
            const tglLunas = per.tanggalLunas || per.tanggal || '';
            const datePart = (tglDok && tglLunas && tglDok !== tglLunas)
                ? `Tgl: ${esc(fmtDateId(tglDok))} &bull; Lunas Bayar: ${esc(fmtDateId(tglLunas))}`
                : `Lunas Bayar: ${esc(fmtDateId(tglLunas))}`;
            const totVerb = cfg.mode === 'listrik' ? 'Total Dibayar' : 'Total Diterima';
            sum.innerHTML = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold mr-1 ${cfg.badgeCls}">${cfg.shortLabel}</span>` +
                `<span class="font-bold ${cfg.textAccent}">[${esc(per.nomorBnu || '-')}]</span> ` +
                `<span class="font-semibold">${esc(per.bulanTahun || '-')}</span> &bull; ` +
                `<span class="text-slate-600">${datePart}</span> &bull; ` +
                `<span>${esc(per.uraian || '-')}</span> &bull; ` +
                `<span class="font-bold text-slate-900">${totVerb}: ${esc(fmtRp(totals.netto))} (${totals.count} ${cfg.colPenerimaUnit})</span>`;
        }
    }
}

function selectPeriodByIdByMode(mode, id) {
    const cfg = getPayModeConfig(mode);
    syncStateByPayMode(cfg.mode);
    const allList = appState[cfg.periodKey] || [];
    const idx = allList.findIndex(p => p.id === id);
    if (idx < 0) return;
    appState[cfg.activeIdxKey] = idx;
    appState.activeHonorMode = cfg.mode;
    syncActiveByPayMode(cfg.mode);
    saveState();
    updateHonorHeaderAndFormula();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    if (cfg.mode === 'ekskul') {
        renderEkskulScheduleTable();
        renderEkskulPhotosList();
    } else if (cfg.mode === 'listrik') {
        renderListrikStrukPhotosList();
    }
    renderHonorActivePrintSheets();
}

function selectHonorPeriodById(id) { selectPeriodByIdByMode('guru', id); }
function selectTukangPeriodById(id) { selectPeriodByIdByMode('tukang', id); }
function selectEkskulPeriodById(id) { selectPeriodByIdByMode('ekskul', id); }
function selectKuotaPeriodById(id) { selectPeriodByIdByMode('kuota', id); }
function selectListrikPeriodById(id) { selectPeriodByIdByMode('listrik', id); }

function selectHonorPeriodIndex(idx) {
    const filtered = getFilteredPeriodsByMode(appState.activeHonorMode);
    if (idx < 0 || idx >= filtered.length) return;
    selectPeriodByIdByMode(appState.activeHonorMode, filtered[idx].id);
}

function prevHonorPeriod() {
    const mode = appState.activeHonorMode;
    const filtered = getFilteredPeriodsByMode(mode);
    if (filtered.length === 0) return;
    const cur = getActivePeriodByMode(mode);
    const relIdx = cur ? Math.max(0, filtered.findIndex(p => p.id === cur.id)) : 0;
    selectPeriodByIdByMode(mode, filtered[(relIdx - 1 + filtered.length) % filtered.length].id);
}

function nextHonorPeriod() {
    const mode = appState.activeHonorMode;
    const filtered = getFilteredPeriodsByMode(mode);
    if (filtered.length === 0) return;
    const cur = getActivePeriodByMode(mode);
    const relIdx = cur ? Math.max(0, filtered.findIndex(p => p.id === cur.id)) : 0;
    selectPeriodByIdByMode(mode, filtered[(relIdx + 1) % filtered.length].id);
}

function renderPeriodsTableByMode(mode) {
    const cfg = getPayModeConfig(mode);
    updateHonorHeaderAndFormula();
    const tbody = document.getElementById(cfg.periodTbodyId);
    if (!tbody) return;
    const filtered = getFilteredPeriodsByMode(cfg.mode);
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-slate-400 italic">${esc(cfg.emptyPerMsg)}</td></tr>`;
        return;
    }
    const cur = getActivePeriodByMode(cfg.mode);
    const fnMap = {
        guru: ['selectHonorPeriodById', 'updateHonorPeriod', 'deleteHonorPeriod'],
        tukang: ['selectTukangPeriodById', 'updateTukangPeriod', 'deleteTukangPeriod'],
        ekskul: ['selectEkskulPeriodById', 'updateEkskulPeriod', 'deleteEkskulPeriod'],
        kuota: ['selectKuotaPeriodById', 'updateKuotaPeriod', 'deleteKuotaPeriod'],
        listrik: ['selectListrikPeriodById', 'updateListrikPeriod', 'deleteListrikPeriod']
    };
    const [selFn, updFn, delFn] = fnMap[cfg.mode] || fnMap.guru;
    tbody.innerHTML = filtered.map((p, idx) => {
        const isSel = Boolean(cur && cur.id === p.id);
        const pTot = getActiveHonorTotals(Array.isArray(p.recipients) ? p.recipients : appState[cfg.recKey]);
        const extraInfo = cfg.mode === 'ekskul'
            ? `<span class="block text-[9px] text-slate-500">${(p.schedules || []).length} Jdw / ${(p.photos || []).length} Foto</span>`
            : (cfg.mode === 'listrik'
                ? `<span class="block text-[9px] text-amber-700">${(p.strukPhotos || []).length} Struk</span>`
                : '');
        const uraianLen = String(p.uraian || '').trim().length;
        const uraianRows = Math.min(4, Math.max(1, Math.ceil(uraianLen / 36)));
        return `
        <tr class="${isSel ? cfg.bgActiveRow : 'bg-white hover:bg-slate-50'}">
            <td class="p-1 text-center align-middle">
                <button type="button" onclick="${selFn}('${esc(p.id)}')" class="w-full py-1 px-1.5 rounded font-bold cursor-pointer ${isSel ? cfg.bgBtnActive : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">#${idx + 1}</button>
                <span class="block text-[9px] ${cfg.textAccent} font-semibold mt-0.5 leading-tight">${pTot.count} ${cfg.colPenerimaUnit}</span>
                ${extraInfo}
            </td>
            <td class="p-0 align-middle"><input type="text" value="${esc(p.nomorBnu)}" oninput="${updFn}('${esc(p.id)}','nomorBnu',this.value)" class="excel-cell-input font-bold text-center !px-1"></td>
            <td class="p-0 align-middle"><input type="text" value="${esc(p.program)}" oninput="${updFn}('${esc(p.id)}','program',this.value)" class="excel-cell-input text-center !px-1 text-[11px]"></td>
            <td class="p-0 align-middle"><input type="text" value="${esc(p.kodeRekening)}" oninput="${updFn}('${esc(p.id)}','kodeRekening',this.value)" class="excel-cell-input font-mono text-[10.5px] text-center !px-1"></td>
            <td class="p-0 align-middle"><input type="text" value="${esc(p.bulanTahun)}" oninput="${updFn}('${esc(p.id)}','bulanTahun',this.value)" class="excel-cell-input font-semibold text-center !px-1"></td>
            <td class="p-0 align-middle"><input type="date" value="${esc(p.tanggal || p.tanggalLunas || '')}" onchange="${updFn}('${esc(p.id)}','tanggal',this.value)" class="excel-cell-input text-[11px] !px-1"></td>
            <td class="p-0 align-middle"><input type="date" value="${esc(p.tanggalLunas || p.tanggal || '')}" onchange="${updFn}('${esc(p.id)}','tanggalLunas',this.value)" class="excel-cell-input text-[11px] !px-1"></td>
            <td class="p-0 align-top"><textarea rows="${uraianRows}" oninput="autoResizeHonorWrapTextarea(this); ${updFn}('${esc(p.id)}','uraian',this.value)" class="kons-wrap-textarea text-slate-900">${esc(p.uraian || '')}</textarea></td>
            <td class="p-1 text-center align-middle"><button type="button" onclick="${delFn}('${esc(p.id)}')" class="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10px] cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus(cfg.mode) : null;
    if (focus && typeof buildFocusedBnuTableFooterRow === 'function') {
        const mk = appState.activeMonth || 'all';
        const rawList = appState[cfg.periodKey] || [];
        const fullInMonth = mk === 'all' ? rawList.length : rawList.filter(p => getHonorPeriodMonthKey(p) === mk).length;
        tbody.innerHTML += buildFocusedBnuTableFooterRow(9, filtered.length, fullInMonth, focus.noBukti, 'periode');
    }
    syncHonorWrapTextareasInContainer(tbody);
}

function renderHonorPeriodsTable() { renderPeriodsTableByMode('guru'); }
function renderTukangPeriodsTable() { renderPeriodsTableByMode('tukang'); }
function renderEkskulPeriodsTable() { renderPeriodsTableByMode('ekskul'); }
function renderKuotaPeriodsTable() { renderPeriodsTableByMode('kuota'); }
function renderListrikPeriodsTable() { renderPeriodsTableByMode('listrik'); }

function updatePeriodByMode(mode, id, field, val) {
    const cfg = getPayModeConfig(mode);
    const p = (appState[cfg.periodKey] || []).find(x => x.id === id);
    if (!p) return;
    p[field] = val;
    if (field === 'tanggal' && !p.tanggalLunas) p.tanggalLunas = val;
    if (field === 'tanggalLunas' && !p.tanggal) p.tanggal = val;
    if (['bulanTahun', 'tanggal', 'tanggalLunas'].includes(field)) {
        p.bulanKey = getMonthKeyFromLabel(p.bulanTahun) || getMonthKeyFromIso(p.tanggal || p.tanggalLunas);
        if (appState.activeMonth !== 'all' && p.bulanKey !== appState.activeMonth) {
            appState.activeMonth = p.bulanKey;
        }
    }
    saveState();
    if (['bulanTahun', 'tanggal', 'tanggalLunas'].includes(field)) renderAllMonthBars();
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
}

function updateHonorPeriod(id, field, val) { updatePeriodByMode('guru', id, field, val); }
function updateTukangPeriod(id, field, val) { updatePeriodByMode('tukang', id, field, val); }
function updateEkskulPeriod(id, field, val) { updatePeriodByMode('ekskul', id, field, val); }
function updateKuotaPeriod(id, field, val) { updatePeriodByMode('kuota', id, field, val); }
function updateListrikPeriod(id, field, val) { updatePeriodByMode('listrik', id, field, val); }

function addPeriodByMode(mode) {
    if (typeof clearActiveBnuFocus === 'function') clearActiveBnuFocus(false);
    const cfg = getPayModeConfig(mode);
    syncStateByPayMode(cfg.mode);
    const list = appState[cfg.periodKey] || (appState[cfg.periodKey] = []);
    const n = list.length + 1;
    const actMk = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : '';
    let yr = appState.school.tahun || '2026';
    let mIdx = (n - 1) % 12;
    if (actMk && /^\d{4}-\d{2}$/.test(actMk)) {
        yr = actMk.slice(0, 4);
        mIdx = Math.max(0, Math.min(11, parseInt(actMk.slice(5, 7), 10) - 1));
    }
    const bln = NAMA_BULAN[mIdx];
    const mKey = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
    const lastDay = new Date(parseInt(yr, 10) || 2026, mIdx + 1, 0).getDate();
    const defaultTgl = `${mKey}-${String(lastDay).padStart(2, '0')}`;
    const newPer = {
        id: `${cfg.perPrefix}-${Date.now()}`,
        bulanKey: mKey,
        nomorBnu: `${cfg.defaultBnuPrefix}${n}`,
        program: cfg.defaultProgram,
        kodeRekening: cfg.defaultRekening,
        bulanTahun: `${bln} ${yr}`,
        tanggal: defaultTgl,
        tanggalLunas: defaultTgl,
        uraian: `${cfg.uraianPrefix} Bulan ${bln} ${yr}`,
        recipients: JSON.parse(JSON.stringify(appState[cfg.recKey] || []))
    };
    if (cfg.mode === 'ekskul') {
        newPer.schedules = [];
        newPer.photoLayout = '2';
        newPer.photos = [];
        newPer.certificates = [];
        newPer.certLayout = '1';
        newPer.sk = null;
    } else if (cfg.mode === 'listrik') {
        const lCfg = appState.listrikConfig || {};
        newPer.strukLayout = '2';
        newPer.strukPhotos = [];
        if (!newPer.recipients || newPer.recipients.length === 0) {
            newPer.recipients = [{
                id: `lst-${Date.now()}`,
                aktif: true,
                nama: `Tagihan Listrik PLN Bulan ${bln} ${yr}`,
                nuptk: lCfg.idPelanggan || '-',
                jabatan: lCfg.jenisLayanan || 'Pascabayar',
                volume: 1,
                satuan: 'Bulan',
                tarif: 120000,
                pphPersen: 0
            }];
        }
    }
    list.push(newPer);
    appState[cfg.activeIdxKey] = list.length - 1;
    appState.activeHonorMode = cfg.mode;
    syncActiveByPayMode(cfg.mode);
    saveState();
    renderAllMonthBars();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    if (cfg.mode === 'ekskul') {
        renderEkskulScheduleTable();
        renderEkskulPhotosList();
    } else if (cfg.mode === 'listrik') {
        renderListrikStrukPhotosList();
    }
    renderHonorActivePrintSheets();
    const labelMode = cfg.mode === 'listrik' ? 'Pembayaran Listrik (PLN)' : (cfg.mode === 'tukang' ? 'Upah Tukang' : (cfg.mode === 'ekskul' ? 'Pembina Ekskul' : (cfg.mode === 'kuota' ? 'Pulsa / Kuota Internet' : 'Honorarium')));
    toast(`Periode ${labelMode} ${bln} ${yr} ditambahkan!`, 'success');
}

function addHonorPeriod() { addPeriodByMode('guru'); }
function addTukangPeriod() { addPeriodByMode('tukang'); }
function addEkskulPeriod() { addPeriodByMode('ekskul'); }
function addKuotaPeriod() { addPeriodByMode('kuota'); }
function addListrikPeriod() { addPeriodByMode('listrik'); }

function generate12MonthsByMode(mode) {
    const cfg = getPayModeConfig(mode);
    syncStateByPayMode(cfg.mode);
    const yr = appState.school.tahun || '2026';
    const recSnapshot = JSON.parse(JSON.stringify(appState[cfg.recKey] || []));
    const bnuPfx = cfg.mode === 'tukang' ? 'BNU-T' : (cfg.mode === 'ekskul' ? 'BNU-E' : (cfg.mode === 'kuota' ? 'BNU-K' : 'BNU'));
    appState[cfg.periodKey] = NAMA_BULAN.map((bln, i) => {
        const mKey = `${yr}-${String(i + 1).padStart(2, '0')}`;
        const lastDay = new Date(parseInt(yr, 10) || 2026, i + 1, 0).getDate();
        const defaultTgl = `${mKey}-${String(lastDay).padStart(2, '0')}`;
        const obj = {
            id: `${cfg.perPrefix}-${yr}-${i + 1}-${Date.now()}`,
            bulanKey: mKey,
            nomorBnu: `${bnuPfx}${String(i + 1).padStart(2, '0')}`,
            program: cfg.defaultProgram,
            kodeRekening: cfg.defaultRekening,
            bulanTahun: `${bln} ${yr}`,
            tanggal: defaultTgl,
            tanggalLunas: defaultTgl,
            uraian: `${cfg.uraianPrefix} Bulan ${bln} ${yr}`,
            recipients: JSON.parse(JSON.stringify(recSnapshot))
        };
        if (cfg.mode === 'ekskul') {
            obj.schedules = [];
            obj.photoLayout = '2';
            obj.photos = [];
        }
        return obj;
    });
    appState.activeMonth = 'all';
    appState[cfg.activeIdxKey] = 0;
    appState.activeHonorMode = cfg.mode;
    syncActiveByPayMode(cfg.mode);
    saveState();
    renderAllMonthBars();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    if (cfg.mode === 'ekskul') {
        renderEkskulScheduleTable();
        renderEkskulPhotosList();
    }
    renderHonorActivePrintSheets();
    const labelMode = cfg.mode === 'tukang' ? 'Upah Tukang' : (cfg.mode === 'ekskul' ? 'Pembina Ekskul' : (cfg.mode === 'kuota' ? 'Pulsa / Kuota Internet' : 'Honorarium'));
    toast(`12 Periode ${labelMode} (Jan - Des ${yr}) dibuat!`, 'success');
}

function generate12MonthsHonor() { generate12MonthsByMode('guru'); }
function generate12MonthsTukang() { generate12MonthsByMode('tukang'); }
function generate12MonthsEkskul() { generate12MonthsByMode('ekskul'); }
function generate12MonthsKuota() { generate12MonthsByMode('kuota'); }

function deletePeriodByMode(mode, id) {
    const cfg = getPayModeConfig(mode);
    const list = appState[cfg.periodKey] || [];
    appState[cfg.periodKey] = list.filter(p => p.id !== id);
    if (appState[cfg.activeIdxKey] >= appState[cfg.periodKey].length) {
        appState[cfg.activeIdxKey] = Math.max(0, appState[cfg.periodKey].length - 1);
    }
    syncActiveByPayMode(cfg.mode);
    saveState();
    renderAllMonthBars();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    if (cfg.mode === 'ekskul') {
        renderEkskulScheduleTable();
        renderEkskulPhotosList();
    } else if (cfg.mode === 'listrik') {
        renderListrikStrukPhotosList();
    }
    renderHonorActivePrintSheets();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
}

function deleteHonorPeriod(id) { deletePeriodByMode('guru', id); }
function deleteTukangPeriod(id) { deletePeriodByMode('tukang', id); }
function deleteEkskulPeriod(id) { deletePeriodByMode('ekskul', id); }
function deleteKuotaPeriod(id) { deletePeriodByMode('kuota', id); }
function deleteListrikPeriod(id) { deletePeriodByMode('listrik', id); }

function renderRecipientsFooterByMode(mode) {
    const cfg = getPayModeConfig(mode);
    const tfoot = document.getElementById(cfg.recTfootId);
    if (!tfoot) return;
    const t = getActiveHonorTotals(appState[cfg.recKey]);
    const labelMap = { tukang: 'Tukang/Pekerja', ekskul: 'Pembina Ekskul', kuota: 'Penerima Kuota', listrik: 'Tagihan Listrik', guru: 'Penerima' };
    const unitLabel = cfg.mode === 'listrik' ? 'Item' : 'Orang';
    tfoot.innerHTML = `
        <tr class="${cfg.bgTfoot} font-bold text-slate-800">
            <td colspan="9" class="py-2 px-3 text-right uppercase">Total ${labelMap[cfg.mode] || 'Penerima'} Aktif (${t.count} ${unitLabel})</td>
            <td class="py-2 px-2 text-right font-mono">${fmtRp(t.bruto, false)}</td>
            <td class="py-2 px-2 text-right font-mono text-rose-700">${fmtRp(t.pajak, false)}</td>
            <td class="py-2 px-2 text-right font-mono ${cfg.textAccent}">${fmtRp(t.netto, false)}</td>
            <td></td>
        </tr>`;
}

function renderRecipientsTableByMode(mode) {
    const cfg = getPayModeConfig(mode);
    const tbody = document.getElementById(cfg.recTbodyId);
    if (!tbody) return;
    const recs = appState[cfg.recKey] || [];
    const fnMap = {
        guru: ['updateHonorRec', 'deleteHonorRec'],
        tukang: ['updateTukangRec', 'deleteTukangRec'],
        ekskul: ['updateEkskulRec', 'deleteEkskulRec'],
        kuota: ['updateKuotaRec', 'deleteKuotaRec'],
        listrik: ['updateListrikRec', 'deleteListrikRec']
    };
    const [updFn, delFn] = fnMap[cfg.mode] || fnMap.guru;
    const idPfx = cfg.idPfx;
    if (recs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="13" class="py-6 text-center text-slate-400 italic">Belum ada data ${esc(cfg.colPenerimaUnit.toLowerCase())}. Klik <strong>+ Tambah penerima</strong> atau pilih dari daftar pegawai di atas.</td></tr>`;
        renderRecipientsFooterByMode(cfg.mode);
        return;
    }
    tbody.innerHTML = recs.map((r, idx) => {
        const c = calcHonorRecipient(r);
        const satOpts = Array.from(new Set([...cfg.satuanOptions, r.satuan].filter(Boolean)))
            .map(opt => `<option value="${esc(opt)}" ${r.satuan === opt ? 'selected' : ''}>${esc(opt)}</option>`).join('');
        const namaRows = Math.min(6, Math.max(1, Math.ceil((String(r.nama || '').trim().length || 1) / 26)));
        const idRows = Math.min(4, Math.max(1, Math.ceil((String(r.nuptk || '').trim().length || 1) / 14)));
        const jabRows = Math.min(4, Math.max(1, Math.ceil((String(r.jabatan || '').trim().length || 1) / 14)));
        const tarifFmt = fmtRp(Math.round(Number(r.tarif) || 0), false);
        return `
        <tr class="${r.aktif ? 'bg-white' : 'bg-slate-100 text-slate-400'}">
            <td class="p-1 text-center align-middle"><input type="checkbox" ${r.aktif ? 'checked' : ''} onchange="${updFn}('${esc(r.id)}','aktif',this.checked,true)" class="w-4 h-4 ${cfg.accentClass} cursor-pointer"></td>
            <td class="p-1 text-center align-middle font-semibold text-slate-500">${idx + 1}</td>
            <td class="p-0 align-middle"><textarea rows="${namaRows}" oninput="autoResizeHonorWrapTextarea(this); ${updFn}('${esc(r.id)}','nama',this.value,false)" class="kons-wrap-textarea font-semibold text-slate-900">${esc(r.nama || '')}</textarea></td>
            <td class="p-0 align-middle"><textarea rows="${idRows}" oninput="autoResizeHonorWrapTextarea(this); ${updFn}('${esc(r.id)}','nuptk',this.value,false)" class="kons-wrap-textarea text-center text-slate-700">${esc(r.nuptk || '')}</textarea></td>
            <td class="p-0 align-middle"><textarea rows="${jabRows}" oninput="autoResizeHonorWrapTextarea(this); ${updFn}('${esc(r.id)}','jabatan',this.value,false)" class="kons-wrap-textarea text-center text-slate-700">${esc(r.jabatan || '')}</textarea></td>
            <td class="p-0 align-middle"><input type="number" min="0" step="0.5" value="${esc(r.volume)}" oninput="${updFn}('${esc(r.id)}','volume',parseFloat(this.value)||0,'calc')" class="excel-cell-input text-center font-bold !px-0.5"></td>
            <td class="p-0 align-middle">
                <select onchange="${updFn}('${esc(r.id)}','satuan',this.value,false)" class="excel-cell-input bg-transparent text-center !px-0.5">${satOpts}</select>
            </td>
            <td class="p-0 align-middle"><input type="text" inputmode="numeric" value="${esc(tarifFmt)}" oninput="${updFn}('${esc(r.id)}','tarif',parseHonorTarifInput(this.value),'calc')" onblur="this.value=fmtRp(parseHonorTarifInput(this.value),false)" class="excel-cell-input text-right font-semibold font-mono tabular-nums !px-1"></td>
            <td class="p-0 align-middle"><input type="number" min="0" max="30" step="0.5" value="${esc(r.pphPersen)}" oninput="${updFn}('${esc(r.id)}','pphPersen',parseFloat(this.value)||0,'calc')" class="excel-cell-input text-center !px-0.5"></td>
            <td id="${idPfx}-bruto-${esc(r.id)}" class="px-1 py-1 text-right font-mono tabular-nums whitespace-nowrap align-middle">${fmtRp(c.bruto, false)}</td>
            <td id="${idPfx}-pajak-${esc(r.id)}" class="px-1 py-1 text-right font-mono tabular-nums whitespace-nowrap text-rose-700 align-middle">${fmtRp(c.pajak, false)}</td>
            <td id="${idPfx}-netto-${esc(r.id)}" class="px-1 py-1 text-right font-mono tabular-nums whitespace-nowrap font-bold ${cfg.textAccent} align-middle">${fmtRp(c.netto, false)}</td>
            <td class="p-1 text-center align-middle"><button type="button" onclick="${delFn}('${esc(r.id)}')" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
    renderRecipientsFooterByMode(cfg.mode);
    syncHonorWrapTextareasInContainer(tbody);
}

function autoResizeHonorWrapTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
        el.style.height = Math.min(200, Math.max(28, el.scrollHeight)) + 'px';
    }
}

function syncHonorWrapTextareasInContainer(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    const run = () => {
        try {
            container.querySelectorAll('textarea.kons-wrap-textarea').forEach(autoResizeHonorWrapTextarea);
        } catch (e) {}
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
    else run();
}

function parseHonorTarifInput(rawVal) {
    const digits = String(rawVal ?? '').replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
}

function renderHonorRecipientsTable() { renderRecipientsTableByMode('guru'); }
function renderTukangRecipientsTable() { renderRecipientsTableByMode('tukang'); }
function renderEkskulRecipientsTable() { renderRecipientsTableByMode('ekskul'); }
function renderKuotaRecipientsTable() { renderRecipientsTableByMode('kuota'); }
function renderListrikRecipientsTable() { renderRecipientsTableByMode('listrik'); }

function updateRecByMode(modeName, id, field, val, mode = false) {
    const cfg = getPayModeConfig(modeName);
    const r = (appState[cfg.recKey] || []).find(x => x.id === id);
    if (!r) return;
    r[field] = val;
    syncStateByPayMode(cfg.mode);
    saveState();
    const idPfx = cfg.idPfx;
    if (mode === true) {
        renderPeriodsTableByMode(cfg.mode);
        renderRecipientsTableByMode(cfg.mode);
    } else if (mode === 'calc') {
        const c = calcHonorRecipient(r);
        const elB = document.getElementById(`${idPfx}-bruto-${r.id}`);
        const elP = document.getElementById(`${idPfx}-pajak-${r.id}`);
        const elN = document.getElementById(`${idPfx}-netto-${r.id}`);
        if (elB) elB.textContent = fmtRp(c.bruto, false);
        if (elP) elP.textContent = fmtRp(c.pajak, false);
        if (elN) elN.textContent = fmtRp(c.netto, false);
        renderRecipientsFooterByMode(cfg.mode);
    }
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
}

function updateHonorRec(id, field, val, mode = false) { updateRecByMode('guru', id, field, val, mode); }
function updateTukangRec(id, field, val, mode = false) { updateRecByMode('tukang', id, field, val, mode); }
function updateEkskulRec(id, field, val, mode = false) { updateRecByMode('ekskul', id, field, val, mode); }
function updateKuotaRec(id, field, val, mode = false) { updateRecByMode('kuota', id, field, val, mode); }
function updateListrikRec(id, field, val, mode = false) { updateRecByMode('listrik', id, field, val, mode); }

function toggleAllRecipientsByMode(mode, checked) {
    const cfg = getPayModeConfig(mode);
    (appState[cfg.recKey] || []).forEach(r => { r.aktif = checked; });
    syncStateByPayMode(cfg.mode);
    saveState();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
    toast(checked ? `Semua ${cfg.colPenerimaUnit.toLowerCase()} diaktifkan.` : `Semua centang ${cfg.colPenerimaUnit.toLowerCase()} dikosongkan.`, 'info');
}

function toggleAllHonorRecipients(checked) { toggleAllRecipientsByMode('guru', checked); }
function toggleAllTukangRecipients(checked) { toggleAllRecipientsByMode('tukang', checked); }
function toggleAllEkskulRecipients(checked) { toggleAllRecipientsByMode('ekskul', checked); }
function toggleAllKuotaRecipients(checked) { toggleAllRecipientsByMode('kuota', checked); }
function toggleAllListrikRecipients(checked) { toggleAllRecipientsByMode('listrik', checked); }

function addRecipientByMode(mode) {
    const cfg = getPayModeConfig(mode);
    if (!Array.isArray(appState[cfg.recKey])) appState[cfg.recKey] = [];
    const lCfg = appState.listrikConfig || {};
    appState[cfg.recKey].push({
        id: `${cfg.rowPrefix}-${Date.now()}`,
        aktif: true,
        nama: cfg.defaultNama,
        nuptk: cfg.mode === 'kuota' ? '08xx-xxxx-xxxx' : (cfg.mode === 'listrik' ? (lCfg.idPelanggan || '-') : '-'),
        jabatan: cfg.mode === 'listrik' ? (lCfg.jenisLayanan || cfg.defaultJabatan) : cfg.defaultJabatan,
        volume: 1,
        satuan: cfg.defaultSatuan,
        tarif: cfg.defaultTarif,
        pphPersen: 0
    });
    syncStateByPayMode(cfg.mode);
    saveState();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
}

function addHonorRecipient() { addRecipientByMode('guru'); }
function addTukangRecipient() { addRecipientByMode('tukang'); }
function addEkskulRecipient() { addRecipientByMode('ekskul'); }
function addKuotaRecipient() { addRecipientByMode('kuota'); }
function addListrikRecipient() { addRecipientByMode('listrik'); }

function deleteRecByMode(mode, id) {
    const cfg = getPayModeConfig(mode);
    const list = appState[cfg.recKey] || [];
    appState[cfg.recKey] = list.filter(x => x.id !== id);
    syncStateByPayMode(cfg.mode);
    saveState();
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
}

function deleteHonorRec(id) { deleteRecByMode('guru', id); }
function deleteTukangRec(id) { deleteRecByMode('tukang', id); }
function deleteEkskulRec(id) { deleteRecByMode('ekskul', id); }
function deleteKuotaRec(id) { deleteRecByMode('kuota', id); }
function deleteListrikRec(id) { deleteRecByMode('listrik', id); }

// --- HELPER PENERIMA PULSA & KUOTA INTERNET (OPERATOR & BENDAHARA) ---
function renderKuotaEmpPickDropdown() {
    const sel = document.getElementById('kuota-pick-emp-select');
    if (!sel) return;
    sel.innerHTML = (appState.employees || []).map(e =>
        `<option value="${esc(e.id)}">${esc(e.nama)} (${esc(e.jabatan || 'GURU')})</option>`
    ).join('');
}

function addKuotaRecFromEmployee() {
    const sel = document.getElementById('kuota-pick-emp-select');
    if (!sel) return;
    const emp = (appState.employees || []).find(e => e.id === sel.value);
    if (!emp) return;
    if (!Array.isArray(appState.kuotaRecipients)) appState.kuotaRecipients = [];
    const jabUp = (emp.jabatan || '').toUpperCase();
    const roleLabel = jabUp.includes('BENDAHARA')
        ? 'BENDAHARA BOS'
        : (jabUp.includes('OPERATOR') ? 'OPERATOR SEKOLAH' : (jabUp || 'GURU / TENDIK'));
    appState.kuotaRecipients.push({
        id: `kta-${Date.now()}`,
        aktif: true,
        nama: (emp.nama || '-').toUpperCase(),
        nuptk: '08xx-xxxx-xxxx',
        jabatan: roleLabel,
        volume: 1,
        satuan: 'Paket',
        tarif: 100000,
        pphPersen: 0
    });
    syncStateKuotaRecipientsToActivePeriod();
    saveState();
    renderKuotaPeriodsTable();
    renderKuotaRecipientsTable();
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
    toast(`${emp.nama} ditambahkan ke daftar penerima kuota.`, 'success');
}

function fillKuotaOperatorBendahara() {
    const emps = Array.isArray(appState.employees) ? appState.employees : [];
    const sc = appState.school || {};
    if (!Array.isArray(appState.kuotaRecipients)) appState.kuotaRecipients = [];

    const bendEmp = emps.find(e => e.id === sc.bendaharaId) || emps.find(e => (e.jabatan || '').toUpperCase().includes('BENDAHARA'));
    const opEmp = emps.find(e => /\b(OPERATOR|OPS)\b/i.test(e.jabatan || '') || (e.jabatan || '').toUpperCase().includes('OPERATOR'));
    const candidates = [];
    const bendNama = (sc.bendaharaNama || bendEmp?.nama || '').trim();
    if (bendNama) candidates.push({ nama: bendNama.toUpperCase(), jabatan: 'BENDAHARA BOS' });
    if (opEmp && (opEmp.nama || '').trim()) {
        candidates.push({ nama: opEmp.nama.trim().toUpperCase(), jabatan: 'OPERATOR SEKOLAH' });
    } else {
        candidates.push({ nama: 'OPERATOR SEKOLAH', jabatan: 'OPERATOR SEKOLAH' });
    }

    const existingNames = new Set(appState.kuotaRecipients.map(r => (r.nama || '').trim().toUpperCase()));
    let added = 0;
    candidates.forEach((cand, idx) => {
        if (existingNames.has(cand.nama)) return;
        existingNames.add(cand.nama);
        appState.kuotaRecipients.push({
            id: `kta-ob-${Date.now()}-${idx}`,
            aktif: true,
            nama: cand.nama,
            nuptk: '08xx-xxxx-xxxx',
            jabatan: cand.jabatan,
            volume: 1,
            satuan: 'Paket',
            tarif: 100000,
            pphPersen: 0
        });
        added++;
    });

    if (added > 0) {
        syncStateKuotaRecipientsToActivePeriod();
        saveState();
        renderKuotaPeriodsTable();
        renderKuotaRecipientsTable();
        updateHonorHeaderAndFormula();
        renderHonorActivePrintSheets();
        toast(`${added} penerima (Operator & Bendahara) ditambahkan ke periode aktif!`, 'success');
    } else {
        toast('Operator & Bendahara sudah ada pada daftar penerima kuota periode ini.', 'info');
    }
}

function openActiveKuotaPbjDoc() {
    const per = typeof getActivePeriodByMode === 'function' ? getActivePeriodByMode('kuota') : null;
    if (!per) { toast('Pilih periode Pulsa & Kuota terlebih dahulu.', 'error'); return; }
    const mk = typeof getHonorPeriodMonthKey === 'function' ? getHonorPeriodMonthKey(per) : (per.bulanKey || '');
    const bnuUp = String(per.nomorBnu || '').split(/[\/,]/)[0].trim().toUpperCase();
    if (!bnuUp) { toast('Nomor BNU periode kuota belum diisi.', 'error'); return; }

    let tx = (appState.transactions || []).find(t =>
        getTxMonthKey(t) === mk && String(t.noBukti || '').trim().toUpperCase() === bnuUp
    );
    if (!tx) {
        const kDrafts = (appState.drafts || []).filter(d =>
            (d.kategori === 'kuota' || d.kategori === 'spj' || d.kategori === 'non_siplah') &&
            getDraftMonthKey(d) === mk &&
            String(d.noBukti || '').trim().toUpperCase() === bnuUp
        );
        const tgl = per.tanggalLunas || per.tanggal || (kDrafts[0]?.tanggal) || new Date().toISOString().slice(0, 10);
        const idxStr = String((appState.transactions || []).length + 1).padStart(2, '0');
        const yr = tgl.slice(0, 4) || appState.school?.tahun || '2026';
        const rom = typeof toRomanMonth === 'function' ? toRomanMonth(tgl) : 'I';
        const tahapInfo = typeof getBosTahapFromIso === 'function' ? getBosTahapFromIso(tgl) : { label: 'Tahap I', kode: 'BOS-I' };
        const items = kDrafts.length > 0
            ? kDrafts.map(d => ({ nama: d.uraian, vol: 1, satuan: 'paket', harga: Number(d.jumlah) || 0 }))
            : [{ nama: per.uraian || 'Pembelian Pulsa / Paket Data Internet', vol: 1, satuan: 'paket', harga: getActiveHonorTotals(per.recipients || appState.kuotaRecipients).netto }];
        tx = {
            id: 'tx-kuota-' + Date.now(),
            bulanKey: mk,
            isKuotaPbj: true,
            jalurPengadaan: 'siplah',
            kategoriSiplah: 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah',
            jenis: 'Belanja Jasa',
            noBukti: bnuUp,
            program: per.program || '06.07.05.',
            tanggal: tgl,
            sumberDana: appState.school?.sumberDana || 'Bantuan Operasional Sekolah (BOS)',
            tahapLabel: tahapInfo.label,
            rekening: per.kodeRekening || '5.1.02.02.01.0063',
            vendorId: appState.vendors?.[0]?.id || '',
            uraian: items.map(it => it.nama).slice(0, 2).join(', '),
            uraianKwitansi: '',
            noUrut: idxStr,
            kodeKategori: 'jasa',
            kodeTahap: tahapInfo.kode,
            lamaPengerjaan: '1 Hari',
            tglPesanan: tgl,
            noPesanan: `${idxStr}/jasa/${tahapInfo.kode}/${rom}/${yr}`,
            tglBast: tgl,
            noBast: `${idxStr}//BAST/jasa/${tahapInfo.kode}/${rom}/${yr}`,
            noShp: `${idxStr}//SHP/jasa/${tahapInfo.kode}/${rom}/${yr}`,
            tglKwitansi: tgl,
            noKwitansi: `${idxStr}/KW/BOS/${yr}`,
            biayaKirim: 0,
            cetakLampiranGambar: true,
            photoLayout: '2',
            photos: [],
            items,
            taxes: []
        };
        appState.transactions.push(tx);
        saveState();
    }

    if (typeof pushSpjNavFrame === 'function') {
        pushSpjNavFrame({
            kind: 'kuota_to_pbj',
            source: 'kuota',
            originMod: 'honor',
            originSub: '',
            originLabel: 'Pulsa & Kuota',
            targetMod: 'spj',
            targetSub: 'transaksi',
            prevMonth: appState.activeMonth || 'all',
            originHonorSheet: appState.activeHonorSheet || 'master',
            bulanKey: mk,
            noBukti: bnuUp,
            kategori: tx.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'spj',
            uraian: tx.uraian || '',
            focusOnly: true,
            queue: [],
            queueIndex: -1
        }, { replaceTopIfSameKind: true });
    }
    window._isJumpingToBnu = true;
    try {
        if (mk && appState.activeMonth !== 'all' && appState.activeMonth !== mk) {
            appState.activeMonth = mk;
            if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
        }
        const txIdx = appState.transactions.findIndex(t => t.id === tx.id);
        if (txIdx >= 0) appState.activeTxIndex = txIdx;
        switchMainModule('spj', { preserveFocus: true });
        switchSpjTab('transaksi');
        switchSpjSheet('workplan');
    } finally {
        window._isJumpingToBnu = false;
    }
    if (typeof renderSpjReturnBanner === 'function') renderSpjReturnBanner();
    toast(`Membuka Workplan / PBJ ${bnuUp} (${fmtRp(calcTxTotals(tx).bruto)} — klop BKU).`, 'info');
}

// ==================== IDENTITAS METERAN & STRUK PEMBAYARAN LISTRIK (PLN) ====================
function getListrikVendorObj() {
    const vid = String(appState.listrikConfig?.vendorId || '').trim();
    if (!vid) return null;
    return (appState.vendors || []).find(v => v.id === vid) || null;
}

function renderListrikConfigFields() {
    const cfg = appState.listrikConfig || (appState.listrikConfig = {
        idPelanggan: '',
        namaPelanggan: appState.school?.sekolah || '',
        tarifDaya: 'S-2 / 2200 VA',
        jenisLayanan: 'Pascabayar',
        kanalBayar: 'Bank BJB / Loket Pembayaran PLN',
        vendorId: '',
        tampilTtdPenerima: false
    });
    const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el && document.activeElement !== el) el.value = v || '';
    };
    setVal('listrik-cfg-idpel', cfg.idPelanggan || '');
    setVal('listrik-bar-idpel', cfg.idPelanggan || '');
    setVal('listrik-cfg-nama', cfg.namaPelanggan || appState.school?.sekolah || '');
    setVal('listrik-cfg-daya', cfg.tarifDaya || 'S-2 / 2200 VA');
    setVal('listrik-cfg-jenis', cfg.jenisLayanan || 'Pascabayar');
    setVal('listrik-cfg-kanal', cfg.kanalBayar || 'Bank BJB / Loket Pembayaran PLN');

    const curVid = String(cfg.vendorId || '');
    const validVid = (appState.vendors || []).some(v => v.id === curVid) ? curVid : '';
    const vOptsHtml = ['<option value="">-- Bayar Langsung (Bank BJB / PLN Mobile / Loket) --</option>']
        .concat((appState.vendors || []).map(v => {
            const sub = v.pimpinan ? ` — ${v.pimpinan}` : '';
            return `<option value="${esc(v.id)}" ${v.id === curVid ? 'selected' : ''}>${esc(v.nama)}${esc(sub)}</option>`;
        })).join('');
    ['listrik-cfg-vendor', 'listrik-bar-vendor', 'listrik-struk-bar-vendor'].forEach(selId => {
        const vSel = document.getElementById(selId);
        if (vSel) {
            vSel.innerHTML = vOptsHtml;
            vSel.value = validVid;
        }
    });
    ['listrik-cfg-ttd-penerima', 'listrik-bar-ttd-penerima'].forEach(cbId => {
        const cbTtd = document.getElementById(cbId);
        if (cbTtd) cbTtd.checked = Boolean(cfg.tampilTtdPenerima);
    });
}

function saveListrikConfigField(field, val) {
    if (!appState.listrikConfig || typeof appState.listrikConfig !== 'object') {
        appState.listrikConfig = {
            idPelanggan: '',
            namaPelanggan: appState.school?.sekolah || '',
            tarifDaya: 'S-2 / 2200 VA',
            jenisLayanan: 'Pascabayar',
            kanalBayar: 'Bank BJB / Loket Pembayaran PLN',
            vendorId: '',
            tampilTtdPenerima: false
        };
    }
    appState.listrikConfig[field] = String(val || '').trim();
    saveState({ immediate: true });
    renderListrikConfigFields();
    renderHonorActivePrintSheets();
}

function selectListrikVendor(vendorId) {
    if (!appState.listrikConfig || typeof appState.listrikConfig !== 'object') renderListrikConfigFields();
    const vid = String(vendorId || '').trim();
    appState.listrikConfig.vendorId = vid;
    const v = (appState.vendors || []).find(x => x.id === vid);
    if (v) {
        const ownerPart = v.pimpinan && v.pimpinan !== '-' ? ` (Pemilik: ${v.pimpinan})` : '';
        appState.listrikConfig.kanalBayar = `Transfer Manual — ${v.nama}${ownerPart}`;
        appState.listrikConfig.tampilTtdPenerima = true;
        toast(`Agen pembayaran listrik disetel ke ${v.nama} (kolom tanda tangan penerima aktif).`, 'success');
    } else {
        appState.listrikConfig.kanalBayar = 'Bank BJB / Loket Resmi PLN';
        appState.listrikConfig.tampilTtdPenerima = false;
        toast('Kanal pembayaran listrik dikembalikan ke pembayaran langsung (Bank/Loket PLN).', 'info');
    }
    saveState({ immediate: true });
    renderListrikConfigFields();
    renderListrikStrukPhotosList();
    renderHonorActivePrintSheets();
}

function toggleListrikTtdPenerima(checked) {
    if (!appState.listrikConfig || typeof appState.listrikConfig !== 'object') renderListrikConfigFields();
    appState.listrikConfig.tampilTtdPenerima = Boolean(checked);
    saveState({ immediate: true });
    renderListrikConfigFields();
    renderHonorActivePrintSheets();
}

function applyListrikConfigToAllPeriods() {
    const cfg = appState.listrikConfig || {};
    const idPel = String(cfg.idPelanggan || '').trim();
    const jenis = String(cfg.jenisLayanan || 'Pascabayar').trim();
    let updated = 0;
    (appState.listrikPeriods || []).forEach(p => {
        (p.recipients || []).forEach(r => {
            if (idPel) { r.nuptk = idPel; updated++; }
            if (jenis && (!r.jabatan || /^(pascabayar|prabayar|pln|listrik|-)$/i.test(String(r.jabatan).trim()))) {
                r.jabatan = jenis;
            }
        });
    });
    syncActiveListrikPeriodRecipientsToState();
    saveState({ immediate: true });
    renderListrikRecipientsTable();
    renderHonorActivePrintSheets();
    toast(idPel
        ? `ID Pelanggan PLN (${idPel}) & jenis layanan diterapkan ke seluruh periode listrik (${updated} baris).`
        : 'Isi ID Pelanggan / No. Meter PLN terlebih dahulu sebelum menerapkan ke semua bulan.', idPel ? 'success' : 'info');
}

function renderListrikStrukPhotosList() {
    const containers = [
        document.getElementById('listrik-struk-photos-list'),
        document.getElementById('listrik-struk-sheet-photos-list')
    ].filter(Boolean);
    const per = getActiveListrikPeriod();
    ['listrik-struk-layout', 'listrik-struk-bar-layout'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = per?.strukLayout || '2';
    });
    if (containers.length === 0) return;
    const photos = Array.isArray(per?.strukPhotos) ? per.strukPhotos : [];
    let html = '';
    if (!per || photos.length === 0) {
        html = `<div class="col-span-full py-5 px-4 text-center rounded-xl border border-dashed border-amber-300 bg-amber-50/40 text-xs text-amber-900/75">
            Belum ada bukti transfer atau struk PLN pada periode ini. Klik <strong>+ Upload Struk / Bukti Transfer</strong> di kanan atas untuk melampirkan bukti transfer bank (misal ke <strong>Raff Cell</strong>) dan/atau foto struk PLN asli.
        </div>`;
    } else {
        const vendor = getListrikVendorObj();
        const vName = vendor ? vendor.nama : 'Loket / Agen';
        html = photos.map((ph, idx) => {
            const enhOn = Boolean(ph.enhanceReadability);
            return `
            <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2 flex flex-col justify-between">
                <div class="relative rounded-lg overflow-hidden bg-white border border-slate-200 h-36 flex items-center justify-center">
                    <img src="${esc(ph.dataUrl)}" alt="Bukti Pembayaran Listrik ${idx + 1}" style="${enhOn ? 'filter:contrast(1.24) brightness(1.04);' : ''}" class="max-w-full max-h-full object-contain">
                    <button type="button" onclick="deleteListrikStrukPhoto(${idx})" title="Hapus lampiran foto ini" class="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-rose-600/90 hover:bg-rose-700 text-white text-[11px] flex items-center justify-center cursor-pointer shadow">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
                <div class="space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-1">
                        <label class="text-[10px] font-bold text-slate-500">Keterangan Lampiran #${idx + 1}</label>
                        <button type="button" onclick="toggleListrikStrukEnhance(${idx})" title="Perjelas kontras foto struk termal asli yang agak pudar (tanpa mengubah isi gambar)" class="px-1.5 py-0.5 rounded text-[9.5px] font-bold cursor-pointer border transition ${enhOn ? 'bg-amber-600 text-white border-amber-700' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'}">
                            <i class="fa-solid fa-wand-sparkles mr-0.5"></i>${enhOn ? 'Diperjelas' : 'Perjelas Struk'}
                        </button>
                    </div>
                    <input type="text" value="${esc(ph.caption || '')}" oninput="updateListrikStrukCaption(${idx}, this.value)" placeholder="Mis. Bukti Transfer Bank / Struk PLN ${esc(per.bulanTahun || '')}" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 outline-none focus:border-amber-500">
                    <div class="flex flex-wrap gap-1 pt-0.5">
                        <button type="button" onclick="setListrikStrukPresetCaption(${idx}, 'transfer')" class="px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[9.5px] font-semibold cursor-pointer">Bukti Transfer (${esc(vName)})</button>
                        <button type="button" onclick="setListrikStrukPresetCaption(${idx}, 'struk')" class="px-1.5 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[9.5px] font-semibold cursor-pointer">Struk / Token PLN Asli</button>
                        <button type="button" onclick="setListrikStrukPresetCaption(${idx}, 'nota')" class="px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[9.5px] font-semibold cursor-pointer">Nota Resmi Toko</button>
                    </div>
                </div>
            </div>`;
        }).join('');
    }
    containers.forEach(c => { c.innerHTML = html; });
}

function toggleListrikStrukEnhance(idx) {
    const per = getActiveListrikPeriod();
    if (!per || !Array.isArray(per.strukPhotos) || !per.strukPhotos[idx]) return;
    per.strukPhotos[idx].enhanceReadability = !per.strukPhotos[idx].enhanceReadability;
    saveState({ immediate: true });
    renderListrikStrukPhotosList();
    renderHonorActivePrintSheets();
}

function setListrikStrukPresetCaption(idx, kind) {
    const per = getActiveListrikPeriod();
    if (!per || !Array.isArray(per.strukPhotos) || !per.strukPhotos[idx]) return;
    const vendor = getListrikVendorObj();
    const bln = per.bulanTahun || '';
    const bnu = per.nomorBnu || '';
    let cap = '';
    if (kind === 'transfer') {
        cap = `Bukti Transfer Bank Pembayaran Listrik PLN ${bln} ke ${vendor ? vendor.nama : 'Loket/Agen'} (${bnu})`.trim();
    } else if (kind === 'nota') {
        cap = `Nota Resmi Pembayaran Listrik PLN ${bln} dari ${vendor ? vendor.nama : 'Toko/Agen'} (${bnu})`.trim();
    } else {
        cap = `Bukti Struk / Token Pembayaran Listrik (PLN) Asli ${bln} (${bnu})`.trim();
    }
    per.strukPhotos[idx].caption = cap;
    saveState({ immediate: true });
    renderListrikStrukPhotosList();
    renderHonorActivePrintSheets();
}

async function handleListrikStrukUpload(inputEl) {
    const files = Array.from(inputEl?.files || []);
    if (!files.length) return;
    const per = getActiveListrikPeriod();
    if (!per) { toast('Pilih periode Pembayaran Listrik terlebih dahulu.', 'error'); inputEl.value = ''; return; }
    if (!Array.isArray(per.strukPhotos)) per.strukPhotos = [];
    let added = 0;
    for (const file of files) {
        if (per.strukPhotos.length >= 4) {
            toast('Maksimal 4 foto struk / resi per periode BNU listrik.', 'info');
            break;
        }
        try {
            let dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(String(reader.result || ''));
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            if (typeof compressTxPhotoDataUrl === 'function') {
                dataUrl = await compressTxPhotoDataUrl(dataUrl, 1280, 0.86);
            }
            if (typeof offloadDataUrlToLocalMedia === 'function') {
                const bnuSlug = String(per.nomorBnu || 'listrik').replace(/[^a-zA-Z0-9_-]/g, '');
                dataUrl = await offloadDataUrlToLocalMedia(dataUrl, `listrik_struk_${bnuSlug}_${Date.now()}_${added}`);
            }
            const defaultCap = `Bukti Struk Pembayaran Listrik (PLN) ${per.bulanTahun || ''} — ${per.nomorBnu || ''}`.trim();
            per.strukPhotos.push({
                id: `lst-ph-${Date.now()}-${added}`,
                dataUrl,
                caption: defaultCap
            });
            added++;
        } catch (err) {
            toast('Gagal memuat foto struk: ' + (err?.message || err), 'error');
        }
    }
    inputEl.value = '';
    if (added > 0) {
        saveState({ immediate: true });
        renderListrikPeriodsTable();
        renderListrikStrukPhotosList();
        renderHonorActivePrintSheets();
        toast(`${added} foto struk / resi PLN berhasil ditambahkan ke ${per.nomorBnu || 'periode aktif'}!`, 'success');
    }
}

function deleteListrikStrukPhoto(idx) {
    const per = getActiveListrikPeriod();
    if (!per || !Array.isArray(per.strukPhotos)) return;
    per.strukPhotos.splice(idx, 1);
    saveState({ immediate: true });
    renderListrikPeriodsTable();
    renderListrikStrukPhotosList();
    renderHonorActivePrintSheets();
    toast('Foto struk PLN dihapus.', 'info');
}

function updateListrikStrukCaption(idx, val) {
    const per = getActiveListrikPeriod();
    if (!per || !Array.isArray(per.strukPhotos) || !per.strukPhotos[idx]) return;
    per.strukPhotos[idx].caption = val;
    saveState();
    renderHonorActivePrintSheets();
}

function updateListrikStrukLayout(val) {
    const per = getActiveListrikPeriod();
    if (!per) return;
    per.strukLayout = ['1', '2', '4'].includes(String(val)) ? String(val) : '2';
    saveState({ immediate: true });
    renderListrikStrukPhotosList();
    renderHonorActivePrintSheets();
}
