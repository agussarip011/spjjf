// ==================== MODUL PAKET PEMELIHARAAN TERPADU (UPAH + BARJAS + MODAL) ====================
let _maintPickerMode = 'barjas'; // 'tukang' | 'barjas' | 'modal' | 'konsumsi'
let _maintPickerCandidates = [];
let _maintExcelTarget = 'barjas'; // 'barjas' | 'modal'
let _maintExcelPreviewRows = [];

function getMaintPackages() {
    if (!Array.isArray(appState.maintenancePackages)) appState.maintenancePackages = [];
    return appState.maintenancePackages;
}

function getActiveMaintPkg() {
    const list = getMaintPackages();
    if (!list.length) return null;
    const idx = Math.max(0, Math.min(Number(appState.activeMaintPkgIndex) || 0, list.length - 1));
    appState.activeMaintPkgIndex = idx;
    return list[idx];
}

function getMaintPkgNoBnu(pkg) {
    if (!pkg) return '-';
    if (String(pkg.noBukti || '').trim()) return String(pkg.noBukti).trim();
    const set = new Set();
    ['tukangItems', 'barjasItems', 'modalItems', 'konsumsiItems'].forEach(k => {
        (pkg[k] || []).forEach(it => {
            const b = String(it?.noBukti || '').trim();
            if (b && b !== '-') set.add(b);
        });
    });
    return set.size ? Array.from(set).join(', ') : '-';
}

function _normalizeHadirDates(arr) {
    return Array.from(new Set(
        (Array.isArray(arr) ? arr : [])
            .map(d => Math.floor(Number(d)))
            .filter(d => d >= 1 && d <= 31)
    )).sort((a, b) => a - b);
}

function _buildDefaultHadirDatesForItem(item, pkg) {
    const cnt = Math.max(0, Math.min(31, Math.round(Number(item?.vol) || 0)));
    if (!cnt) return [];
    const dt = parseIsoDateLocal(pkg?.tglMulai);
    const startDay = dt ? dt.getDate() : 1;
    const out = [];
    for (let i = 0; i < cnt; i++) {
        const d = startDay + i;
        if (d <= 31) out.push(d);
    }
    return out;
}

function getMaintTukangEffectiveDates(item, pkg) {
    if (!item) return [];
    if (Array.isArray(item.hadirDates)) return _normalizeHadirDates(item.hadirDates);
    return _buildDefaultHadirDatesForItem(item, pkg);
}

function getMaintActiveCheckDates(pkg) {
    if (!pkg) return [];
    if (pkg.hadirMode === 'full31') {
        return Array.from({ length: 31 }, (_, i) => i + 1);
    }
    const union = new Set();
    (pkg.tukangItems || []).forEach(it => {
        getMaintTukangEffectiveDates(it, pkg).forEach(d => union.add(d));
    });
    return Array.from(union).sort((a, b) => a - b);
}

function calcMaintenancePackageTotals(pkg) {
    if (!pkg) {
        return { upahBruto: 0, upahPajak: 0, upahNetto: 0, barjasTotal: 0, konsumsiTotal: 0, totalOperasi: 0, modalTotal: 0, grandTotal: 0, paguRab: 0, selisihRab: 0 };
    }
    let upahBruto = 0, upahPajak = 0;
    (pkg.tukangItems || []).forEach(it => {
        const effVol = Array.isArray(it.hadirDates) ? _normalizeHadirDates(it.hadirDates).length : (Number(it.vol) || 0);
        const b = Math.round(effVol * (Number(it.tarif) || 0));
        const p = Math.round(b * ((Number(it.pphPersen) || 0) / 100));
        upahBruto += b;
        upahPajak += p;
    });
    const upahNetto = upahBruto - upahPajak;
    const barjasTotal = (pkg.barjasItems || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
    const konsumsiTotal = (pkg.konsumsiItems || []).reduce((s, it) => s + Math.round(Number(it.nominal) || 0), 0);
    const modalTotal = (pkg.modalItems || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
    const totalOperasi = upahBruto + barjasTotal + konsumsiTotal;
    const grandTotal = totalOperasi + modalTotal;
    const paguRab = Math.round(Number(pkg.paguRab) || 0);
    return {
        upahBruto, upahPajak, upahNetto,
        barjasTotal, konsumsiTotal,
        totalOperasi, modalTotal, grandTotal,
        paguRab, selisihRab: paguRab - grandTotal
    };
}

function createNewMaintPackage() {
    const list = getMaintPackages();
    const yr = String(appState.school?.tahun || '2027').trim();
    const nextNum = String(list.length + 1).padStart(2, '0');
    const today = `${yr}-01-15`;
    list.push({
        id: 'mpkg-' + Date.now() + '-' + Math.floor(Math.random() * 100),
        kodePaket: `PKT-${nextNum}`,
        namaPaket: `Paket ${list.length + 1} — Pemeliharaan Sarana & Prasarana`,
        noBukti: '',
        hadirMode: 'checked',
        tahun: yr,
        bulanKey: today.slice(0, 7),
        program: '05.08.01.',
        lokasi: 'Gedung / Lingkungan Sekolah',
        status: Number(yr) >= 2027 ? 'Rencana RAB' : 'Berjalan',
        tglMulai: today,
        tglSelesai: `${yr}-01-25`,
        paguRab: 0,
        keterangan: '',
        tukangItems: [],
        barjasItems: [],
        modalItems: [],
        konsumsiItems: [],
        photos: []
    });
    appState.activeMaintPkgIndex = list.length - 1;
    saveState();
    renderMaintenanceModule();
    toast(`Paket pemeliharaan PKT-${nextNum} dibuat untuk TA ${yr}.`, 'success');
}

function selectMaintPkgById(id) {
    const idx = getMaintPackages().findIndex(p => p.id === id);
    if (idx < 0) return;
    appState.activeMaintPkgIndex = idx;
    saveState();
    renderMaintenanceModule();
}

function prevMaintPkg() {
    const list = getMaintPackages();
    if (!list.length) return;
    appState.activeMaintPkgIndex = (appState.activeMaintPkgIndex - 1 + list.length) % list.length;
    saveState();
    renderMaintenanceModule();
}

function nextMaintPkg() {
    const list = getMaintPackages();
    if (!list.length) return;
    appState.activeMaintPkgIndex = (appState.activeMaintPkgIndex + 1) % list.length;
    saveState();
    renderMaintenanceModule();
}

function duplicateActiveMaintPkg() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const list = getMaintPackages();
    const copy = JSON.parse(JSON.stringify(pkg));
    copy.id = 'mpkg-' + Date.now();
    copy.kodePaket = `PKT-${String(list.length + 1).padStart(2, '0')}`;
    copy.namaPaket = `${pkg.namaPaket} (Salinan)`;
    // Lepas sourceRef agar tidak dianggap duplikat BNU otomatis
    ['tukangItems', 'barjasItems', 'modalItems', 'konsumsiItems'].forEach(k => {
        (copy[k] || []).forEach(it => { it.sourceRef = null; it.id = `${k}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`; });
    });
    list.push(copy);
    appState.activeMaintPkgIndex = list.length - 1;
    saveState();
    renderMaintenanceModule();
    toast(`Paket diduplikasi menjadi ${copy.kodePaket}.`, 'success');
}

function deleteActiveMaintPkg() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    if (!confirm(`Hapus paket "${pkg.kodePaket} — ${pkg.namaPaket}"?\n\nCatatan: Data transaksi asli di SPJ/Honor/Konsumsi TIDAK ikut terhapus.`)) return;
    const list = getMaintPackages();
    list.splice(appState.activeMaintPkgIndex, 1);
    appState.activeMaintPkgIndex = Math.max(0, appState.activeMaintPkgIndex - 1);
    saveState();
    renderMaintenanceModule();
    toast('Paket pemeliharaan dihapus.', 'info');
}

function switchMaintSheet(sheetName) {
    const valid = ['master', 'rekap', 'barjas', 'modal', 'tukang', 'hadir', 'foto'];
    if (!valid.includes(sheetName)) sheetName = 'master';
    appState.activeMaintSheet = sheetName;
    saveState();
    valid.forEach(s => {
        document.getElementById('maint-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        document.getElementById('maint-sheet-tab-' + s)?.classList.toggle('active', s === sheetName);
    });
    if (sheetName !== 'master' && typeof renderMaintActivePrintSheets === 'function') {
        renderMaintActivePrintSheets();
    }
    if (typeof refreshSpjDocFitZoom === 'function') requestAnimationFrame(refreshSpjDocFitZoom);
}

function updateActiveMaintField(prop, value) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    pkg[prop] = value;
    if (prop === 'tglMulai' && /^\d{4}-\d{2}/.test(String(value))) pkg.bulanKey = String(value).slice(0, 7);
    saveState();
    renderMaintSummaryHeaderAndKpi();
    renderMaintPackagesTable();
}

function _buildSourceUsageMap(excludePkgId = null) {
    const usage = new Map();
    getMaintPackages().forEach(p => {
        if (p.id === excludePkgId) return;
        const mark = (it) => {
            const sr = it?.sourceRef;
            if (!sr || !sr.type || !sr.id) return;
            const key = `${sr.type}:${sr.id}`;
            if (!usage.has(key)) usage.set(key, p.kodePaket || p.namaPaket);
        };
        (p.tukangItems || []).forEach(mark);
        (p.barjasItems || []).forEach(mark);
        (p.modalItems || []).forEach(mark);
        (p.konsumsiItems || []).forEach(mark);
    });
    return usage;
}

function renderMaintSummaryHeaderAndKpi() {
    const list = getMaintPackages();
    const pkg = getActiveMaintPkg();
    const yr = String(appState.school?.tahun || '2026');
    const yrLbl = document.getElementById('maint-active-year-label');
    const empYr = document.getElementById('maint-empty-year');
    if (yrLbl) yrLbl.textContent = yr;
    if (empYr) empYr.textContent = yr;
    const navLbl = document.getElementById('nav-maint-label');
    if (navLbl) navLbl.textContent = list.length ? `Paket #${appState.activeMaintPkgIndex + 1} / ${list.length}` : 'Paket #0 / 0';
    const cntLbl = document.getElementById('maint-pkg-count-lbl');
    if (cntLbl) cntLbl.textContent = `${list.length} Paket`;
    const badgeSb = document.getElementById('sb-badge-pemeliharaan');
    if (badgeSb) badgeSb.textContent = String(list.length);

    const sumEl = document.getElementById('active-maint-summary');
    if (!pkg) {
        if (sumEl) sumEl.innerHTML = 'Belum ada paket pemeliharaan. Klik <strong>+ Paket Baru</strong> untuk menyusun rincian Upah Tukang, Barjas &amp; Modal.';
        return;
    }
    const tot = calcMaintenancePackageTotals(pkg);
    if (sumEl) {
        sumEl.innerHTML = `<span class="font-bold text-[#0d5da6]">[${esc(pkg.kodePaket)}]</span> <strong>${esc(pkg.namaPaket)}</strong> &bull; Opr: <strong>${fmtRp(tot.totalOperasi)}</strong> &bull; Mdl: <strong>${fmtRp(tot.modalTotal)}</strong> &bull; Total: <strong>${fmtRp(tot.grandTotal)}</strong>`;
    }
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('mp-sum-upah', fmtRp(tot.upahBruto));
    set('mp-sum-barjas', fmtRp(tot.barjasTotal));
    set('mp-sum-modal', fmtRp(tot.modalTotal));
    set('mp-sum-grand', fmtRp(tot.grandTotal));
    set('mp-sum-split', `Opr: ${fmtRp(tot.totalOperasi)}`);
    set('mp-sum-selisih', fmtRp(tot.paguRab > 0 ? tot.selisihRab : 0));

    const selCard = document.getElementById('mp-sum-selisih-card');
    const selLbl = document.getElementById('mp-sum-selisih-lbl');
    if (selCard && selLbl) {
        if (tot.paguRab === 0) {
            selLbl.textContent = 'Isi Pagu RAB (opsional)';
            selCard.className = 'rounded-xl border border-slate-200 border-l-[3px] border-l-slate-300 bg-white p-3 col-span-2 lg:col-span-1';
        } else if (tot.selisihRab > 0) {
            selLbl.textContent = 'Sisa di bawah RAB';
            selCard.className = 'rounded-xl border border-slate-200 border-l-[3px] border-l-emerald-500 bg-white p-3 col-span-2 lg:col-span-1';
        } else if (tot.selisihRab < 0) {
            selLbl.textContent = 'Melebihi Pagu RAB!';
            selCard.className = 'rounded-xl border border-rose-200 border-l-[3px] border-l-rose-500 bg-rose-50/40 p-3 col-span-2 lg:col-span-1';
        } else {
            selLbl.textContent = 'Pas 100% sesuai RAB';
            selCard.className = 'rounded-xl border border-slate-200 border-l-[3px] border-l-[#0d5da6] bg-white p-3 col-span-2 lg:col-span-1';
        }
    }
}

function renderMaintPackagesTable() {
    const tbody = document.getElementById('maint-packages-tbody');
    if (!tbody) return;
    const q = (document.getElementById('maint-search-input')?.value || '').trim().toLowerCase();
    const sf = document.getElementById('maint-status-filter')?.value || 'all';
    const cur = getActiveMaintPkg();
    const list = getMaintPackages().filter(p => {
        if (sf !== 'all' && p.status !== sf) return false;
        if (!q) return true;
        return `${p.kodePaket} ${p.namaPaket} ${p.lokasi}`.toLowerCase().includes(q);
    });
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="py-5 text-center text-slate-400 italic">Tidak ada paket pemeliharaan yang cocok.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(p => {
        const tot = calcMaintenancePackageTotals(p);
        const isSel = Boolean(cur && cur.id === p.id);
        const stCls = p.status === 'Selesai SPJ' ? 'bg-emerald-100 text-emerald-800' : (p.status === 'Berjalan' ? 'bg-blue-100 text-[#0d5da6]' : 'bg-amber-100 text-amber-800');
        const selCls = tot.paguRab === 0 ? 'text-slate-400' : (tot.selisihRab < 0 ? 'text-rose-600 font-bold' : 'text-emerald-700 font-semibold');
        return `
        <tr onclick="selectMaintPkgById('${esc(p.id)}')" class="cursor-pointer transition ${isSel ? 'bg-sky-50/90' : 'bg-white hover:bg-slate-50'}">
            <td class="py-2 px-2.5 text-center"><span class="px-2 py-0.5 rounded text-[11px] font-bold ${isSel ? 'bg-[#0d5da6] text-white' : 'bg-slate-200 text-slate-700'}">${isSel ? 'Aktif' : 'Buka'}</span></td>
            <td class="py-2 px-2.5 text-center font-mono font-bold text-[#0d5da6]">${esc(p.kodePaket)}</td>
            <td class="py-2 px-2.5"><div class="font-bold text-slate-900">${esc(p.namaPaket)}</div><div class="text-[10.5px] text-slate-500">${esc(p.lokasi || '-')} &bull; ${esc(p.program || '-')}</div></td>
            <td class="py-2 px-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10.5px] font-bold ${stCls}">${esc(p.status)}</span></td>
            <td class="py-2 px-2.5 text-right">${fmtRp(tot.totalOperasi, false)}</td>
            <td class="py-2 px-2.5 text-right">${fmtRp(tot.modalTotal, false)}</td>
            <td class="py-2 px-2.5 text-right font-bold text-slate-900">${fmtRp(tot.grandTotal, false)}</td>
            <td class="py-2 px-2.5 text-right text-slate-600">${tot.paguRab > 0 ? fmtRp(tot.paguRab, false) : '-'}</td>
            <td class="py-2 px-2.5 text-right ${selCls}">${tot.paguRab > 0 ? fmtRp(tot.selisihRab, false) : '-'}</td>
        </tr>`;
    }).join('');
}

function renderMaintEditorTables() {
    const pkg = getActiveMaintPkg();
    document.getElementById('maint-editor-empty')?.classList.toggle('hidden', Boolean(pkg));
    document.getElementById('maint-editor-wrap')?.classList.toggle('hidden', !pkg);
    if (!pkg) return;

    const setVal = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v ?? ''; };
    setVal('mp-kode', pkg.kodePaket);
    setVal('mp-nama', pkg.namaPaket);
    setVal('mp-no-bnu', pkg.noBukti || (getMaintPkgNoBnu(pkg) === '-' ? '' : getMaintPkgNoBnu(pkg)));
    setVal('mp-status', pkg.status || 'Rencana RAB');
    setVal('mp-pagu', pkg.paguRab || 0);
    setVal('mp-program', pkg.program || '05.08.01.');
    setVal('mp-lokasi', pkg.lokasi || '');
    setVal('mp-tgl-mulai', pkg.tglMulai || '');
    setVal('mp-tgl-selesai', pkg.tglSelesai || '');
    setVal('mp-keterangan', pkg.keterangan || '');
    setVal('mp-hadir-mode', pkg.hadirMode === 'full31' ? 'full31' : 'checked');

    // A. Upah Tukang (Tanpa kolom No. BNU — BNU ada di header paket)
    const tBody = document.getElementById('mp-tukang-tbody');
    if (tBody) {
        const rows = pkg.tukangItems || [];
        tBody.innerHTML = rows.length ? rows.map((it, i) => {
            const dates = getMaintTukangEffectiveDates(it, pkg);
            const effVol = Array.isArray(it.hadirDates) ? dates.length : (Number(it.vol) || 0);
            const bruto = Math.round(effVol * (Number(it.tarif) || 0));
            return `<tr>
                <td class="text-center font-semibold text-slate-500">${i + 1}</td>
                <td><input class="excel-cell-input font-semibold" value="${esc(it.nama)}" oninput="updateMaintSubItem('tukangItems',${i},'nama',this.value)"></td>
                <td><input class="excel-cell-input" value="${esc(it.keahlian || '')}" oninput="updateMaintSubItem('tukangItems',${i},'keahlian',this.value)"></td>
                <td><input type="number" min="0" max="31" step="1" class="excel-cell-input text-center font-bold text-[#0d5da6]" value="${effVol}" oninput="updateMaintSubItem('tukangItems',${i},'vol',Number(this.value)||0)" title="Otomatis mengikuti jumlah tanggal yang diceklis di bawah"></td>
                <td><input class="excel-cell-input text-center" value="${esc((it.satuan && it.satuan !== 'HOK') ? it.satuan : 'Orang/hari')}" oninput="updateMaintSubItem('tukangItems',${i},'satuan',this.value)"></td>
                <td><input type="number" min="0" class="excel-cell-input text-right" value="${Number(it.tarif) || 0}" oninput="updateMaintSubItem('tukangItems',${i},'tarif',Number(this.value)||0)"></td>
                <td><input type="number" min="0" max="50" step="0.5" class="excel-cell-input text-center" value="${Number(it.pphPersen) || 0}" oninput="updateMaintSubItem('tukangItems',${i},'pphPersen',Number(this.value)||0)"></td>
                <td class="px-2 text-right font-bold text-slate-900 whitespace-nowrap">${fmtRp(bruto, false)}</td>
                <td class="text-center"><button type="button" onclick="removeMaintSubItem('tukangItems',${i})" aria-label="Hapus baris" class="text-rose-500 hover:text-rose-700 cursor-pointer px-1"><i class="fa-solid fa-xmark"></i></button></td>
            </tr>`;
        }).join('') : '<tr><td colspan="9" class="py-4 text-center text-slate-400 italic">Belum ada rincian upah tukang. Klik "Tarik dari Upah Tukang" atau "+ Tambah Tukang".</td></tr>';
    }
    renderMaintHadirChecklistGrid(pkg);

    // B & C. Barjas & Modal
    const renderMatRows = (tbodyId, key, emptyMsg) => {
        const el = document.getElementById(tbodyId);
        if (!el) return;
        const rows = pkg[key] || [];
        el.innerHTML = rows.length ? rows.map((it, i) => {
            const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
            return `<tr>
                <td class="text-center font-semibold text-slate-500">${i + 1}</td>
                <td><input class="excel-cell-input font-semibold" value="${esc(it.nama)}" oninput="updateMaintSubItem('${key}',${i},'nama',this.value)"></td>
                <td><input class="excel-cell-input font-mono text-[11px]" value="${esc(it.rekening || '')}" oninput="updateMaintSubItem('${key}',${i},'rekening',this.value)"></td>
                <td><input class="excel-cell-input text-center font-mono" value="${esc(it.noBukti || '')}" oninput="updateMaintSubItem('${key}',${i},'noBukti',this.value)"></td>
                <td><input type="number" min="0" step="0.01" class="excel-cell-input text-center" value="${Number(it.vol) || 0}" oninput="updateMaintSubItem('${key}',${i},'vol',Number(this.value)||0)"></td>
                <td><input class="excel-cell-input text-center" value="${esc(it.satuan || 'paket')}" oninput="updateMaintSubItem('${key}',${i},'satuan',this.value)"></td>
                <td><input type="number" min="0" class="excel-cell-input text-right" value="${Number(it.harga) || 0}" oninput="updateMaintSubItem('${key}',${i},'harga',Number(this.value)||0)"></td>
                <td class="px-2 text-right font-bold text-slate-900 whitespace-nowrap">${fmtRp(jml, false)}</td>
                <td><input class="excel-cell-input" value="${esc(it.penyedia || it.spesifikasi || '')}" placeholder="Toko / Merek" oninput="updateMaintSubItem('${key}',${i},'penyedia',this.value)"></td>
                <td class="text-center"><button type="button" onclick="removeMaintSubItem('${key}',${i})" aria-label="Hapus baris" class="text-rose-500 hover:text-rose-700 cursor-pointer px-1"><i class="fa-solid fa-xmark"></i></button></td>
            </tr>`;
        }).join('') : `<tr><td colspan="10" class="py-4 text-center text-slate-400 italic">${emptyMsg}</td></tr>`;
    };
    renderMatRows('mp-barjas-tbody', 'barjasItems', 'Belum ada bahan / barjas. Klik "Import / Paste Excel Barjas", "Tarik dari SPJ Barjas", atau "+ Tambah Bahan".');
    renderMatRows('mp-modal-tbody', 'modalItems', 'Belum ada belanja modal dalam paket ini (opsional). Klik "Import / Paste Excel Modal" atau "Tarik dari SPJ Modal".');

    // D. Konsumsi
    const kBody = document.getElementById('mp-konsumsi-tbody');
    if (kBody) {
        const rows = pkg.konsumsiItems || [];
        kBody.innerHTML = rows.length ? rows.map((it, i) => `<tr>
            <td><input class="excel-cell-input font-semibold" value="${esc(it.uraian)}" oninput="updateMaintSubItem('konsumsiItems',${i},'uraian',this.value)"></td>
            <td><input class="excel-cell-input text-center font-mono" value="${esc(it.noBukti || '')}" oninput="updateMaintSubItem('konsumsiItems',${i},'noBukti',this.value)"></td>
            <td><input type="number" min="0" class="excel-cell-input text-right font-bold" value="${Number(it.nominal) || 0}" oninput="updateMaintSubItem('konsumsiItems',${i},'nominal',Number(this.value)||0)"></td>
            <td class="text-center"><button type="button" onclick="removeMaintSubItem('konsumsiItems',${i})" aria-label="Hapus baris" class="text-rose-500 hover:text-rose-700 cursor-pointer"><i class="fa-solid fa-xmark"></i></button></td>
        </tr>`).join('') : '<tr><td colspan="4" class="py-3 text-center text-slate-400 italic">Tidak ada konsumsi tukang tercatat.</td></tr>';
    }

    // E. Lampiran Foto (Hanya Foto Saja — Otomatis Tengah & Adaptif 1/2/3/4+)
    const pWrap = document.getElementById('mp-photos-list');
    if (pWrap) {
        const photos = pkg.photos || [];
        const cnt = photos.length;
        if (!cnt) {
            pWrap.innerHTML = '<div class="col-span-full py-6 text-center text-slate-400 italic border border-dashed border-slate-300 rounded-xl">Belum ada foto dokumentasi yang diunggah.</div>';
        } else {
            pWrap.innerHTML = photos.map((ph, i) => {
                const isSingle = cnt === 1;
                const isOddLast = cnt > 1 && (cnt % 2 === 1) && (i === cnt - 1);
                const spanCls = isSingle
                    ? 'sm:col-span-2 w-full sm:w-4/5 mx-auto'
                    : (isOddLast ? 'sm:col-span-2 w-full sm:w-1/2 mx-auto' : '');
                const hCls = isSingle ? 'h-48' : 'h-36';
                return `
                <div class="${spanCls} rounded-xl border border-slate-200 overflow-hidden bg-white relative group">
                    <div class="${hCls} bg-slate-100 flex items-center justify-center overflow-hidden">
                        <img src="${esc(ph.dataUrl)}" alt="Foto dokumentasi ${i + 1}" class="w-full h-full object-cover">
                    </div>
                    <button type="button" onclick="removeMaintPhoto(${i})" aria-label="Hapus foto" title="Hapus foto" class="absolute top-2 right-2 w-7 h-7 rounded-lg bg-slate-900/70 hover:bg-rose-600 text-white text-xs flex items-center justify-center cursor-pointer transition"><i class="fa-solid fa-trash"></i></button>
                </div>`;
            }).join('');
        }
    }
}

function renderMaintHadirChecklistGrid(pkg) {
    const wrap = document.getElementById('mp-hadir-grid-wrap');
    const info = document.getElementById('mp-hadir-active-info');
    if (!wrap || !pkg) return;
    const rows = pkg.tukangItems || [];
    const activeDates = getMaintActiveCheckDates(pkg);
    if (info) {
        if (pkg.hadirMode === 'full31') {
            info.innerHTML = 'Mode Cetak: <strong>Penuh 1–31 Hari</strong> (seluruh kolom 1 s.d. 31 tampil).';
        } else if (activeDates.length) {
            info.innerHTML = `Kolom tanggal di cetak (${activeDates.length} kolom aktif): <strong class="text-[#0d5da6]">Tgl ${activeDates.join(', ')}</strong>`;
        } else {
            info.textContent = 'Belum ada tanggal diceklis. Klik angka tanggal (1–31) atau gunakan tombol Terapkan di kanan.';
        }
    }
    if (!rows.length) {
        wrap.innerHTML = '<div class="py-4 px-3 text-center text-xs text-slate-400 italic">Tambahkan tukang/pekerja terlebih dahulu untuk mengisi ceklis kehadiran 1–31 hari.</div>';
        return;
    }
    const dayHeaders = Array.from({ length: 31 }, (_, idx) => {
        const d = idx + 1;
        const isAct = activeDates.includes(d) && pkg.hadirMode !== 'full31';
        return `<th class="py-1 px-0.5 text-center text-[10px] font-bold w-6 ${isAct ? 'bg-blue-100 text-[#0d5da6]' : 'bg-slate-100 text-slate-500'}">${d}</th>`;
    }).join('');
    const bodyRows = rows.map((it, rIdx) => {
        const set = new Set(getMaintTukangEffectiveDates(it, pkg));
        const cells = Array.from({ length: 31 }, (_, idx) => {
            const d = idx + 1;
            const checked = set.has(d);
            return `<td class="p-0.5 text-center">
                <button type="button" onclick="toggleMaintTukangDate(${rIdx}, ${d})" title="Tanggal ${d} — ${esc(it.nama)}" class="w-5 h-5 rounded text-[10px] font-extrabold cursor-pointer transition inline-flex items-center justify-center ${checked ? 'bg-[#0d5da6] text-white shadow-2xs' : 'bg-slate-50 hover:bg-blue-50 text-slate-300 border border-slate-200'}">${checked ? '✓' : ''}</button>
            </td>`;
        }).join('');
        return `<tr class="border-t border-slate-100 hover:bg-slate-50/60">
            <td class="py-1 px-2 text-[11px] font-semibold text-slate-800 whitespace-nowrap sticky left-0 bg-white border-r border-slate-200 min-w-[145px] max-w-[190px] truncate" title="${esc(it.nama)}">${rIdx + 1}. ${esc(it.nama)}</td>
            ${cells}
            <td class="py-1 px-2 text-center text-[11px] font-extrabold text-[#0d5da6] whitespace-nowrap border-l border-slate-200 bg-blue-50/40">${set.size} Hr</td>
        </tr>`;
    }).join('');
    wrap.innerHTML = `<table class="w-full border-collapse tabular-nums">
        <thead>
            <tr class="border-b border-slate-200">
                <th class="py-1 px-2 text-left text-[10.5px] font-bold text-slate-600 sticky left-0 bg-slate-100 border-r border-slate-200">Nama Tukang</th>
                ${dayHeaders}
                <th class="py-1 px-2 text-center text-[10.5px] font-bold text-slate-700 bg-slate-100 border-l border-slate-200">Total</th>
            </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
    </table>`;
}

function toggleMaintTukangDate(rowIdx, dayNum) {
    const pkg = getActiveMaintPkg();
    const it = pkg?.tukangItems?.[rowIdx];
    if (!it) return;
    const cur = new Set(getMaintTukangEffectiveDates(it, pkg));
    if (cur.has(dayNum)) cur.delete(dayNum);
    else cur.add(dayNum);
    it.hadirDates = Array.from(cur).sort((a, b) => a - b);
    it.vol = it.hadirDates.length;
    saveState();
    renderMaintenanceModule();
}

function setMaintHadirDisplayMode(mode) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    pkg.hadirMode = mode === 'full31' ? 'full31' : 'checked';
    saveState();
    renderMaintenanceModule();
}

function applyMaintDateRangeToAll() {
    const pkg = getActiveMaintPkg();
    if (!pkg || !(pkg.tukangItems || []).length) { toast('Tambahkan tukang terlebih dahulu.', 'error'); return; }
    let s = Math.max(1, Math.min(31, parseInt(document.getElementById('mp-hadir-range-start')?.value, 10) || 1));
    let e = Math.max(1, Math.min(31, parseInt(document.getElementById('mp-hadir-range-end')?.value, 10) || s));
    if (e < s) { const tmp = s; s = e; e = tmp; }
    const range = [];
    for (let d = s; d <= e; d++) range.push(d);
    pkg.tukangItems.forEach(it => {
        it.hadirDates = [...range];
        it.vol = range.length;
    });
    saveState();
    renderMaintenanceModule();
    toast(`Daftar hadir seluruh tukang diatur Tgl ${s} s.d. ${e} (${range.length} hari).`, 'success');
}

function syncMaintDatesFromSchedule() {
    const pkg = getActiveMaintPkg();
    if (!pkg || !(pkg.tukangItems || []).length) return;
    pkg.tukangItems.forEach(it => {
        const d = _buildDefaultHadirDatesForItem(it, pkg);
        it.hadirDates = d;
        it.vol = d.length;
    });
    saveState();
    renderMaintenanceModule();
    toast('Ceklis tanggal disesuaikan otomatis dari Tanggal Mulai paket.', 'success');
}

function clearAllMaintDates() {
    const pkg = getActiveMaintPkg();
    if (!pkg || !(pkg.tukangItems || []).length) return;
    pkg.tukangItems.forEach(it => { it.hadirDates = []; it.vol = 0; });
    saveState();
    renderMaintenanceModule();
    toast('Seluruh ceklis daftar hadir tukang dikosongkan.', 'info');
}

function addMaintTukangRow() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    if (!Array.isArray(pkg.tukangItems)) pkg.tukangItems = [];
    const activeDates = getMaintActiveCheckDates(pkg);
    const seedDates = activeDates.length && pkg.hadirMode !== 'full31'
        ? [...activeDates]
        : _buildDefaultHadirDatesForItem({ vol: 1 }, pkg);
    pkg.tukangItems.push({ id: 'mt-' + Date.now(), sourceRef: null, nama: 'Nama Tukang', keahlian: 'Tukang / Pekerja', noBukti: '', vol: seedDates.length || 1, satuan: 'Orang/hari', tarif: 150000, pphPersen: 0, hadirDates: seedDates });
    saveState(); renderMaintenanceModule();
}

function addMaintItemRow(target) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const key = target === 'modal' ? 'modalItems' : 'barjasItems';
    if (!Array.isArray(pkg[key])) pkg[key] = [];
    pkg[key].push({
        id: `${target}-${Date.now()}`, sourceRef: null,
        tanggal: pkg.tglMulai || '', noBukti: '',
        rekening: target === 'modal' ? '5.2.02.01.03.0005' : '5.1.02.01.01.0001',
        nama: target === 'modal' ? 'Peralatan / Aset Modal' : 'Bahan Bangunan',
        spesifikasi: '', vol: 1, satuan: target === 'modal' ? 'Unit' : 'paket', harga: 0, penyedia: ''
    });
    saveState(); renderMaintenanceModule();
}

function addMaintKonsumsiRow() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    if (!Array.isArray(pkg.konsumsiItems)) pkg.konsumsiItems = [];
    pkg.konsumsiItems.push({ id: 'mk-' + Date.now(), sourceRef: null, uraian: 'Konsumsi Pekerja Pemeliharaan', noBukti: '', nominal: 0 });
    saveState(); renderMaintenanceModule();
}

function updateMaintSubItem(arrayKey, idx, prop, val) {
    const pkg = getActiveMaintPkg();
    if (!pkg || !pkg[arrayKey]?.[idx]) return;
    const it = pkg[arrayKey][idx];
    it[prop] = val;
    if (arrayKey === 'tukangItems' && prop === 'vol') {
        const targetDays = Math.max(0, Math.min(31, Math.round(Number(val) || 0)));
        const curDates = getMaintTukangEffectiveDates(it, pkg);
        if (targetDays === 0) {
            it.hadirDates = [];
        } else if (curDates.length >= targetDays) {
            it.hadirDates = curDates.slice(0, targetDays);
        } else {
            const startDay = curDates.length ? curDates[0] : (parseIsoDateLocal(pkg.tglMulai)?.getDate() || 1);
            const set = new Set(curDates);
            for (let d = startDay; d <= 31 && set.size < targetDays; d++) set.add(d);
            for (let d = 1; d < startDay && set.size < targetDays; d++) set.add(d);
            it.hadirDates = Array.from(set).sort((a, b) => a - b);
        }
        renderMaintHadirChecklistGrid(pkg);
    }
    if (arrayKey === 'tukangItems' && prop === 'nama') {
        renderMaintHadirChecklistGrid(pkg);
    }
    saveState();
    renderMaintSummaryHeaderAndKpi();
    renderMaintPackagesTable();
    // Update subtotal cell cleanly without losing input focus
    const rowEl = document.querySelector(`#${arrayKey === 'tukangItems' ? 'mp-tukang-tbody' : (arrayKey === 'barjasItems' ? 'mp-barjas-tbody' : (arrayKey === 'modalItems' ? 'mp-modal-tbody' : 'mp-konsumsi-tbody'))} tr:nth-child(${idx + 1})`);
    if (rowEl && arrayKey !== 'konsumsiItems') {
        const amt = arrayKey === 'tukangItems'
            ? Math.round((Number(it.vol) || 0) * (Number(it.tarif) || 0))
            : Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
        const colIdx = arrayKey === 'tukangItems' ? 8 : 8;
        const cell = rowEl.querySelector(`td:nth-child(${colIdx})`);
        if (cell) cell.textContent = fmtRp(amt, false);
    }
}

function removeMaintSubItem(arrayKey, idx) {
    const pkg = getActiveMaintPkg();
    if (!pkg || !Array.isArray(pkg[arrayKey])) return;
    pkg[arrayKey].splice(idx, 1);
    saveState(); renderMaintenanceModule();
}

function handleMaintPhotoUpload(input) {
    const pkg = getActiveMaintPkg();
    const files = Array.from(input?.files || []);
    if (!pkg || !files.length) return;
    if (!Array.isArray(pkg.photos)) pkg.photos = [];
    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const raw = String(ev.target?.result || '');
            const done = (finalUrl) => {
                pkg.photos.push({ id: 'mph-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5), tahap: '', caption: '', dataUrl: finalUrl });
                saveState(); renderMaintenanceModule();
            };
            if (typeof compressTxPhotoDataUrl === 'function') compressTxPhotoDataUrl(raw, done);
            else done(raw);
        };
        reader.readAsDataURL(file);
    });
    input.value = '';
}

function updateMaintPhotoField(idx, prop, val) {
    const pkg = getActiveMaintPkg();
    if (!pkg?.photos?.[idx]) return;
    pkg.photos[idx][prop] = val;
    saveState();
}

function removeMaintPhoto(idx) {
    const pkg = getActiveMaintPkg();
    if (!pkg?.photos) return;
    pkg.photos.splice(idx, 1);
    saveState(); renderMaintenanceModule();
}

// -------------------- PENARIKAN DATA 1-KLIK (ANTI-DOBEL BNU) --------------------
function openMaintSourcePicker(mode) {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Buat Paket Pemeliharaan terlebih dahulu.', 'error'); return; }
    _maintPickerMode = mode;
    const titles = {
        tukang: 'Tarik Periode Upah Tukang ke Paket',
        barjas: 'Tarik Transaksi SPJ Barjas / Bahan (5.1.*) ke Paket',
        modal: 'Tarik Transaksi SPJ Belanja Modal (5.2.*) ke Paket',
        konsumsi: 'Tarik Konsumsi Rapat / Tukang ke Paket'
    };
    const titleEl = document.getElementById('maint-picker-title');
    if (titleEl) titleEl.textContent = titles[mode] || 'Tarik Data';
    const srch = document.getElementById('maint-picker-search');
    if (srch) srch.value = '';
    const usage = _buildSourceUsageMap(pkg.id);

    _maintPickerCandidates = [];
    if (mode === 'tukang') {
        (appState.tukangPeriods || []).forEach(p => {
            const recs = Array.isArray(p.recipients) ? p.recipients.filter(r => r.aktif !== false) : [];
            const tot = recs.reduce((s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)), 0);
            _maintPickerCandidates.push({
                id: p.id, type: 'tukangPeriod', noBukti: p.nomorBnu || '-', tanggal: p.tanggal || '',
                rekening: p.kodeRekening || '5.1.02.02.01.0016',
                uraian: p.uraian || `Upah Tukang ${p.bulanTahun || ''}`,
                nominal: tot, usedBy: usage.get(`tukangPeriod:${p.id}`) || '', raw: p
            });
        });
    } else if (mode === 'barjas' || mode === 'modal') {
        (appState.transactions || []).forEach(tx => {
            const rek = String(tx.rekening || '').trim();
            const isModal = rek.startsWith('5.2.') || String(tx.jenis || '').toLowerCase().includes('modal');
            if (mode === 'modal' && !isModal) return;
            if (mode === 'barjas' && isModal) return;
            const tot = (tx.items || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
            _maintPickerCandidates.push({
                id: tx.id, type: 'tx', noBukti: tx.noBukti || '-', tanggal: tx.tanggal || '',
                rekening: rek || '-', uraian: tx.uraian || '-',
                nominal: tot, usedBy: usage.get(`tx:${tx.id}`) || '', raw: tx
            });
        });
    } else if (mode === 'konsumsi') {
        (appState.meetings || []).forEach(m => {
            _maintPickerCandidates.push({
                id: m.id, type: 'meeting', noBukti: m.nomorBnu || '-', tanggal: m.tanggal || '',
                rekening: m.kodeKegiatan || '5.1.02.01.01.0055', uraian: m.agenda || '-',
                nominal: Math.round(Number(m.nominal) || 0), usedBy: usage.get(`meeting:${m.id}`) || '', raw: m
            });
        });
    }
    renderMaintSourcePickerRows();
    document.getElementById('modal-maint-source-picker')?.classList.remove('hidden');
}

function renderMaintSourcePickerRows() {
    const tbody = document.getElementById('maint-picker-tbody');
    if (!tbody) return;
    const q = (document.getElementById('maint-picker-search')?.value || '').trim().toLowerCase();
    const list = _maintPickerCandidates.filter(c => !q || `${c.noBukti} ${c.rekening} ${c.uraian}`.toLowerCase().includes(q));
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-slate-400 italic">Tidak ada data tersedia pada tahun anggaran ini.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map(c => `
        <tr class="${c.usedBy ? 'bg-amber-50/50' : 'hover:bg-slate-50'}">
            <td class="py-2 px-2 text-center"><input type="checkbox" class="maint-pick-cb w-4 h-4 accent-[#0d5da6] cursor-pointer" value="${esc(c.id)}" onchange="updateMaintPickerCount()"></td>
            <td class="py-2 px-2 text-center font-mono font-bold text-[#0d5da6]">${esc(c.noBukti)}</td>
            <td class="py-2 px-2 text-center whitespace-nowrap">${esc(c.tanggal || '-')}</td>
            <td class="py-2 px-2 font-mono text-[11px]">${esc(c.rekening)}</td>
            <td class="py-2 px-2">
                <div class="font-semibold text-slate-800">${esc(c.uraian)}</div>
                ${c.usedBy ? `<span class="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold"><i class="fa-solid fa-triangle-exclamation"></i>Sudah dipakai di ${esc(c.usedBy)}</span>` : ''}
            </td>
            <td class="py-2 px-2 text-right font-bold whitespace-nowrap">${fmtRp(c.nominal)}</td>
        </tr>`).join('');
    updateMaintPickerCount();
}

function updateMaintPickerCount() {
    const cnt = document.querySelectorAll('.maint-pick-cb:checked').length;
    const el = document.getElementById('maint-picker-selected-info');
    if (el) el.textContent = `Dipilih: ${cnt} baris`;
}

function confirmMaintSourcePicker() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const ids = Array.from(document.querySelectorAll('.maint-pick-cb:checked')).map(cb => cb.value);
    if (!ids.length) { toast('Pilih minimal 1 baris data.', 'error'); return; }
    let added = 0;
    ids.forEach(id => {
        const cand = _maintPickerCandidates.find(c => c.id === id);
        if (!cand) return;
        if (_maintPickerMode === 'tukang') {
            const p = cand.raw;
            const recs = Array.isArray(p.recipients) ? p.recipients.filter(r => r.aktif !== false) : [];
            if (recs.length) {
                recs.forEach(r => {
                    pkg.tukangItems.push({
                        id: 'mt-' + Date.now() + '-' + added,
                        sourceRef: { type: 'tukangPeriod', id: p.id, noBukti: p.nomorBnu || '' },
                        nama: r.nama || 'Tukang', keahlian: r.jabatan || 'Tukang / Pekerja', noBukti: p.nomorBnu || '',
                        vol: Number(r.volume) || 1, satuan: (r.satuan && r.satuan !== 'HOK') ? r.satuan : 'Orang/hari', tarif: Number(r.tarif) || 0, pphPersen: Number(r.pphPersen) || 0
                    });
                    added++;
                });
            }
        } else if (_maintPickerMode === 'barjas' || _maintPickerMode === 'modal') {
            const tx = cand.raw;
            const key = _maintPickerMode === 'modal' ? 'modalItems' : 'barjasItems';
            const vendor = typeof getVendor === 'function' ? getVendor(tx.vendorId) : { nama: '' };
            const items = Array.isArray(tx.items) && tx.items.length ? tx.items : [{ nama: tx.uraian, vol: 1, satuan: 'paket', harga: cand.nominal }];
            items.forEach(it => {
                pkg[key].push({
                    id: `${_maintPickerMode}-${Date.now()}-${added}`,
                    sourceRef: { type: 'tx', id: tx.id, noBukti: tx.noBukti || '' },
                    tanggal: tx.tanggal || '', noBukti: tx.noBukti || '', rekening: tx.rekening || '',
                    nama: it.nama || tx.uraian, spesifikasi: '', vol: Number(it.vol) || 1, satuan: it.satuan || 'paket',
                    harga: Number(it.harga) || 0, penyedia: vendor?.nama && vendor.nama !== '-' ? vendor.nama : ''
                });
                added++;
            });
        } else if (_maintPickerMode === 'konsumsi') {
            const m = cand.raw;
            pkg.konsumsiItems.push({
                id: 'mk-' + Date.now() + '-' + added,
                sourceRef: { type: 'meeting', id: m.id, noBukti: m.nomorBnu || '' },
                uraian: m.agenda || 'Konsumsi Pemeliharaan', noBukti: m.nomorBnu || '', nominal: Math.round(Number(m.nominal) || 0)
            });
            added++;
        }
    });
    saveState();
    closeModal('modal-maint-source-picker');
    renderMaintenanceModule();
    toast(`${added} rincian berhasil ditarik ke paket ${pkg.kodePaket}.`, 'success');
}

// -------------------- IMPORT / PASTE EXCEL TABEL BARJAS & TABEL MODAL --------------------
function _parseMaintNumber(val) {
    if (typeof parseIdNumber === 'function') return parseIdNumber(val);
    if (typeof val === 'number') return Math.round(val);
    let s = String(val || '').replace(/Rp\.?\s*/gi, '').replace(/\s+/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/[^\d.-]/g, '');
    return Math.round(parseFloat(s) || 0);
}

function parseMaintMatrixToItems(aoa, target = 'barjas') {
    if (!Array.isArray(aoa) || !aoa.length) return [];
    let hdrIdx = -1;
    let col = { idBarang: -1, nama: -1, vol: -1, sat: -1, harga: -1, jumlah: -1, rek: -1, bnu: -1, toko: -1 };
    const scan = Math.min(aoa.length, 15);
    for (let i = 0; i < scan; i++) {
        const r = (aoa[i] || []).map(c => String(c ?? '').toLowerCase().trim());
        const find = (re) => r.findIndex(h => re.test(h));
        const idIdx = find(/^id\s*barang|kode\s*barang/);
        const nIdx = find(/nama|uraian|barang|bahan|item|komponen|jenis/);
        const hIdx = find(/harga|satuan.*rp|tarif/);
        const vIdx = find(/^(vol|volume|qty|jml|jumlah\s*barang|banyaknya)/);
        if (nIdx >= 0 && (hIdx >= 0 || vIdx >= 0 || idIdx >= 0 || find(/total|jumlah|nilai/) >= 0)) {
            hdrIdx = i;
            // Jika "Nama Barang" tertangkap oleh "ID Barang", cari kolom nama berikutnya
            const realNamaIdx = (nIdx === idIdx) ? r.findIndex((h, idx) => idx !== idIdx && /nama|uraian|jenis|komponen/.test(h)) : nIdx;
            col = {
                idBarang: idIdx,
                nama: realNamaIdx >= 0 ? realNamaIdx : nIdx,
                vol: vIdx,
                sat: find(/^sat|satuan/),
                harga: hIdx >= 0 ? hIdx : -1,
                jumlah: find(/^(total|jumlah|nilai|sub\s*total)/),
                rek: find(/rekening|kode\s*rek/),
                bnu: find(/bnu|bpu|bukti|nota|kwitansi/),
                toko: find(/toko|penyedia|vendor|merek|merk|spesifikasi|ket/)
            };
            break;
        }
    }
    const startRow = hdrIdx >= 0 ? hdrIdx + 1 : 0;
    const out = [];
    for (let i = startRow; i < aoa.length; i++) {
        const r = aoa[i] || [];
        const clean = r.map(c => String(c ?? '').trim());
        if (clean.every(x => !x)) continue;
        let nama = col.nama >= 0 ? clean[col.nama] : clean[0];
        if (!nama || /^(jumlah|total|grand\s*total|sub\s*total)$/i.test(nama)) continue;
        const idBarang = col.idBarang >= 0 ? (clean[col.idBarang] || '') : '';
        const decodedRek = (() => {
            const m = idBarang.match(/-(\d{12})$/);
            if (!m) return '';
            const d = m[1];
            return `${d[0]}.${d[1]}.${d.slice(2, 4)}.${d.slice(4, 6)}.${d.slice(6, 8)}.${d.slice(8, 12)}`;
        })();
        const volRaw = col.vol >= 0 ? r[col.vol] : (hdrIdx < 0 && r.length >= 2 ? r[1] : 1);
        const satRaw = col.sat >= 0 ? clean[col.sat] : (hdrIdx < 0 && r.length >= 3 ? clean[2] : (target === 'modal' ? 'Unit' : 'paket'));
        const hargaRaw = col.harga >= 0 ? r[col.harga] : (hdrIdx < 0 && r.length >= 4 ? r[3] : 0);
        const jmlRaw = col.jumlah >= 0 ? r[col.jumlah] : 0;
        const vol = Math.max(0, parseFloat(String(volRaw ?? '').replace(',', '.')) || 1);
        let harga = _parseMaintNumber(hargaRaw);
        const jml = _parseMaintNumber(jmlRaw);
        if (harga === 0 && jml > 0 && vol > 0) harga = Math.round(jml / vol);
        const rekFinal = (col.rek >= 0 && clean[col.rek]) ? clean[col.rek] : (decodedRek || (target === 'modal' ? '5.2.02.01.03.0005' : '5.1.02.01.01.0001'));
        out.push({
            id: `${target}-imp-${Date.now()}-${i}`, sourceRef: null, idBarang,
            tanggal: '', noBukti: col.bnu >= 0 ? (clean[col.bnu] || '') : '',
            rekening: rekFinal,
            nama, spesifikasi: '', vol, satuan: satRaw || (target === 'modal' ? 'Unit' : 'paket'),
            harga, penyedia: col.toko >= 0 ? (clean[col.toko] || '') : ''
        });
    }
    return out;
}

function openMaintExcelImport(target) {
    if (!getActiveMaintPkg()) { toast('Buat Paket Pemeliharaan terlebih dahulu.', 'error'); return; }
    _maintExcelTarget = target === 'modal' ? 'modal' : 'barjas';
    _maintExcelPreviewRows = [];
    const tEl = document.getElementById('maint-excel-title');
    if (tEl) tEl.textContent = _maintExcelTarget === 'modal' ? 'Import / Paste Excel — Tabel Modal (5.2.*)' : 'Import / Paste Excel — Tabel Barjas / Bahan (5.1.*)';
    const ta = document.getElementById('inp-maint-excel-paste'); if (ta) ta.value = '';
    const fi = document.getElementById('inp-maint-excel-file'); if (fi) fi.value = '';
    const rp = document.getElementById('chk-maint-excel-replace'); if (rp) rp.checked = false;
    renderMaintExcelPreview();
    document.getElementById('modal-maint-excel-import')?.classList.remove('hidden');
}

function handleMaintExcelFileSelect(input) {
    const file = input?.files?.[0];
    if (!file) return;
    if (typeof XLSX === 'undefined') { toast('Library SheetJS (XLSX) belum termuat.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            _maintExcelPreviewRows = parseMaintMatrixToItems(aoa, _maintExcelTarget);
            renderMaintExcelPreview();
        } catch (err) {
            toast('Gagal membaca file Excel: ' + (err?.message || err), 'error');
        }
    };
    reader.readAsArrayBuffer(file);
}

function parseMaintPastePreview() {
    const raw = (document.getElementById('inp-maint-excel-paste')?.value || '').trim();
    if (!raw) { _maintExcelPreviewRows = []; renderMaintExcelPreview(); return; }
    const aoa = raw.split(/\r?\n/).map(line => line.includes('\t') ? line.split('\t') : line.split(';'));
    _maintExcelPreviewRows = parseMaintMatrixToItems(aoa, _maintExcelTarget);
    renderMaintExcelPreview();
}

function renderMaintExcelPreview() {
    const info = document.getElementById('maint-excel-preview-info');
    const tbody = document.getElementById('maint-excel-preview-tbody');
    if (info) {
        const tot = _maintExcelPreviewRows.reduce((s, r) => s + Math.round((r.vol || 0) * (r.harga || 0)), 0);
        info.textContent = _maintExcelPreviewRows.length
            ? `Pratinjau: ${_maintExcelPreviewRows.length} baris siap dimasukkan (Total: ${fmtRp(tot)})`
            : 'Pratinjau: belum ada baris terbaca.';
    }
    if (!tbody) return;
    tbody.innerHTML = _maintExcelPreviewRows.length ? _maintExcelPreviewRows.slice(0, 60).map((r, i) => `
        <tr>
            <td class="py-1 px-2 text-center">${i + 1}</td>
            <td class="py-1 px-2 font-semibold">${esc(r.nama)}</td>
            <td class="py-1 px-2 text-center">${r.vol}</td>
            <td class="py-1 px-2 text-center">${esc(r.satuan)}</td>
            <td class="py-1 px-2 text-right">${fmtRp(r.harga, false)}</td>
            <td class="py-1 px-2 text-right font-bold">${fmtRp(Math.round(r.vol * r.harga), false)}</td>
            <td class="py-1 px-2 font-mono text-[10.5px]">${esc(r.rekening)}</td>
            <td class="py-1 px-2 text-center font-mono">${esc(r.noBukti || '-')}</td>
        </tr>`).join('') : '<tr><td colspan="8" class="py-5 text-center text-slate-400 italic">Pilih file Excel atau tempel baris tabel di atas.</td></tr>';
}

function confirmMaintExcelImport() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    if (!_maintExcelPreviewRows.length) { toast('Belum ada data terbaca untuk dimasukkan.', 'error'); return; }
    const key = _maintExcelTarget === 'modal' ? 'modalItems' : 'barjasItems';
    const replace = Boolean(document.getElementById('chk-maint-excel-replace')?.checked);
    pkg[key] = replace ? [..._maintExcelPreviewRows] : (pkg[key] || []).concat(_maintExcelPreviewRows);
    const n = _maintExcelPreviewRows.length;
    saveState();
    closeModal('modal-maint-excel-import');
    renderMaintenanceModule();
    toast(`${n} baris berhasil diimpor ke Tabel ${_maintExcelTarget === 'modal' ? 'Modal' : 'Barjas'} pada ${pkg.kodePaket}.`, 'success');
}

// -------------------- EKSPOR WORKBOOK EXCELJS BERUMUS =SUM --------------------
async function exportMaintPackageToExcel() {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Pilih atau buat Paket Pemeliharaan terlebih dahulu.', 'error'); return; }
    if (typeof ExcelJS === 'undefined') { toast('Library ExcelJS belum termuat.', 'error'); return; }
    const wb = new ExcelJS.Workbook();
    const sc = appState.school || {};
    const tot = calcMaintenancePackageTotals(pkg);

    // Sheet 1: Rekap Paket
    const wsR = wb.addWorksheet('Rekap Paket');
    wsR.pageSetup = { paperSize: getExcelPaperCode(), orientation: 'portrait' };
    wsR.columns = [{ width: 6 }, { width: 42 }, { width: 20 }, { width: 22 }];
    wsR.mergeCells('A1:D1'); wsR.getCell('A1').value = sc.sekolah || 'SEKOLAH'; wsR.getCell('A1').font = { bold: true, size: 13 }; wsR.getCell('A1').alignment = { horizontal: 'center' };
    wsR.mergeCells('A2:D2'); wsR.getCell('A2').value = `REKAPITULASI PAKET PEMELIHARAAN (${pkg.kodePaket}) — ${pkg.namaPaket}`; wsR.getCell('A2').font = { bold: true, size: 11 }; wsR.getCell('A2').alignment = { horizontal: 'center' };
    wsR.addRow(['No', 'Komponen Biaya', 'Klasifikasi ARKAS', 'Jumlah (Rp)']).font = { bold: true };
    wsR.addRow([1, 'Upah Tukang / Tenaga Kerja (Orang/hari)', 'Belanja Operasi', tot.upahBruto]);
    wsR.addRow([2, 'Bahan Bangunan & Barjas (Tabel Barjas)', 'Belanja Operasi', tot.barjasTotal]);
    wsR.addRow([3, 'Konsumsi Pekerja (Opsional)', 'Belanja Operasi', tot.konsumsiTotal]);
    wsR.addRow(['', 'Sub-Total Belanja Operasi', 'Operasi', { formula: 'SUM(D4:D6)', result: tot.totalOperasi }]).font = { bold: true };
    wsR.addRow([4, 'Peralatan & Aset (Tabel Modal 5.2.*)', 'Belanja Modal', tot.modalTotal]);
    wsR.addRow(['', 'TOTAL NILAI PAKET (OPERASI + MODAL)', 'Gabungan', { formula: 'D7+D8', result: tot.grandTotal }]).font = { bold: true };
    for (let r = 4; r <= 9; r++) wsR.getCell(r, 4).numFmt = '#,##0';
    setRangeBorder(wsR, 3, 9, 1, 4, 'thin');

    // Sheet 2 & 3: Barjas & Modal
    const addItemSheet = (name, rows) => {
        const ws = wb.addWorksheet(name);
        ws.pageSetup = { paperSize: getExcelPaperCode(), orientation: 'landscape' };
        ws.columns = [{ width: 5 }, { width: 34 }, { width: 20 }, { width: 13 }, { width: 8 }, { width: 10 }, { width: 15 }, { width: 16 }, { width: 22 }];
        ws.addRow(['No', 'Nama Barang / Bahan', 'Rekening', 'No. BNU', 'Vol', 'Satuan', 'Harga Satuan', 'Jumlah (Rp)', 'Toko / Ket']).font = { bold: true };
        rows.forEach((it, i) => {
            const rn = i + 2;
            const row = ws.addRow([i + 1, it.nama, it.rekening, it.noBukti || '-', Number(it.vol) || 0, it.satuan, Number(it.harga) || 0, { formula: `E${rn}*G${rn}`, result: Math.round((it.vol || 0) * (it.harga || 0)) }, it.penyedia || '']);
            row.getCell(7).numFmt = '#,##0';
            row.getCell(8).numFmt = '#,##0';
        });
        const endR = rows.length + 1;
        const totRow = ws.addRow(['', 'JUMLAH', '', '', '', '', '', rows.length ? { formula: `SUM(H2:H${endR})` } : 0, '']);
        totRow.font = { bold: true }; totRow.getCell(8).numFmt = '#,##0';
        setRangeBorder(ws, 1, endR + 1, 1, 9, 'thin');
    };
    addItemSheet('Tabel Barjas', pkg.barjasItems || []);
    addItemSheet('Tabel Modal', pkg.modalItems || []);

    // Sheet 4: Upah Tukang (No. BNU di header atas + Kolom Tanggal Ceklis Aktif x Upah/Hari)
    const activeDates = getMaintActiveCheckDates(pkg);
    const noBnuPkg = getMaintPkgNoBnu(pkg);
    const wsT = wb.addWorksheet('Upah Tukang');
    wsT.pageSetup = { paperSize: getExcelPaperCode(), orientation: 'landscape' };
    const dateColCount = activeDates.length;
    const totColsT = 3 + dateColCount + 5;
    wsT.addRow([`DAFTAR PENERIMAAN UPAH TUKANG — ${pkg.kodePaket} (${pkg.namaPaket})`]).font = { bold: true, size: 12 };
    wsT.addRow([`No. BNU: ${noBnuPkg}  |  Jadwal: ${fmtDateId(pkg.tglMulai)} s.d. ${fmtDateId(pkg.tglSelesai)}`]);
    const tHdr = ['No', 'Nama Tukang', 'Keahlian', ...activeDates.map(d => `Tgl ${d}`), 'Jml Hari', 'Upah/Hari', 'Bruto', 'PPh %', 'Diterima'];
    wsT.addRow(tHdr).font = { bold: true };
    const colLetter = (n) => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
    const cJml = 4 + dateColCount;
    const cTarif = cJml + 1;
    const cBruto = cJml + 2;
    const cPph = cJml + 3;
    const cNet = cJml + 4;
    (pkg.tukangItems || []).forEach((it, i) => {
        const rn = i + 4;
        const dSet = new Set(getMaintTukangEffectiveDates(it, pkg));
        const marks = activeDates.map(d => (dSet.has(d) ? '✓' : ''));
        const effVol = dSet.size || Number(it.vol) || 0;
        const bruto = Math.round(effVol * (Number(it.tarif) || 0));
        const pph = Math.round(bruto * ((Number(it.pphPersen) || 0) / 100));
        const jmlCell = dateColCount > 0
            ? { formula: `COUNTIF(D${rn}:${colLetter(3 + dateColCount)}${rn},"✓")`, result: effVol }
            : effVol;
        const row = wsT.addRow([
            i + 1, it.nama, it.keahlian || '', ...marks,
            jmlCell, Number(it.tarif) || 0,
            { formula: `${colLetter(cJml)}${rn}*${colLetter(cTarif)}${rn}`, result: bruto },
            Number(it.pphPersen) || 0,
            { formula: `${colLetter(cBruto)}${rn}-ROUND(${colLetter(cBruto)}${rn}*${colLetter(cPph)}${rn}/100,0)`, result: bruto - pph }
        ]);
        [cTarif, cBruto, cNet].forEach(c => { row.getCell(c).numFmt = '#,##0'; });
        for (let c = 4; c <= cJml; c++) row.getCell(c).alignment = { horizontal: 'center' };
    });
    const endT = Math.max(4, (pkg.tukangItems || []).length + 3);
    setRangeBorder(wsT, 3, endT, 1, totColsT, 'thin');

    // Sheet 5: Daftar Hadir Tukang (Sesuai format lampiran ceklis harian)
    const wsH = wb.addWorksheet('Daftar Hadir Tukang');
    wsH.pageSetup = { paperSize: getExcelPaperCode(), orientation: 'landscape' };
    const hCols = activeDates.length ? activeDates : Array.from({ length: 31 }, (_, i) => i + 1);
    const hEndCol = 4 + hCols.length;
    wsH.mergeCells(1, 1, 1, hEndCol); wsH.getCell(1, 1).value = 'DAFTAR HADIR TUKANG DAN PEKERJA'; wsH.getCell(1, 1).font = { bold: true, size: 13 }; wsH.getCell(1, 1).alignment = { horizontal: 'center' };
    wsH.mergeCells(2, 1, 2, hEndCol); wsH.getCell(2, 1).value = `${pkg.kodePaket} — ${pkg.namaPaket} (No. BNU: ${noBnuPkg})`; wsH.getCell(2, 1).font = { bold: true, size: 10 }; wsH.getCell(2, 1).alignment = { horizontal: 'center' };
    const dtM = parseIsoDateLocal(pkg.tglMulai);
    const blnH = dtM ? `${NAMA_BULAN[dtM.getMonth()]} ${dtM.getFullYear()}` : (pkg.tahun || sc.tahun || '2026');
    wsH.mergeCells(3, 1, 3, hEndCol); wsH.getCell(3, 1).value = `Bulan : ${blnH}`; wsH.getCell(3, 1).alignment = { horizontal: 'center' };
    wsH.addRow([]);
    const rH5 = wsH.addRow(['No.', 'Nama', 'Jabatan', 'Tanggal', ...Array(Math.max(0, hCols.length - 1)).fill(''), 'Jml Hadir']);
    const rH6 = wsH.addRow(['', '', '', ...hCols, '']);
    wsH.mergeCells(5, 1, 6, 1); wsH.mergeCells(5, 2, 6, 2); wsH.mergeCells(5, 3, 6, 3);
    wsH.mergeCells(5, 4, 5, 3 + hCols.length);
    wsH.mergeCells(5, hEndCol, 6, hEndCol);
    [rH5, rH6].forEach(r => { r.font = { bold: true }; r.alignment = { horizontal: 'center', vertical: 'middle' }; });
    (pkg.tukangItems || []).forEach((it, i) => {
        const rn = i + 7;
        const dSet = new Set(getMaintTukangEffectiveDates(it, pkg));
        const row = wsH.addRow([
            i + 1, it.nama, it.keahlian || 'Tukang',
            ...hCols.map(d => (dSet.has(d) ? '✓' : '')),
            { formula: `COUNTIF(D${rn}:${colLetter(3 + hCols.length)}${rn},"✓")`, result: dSet.size }
        ]);
        for (let c = 4; c <= hEndCol; c++) row.getCell(c).alignment = { horizontal: 'center' };
        row.getCell(1).alignment = { horizontal: 'center' };
    });
    setRangeBorder(wsH, 5, Math.max(7, (pkg.tukangItems || []).length + 6), 1, hEndCol, 'thin');
    wsH.columns = [{ width: 5 }, { width: 24 }, { width: 18 }, ...hCols.map(() => ({ width: 5 })), { width: 10 }];

    const buf = await wb.xlsx.writeBuffer();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `Paket_Pemeliharaan_${pkg.kodePaket}_${pkg.tahun || appState.school?.tahun || '2027'}.xlsx`;
    a.click();
    toast(`Excel paket ${pkg.kodePaket} berhasil diunduh!`, 'success');
}

function renderMaintenanceModule() {
    renderMaintSummaryHeaderAndKpi();
    renderMaintPackagesTable();
    renderMaintEditorTables();
    if (appState.activeMaintSheet && appState.activeMaintSheet !== 'master' && typeof renderMaintActivePrintSheets === 'function') {
        renderMaintActivePrintSheets();
    }
}
