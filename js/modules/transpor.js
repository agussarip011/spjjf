// ==================== MODUL TRANSPOR & SPPD PERJALANAN DINAS OTOMATIS ====================
function calcTransporTotals(tr) {
    const pts = Array.isArray(tr?.participants) ? tr.participants : [];
    const total = pts.reduce((s, p) => s + Math.round((Number(p.volume) || 0) * (Number(p.tarif) || 0)), 0);
    return { count: pts.length, total };
}

function composeTransporDocNumber(kind, noUrut, isoDate) {
    const cfg = appState.transporConfig || { kodeSuratPrefix: '400.2.3.2', kodeSekolahSurat: 'sd-133' };
    const yr = (isoDate || appState.school.tahun || '2026').slice(0, 4);
    const rom = toRomanMonth(isoDate || `${yr}-01-01`);
    const urut = String(noUrut || '038').trim() || '038';
    return `${cfg.kodeSuratPrefix || '400.2.3.2'}/${urut}/${cfg.kodeSekolahSurat || 'sd-133'}/${kind}/${rom}/${yr}`;
}

function buildTransporParticipantsFromEmployees(presetMode, unitTarif = 75000, countOverride = null) {
    const sc = appState.school;
    const emps = Array.isArray(appState.employees) ? appState.employees : [];
    const ksEmp = emps.find(e => (e.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH'));
    const bendEmp = emps.find(e => e.id === sc.bendaharaId) || emps.find(e => (e.jabatan || '').toUpperCase().includes('BENDAHARA'));

    const ksObj = {
        nama: sc.kepsekNama || ksEmp?.nama || 'KEPALA SEKOLAH',
        nip: (sc.kepsekNip && sc.kepsekNip !== '-') ? sc.kepsekNip : (ksEmp?.nip || '-'),
        pangkat: ksEmp?.golongan || 'III/b',
        jabatan: 'KEPALA SEKOLAH',
        volume: 1, satuan: 'Perjalanan', tarif: unitTarif
    };
    const bendObj = {
        nama: sc.bendaharaNama || bendEmp?.nama || 'BENDAHARA BOS',
        nip: (sc.bendaharaNip && sc.bendaharaNip !== '-') ? sc.bendaharaNip : (bendEmp?.nip || '-'),
        pangkat: bendEmp?.golongan || 'PPPK PW',
        jabatan: 'Bendahara',
        volume: 1, satuan: 'Perjalanan', tarif: unitTarif
    };

    if (presetMode === 'bendahara_1') return [bendObj];
    if (presetMode === 'bank_2') return [ksObj, bendObj];

    const targetCount = Math.max(1, countOverride || 2);
    const picked = [ksObj];
    for (const e of emps) {
        if (picked.length >= targetCount) break;
        if (picked.some(p => p.nama.toUpperCase() === (e.nama || '').toUpperCase())) continue;
        picked.push({
            nama: e.nama || '-',
            nip: e.nip || '-',
            pangkat: e.golongan || '-',
            jabatan: e.jabatan || 'GURU',
            volume: 1, satuan: 'Perjalanan', tarif: unitTarif
        });
    }
    while (picked.length < targetCount) {
        picked.push({ nama: `PTK PESERTA ${picked.length + 1}`, nip: '-', pangkat: '-', jabatan: 'GURU', volume: 1, satuan: 'Perjalanan', tarif: unitTarif });
    }
    return picked;
}

function autoSendDraftsToTranspor(silent = false, targetMonths = null) {
    const sourceDrafts = Array.isArray(targetMonths)
        ? appState.drafts.filter(d => targetMonths.includes(getDraftMonthKey(d)))
        : getFilteredDrafts();
    const trDrafts = sourceDrafts.filter(d => d.kategori === 'transpor');
    if (trDrafts.length === 0) {
        if (!silent) toast('Tidak ada baris kategori Transpor / SPPD di draf bulan aktif.', 'error');
        return 0;
    }
    if (!Array.isArray(appState.transporItems)) appState.transporItems = [];

    const groups = {};
    const validKeysInScope = new Set();
    const scopeMonths = new Set();
    trDrafts.forEach(d => {
        const mKey = getDraftMonthKey(d);
        const bnu = (d.noBukti || d.id).trim();
        const key = `${mKey}||${bnu.toUpperCase()}`;
        scopeMonths.add(mKey);
        validKeysInScope.add(key);
        if (!groups[key]) groups[key] = { mKey, bnu, rows: [] };
        groups[key].rows.push(d);
    });

    // Hapus item Transpor pada bulan terkait yang BNU-nya tidak ada di kategori transpor BKU atau duplikat BNU
    const seenTrKeys = new Set();
    appState.transporItems = (appState.transporItems || []).filter(t => {
        const mKey = getTransporMonthKey(t);
        const bnu = (t.nomorBnu || '').trim().toUpperCase();
        const key = `${mKey}||${bnu}`;
        if (scopeMonths.has(mKey) && !validKeysInScope.has(key)) return false;
        if (seenTrKeys.has(key)) return false;
        seenTrKeys.add(key);
        return true;
    });

    const sc = appState.school;
    const stdTarif = Number(appState.transporConfig?.tarifDefault) || 75000;
    let addedCount = 0;

    Object.values(groups).forEach(g => {
        const { mKey, bnu, rows } = g;
        if (appState.transporItems.some(t => getTransporMonthKey(t) === mKey && (t.nomorBnu || '').trim().toUpperCase() === bnu.toUpperCase())) return;
        const first = rows[0];
        const uJoin = rows.map(r => r.uraian).join(' ');
        const totalAmount = rows.reduce((s, r) => s + (Number(r.jumlah) || 0), 0);
        const isBank = /\b(bank|bjb|pencairan|pengambilan|penarikan|setor)\b/i.test(uJoin);
        const noUrut = String(38 + appState.transporItems.length).padStart(3, '0');

        let participants = [];
        if (isBank) {
            if (rows.length >= 2) {
                participants = buildTransporParticipantsFromEmployees('multi', Number(rows[0].jumlah) || stdTarif, rows.length);
                if (rows.length === 2) {
                    participants = buildTransporParticipantsFromEmployees('bank_2', Number(rows[0].jumlah) || stdTarif);
                    participants[0].tarif = Number(rows[0].jumlah) || stdTarif;
                    participants[1].tarif = Number(rows[1].jumlah) || stdTarif;
                } else {
                    rows.forEach((rw, idx) => { if (participants[idx]) participants[idx].tarif = Number(rw.jumlah) || stdTarif; });
                }
            } else if (totalAmount <= stdTarif) {
                participants = buildTransporParticipantsFromEmployees('bendahara_1', totalAmount);
            } else if (stdTarif > 0 && totalAmount % stdTarif === 0 && Math.round(totalAmount / stdTarif) === 2) {
                participants = buildTransporParticipantsFromEmployees('bank_2', stdTarif);
            } else {
                const half = Math.floor(totalAmount / 2);
                participants = buildTransporParticipantsFromEmployees('bank_2', half);
                participants[1].tarif = totalAmount - half;
            }
        } else {
            const nEst = (rows.length === 1 && stdTarif > 0 && totalAmount >= stdTarif && totalAmount % stdTarif === 0)
                ? Math.max(1, Math.min(12, Math.round(totalAmount / stdTarif)))
                : rows.length;
            const eachTarif = Math.floor(totalAmount / nEst);
            participants = buildTransporParticipantsFromEmployees('multi', eachTarif, nEst);
            if (rows.length === nEst && rows.length > 1) {
                rows.forEach((rw, idx) => { if (participants[idx]) participants[idx].tarif = Number(rw.jumlah) || eachTarif; });
            } else {
                const rem = totalAmount - eachTarif * nEst;
                if (rem !== 0 && participants[nEst - 1]) participants[nEst - 1].tarif += rem;
            }
        }

        const cleanMaksud = (first.uraian || 'Perjalanan Dinas Dalam Kota')
            .replace(/^Beban Perjalanan Dinas [^-\n]*-\s*/i, '')
            .trim();

        appState.transporItems.push({
            id: 'tr-bku-' + Date.now() + '-' + addedCount,
            bulanKey: mKey,
            judulDaftar: isBank
                ? 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS BENDAHARA KE BANK'
                : 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS KOORDINASI / KEGIATAN',
            nomorBnu: bnu,
            tanggal: first.tanggal,
            tanggalSurat: first.tanggal,
            tanggalKembali: first.tanggal,
            program: first.program ? `${first.program} Pengembangan Standar Pembiayaan` : '07 Pengembangan Standar Pembiayaan',
            kegiatan: 'Transpor Perjalanan Dinas',
            kodeRekening: first.rekening || '5.1.02.04.01.0003',
            kodePenggunaan: isBank ? 'Administrasi Kegiatan Sekolah' : (cleanMaksud || 'Koordinasi Kegiatan Sekolah'),
            noUrut,
            nomorSpt: composeTransporDocNumber('SPT', noUrut, first.tanggal),
            nomorSppd: composeTransporDocNumber('SPPD', noUrut, first.tanggal),
            maksud: cleanMaksud || 'Perjalanan Dinas Dalam Kota',
            alatAngkut: 'Kendaraan Umum',
            tempatBerangkat: sc.sekolah || 'SDN CIPTAGUMATI',
            tempatTujuan: isBank ? 'KPC BANK BJB UNIT CIKALONGWETAN' : `KORDIK / GUGUS ${(sc.kecamatan || '').toUpperCase()}`,
            lamaPerjalanan: '1 Hari',
            instansiAnggaran: 'Satuan Kerja Perangkat Daerah',
            mataAnggaran: 'BOS APBN',
            participants
        });
        addedCount++;
    });

    if (addedCount > 0) {
        appState.activeTransporIndex = Math.max(0, appState.transporItems.length - addedCount);
    }
    if (!silent) {
        saveState();
        renderAllMonthBars();
        switchMainModule('transpor');
        toast(addedCount > 0 ? `${addedCount} paket Transpor & SPPD baru berhasil dibuat dari BKU!` : 'Semua No. BNU Transpor dari draf sudah ada di Modul Transpor & SPPD.', addedCount > 0 ? 'success' : 'info');
    }
    return addedCount;
}

function getActiveTransporTrip() {
    const filtered = getFilteredTransporItems();
    if (!filtered || filtered.length === 0) return null;
    const cur = (appState.transporItems || [])[appState.activeTransporIndex];
    if (cur && filtered.some(t => t.id === cur.id)) return cur;
    const firstIdx = appState.transporItems.findIndex(t => t.id === filtered[0].id);
    appState.activeTransporIndex = firstIdx >= 0 ? firstIdx : 0;
    return filtered[0];
}

function selectTransporById(id) {
    const idx = (appState.transporItems || []).findIndex(t => t.id === id);
    if (idx < 0) return;
    appState.activeTransporIndex = idx;
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
}

function prevTranspor() {
    const filtered = getFilteredTransporItems();
    if (filtered.length === 0) return;
    const cur = getActiveTransporTrip();
    const relIdx = cur ? Math.max(0, filtered.findIndex(t => t.id === cur.id)) : 0;
    selectTransporById(filtered[(relIdx - 1 + filtered.length) % filtered.length].id);
}

function nextTranspor() {
    const filtered = getFilteredTransporItems();
    if (filtered.length === 0) return;
    const cur = getActiveTransporTrip();
    const relIdx = cur ? Math.max(0, filtered.findIndex(t => t.id === cur.id)) : 0;
    selectTransporById(filtered[(relIdx + 1) % filtered.length].id);
}

function switchTransporSheet(sheetName) {
    const valid = ['master', 'bukti', 'spt', 'sppd', 'visum'];
    if (!valid.includes(sheetName)) sheetName = 'master';
    appState.activeTransporSheet = sheetName;
    saveState();
    valid.forEach(s => {
        document.getElementById('transpor-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        document.getElementById('transpor-sheet-tab-' + s)?.classList.toggle('active', s === sheetName);
    });
    if (sheetName !== 'master') renderTransporActivePrintSheets();
}

function updateTransporHeaderAndFormula() {
    const filtered = getFilteredTransporItems();
    const tr = getActiveTransporTrip();
    const totalCnt = filtered.length;
    const idx = (totalCnt > 0 && tr) ? (filtered.findIndex(t => t.id === tr.id) + 1) : 0;

    const lbl = document.getElementById('nav-transpor-label');
    const ban = document.getElementById('tr-active-trip-banner');
    const sum = document.getElementById('active-transpor-summary');

    if (lbl) lbl.textContent = `Perjalanan #${idx} / ${totalCnt}`;
    if (ban) ban.textContent = tr ? `Aktif: #${idx} (${tr.nomorBnu || '-'})` : 'Aktif: Belum ada';
    if (sum) {
        if (!tr) {
            sum.textContent = `Belum ada perjalanan dinas / transpor pada ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`;
        } else {
            const tot = calcTransporTotals(tr);
            sum.innerHTML = `<span class="font-bold text-blue-700">[${esc(tr.nomorBnu || '-')}]</span> ` +
                `<span class="font-mono text-teal-700 font-semibold">${esc(tr.kodeRekening || '-')}</span> &bull; ` +
                `<span>${esc(tr.maksud || '-')}</span> (${esc(tr.tempatTujuan || '-')}) &bull; ` +
                `<span class="font-bold text-slate-900">${tot.count} PTK: ${esc(fmtRp(tot.total))}</span>`;
        }
    }
}

function renderTransporEmpPickDropdown() {
    const sel = document.getElementById('tr-pick-emp-select');
    if (!sel) return;
    sel.innerHTML = (appState.employees || []).map(e =>
        `<option value="${esc(e.id)}">${esc(e.nama)} (${esc(e.jabatan || 'GURU')})</option>`
    ).join('');
}

function renderTransporTable() {
    const list = getFilteredTransporItems();
    updateTransporHeaderAndFormula();
    const tbody = document.getElementById('transpor-trips-tbody');
    if (!tbody) return;
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="py-6 text-center text-slate-400 italic">Belum ada data perjalanan dinas / transpor pada bulan ini. Klik "+ Tambah Perjalanan Dinas" atau "Ambil dari BKU".</td></tr>';
        return;
    }
    const cur = getActiveTransporTrip();
    tbody.innerHTML = list.map((tr, idx) => {
        const tot = calcTransporTotals(tr);
        const isSel = Boolean(cur && cur.id === tr.id);
        return `
        <tr onclick="selectTransporById('${esc(tr.id)}')" class="cursor-pointer transition ${isSel ? 'bg-emerald-50/90' : 'bg-white hover:bg-teal-50/40'}">
            <td class="py-1.5 px-2 text-center">
                <button type="button" onclick="event.stopPropagation(); selectTransporById('${esc(tr.id)}')" class="w-full py-1 px-2 rounded font-bold cursor-pointer ${isSel ? 'bg-[#0b5d31] text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">#${idx + 1}</button>
            </td>
            <td class="py-1.5 px-2 text-center font-bold text-blue-700">${esc(tr.nomorBnu)}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap">
                <div>${esc(tr.tanggal)}</div>
                <div class="text-[10px] font-semibold text-emerald-700">${esc(formatMonthKeyLabel(getTransporMonthKey(tr)))}</div>
            </td>
            <td class="py-1.5 px-2 font-mono text-[11px] text-center">${esc(tr.kodeRekening || '-')}</td>
            <td class="py-1.5 px-2 font-medium">${esc(tr.maksud)}</td>
            <td class="py-1.5 px-2">${esc(tr.tempatTujuan)}</td>
            <td class="py-1.5 px-2 text-center font-bold">${tot.count}</td>
            <td class="py-1.5 px-2 text-right font-bold text-slate-900 whitespace-nowrap">${fmtRp(tot.total)}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap" onclick="event.stopPropagation()">
                <button type="button" onclick="previewSingleTranspor('${esc(tr.id)}','paket')" class="px-1.5 py-1 rounded bg-teal-100 hover:bg-teal-200 text-teal-800 cursor-pointer mr-0.5" title="Cetak Paket Transpor + SPT + SPPD"><i class="fa-solid fa-print"></i></button>
                <button type="button" onclick="deleteTransporTrip('${esc(tr.id)}')" class="px-1.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
}

function renderActiveTransporToMaster() {
    const emptyEl = document.getElementById('tr-form-empty');
    const contEl = document.getElementById('tr-form-container');
    const tr = getActiveTransporTrip();
    if (!emptyEl || !contEl) return;

    renderTransporEmpPickDropdown();
    const mtEl = document.getElementById('tr-master-tarif');
    if (mtEl) mtEl.value = Number(appState.transporConfig?.tarifDefault) || 75000;

    if (!tr) {
        emptyEl.classList.remove('hidden');
        contEl.classList.add('hidden');
        syncVisumStampControls();
        return;
    }
    emptyEl.classList.add('hidden');
    contEl.classList.remove('hidden');

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const bEl = document.getElementById('tr-active-bnu-badge');
    if (bEl) bEl.textContent = tr.nomorBnu || 'BNU';

    setVal('tr-judul-daftar', tr.judulDaftar || '');
    setVal('tr-bnu', tr.nomorBnu || '');
    setVal('tr-tanggal', tr.tanggal || '');
    setVal('tr-tgl-surat', tr.tanggalSurat || tr.tanggal || '');
    setVal('tr-tgl-kembali', tr.tanggalKembali || tr.tanggal || '');
    setVal('tr-program', tr.program || '');
    setVal('tr-kegiatan', tr.kegiatan || '');
    setVal('tr-rekening', tr.kodeRekening || '');
    setVal('tr-penggunaan', tr.kodePenggunaan || '');
    setVal('tr-no-urut', tr.noUrut || '');
    setVal('tr-no-spt', tr.nomorSpt || '');
    setVal('tr-no-sppd', tr.nomorSppd || '');
    setVal('tr-maksud', tr.maksud || '');
    setVal('tr-berangkat', tr.tempatBerangkat || '');
    setVal('tr-tujuan', tr.tempatTujuan || '');
    setVal('tr-alat-angkut', tr.alatAngkut || '');
    setVal('tr-lama', tr.lamaPerjalanan || '');
    setVal('tr-instansi-anggaran', tr.instansiAnggaran || '');
    setVal('tr-mata-anggaran', tr.mataAnggaran || '');

    renderTransporPtkTable();
    updateActiveTransporTotalSummary();
    syncVisumStampControls();
}

function renderTransporPtkTable() {
    const tr = getActiveTransporTrip();
    const tbody = document.getElementById('transpor-ptk-tbody');
    if (!tr || !tbody) return;
    const pts = tr.participants || [];
    if (pts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="py-5 text-center text-slate-400 italic">Belum ada PTK pelaksana. Gunakan tombol Preset atau "+ Tambah dari Master Pegawai".</td></tr>';
        return;
    }
    tbody.innerHTML = pts.map((p, idx) => {
        const jml = Math.round((Number(p.volume) || 0) * (Number(p.tarif) || 0));
        const roleBadge = idx === 0
            ? '<div class="text-[9px] font-bold text-emerald-700 bg-emerald-100 rounded px-1">UTAMA</div>'
            : '<div class="text-[9px] font-semibold text-slate-500">Pengikut</div>';
        return `
        <tr class="bg-white">
            <td class="p-1 text-center font-bold text-slate-600"><div>${idx + 1}</div>${roleBadge}</td>
            <td class="p-0"><input type="text" value="${esc(p.nama)}" oninput="updateTransporPtkField(${idx},'nama',this.value)" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(p.nip)}" oninput="updateTransporPtkField(${idx},'nip',this.value)" class="excel-cell-input text-center font-mono text-[11px]"></td>
            <td class="p-0"><input type="text" value="${esc(p.pangkat)}" oninput="updateTransporPtkField(${idx},'pangkat',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(p.jabatan)}" oninput="updateTransporPtkField(${idx},'jabatan',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="number" min="0" step="0.5" value="${esc(p.volume)}" oninput="updateTransporPtkField(${idx},'volume',parseFloat(this.value)||0)" class="excel-cell-input text-center font-bold"></td>
            <td class="p-0"><input type="text" value="${esc(p.satuan)}" oninput="updateTransporPtkField(${idx},'satuan',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="number" min="0" value="${esc(p.tarif)}" oninput="updateTransporPtkField(${idx},'tarif',parseFloat(this.value)||0)" class="excel-cell-input text-right font-semibold"></td>
            <td id="tr-ptk-jml-${idx}" class="px-2 py-1 text-right font-mono font-bold whitespace-nowrap">${fmtRp(jml, false)}</td>
            <td class="p-1 text-center"><button type="button" onclick="deleteTransporPtk(${idx})" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
}

function updateActiveTransporTotalSummary() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const tot = calcTransporTotals(tr);
    const totEl = document.getElementById('tr-total-nominal');
    const terbEl = document.getElementById('tr-total-terbilang');
    if (totEl) totEl.textContent = fmtRp(tot.total);
    if (terbEl) terbEl.textContent = terbilangRp(tot.total);
    updateTransporHeaderAndFormula();
}

function addTransporTrip() {
    const actMk = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : getMonthKeyFromIso(new Date().toISOString().slice(0, 10));
    const today = /^\d{4}-\d{2}$/.test(actMk) ? `${actMk}-15` : new Date().toISOString().slice(0, 10);
    const sc = appState.school;
    const noUrut = String(38 + (appState.transporItems || []).length).padStart(3, '0');
    const stdTarif = Number(appState.transporConfig?.tarifDefault) || 75000;
    const newTr = {
        id: 'tr-' + Date.now(),
        bulanKey: getMonthKeyFromIso(today),
        judulDaftar: 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS BENDAHARA KE BANK',
        nomorBnu: `BNU${100 + (appState.transporItems || []).length + 1}`,
        tanggal: today,
        tanggalSurat: today,
        tanggalKembali: today,
        program: '07 Pengembangan Standar Pembiayaan',
        kegiatan: 'Transpor Perjalanan Dinas',
        kodeRekening: '5.1.02.04.01.0003',
        kodePenggunaan: 'Administrasi Kegiatan Sekolah',
        noUrut,
        nomorSpt: composeTransporDocNumber('SPT', noUrut, today),
        nomorSppd: composeTransporDocNumber('SPPD', noUrut, today),
        maksud: 'Perjalanan dinas urusan administrasi dana BOS di Bank',
        alatAngkut: 'Kendaraan Umum',
        tempatBerangkat: sc.sekolah || 'SDN CIPTAGUMATI',
        tempatTujuan: 'KPC BANK BJB UNIT CIKALONGWETAN',
        lamaPerjalanan: '1 Hari',
        instansiAnggaran: 'Satuan Kerja Perangkat Daerah',
        mataAnggaran: 'BOS APBN',
        participants: buildTransporParticipantsFromEmployees('bank_2', stdTarif),
        visumStamp: '',
        visumStampSize: 120,
        visumStampOffsetX: 0,
        visumStampOffsetY: 0,
        visumStampLeft: true,
        visumStampRight: true,
        visumStampBlend: true
    };
    if (!Array.isArray(appState.transporItems)) appState.transporItems = [];
    appState.transporItems.push(newTr);
    appState.activeTransporIndex = appState.transporItems.length - 1;
    saveState();
    renderAllMonthBars();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    switchTransporSheet('master');
    toast('Perjalanan dinas baru ditambahkan!', 'success');
}

function deleteTransporTrip(id) {
    appState.transporItems = (appState.transporItems || []).filter(t => t.id !== id);
    if (appState.activeTransporIndex >= appState.transporItems.length) {
        appState.activeTransporIndex = Math.max(0, appState.transporItems.length - 1);
    }
    saveState();
    renderAllMonthBars();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast('Data perjalanan dinas dihapus.', 'info');
}

function updateActiveTransporField(field, val) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    tr[field] = val;
    if (field === 'tanggal') tr.bulanKey = getMonthKeyFromIso(val);
    if (field === 'nomorBnu') {
        const badge = document.getElementById('tr-active-bnu-badge');
        if (badge) badge.textContent = val || 'BNU';
    }
    saveState();
    if (field === 'tanggal') renderAllMonthBars();
    renderTransporTable();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function setTransporJudulPreset(kind) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    if (kind === 'bank') {
        tr.judulDaftar = 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS BENDAHARA KE BANK';
        tr.tempatTujuan = 'KPC BANK BJB UNIT CIKALONGWETAN';
        tr.maksud = 'Perjalanan dinas urusan pencairan & administrasi dana BOS di Bank BJB';
    } else {
        tr.judulDaftar = 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS KOORDINASI GUGUS / KECAMATAN';
        tr.tempatTujuan = `KORDIK / GUGUS ${(appState.school.kecamatan || '').toUpperCase()}`;
        tr.maksud = `Koordinasi Tingkat Gugus / Kecamatan ${appState.school.kecamatan || ''}`.trim();
    }
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
}

function syncActiveTransporDates() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const base = tr.tanggal || new Date().toISOString().slice(0, 10);
    tr.tanggalSurat = base;
    tr.tanggalKembali = base;
    saveState();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast('Tanggal Berangkat, Surat SPT/SPPD & Kembali disamakan.', 'success');
}

function autoComposeTransporNumbers() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const urut = (document.getElementById('tr-no-urut')?.value || tr.noUrut || '038').trim();
    const dt = tr.tanggalSurat || tr.tanggal || new Date().toISOString().slice(0, 10);
    tr.noUrut = urut;
    tr.nomorSpt = composeTransporDocNumber('SPT', urut, dt);
    tr.nomorSppd = composeTransporDocNumber('SPPD', urut, dt);
    saveState();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast('Nomor SPT & SPPD disusun otomatis!', 'success');
}

function updateTransporMasterTarif(val) {
    if (!appState.transporConfig) appState.transporConfig = { tarifDefault: 75000, kodeSuratPrefix: '400.2.3.2', kodeSekolahSurat: 'sd-133' };
    appState.transporConfig.tarifDefault = Math.max(0, Number(val) || 0);
    saveState();
}

function applyMasterTarifToActiveTranspor() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const tarif = Number(document.getElementById('tr-master-tarif')?.value) || Number(appState.transporConfig?.tarifDefault) || 75000;
    appState.transporConfig.tarifDefault = tarif;
    (tr.participants || []).forEach(p => { p.tarif = tarif; });
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast(`Tarif standar ${fmtRp(tarif)} diterapkan ke seluruh PTK!`, 'success');
}

function applyTransporPreset(preset) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const tarif = Number(appState.transporConfig?.tarifDefault) || 75000;
    tr.participants = buildTransporParticipantsFromEmployees(preset, tarif);
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast(preset === 'bank_2' ? 'Peserta diisi: Kepala Sekolah + Bendahara.' : 'Peserta diisi: Bendahara Saja.', 'success');
}

function addTransporPtkFromEmployee() {
    const tr = getActiveTransporTrip();
    const sel = document.getElementById('tr-pick-emp-select');
    if (!tr || !sel) return;
    const emp = (appState.employees || []).find(e => e.id === sel.value);
    if (!emp) return;
    const tarif = Number(appState.transporConfig?.tarifDefault) || 75000;
    if (!Array.isArray(tr.participants)) tr.participants = [];
    tr.participants.push({
        nama: emp.nama || '-',
        nip: emp.nip || '-',
        pangkat: emp.golongan || '-',
        jabatan: emp.jabatan || 'GURU',
        volume: 1,
        satuan: 'Perjalanan',
        tarif
    });
    saveState();
    renderTransporTable();
    renderTransporPtkTable();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function addTransporPtkRow() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const tarif = Number(appState.transporConfig?.tarifDefault) || 75000;
    if (!Array.isArray(tr.participants)) tr.participants = [];
    tr.participants.push({ nama: 'NAMA PTK BARU', nip: '-', pangkat: '-', jabatan: 'GURU', volume: 1, satuan: 'Perjalanan', tarif });
    saveState();
    renderTransporTable();
    renderTransporPtkTable();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function updateTransporPtkField(idx, field, val) {
    const tr = getActiveTransporTrip();
    if (!tr || !tr.participants || !tr.participants[idx]) return;
    tr.participants[idx][field] = val;
    if (field === 'volume' || field === 'tarif') {
        const jml = Math.round((Number(tr.participants[idx].volume) || 0) * (Number(tr.participants[idx].tarif) || 0));
        const cell = document.getElementById(`tr-ptk-jml-${idx}`);
        if (cell) cell.textContent = fmtRp(jml, false);
    }
    saveState();
    renderTransporTable();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function deleteTransporPtk(idx) {
    const tr = getActiveTransporTrip();
    if (!tr || !Array.isArray(tr.participants)) return;
    tr.participants.splice(idx, 1);
    saveState();
    renderTransporTable();
    renderTransporPtkTable();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function renderTransporActivePrintSheets() {
    const tr = getActiveTransporTrip();
    const map = {
        'render-transpor-bukti-single': buildTransporBuktiDoc,
        'render-transpor-spt-single': buildTransporSptDoc,
        'render-transpor-sppd-single': buildTransporSppdDoc,
        'render-transpor-visum-single': buildTransporVisumDoc
    };
    Object.entries(map).forEach(([id, fn]) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = tr ? fn(tr, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada data perjalanan dinas / transpor.</div>';
    });
    syncVisumStampControls();
}

function isValidVisumStampUrl(u) {
    if (typeof u !== 'string') return false;
    const s = u.trim();
    return Boolean(s && (s.startsWith('data:image/') || s.startsWith('blob:') || s.includes('data_lokal/media/') || s.startsWith('/media/') || /^https?:\/\//i.test(s)));
}

function syncVisumStampControls() {
    const tr = getActiveTransporTrip();
    const hasStamp = Boolean(tr && isValidVisumStampUrl(tr.visumStamp));
    const size = tr && Number.isFinite(Number(tr.visumStampSize)) ? Math.max(40, Math.min(260, Number(tr.visumStampSize))) : 120;
    const thickness = tr && Number.isFinite(Number(tr.visumStampThickness)) ? Math.max(-5, Math.min(5, Math.round(Number(tr.visumStampThickness)))) : 0;
    const offX = tr && Number.isFinite(Number(tr.visumStampOffsetX)) ? Math.max(-100, Math.min(100, Number(tr.visumStampOffsetX))) : 0;
    const offY = tr && Number.isFinite(Number(tr.visumStampOffsetY)) ? Math.max(-80, Math.min(80, Number(tr.visumStampOffsetY))) : 0;
    const showLeft = tr ? tr.visumStampLeft !== false : true;
    const showRight = tr ? tr.visumStampRight !== false : true;
    const useBlend = tr ? tr.visumStampBlend !== false : true;

    const thumb = document.getElementById('visum-stamp-thumb');
    if (thumb) {
        thumb.innerHTML = hasStamp
            ? `<img src="${esc(tr.visumStamp)}" alt="TTD &amp; Cap Visum" class="w-full h-full object-contain">`
            : 'Kosong';
    }
    const masterBadge = document.getElementById('tr-master-visum-badge');
    if (masterBadge) {
        masterBadge.textContent = hasStamp ? 'Terpasang' : 'Belum diupload';
        masterBadge.className = hasStamp
            ? 'px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold'
            : 'px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold';
    }

    const setInput = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const setCheck = (id, chk) => { const el = document.getElementById(id); if (el) el.checked = Boolean(chk); };
    const setDisabled = (id, dis) => { const el = document.getElementById(id); if (el) el.disabled = Boolean(dis); };

    const thickLbl = thickness === 0 ? '0 (Asli)' : (thickness > 0 ? `+${thickness} (Tebal)` : `${thickness} (Tipis)`);
    setInput('visum-stamp-size', size);
    setText('lbl-visum-stamp-size', `${size} px`);
    setInput('visum-stamp-thickness', thickness);
    setText('lbl-visum-stamp-thickness', thickLbl);
    setInput('visum-stamp-x', offX);
    setText('lbl-visum-stamp-x', `${offX} px`);
    setInput('visum-stamp-y', offY);
    setText('lbl-visum-stamp-y', `${offY} px`);
    setCheck('visum-stamp-left', showLeft);
    setCheck('visum-stamp-right', showRight);
    setCheck('visum-stamp-blend', useBlend);
    setDisabled('btn-visum-apply-same', !hasStamp);
    setDisabled('btn-visum-apply-all', !hasStamp);
    setDisabled('btn-visum-clear-stamp', !hasStamp);
}

function handleVisumStampUpload(inp) {
    const tr = getActiveTransporTrip();
    const f = inp?.files?.[0];
    if (!f) return;
    if (!tr) {
        toast('Pilih atau buat perjalanan dinas terlebih dahulu.', 'error');
        inp.value = '';
        return;
    }
    const r = new FileReader();
    r.onload = (ev) => {
        compressVisumStampDataUrl(ev.target.result, (compressedUrl) => {
            tr.visumStamp = compressedUrl;
            if (!Number.isFinite(Number(tr.visumStampSize))) tr.visumStampSize = 120;
            if (!Number.isFinite(Number(tr.visumStampThickness))) tr.visumStampThickness = 0;
            if (!Number.isFinite(Number(tr.visumStampOffsetX))) tr.visumStampOffsetX = 0;
            if (!Number.isFinite(Number(tr.visumStampOffsetY))) tr.visumStampOffsetY = 0;
            if (typeof tr.visumStampLeft !== 'boolean') tr.visumStampLeft = true;
            if (typeof tr.visumStampRight !== 'boolean') tr.visumStampRight = true;
            if (typeof tr.visumStampBlend !== 'boolean') tr.visumStampBlend = true;
            saveState();
            syncVisumStampControls();
            renderTransporActivePrintSheets();
            inp.value = '';
            toast('Gambar TTD & Cap Visum berhasil dipasang di Kolom II!', 'success');
        });
    };
    r.readAsDataURL(f);
}

function updateVisumStampSetting(prop, val) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    tr[prop] = val;
    saveState();
    syncVisumStampControls();
    renderTransporActivePrintSheets();
}

function resetVisumStampSettings() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    tr.visumStampSize = 120;
    tr.visumStampThickness = 0;
    tr.visumStampOffsetX = 0;
    tr.visumStampOffsetY = 0;
    tr.visumStampLeft = true;
    tr.visumStampRight = true;
    tr.visumStampBlend = true;
    saveState();
    syncVisumStampControls();
    renderTransporActivePrintSheets();
    toast('Ukuran & posisi TTD + Cap Visum dikembalikan ke default.', 'info');
}

function clearVisumStamp() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    tr.visumStamp = '';
    saveState();
    syncVisumStampControls();
    renderTransporActivePrintSheets();
    toast('Gambar TTD & Cap Visum dihapus dari perjalanan aktif.', 'info');
}

function applyVisumStampToMatchingTrips(scope = 'same') {
    const tr = getActiveTransporTrip();
    if (!tr || !tr.visumStamp) {
        toast('Upload gambar TTD & Cap Visum terlebih dahulu.', 'error');
        return;
    }
    const srcTujuan = String(tr.tempatTujuan || '').trim().toUpperCase();
    let count = 0;
    (appState.transporItems || []).forEach(t => {
        if (t.id === tr.id) return;
        const match = scope === 'all' || (srcTujuan && String(t.tempatTujuan || '').trim().toUpperCase() === srcTujuan);
        if (!match) return;
        t.visumStamp = tr.visumStamp;
        t.visumStampSize = tr.visumStampSize;
        t.visumStampThickness = tr.visumStampThickness;
        t.visumStampOffsetX = tr.visumStampOffsetX;
        t.visumStampOffsetY = tr.visumStampOffsetY;
        t.visumStampLeft = tr.visumStampLeft;
        t.visumStampRight = tr.visumStampRight;
        t.visumStampBlend = tr.visumStampBlend;
        count++;
    });
    saveState();
    renderTransporActivePrintSheets();
    if (scope === 'all') {
        toast(count > 0 ? `TTD & Cap Visum diterapkan ke ${count} perjalanan dinas lainnya!` : 'Tidak ada perjalanan dinas lain untuk diperbarui.', count > 0 ? 'success' : 'info');
    } else {
        toast(count > 0 ? `TTD & Cap Visum diterapkan ke ${count} perjalanan dengan tujuan sama (${tr.tempatTujuan})!` : `Tidak ada perjalanan lain dengan tujuan "${tr.tempatTujuan || '-'}".`, count > 0 ? 'success' : 'info');
    }
}

function printCurrentTransporSheet() {
    const tr = getActiveTransporTrip();
    if (!tr) { toast('Belum ada data transpor/SPPD.', 'error'); return; }
    if (appState.activeTransporSheet === 'master') switchTransporSheet('bukti');
    const s = appState.activeTransporSheet;
    const map = {
        bukti: [buildTransporBuktiDoc, 'landscape', 'Bukti Penerima Transpor'],
        spt: [buildTransporSptDoc, 'portrait', 'Surat Perintah Tugas (SPT)'],
        sppd: [buildTransporSppdDoc, 'portrait', 'SPPD Depan'],
        visum: [buildTransporVisumDoc, 'portrait', 'SPPD Visum']
    };
    const [fn, orient, label] = map[s] || map.bukti;
    executePrintDirect(fn(tr), orient, `${label} - ${tr.nomorBnu}`);
}

function printActiveTransporPaket() {
    const tr = getActiveTransporTrip();
    if (!tr) { toast('Belum ada data transpor/SPPD.', 'error'); return; }
    previewSingleTranspor(tr.id, 'paket');
}

function previewSingleTranspor(id, mode = 'paket') {
    const tr = (appState.transporItems || []).find(t => t.id === id);
    if (!tr) return;
    if (mode === 'paket') {
        const html = buildTransporBuktiDoc(tr) + buildTransporSptDoc(tr) + buildTransporSppdDoc(tr) + buildTransporVisumDoc(tr);
        showUniversalPreview(html, 'mixed', `Paket Lengkap Transpor + SPPD - ${tr.nomorBnu} (${appState.paperSize})`);
    } else {
        showUniversalPreview(buildTransporBuktiDoc(tr), 'landscape', `Bukti Transpor - ${tr.nomorBnu}`);
    }
}

async function exportTransporToExcel() {
    const tr = getActiveTransporTrip();
    if (!tr) { toast('Belum ada data transpor untuk diekspor.', 'error'); return; }
    if (typeof XLSX === 'undefined') { toast('Library Excel belum siap.', 'error'); return; }
    const sc = appState.school;
    const tot = calcTransporTotals(tr);
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const wb = XLSX.utils.book_new();

    const buktiRows = [
        [tr.judulDaftar || 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS'],
        [fmtBulanTahun(tr.tanggal) || ''],
        [],
        ['Nomor', tr.nomorBnu, '', 'Program', tr.program],
        ['Nama Sekolah', sc.sekolah, '', 'Kegiatan', tr.kegiatan],
        ['Kecamatan', sc.kecamatan, '', 'Kode Rekening', tr.kodeRekening],
        ['Kabupaten', sc.kota, '', 'Kode Penggunaan', tr.kodePenggunaan],
        [],
        ['NO', 'NAMA PTK', 'JABATAN', 'VOLUME', 'SATUAN', 'UNIT COST (Rp)', 'JUMLAH (Rp)', 'TANDA TANGAN']
    ];
    (tr.participants || []).forEach((p, i) => {
        const jml = Math.round((Number(p.volume) || 0) * (Number(p.tarif) || 0));
        buktiRows.push([i + 1, p.nama, p.jabatan, Number(p.volume) || 0, p.satuan, Number(p.tarif) || 0, jml, `${i + 1}.`]);
    });
    buktiRows.push(['', 'JUMLAH', '', '', '', '', tot.total, '']);
    buktiRows.push(['Terbilang:', terbilangRp(tot.total)]);
    buktiRows.push([]);
    buktiRows.push(['Mengetahui/Menyetujui Kepala Sekolah,', '', '', '', '', `${sc.kecamatan}, ${fmtDateId(tr.tanggal)}`]);
    buktiRows.push(['', '', '', '', '', `Dibayar Lunas Tgl. ${fmtTanggalDash(tr.tanggal)}`]);
    buktiRows.push([ks.nama, '', '', '', '', bend.nama]);
    buktiRows.push([ks.nip, '', '', '', '', bend.nip]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(buktiRows), 'BUKTI_TRANSPOR');

    const sptRows = [
        ['SURAT PERINTAH TUGAS', `Nomor: ${tr.nomorSpt}`],
        ['Maksud / Tujuan', `${tr.maksud} (${tr.tempatTujuan})`],
        ['Tanggal', fmtDateId(tr.tanggal)],
        ['Nomor SPPD', tr.nomorSppd],
        [],
        ['No', 'Nama PTK', 'NIP', 'Pangkat/Gol', 'Jabatan', 'Peran SPPD']
    ];
    (tr.participants || []).forEach((p, i) => {
        sptRows.push([i + 1, p.nama, p.nip, p.pangkat, p.jabatan, i === 0 ? 'Utama' : 'Pengikut']);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sptRows), 'SPT_DAN_SPPD');

    XLSX.writeFile(wb, `Transpor_SPPD_${(tr.nomorBnu || 'BNU').replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
    toast('File Excel Transpor & SPPD berhasil diunduh!', 'success');
}
