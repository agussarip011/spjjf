// ==================== MODUL TRANSPOR & SPPD PERJALANAN DINAS OTOMATIS (MULTI-SPPD PER BNU) ====================
let _activeVisumTripIdx = 0;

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

function countTransporTripDays(startIso, endIso) {
    const d1 = typeof parseIsoDateLocal === 'function' ? parseIsoDateLocal(startIso) : null;
    const d2 = typeof parseIsoDateLocal === 'function' ? parseIsoDateLocal(endIso || startIso) : null;
    if (!d1 || !d2) return 1;
    const diff = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    return Math.max(1, diff + 1);
}

function _stepWorkingDayIso(baseIso, stepBackWorkingDays = 0) {
    const dt = typeof parseIsoDateLocal === 'function' ? parseIsoDateLocal(baseIso) : null;
    if (!dt) return baseIso || '2026-01-02';
    const isOff = (iso) => {
        if (typeof getNonWorkingDayReason === 'function') return Boolean(getNonWorkingDayReason(iso));
        const d = parseIsoDateLocal(iso);
        return d ? d.getDay() === 0 : false;
    };
    const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let rem = Math.max(0, Math.round(stepBackWorkingDays));
    for (let guard = 0; guard < 30 && rem > 0; guard++) {
        dt.setDate(dt.getDate() - 1);
        if (!isOff(toIso(dt))) rem--;
    }
    let iso = toIso(dt);
    for (let guard = 0; guard < 15 && isOff(iso); guard++) {
        dt.setDate(dt.getDate() - 1);
        iso = toIso(dt);
    }
    return iso;
}

function _getNextUnusedTransporUrut(baseUrutRaw, yearStr = '') {
    const yr = String(yearStr || appState.school?.tahun || '2026').slice(0, 4);
    const usedNums = new Set();
    (appState.transporItems || []).forEach(it => {
        const itYr = String(it?.tanggal || '').slice(0, 4);
        if (itYr && itYr !== yr) return;
        const n0 = parseInt(String(it?.noUrut || '').replace(/\D+/g, ''), 10);
        if (Number.isFinite(n0)) usedNums.add(n0);
        (Array.isArray(it?.sppdTrips) ? it.sppdTrips : []).forEach(st => {
            const ns = parseInt(String(st?.noUrut || '').replace(/\D+/g, ''), 10);
            if (Number.isFinite(ns)) usedNums.add(ns);
        });
    });
    const baseNum = parseInt(String(baseUrutRaw || '38').replace(/\D+/g, ''), 10) || 38;
    let cand = baseNum + 1;
    while (usedNums.has(cand) && cand < 9999) cand++;
    return String(cand).padStart(3, '0');
}

function ensureTransporSppdTrips(tr) {
    if (!tr || typeof tr !== 'object') return [];
    const normFn = typeof normalizeTransporSppdTrip === 'function'
        ? normalizeTransporSppdTrip
        : ((raw, fb, idx) => ({
            id: raw?.id || ('st-' + (idx + 1)),
            noUrut: String(raw?.noUrut || fb?.noUrut || '038'),
            nomorSpt: String(raw?.nomorSpt || fb?.nomorSpt || ''),
            nomorSppd: String(raw?.nomorSppd || fb?.nomorSppd || ''),
            tanggal: String(raw?.tanggal || fb?.tanggal || ''),
            tanggalSurat: String(raw?.tanggalSurat || raw?.tanggal || fb?.tanggalSurat || fb?.tanggal || ''),
            tanggalKembali: String(raw?.tanggalKembali || raw?.tanggal || fb?.tanggalKembali || fb?.tanggal || ''),
            lamaPerjalanan: String(raw?.lamaPerjalanan || fb?.lamaPerjalanan || '1 Hari'),
            tempatTujuan: String(raw?.tempatTujuan ?? fb?.tempatTujuan ?? ''),
            maksud: String(raw?.maksud ?? fb?.maksud ?? ''),
            participantNames: Array.isArray(raw?.participantNames) ? raw.participantNames : (fb?.participants || []).map(p => p.nama),
            visumStamp: typeof raw?.visumStamp === 'string' ? raw.visumStamp : (idx === 0 ? (fb?.visumStamp || '') : ''),
            visumStampSize: Number.isFinite(Number(raw?.visumStampSize)) ? Number(raw.visumStampSize) : (Number(fb?.visumStampSize) || 120),
            visumStampThickness: Number.isFinite(Number(raw?.visumStampThickness)) ? Number(raw.visumStampThickness) : (Number(fb?.visumStampThickness) || 0),
            visumStampOffsetX: Number.isFinite(Number(raw?.visumStampOffsetX)) ? Number(raw.visumStampOffsetX) : (Number(fb?.visumStampOffsetX) || 0),
            visumStampOffsetY: Number.isFinite(Number(raw?.visumStampOffsetY)) ? Number(raw.visumStampOffsetY) : (Number(fb?.visumStampOffsetY) || 0),
            visumStampLeft: typeof raw?.visumStampLeft === 'boolean' ? raw.visumStampLeft : (fb?.visumStampLeft !== false),
            visumStampRight: typeof raw?.visumStampRight === 'boolean' ? raw.visumStampRight : (fb?.visumStampRight !== false),
            visumStampBlend: typeof raw?.visumStampBlend === 'boolean' ? raw.visumStampBlend : (fb?.visumStampBlend !== false)
        }));
    if (!Array.isArray(tr.sppdTrips) || tr.sppdTrips.length === 0) {
        tr.sppdTrips = [normFn({}, tr, 0)];
    } else {
        tr.sppdTrips = tr.sppdTrips.map((st, idx) => normFn(st, tr, idx));
    }
    tr.sppdMode = tr.sppdTrips.length > 1 ? 'multi' : 'single';
    return tr.sppdTrips;
}

function getNormalizedSppdTrips(tr) {
    return ensureTransporSppdTrips(tr);
}

function syncPrimaryFieldsFromTrips(tr) {
    const trips = ensureTransporSppdTrips(tr);
    const first = trips[0];
    if (!first) return;
    tr.sppdMode = trips.length > 1 ? 'multi' : 'single';
    tr.noUrut = first.noUrut || tr.noUrut;
    tr.nomorSpt = first.nomorSpt || tr.nomorSpt;
    tr.nomorSppd = first.nomorSppd || tr.nomorSppd;
    tr.tanggal = first.tanggal || tr.tanggal;
    tr.tanggalSurat = first.tanggalSurat || first.tanggal || tr.tanggalSurat;
    tr.tanggalKembali = first.tanggalKembali || first.tanggal || tr.tanggalKembali;
    tr.lamaPerjalanan = first.lamaPerjalanan || `${countTransporTripDays(first.tanggal, first.tanggalKembali)} Hari`;
    tr.maksud = first.maksud || tr.maksud;
    tr.tempatTujuan = trips.length === 1
        ? (first.tempatTujuan || '')
        : trips.map(t => t.tempatTujuan).filter(Boolean).join(' & ') || first.tempatTujuan || '';
    tr.visumStamp = first.visumStamp || '';
    tr.visumStampSize = first.visumStampSize;
    tr.visumStampThickness = first.visumStampThickness;
    tr.visumStampOffsetX = first.visumStampOffsetX;
    tr.visumStampOffsetY = first.visumStampOffsetY;
    tr.visumStampLeft = first.visumStampLeft;
    tr.visumStampRight = first.visumStampRight;
    tr.visumStampBlend = first.visumStampBlend;
}

function getParticipantsForSppdTrip(tr, trip) {
    const allPts = Array.isArray(tr?.participants) ? tr.participants : [];
    if (!allPts.length) return [];
    const trips = ensureTransporSppdTrips(tr);
    if (trips.length <= 1 || !Array.isArray(trip?.participantNames) || trip.participantNames.length === 0) {
        return allPts;
    }
    const nameSet = new Set(trip.participantNames.map(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase()).filter(Boolean));
    const matched = allPts.filter(p => nameSet.has(String(p?.nama || '').replace(/\s+/g, ' ').trim().toUpperCase()));
    return matched.length > 0 ? matched : allPts;
}

function getTransporBkuExpectedTotal(tr) {
    if (!tr || !tr.nomorBnu || !Array.isArray(appState?.drafts)) return 0;
    const mk = typeof getTransporMonthKey === 'function' ? getTransporMonthKey(tr) : (tr.bulanKey || '');
    const bnuUp = String(tr.nomorBnu || '').trim().toUpperCase();
    return appState.drafts
        .filter(d => d.kategori === 'transpor' && String(d.noBukti || '').trim().toUpperCase() === bnuUp && (!mk || (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : d.bulanKey) === mk))
        .reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
}

function computeTransporSppdAudit(tr) {
    const trips = ensureTransporSppdTrips(tr);
    const pts = Array.isArray(tr?.participants) ? tr.participants : [];
    const tot = calcTransporTotals(tr);
    const bkuExpectedTotal = getTransporBkuExpectedTotal(tr);
    const bkuDiff = bkuExpectedTotal > 0 ? (tot.total - bkuExpectedTotal) : 0;
    const bkuMatched = bkuExpectedTotal === 0 || bkuDiff === 0;
    const maxVol = pts.reduce((m, p) => Math.max(m, Math.round(Number(p.volume) || 0)), 1);

    const perPtk = pts.map((p, idx) => {
        const key = String(p?.nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
        const buktiVol = Number(p.volume) || 0;
        let sppdDays = 0;
        trips.forEach(st => {
            const days = countTransporTripDays(st.tanggal, st.tanggalKembali);
            const activePts = getParticipantsForSppdTrip(tr, st);
            if (activePts.some(ap => String(ap?.nama || '').replace(/\s+/g, ' ').trim().toUpperCase() === key)) {
                sppdDays += days;
            }
        });
        return { idx, nama: p.nama || `PTK #${idx + 1}`, buktiVol, sppdDays, matched: Math.abs(buktiVol - sppdDays) < 0.01 };
    });

    const allPtkMatched = perPtk.every(x => x.matched);
    const missingTujuanTrips = trips
        .map((st, idx) => (!String(st.tempatTujuan || '').trim() ? idx + 1 : 0))
        .filter(Boolean);
    const totalSppdDays = trips.reduce((s, st) => s + countTransporTripDays(st.tanggal, st.tanggalKembali), 0);

    return {
        bkuExpectedTotal,
        buktiTotal: tot.total,
        bkuMatched,
        bkuDiff,
        maxVol,
        tripCount: trips.length,
        totalSppdDays,
        perPtk,
        allPtkMatched,
        missingTujuanTrips,
        isAllKlop: bkuMatched && allPtkMatched && missingTujuanTrips.length === 0
    };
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
        const defTujuan = isBank ? 'KPC BANK BJB UNIT CIKALONGWETAN' : `KORDIK / GUGUS ${(sc.kecamatan || '').toUpperCase()}`;
        const nomSpt = composeTransporDocNumber('SPT', noUrut, first.tanggal);
        const nomSppd = composeTransporDocNumber('SPPD', noUrut, first.tanggal);

        const newItem = {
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
            nomorSpt: nomSpt,
            nomorSppd: nomSppd,
            maksud: cleanMaksud || 'Perjalanan Dinas Dalam Kota',
            alatAngkut: 'Kendaraan Umum',
            tempatBerangkat: sc.sekolah || 'SDN CIPTAGUMATI',
            tempatTujuan: defTujuan,
            lamaPerjalanan: '1 Hari',
            instansiAnggaran: 'Satuan Kerja Perangkat Daerah',
            mataAnggaran: 'BOS APBN',
            participants,
            sppdMode: 'single',
            sppdTrips: []
        };
        ensureTransporSppdTrips(newItem);
        appState.transporItems.push(newItem);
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
    _activeVisumTripIdx = 0;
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

function switchTransporSheet(sheetName, tripIdx = null) {
    const valid = ['master', 'bukti', 'spt', 'sppd', 'visum'];
    if (!valid.includes(sheetName)) sheetName = 'master';
    if (typeof tripIdx === 'number' && tripIdx >= 0) _activeVisumTripIdx = tripIdx;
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
    if (ban) {
        const tc = tr ? ensureTransporSppdTrips(tr).length : 0;
        ban.textContent = tr ? `Aktif: #${idx} (${tr.nomorBnu || '-'}${tc > 1 ? ` • ${tc} SPPD` : ''})` : 'Aktif: Belum ada';
    }
    if (sum) {
        if (!tr) {
            sum.textContent = `Belum ada perjalanan dinas / transpor pada ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`;
        } else {
            const tot = calcTransporTotals(tr);
            const trips = ensureTransporSppdTrips(tr);
            const sppdTag = trips.length > 1
                ? `<span class="px-1.5 py-0.5 rounded bg-blue-100 text-[#0d5da6] font-extrabold text-[10px]">${trips.length} SPPD</span> `
                : '';
            const tujuanTxt = trips.map(t => t.tempatTujuan || '(Belum diisi)').join(' + ');
            sum.innerHTML = `<span class="font-bold text-blue-700">[${esc(tr.nomorBnu || '-')}]</span> ${sppdTag}` +
                `<span>${esc(tr.maksud || '-')}</span> (${esc(tujuanTxt)}) &bull; ` +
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
        const trips = ensureTransporSppdTrips(tr);
        const audit = computeTransporSppdAudit(tr);
        const isSel = Boolean(cur && cur.id === tr.id);
        const tujuanDisplay = trips.length > 1
            ? trips.map((st, i) => `<div class="leading-tight"><span class="font-bold text-[#0d5da6]">#${i + 1}</span> ${esc(st.tempatTujuan || '(Isi tujuan)')}</div>`).join('')
            : esc(trips[0]?.tempatTujuan || tr.tempatTujuan || '-');
        const sppdBadge = trips.length > 1
            ? `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-blue-100 text-[#0d5da6] text-[9.5px] font-extrabold">${trips.length} SPPD</span>`
            : (!audit.allPtkMatched
                ? `<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-bold" title="Volume PTK > 1, klik untuk atur 1 Tempat 2 Hari atau 2 SPPD">Perlu Atur SPPD</span>`
                : '');
        return `
        <tr onclick="selectTransporById('${esc(tr.id)}')" class="cursor-pointer transition ${isSel ? 'bg-emerald-50/90' : 'bg-white hover:bg-teal-50/40'}">
            <td class="py-1.5 px-2 text-center">
                <button type="button" onclick="event.stopPropagation(); selectTransporById('${esc(tr.id)}')" class="w-full py-1 px-2 rounded font-bold cursor-pointer ${isSel ? 'bg-[#0b5d31] text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">#${idx + 1}</button>
            </td>
            <td class="py-1.5 px-2 text-center font-bold text-blue-700">
                <div>${esc(tr.nomorBnu)}</div>
                ${sppdBadge}
            </td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap">
                <div>${esc(tr.tanggal)}</div>
                <div class="text-[10px] font-semibold text-emerald-700">${esc(formatMonthKeyLabel(getTransporMonthKey(tr)))}</div>
            </td>
            <td class="py-1.5 px-2 font-mono text-[11px] text-center">${esc(tr.kodeRekening || '-')}</td>
            <td class="py-1.5 px-2 font-medium">${esc(tr.maksud)}</td>
            <td class="py-1.5 px-2">${tujuanDisplay}</td>
            <td class="py-1.5 px-2 text-center font-bold">${tot.count}</td>
            <td class="py-1.5 px-2 text-right font-bold text-slate-900 whitespace-nowrap">${fmtRp(tot.total)}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap" onclick="event.stopPropagation()">
                <button type="button" onclick="previewSingleTranspor('${esc(tr.id)}','paket')" class="px-1.5 py-1 rounded bg-teal-100 hover:bg-teal-200 text-teal-800 cursor-pointer mr-0.5" title="Cetak Paket Transpor + SPT + SPPD"><i class="fa-solid fa-print"></i></button>
                <button type="button" onclick="deleteTransporTrip('${esc(tr.id)}')" class="px-1.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('transpor') : null;
    if (focus && typeof buildFocusedBnuTableFooterRow === 'function') {
        const mk = appState.activeMonth || 'all';
        const fullInMonth = mk === 'all' ? (appState.transporItems || []).length : (appState.transporItems || []).filter(tr => getTransporMonthKey(tr) === mk).length;
        tbody.innerHTML += buildFocusedBnuTableFooterRow(9, list.length, fullInMonth, focus.noBukti, 'perjalanan');
    }
}

// ==================== ASISTEN POLA MULTI-SPPD & KARTU TUJUAN RAMAH PEMULA ====================
function renderTransporStatusAndPatternBanner() {
    const tr = getActiveTransporTrip();
    const statusEl = document.getElementById('tr-klop-status-badge');
    const patternEl = document.getElementById('tr-sppd-pattern-assistant');
    if (!tr) {
        if (statusEl) statusEl.innerHTML = '';
        if (patternEl) { patternEl.classList.add('hidden'); patternEl.innerHTML = ''; }
        return;
    }

    const audit = computeTransporSppdAudit(tr);
    if (statusEl) {
        if (audit.isAllKlop) {
            statusEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold';
            statusEl.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-600"></i><span>Siap Cetak &bull; Klop (${audit.tripCount} SPPD, ${fmtRp(audit.buktiTotal)})</span>`;
        } else {
            const notes = [];
            if (!audit.bkuMatched) notes.push(`Selisih BKU ${fmtRp(Math.abs(audit.bkuDiff))}`);
            if (!audit.allPtkMatched) notes.push('Volume PTK ≠ Total Hari SPPD');
            if (audit.missingTujuanTrips.length) notes.push(`Tujuan SPPD #${audit.missingTujuanTrips.join(', #')} kosong`);
            statusEl.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold';
            statusEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-600"></i><span>${esc(notes.join(' • '))}</span>`;
        }
    }

    if (!patternEl) return;
    const needMultiDecision = audit.maxVol >= 2 || audit.tripCount > 1 || !audit.allPtkMatched;
    if (!needMultiDecision) {
        patternEl.classList.add('hidden');
        patternEl.innerHTML = '';
        return;
    }

    const nTarget = Math.max(2, audit.maxVol);
    const mismatchList = audit.perPtk.filter(p => !p.matched);
    const mismatchHtml = mismatchList.length > 0
        ? `<div class="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <span><i class="fa-solid fa-circle-info mr-1 text-amber-700"></i><strong>${esc(mismatchList.map(m => `${m.nama} (Vol ${m.buktiVol} vs SPPD ${m.sppdDays} Hr)`).join(', '))}</strong> — pilih pola perjalanan di bawah agar klop tanpa kesalahan:</span>
            <button type="button" onclick="syncTransporVolumesFromSppd()" class="px-2 py-0.5 rounded bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold text-[10.5px] cursor-pointer">Samakan Volume dari SPPD</button>
           </div>`
        : '';

    const isMulti = audit.tripCount > 1;
    patternEl.classList.remove('hidden');
    patternEl.innerHTML = `
        <div class="rounded-xl border ${audit.allPtkMatched ? 'border-blue-200 bg-blue-50/45' : 'border-amber-300 bg-amber-50/40'} p-3 space-y-2 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="font-bold text-slate-900 flex items-center gap-1.5">
                    <i class="fa-solid fa-route text-[#0d5da6]"></i>
                    <span>Pilih Pola Perjalanan (${audit.maxVol >= 2 ? `Volume ${audit.maxVol}` : `${audit.tripCount} SPPD`} dalam 1 BNU ${esc(tr.nomorBnu || '')})</span>
                </div>
                <span class="text-[10.5px] text-slate-500">Bukti Transpor tetap 1 lembar (klop BKU), SPPD otomatis mengikuti pilihan Anda.</span>
            </div>
            ${mismatchHtml}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button type="button" onclick="applyTransporSppdPattern('single_multi_day')" class="text-left p-2.5 rounded-xl border cursor-pointer transition ${!isMulti ? 'bg-[#0d5da6] text-white border-[#0d5da6] shadow-xs' : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'}">
                    <div class="font-bold text-xs flex items-center justify-between gap-1">
                        <span><i class="fa-regular fa-calendar-days mr-1.5"></i>1 Tempat, ${nTarget} Hari (1 SPPD)</span>
                        ${!isMulti ? '<span class="px-1.5 py-0.5 rounded bg-white/20 text-[9.5px]">Aktif</span>' : ''}
                    </div>
                    <div class="text-[10.5px] mt-0.5 ${!isMulti ? 'text-blue-100' : 'text-slate-500'}">Misal rapat/bimtek di tempat yang sama selama ${nTarget} hari → cetak 1 SPT + 1 SPPD (${nTarget} Hari).</div>
                </button>
                <button type="button" onclick="applyTransporSppdPattern('multi_sppd')" class="text-left p-2.5 rounded-xl border cursor-pointer transition ${isMulti ? 'bg-[#0d5da6] text-white border-[#0d5da6] shadow-xs' : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'}">
                    <div class="font-bold text-xs flex items-center justify-between gap-1">
                        <span><i class="fa-solid fa-map-location-dot mr-1.5"></i>${nTarget} Tempat Berbeda (${nTarget} SPPD)</span>
                        ${isMulti ? `<span class="px-1.5 py-0.5 rounded bg-white/20 text-[9.5px]">Aktif (${audit.tripCount} SPPD)</span>` : ''}
                    </div>
                    <div class="text-[10.5px] mt-0.5 ${isMulti ? 'text-blue-100' : 'text-slate-500'}">Misal hari 1 di SDN 5 Cikalong &amp; hari 2 di SDN 1 Cikalongwetan → cetak ${nTarget} SPPD &amp; Visum terpisah.</div>
                </button>
            </div>
        </div>`;
}

function renderTransporSppdCards() {
    const tr = getActiveTransporTrip();
    const wrap = document.getElementById('tr-sppd-cards-list');
    if (!tr || !wrap) return;
    const trips = ensureTransporSppdTrips(tr);
    const pts = Array.isArray(tr.participants) ? tr.participants : [];
    const isMulti = trips.length > 1;

    wrap.innerHTML = trips.map((st, idx) => {
        const days = countTransporTripDays(st.tanggal, st.tanggalKembali);
        const hasStamp = Boolean(typeof isValidVisumStampUrl === 'function' ? isValidVisumStampUrl(st.visumStamp) : st.visumStamp);
        const selNames = new Set((st.participantNames || []).map(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase()));
        const ptkCheckHtml = isMulti && pts.length > 0
            ? `<div class="pt-2 border-t border-slate-200/80 space-y-1">
                <div class="text-[10.5px] font-semibold text-slate-600">PTK yang berangkat pada SPPD #${idx + 1}:</div>
                <div class="flex flex-wrap gap-1.5">
                    ${pts.map(p => {
                        const checked = selNames.size === 0 || selNames.has(String(p.nama || '').replace(/\s+/g, ' ').trim().toUpperCase());
                        return `<label class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition ${checked ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-white border-slate-200 text-slate-500'}">
                            <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleTransporSppdTripParticipant(${idx}, '${esc(p.nama)}', this.checked)" class="accent-[#107c41] cursor-pointer">
                            <span>${esc(p.nama)}</span>
                        </label>`;
                    }).join('')}
                </div>
               </div>`
            : '';

        return `
        <div class="rounded-xl border ${isMulti ? 'border-blue-200 bg-slate-50/50' : 'border-slate-200 bg-white'} p-3 space-y-2.5 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80">
                <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md ${isMulti ? 'bg-[#0d5da6] text-white' : 'bg-slate-800 text-white'} font-bold text-[10.5px]">SPPD #${idx + 1}</span>
                    <span class="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10.5px]">${days} Hari</span>
                    <span class="font-mono text-[10px] text-slate-500 hidden sm:inline">No. ${esc(st.noUrut || '-')}</span>
                </div>
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="switchTransporSheet('visum', ${idx})" class="px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 border transition ${hasStamp ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'}" title="Upload / Atur TTD &amp; Cap Visum khusus SPPD #${idx + 1}">
                        <i class="fa-solid fa-stamp text-[10px]"></i><span>${hasStamp ? 'Cap OK' : 'Pasang Cap Visum'}</span>
                    </button>
                    ${isMulti ? `<button type="button" onclick="removeTransporSppdTrip(${idx})" class="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[10.5px] font-bold cursor-pointer" title="Hapus SPPD #${idx + 1}"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div class="sm:col-span-2">
                    <label class="block text-[10.5px] font-bold text-slate-700 mb-0.5">Tempat Tujuan ${isMulti ? `SPPD #${idx + 1}` : ''}</label>
                    <input type="text" id="tr-trip-tujuan-${idx}" list="tr-tujuan-presets" value="${esc(st.tempatTujuan || '')}" oninput="updateTransporSppdTripField(${idx}, 'tempatTujuan', this.value)" placeholder="Contoh: SDN 5 Cikalong / SDN 1 Cikalongwetan / KPC Bank BJB" class="w-full rounded-lg border ${!String(st.tempatTujuan || '').trim() ? 'border-amber-400 bg-amber-50/40' : 'border-slate-300 bg-white'} px-2.5 py-1.5 font-semibold text-slate-900 outline-none focus:border-[#0d5da6]">
                </div>
                <div class="sm:col-span-2">
                    <label class="block text-[10.5px] font-semibold text-slate-600 mb-0.5">Maksud / Acara Perjalanan</label>
                    <input type="text" value="${esc(st.maksud || '')}" oninput="updateTransporSppdTripField(${idx}, 'maksud', this.value)" placeholder="Contoh: Rapat Koordinasi Gugus / Pencairan Dana BOS" class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 outline-none focus:border-[#0d5da6]">
                </div>
                <div>
                    <label class="block text-[10.5px] font-semibold text-slate-600 mb-0.5">Tanggal Berangkat</label>
                    <input type="date" value="${esc(st.tanggal || '')}" onchange="updateTransporSppdTripField(${idx}, 'tanggal', this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold outline-none focus:border-[#0d5da6]">
                </div>
                <div>
                    <label class="block text-[10.5px] font-semibold text-slate-600 mb-0.5">Tanggal Kembali</label>
                    <input type="date" value="${esc(st.tanggalKembali || st.tanggal || '')}" onchange="updateTransporSppdTripField(${idx}, 'tanggalKembali', this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-semibold outline-none focus:border-[#0d5da6]">
                </div>
            </div>

            ${ptkCheckHtml}

            <details class="pt-1 text-[11px] text-slate-600">
                <summary class="cursor-pointer font-semibold text-slate-500 hover:text-slate-800 select-none">Nomor SPT/SPPD &amp; Tgl. Surat SPPD #${idx + 1} (otomatis)</summary>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                    <div>
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">No. Urut</label>
                        <input type="text" value="${esc(st.noUrut || '')}" oninput="updateTransporSppdTripField(${idx}, 'noUrut', this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold outline-none">
                    </div>
                    <div class="sm:col-span-2">
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Tgl. Surat SPT/SPPD</label>
                        <input type="date" value="${esc(st.tanggalSurat || st.tanggal || '')}" onchange="updateTransporSppdTripField(${idx}, 'tanggalSurat', this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 outline-none">
                    </div>
                    <div class="sm:col-span-3">
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Nomor SPT</label>
                        <input type="text" value="${esc(st.nomorSpt || '')}" oninput="updateTransporSppdTripField(${idx}, 'nomorSpt', this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[10.5px] outline-none">
                    </div>
                    <div class="sm:col-span-3">
                        <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Nomor SPPD</label>
                        <input type="text" value="${esc(st.nomorSppd || '')}" oninput="updateTransporSppdTripField(${idx}, 'nomorSppd', this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[10.5px] outline-none">
                    </div>
                </div>
            </details>
        </div>`;
    }).join('');
}

function applyTransporSppdPattern(mode) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    const pts = Array.isArray(tr.participants) ? tr.participants : [];
    const maxVol = Math.max(2, pts.reduce((m, p) => Math.max(m, Math.round(Number(p.volume) || 0)), 1));
    const endIso = trips[trips.length - 1]?.tanggalKembali || tr.tanggalKembali || tr.tanggal || '2026-01-02';
    const baseUrut = trips[0]?.noUrut || tr.noUrut || '038';
    const baseTujuan = trips[0]?.tempatTujuan || tr.tempatTujuan || '';
    const baseMaksud = trips[0]?.maksud || tr.maksud || 'Perjalanan Dinas Dalam Kota';
    const allNames = pts.map(p => p.nama).filter(Boolean);

    if (mode === 'single_multi_day') {
        const startIso = _stepWorkingDayIso(endIso, maxVol - 1);
        const days = countTransporTripDays(startIso, endIso);
        const kept = trips[0] || {};
        tr.sppdTrips = [{
            ...kept,
            id: kept.id || 'st-1',
            noUrut: baseUrut,
            nomorSpt: composeTransporDocNumber('SPT', baseUrut, startIso),
            nomorSppd: composeTransporDocNumber('SPPD', baseUrut, startIso),
            tanggal: startIso,
            tanggalSurat: startIso,
            tanggalKembali: endIso,
            lamaPerjalanan: `${days} Hari`,
            tempatTujuan: baseTujuan,
            maksud: baseMaksud,
            participantNames: allNames
        }];
        tr.sppdMode = 'single';
        _activeVisumTripIdx = 0;
        syncPrimaryFieldsFromTrips(tr);
        saveState();
        renderTransporTable();
        renderActiveTransporToMaster();
        renderTransporActivePrintSheets();
        toast(`Diatur ke 1 Tempat, ${days} Hari (${fmtDateId(startIso)} s.d. ${fmtDateId(endIso)}) — 1 SPPD!`, 'success');
        return;
    }

    // Mode multi_sppd: pecah menjadi N SPPD (masing-masing 1 Hari) dengan nomor surat berurutan
    const yr = String(endIso || appState.school?.tahun || '2026').slice(0, 4);
    const nextTrips = [];
    for (let i = 0; i < maxVol; i++) {
        const existing = trips[i];
        const stepBack = (maxVol - 1) - i;
        const tripIso = existing && trips.length >= maxVol
            ? (existing.tanggal || _stepWorkingDayIso(endIso, stepBack))
            : _stepWorkingDayIso(endIso, stepBack);
        const urut = i === 0
            ? baseUrut
            : (existing?.noUrut && existing.noUrut !== baseUrut
                ? existing.noUrut
                : _getNextUnusedTransporUrut(nextTrips[i - 1]?.noUrut || baseUrut, yr));
        // PTK dengan volume >= i+1 otomatis tercentang pada SPPD ke-(i+1)
        const ptkForTrip = pts
            .filter(p => (Number(p.volume) || 1) > i)
            .map(p => p.nama)
            .filter(Boolean);
        nextTrips.push({
            id: existing?.id || `st-${Date.now()}-${i + 1}`,
            noUrut: urut,
            nomorSpt: composeTransporDocNumber('SPT', urut, tripIso),
            nomorSppd: composeTransporDocNumber('SPPD', urut, tripIso),
            tanggal: tripIso,
            tanggalSurat: tripIso,
            tanggalKembali: tripIso,
            lamaPerjalanan: '1 Hari',
            tempatTujuan: existing ? (existing.tempatTujuan || '') : (i === 0 ? baseTujuan : ''),
            maksud: existing?.maksud || baseMaksud,
            participantNames: ptkForTrip.length > 0 ? ptkForTrip : allNames,
            visumStamp: existing?.visumStamp || '',
            visumStampSize: existing?.visumStampSize || 120,
            visumStampThickness: existing?.visumStampThickness || 0,
            visumStampOffsetX: existing?.visumStampOffsetX || 0,
            visumStampOffsetY: existing?.visumStampOffsetY || 0,
            visumStampLeft: existing ? existing.visumStampLeft !== false : true,
            visumStampRight: existing ? existing.visumStampRight !== false : true,
            visumStampBlend: existing ? existing.visumStampBlend !== false : true
        });
    }
    tr.sppdTrips = nextTrips;
    tr.sppdMode = 'multi';
    _activeVisumTripIdx = 0;
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast(`Berhasil dipecah menjadi ${maxVol} SPPD terpisah dalam BNU ${tr.nomorBnu}! Silakan isi Tempat Tujuan tiap SPPD.`, 'success');
    setTimeout(() => {
        const emptyIdx = nextTrips.findIndex(t => !String(t.tempatTujuan || '').trim());
        const focusEl = document.getElementById(`tr-trip-tujuan-${emptyIdx >= 0 ? emptyIdx : 0}`);
        if (focusEl) focusEl.focus();
    }, 80);
}

function addTransporSppdTrip() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    const last = trips[trips.length - 1] || {};
    const yr = String(last.tanggal || tr.tanggal || appState.school?.tahun || '2026').slice(0, 4);
    const nextUrut = _getNextUnusedTransporUrut(last.noUrut || tr.noUrut || '038', yr);
    const tripIso = tr.tanggal || last.tanggal || '2026-01-02';
    const allNames = (tr.participants || []).map(p => p.nama).filter(Boolean);
    trips.push({
        id: 'st-' + Date.now() + '-' + (trips.length + 1),
        noUrut: nextUrut,
        nomorSpt: composeTransporDocNumber('SPT', nextUrut, tripIso),
        nomorSppd: composeTransporDocNumber('SPPD', nextUrut, tripIso),
        tanggal: tripIso,
        tanggalSurat: tripIso,
        tanggalKembali: tripIso,
        lamaPerjalanan: '1 Hari',
        tempatTujuan: '',
        maksud: last.maksud || tr.maksud || 'Perjalanan Dinas Dalam Kota',
        participantNames: allNames,
        visumStamp: '',
        visumStampSize: 120,
        visumStampThickness: 0,
        visumStampOffsetX: 0,
        visumStampOffsetY: 0,
        visumStampLeft: true,
        visumStampRight: true,
        visumStampBlend: true
    });
    tr.sppdMode = trips.length > 1 ? 'multi' : 'single';
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast(`SPPD #${trips.length} ditambahkan (Nomor ${nextUrut}). Isi tempat tujuannya.`, 'success');
    setTimeout(() => document.getElementById(`tr-trip-tujuan-${trips.length - 1}`)?.focus(), 60);
}

function removeTransporSppdTrip(idx) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    if (trips.length <= 1) return;
    trips.splice(idx, 1);
    tr.sppdMode = trips.length > 1 ? 'multi' : 'single';
    if (_activeVisumTripIdx >= trips.length) _activeVisumTripIdx = Math.max(0, trips.length - 1);
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast('SPPD dihapus dari daftar perjalanan.', 'info');
}

function updateTransporSppdTripField(idx, field, val) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    const st = trips[idx];
    if (!st) return;
    st[field] = val;
    if (field === 'tanggal') {
        if (!st.tanggalKembali || st.tanggalKembali < val) st.tanggalKembali = val;
        st.tanggalSurat = val;
        st.lamaPerjalanan = `${countTransporTripDays(st.tanggal, st.tanggalKembali)} Hari`;
        st.nomorSpt = composeTransporDocNumber('SPT', st.noUrut || tr.noUrut, val);
        st.nomorSppd = composeTransporDocNumber('SPPD', st.noUrut || tr.noUrut, val);
    } else if (field === 'tanggalKembali') {
        if (st.tanggal && val && val < st.tanggal) st.tanggal = val;
        st.lamaPerjalanan = `${countTransporTripDays(st.tanggal, st.tanggalKembali)} Hari`;
    } else if (field === 'noUrut') {
        const dt = st.tanggalSurat || st.tanggal || tr.tanggal;
        st.nomorSpt = composeTransporDocNumber('SPT', val, dt);
        st.nomorSppd = composeTransporDocNumber('SPPD', val, dt);
    }
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    renderTransporTable();
    renderTransporStatusAndPatternBanner();
    if (field === 'tanggal' || field === 'tanggalKembali') {
        renderTransporSppdCards();
        renderAllMonthBars();
    }
    renderTransporActivePrintSheets();
}

function toggleTransporSppdTripParticipant(tripIdx, nama, checked) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    const st = trips[tripIdx];
    if (!st) return;
    const normKey = String(nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
    let cur = Array.isArray(st.participantNames) ? st.participantNames.slice() : [];
    if (cur.length === 0) cur = (tr.participants || []).map(p => p.nama);
    if (checked) {
        if (!cur.some(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase() === normKey)) {
            cur.push(nama);
        }
    } else {
        cur = cur.filter(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase() !== normKey);
        if (cur.length === 0) {
            toast('Minimal 1 PTK harus dipilih pada setiap SPPD.', 'error');
            renderTransporSppdCards();
            return;
        }
    }
    st.participantNames = cur;
    saveState();
    renderTransporStatusAndPatternBanner();
    renderTransporSppdCards();
    renderTransporActivePrintSheets();
}

function syncTransporVolumesFromSppd() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const audit = computeTransporSppdAudit(tr);
    audit.perPtk.forEach(item => {
        if (tr.participants[item.idx] && item.sppdDays > 0) {
            tr.participants[item.idx].volume = item.sppdDays;
        }
    });
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast('Volume Bukti Transpor disamakan otomatis dengan total hari SPPD!', 'success');
}

function moveTransporPtkUp(idx) {
    const tr = getActiveTransporTrip();
    if (!tr || !Array.isArray(tr.participants) || idx <= 0 || idx >= tr.participants.length) return;
    const tmp = tr.participants[idx - 1];
    tr.participants[idx - 1] = tr.participants[idx];
    tr.participants[idx] = tmp;
    saveState();
    renderTransporPtkTable();
    renderTransporSppdCards();
    renderTransporActivePrintSheets();
    toast(`${tr.participants[idx - 1].nama} dipindahkan naik${idx - 1 === 0 ? ' (menjadi Pemegang SPPD Utama)' : ''}.`, 'info');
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
        renderTransporStatusAndPatternBanner();
        syncVisumStampControls();
        return;
    }
    ensureTransporSppdTrips(tr);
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
    renderTransporStatusAndPatternBanner();
    renderTransporSppdCards();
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
            : `<button type="button" onclick="moveTransporPtkUp(${idx})" title="Naikkan urutan (baris #1 jadi Pemegang SPPD Utama)" class="text-[9px] font-semibold text-slate-500 hover:text-[#0d5da6] cursor-pointer">↑ Pengikut</button>`;
        return `
        <tr class="bg-white">
            <td class="p-1 text-center font-bold text-slate-600"><div>${idx + 1}</div>${roleBadge}</td>
            <td class="p-0"><input type="text" value="${esc(p.nama)}" oninput="updateTransporPtkField(${idx},'nama',this.value)" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(p.nip)}" oninput="updateTransporPtkField(${idx},'nip',this.value)" class="excel-cell-input text-center font-mono text-[11px]"></td>
            <td class="p-0"><input type="text" value="${esc(p.pangkat)}" oninput="updateTransporPtkField(${idx},'pangkat',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(p.jabatan)}" oninput="updateTransporPtkField(${idx},'jabatan',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="number" min="1" step="1" value="${esc(p.volume)}" oninput="updateTransporPtkField(${idx},'volume',parseFloat(this.value)||0)" class="excel-cell-input text-center font-bold text-[#0d5da6]"></td>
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
    renderTransporStatusAndPatternBanner();
}

function addTransporTrip() {
    const actMk = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : getMonthKeyFromIso(new Date().toISOString().slice(0, 10));
    const today = /^\d{4}-\d{2}$/.test(actMk) ? `${actMk}-15` : new Date().toISOString().slice(0, 10);
    const sc = appState.school;
    const yr = today.slice(0, 4);
    const noUrut = _getNextUnusedTransporUrut(String(37 + (appState.transporItems || []).length), yr);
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
        sppdMode: 'single',
        sppdTrips: [],
        visumStamp: '',
        visumStampSize: 120,
        visumStampThickness: 0,
        visumStampOffsetX: 0,
        visumStampOffsetY: 0,
        visumStampLeft: true,
        visumStampRight: true,
        visumStampBlend: true
    };
    ensureTransporSppdTrips(newTr);
    if (typeof clearActiveBnuFocus === 'function') clearActiveBnuFocus(false);
    if (!Array.isArray(appState.transporItems)) appState.transporItems = [];
    appState.transporItems.push(newTr);
    appState.activeTransporIndex = appState.transporItems.length - 1;
    _activeVisumTripIdx = 0;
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
    _activeVisumTripIdx = 0;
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
    const trips = ensureTransporSppdTrips(tr);
    tr[field] = val;
    if (field === 'tanggal') tr.bulanKey = getMonthKeyFromIso(val);
    if (trips[0] && ['tanggal', 'tanggalSurat', 'tanggalKembali', 'noUrut', 'nomorSpt', 'nomorSppd', 'maksud', 'tempatTujuan', 'lamaPerjalanan'].includes(field)) {
        trips[0][field] = val;
    }
    if (field === 'nomorBnu') {
        const badge = document.getElementById('tr-active-bnu-badge');
        if (badge) badge.textContent = val || 'BNU';
    }
    saveState();
    if (field === 'tanggal') renderAllMonthBars();
    renderTransporTable();
    updateActiveTransporTotalSummary();
    renderTransporSppdCards();
    renderTransporActivePrintSheets();
}

function setTransporJudulPreset(kind) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    if (kind === 'bank') {
        tr.judulDaftar = 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS BENDAHARA KE BANK';
        tr.tempatTujuan = 'KPC BANK BJB UNIT CIKALONGWETAN';
        tr.maksud = 'Perjalanan dinas urusan pencairan & administrasi dana BOS di Bank BJB';
    } else {
        tr.judulDaftar = 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS KOORDINASI GUGUS / KECAMATAN';
        tr.tempatTujuan = `KORDIK / GUGUS ${(appState.school.kecamatan || '').toUpperCase()}`;
        tr.maksud = `Koordinasi Tingkat Gugus / Kecamatan ${appState.school.kecamatan || ''}`.trim();
    }
    if (trips[0]) {
        trips[0].tempatTujuan = tr.tempatTujuan;
        trips[0].maksud = tr.maksud;
    }
    saveState();
    renderTransporTable();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
}

function syncActiveTransporDates() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    trips.forEach(st => {
        const base = st.tanggal || tr.tanggal || new Date().toISOString().slice(0, 10);
        st.tanggalSurat = base;
        st.tanggalKembali = base;
        st.lamaPerjalanan = '1 Hari';
    });
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast('Tanggal Berangkat, Surat SPT/SPPD & Kembali disamakan.', 'success');
}

function autoComposeTransporNumbers() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    const startUrut = parseInt(String(document.getElementById('tr-no-urut')?.value || trips[0]?.noUrut || tr.noUrut || '038').replace(/\D+/g, ''), 10) || 38;
    trips.forEach((st, idx) => {
        const u = String(startUrut + idx).padStart(3, '0');
        const dt = st.tanggalSurat || st.tanggal || tr.tanggal || new Date().toISOString().slice(0, 10);
        st.noUrut = u;
        st.nomorSpt = composeTransporDocNumber('SPT', u, dt);
        st.nomorSppd = composeTransporDocNumber('SPPD', u, dt);
    });
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    renderActiveTransporToMaster();
    renderTransporActivePrintSheets();
    toast(`Nomor SPT & SPPD (${trips.length} perjalanan) disusun berurutan otomatis!`, 'success');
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
    const names = tr.participants.map(p => p.nama);
    ensureTransporSppdTrips(tr).forEach(st => { st.participantNames = names.slice(); });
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
    const trips = ensureTransporSppdTrips(tr);
    if (trips[0] && Array.isArray(trips[0].participantNames)) {
        trips[0].participantNames.push(emp.nama || '-');
    }
    saveState();
    renderTransporTable();
    renderTransporPtkTable();
    renderTransporSppdCards();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function addTransporPtkRow() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const tarif = Number(appState.transporConfig?.tarifDefault) || 75000;
    if (!Array.isArray(tr.participants)) tr.participants = [];
    const newNama = 'NAMA PTK BARU';
    tr.participants.push({ nama: newNama, nip: '-', pangkat: '-', jabatan: 'GURU', volume: 1, satuan: 'Perjalanan', tarif });
    const trips = ensureTransporSppdTrips(tr);
    if (trips[0] && Array.isArray(trips[0].participantNames)) {
        trips[0].participantNames.push(newNama);
    }
    saveState();
    renderTransporTable();
    renderTransporPtkTable();
    renderTransporSppdCards();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function autoSyncTransporSppdToVolume(tr, changedPtkIdx = -1) {
    if (!tr) return false;
    const pts = Array.isArray(tr.participants) ? tr.participants : [];
    if (pts.length === 0) return false;
    const trips = ensureTransporSppdTrips(tr);
    const maxVol = Math.min(20, pts.reduce((m, p) => Math.max(m, Math.round(Number(p.volume) || 0)), 0));
    if (maxVol < 1) return false;

    const allNames = pts.map(p => p.nama).filter(Boolean);
    const baseEndIso = trips[trips.length - 1]?.tanggalKembali || trips[trips.length - 1]?.tanggal || tr.tanggal || '2026-01-02';
    const yr = String(baseEndIso || appState.school?.tahun || '2026').slice(0, 4);
    let changed = false;

    // 1. Jika sedang dalam mode Multi-SPPD (atau jumlah kartu SPPD > 1):
    //    otomatis pangkas kartu berlebih saat Jml Perj. diturunkan, atau tambah saat dinaikkan.
    if (trips.length > 1 || tr.sppdMode === 'multi') {
        if (trips.length > maxVol) {
            tr.sppdTrips = trips.slice(0, maxVol);
            changed = true;
        } else if (trips.length < maxVol) {
            const nextTrips = trips.slice();
            for (let i = trips.length; i < maxVol; i++) {
                const prev = nextTrips[i - 1] || {};
                const urut = _getNextUnusedTransporUrut(prev.noUrut || tr.noUrut || '038', yr);
                const tripIso = tr.tanggal || prev.tanggal || baseEndIso;
                const ptkForTrip = pts.filter(p => (Number(p.volume) || 1) > i).map(p => p.nama).filter(Boolean);
                nextTrips.push({
                    id: `st-${Date.now()}-${i + 1}`,
                    noUrut: urut,
                    nomorSpt: composeTransporDocNumber('SPT', urut, tripIso),
                    nomorSppd: composeTransporDocNumber('SPPD', urut, tripIso),
                    tanggal: tripIso,
                    tanggalSurat: tripIso,
                    tanggalKembali: tripIso,
                    lamaPerjalanan: '1 Hari',
                    tempatTujuan: '',
                    maksud: prev.maksud || tr.maksud || 'Perjalanan Dinas Dalam Kota',
                    participantNames: ptkForTrip.length > 0 ? ptkForTrip : allNames.slice(),
                    visumStamp: '',
                    visumStampSize: 120,
                    visumStampThickness: 0,
                    visumStampOffsetX: 0,
                    visumStampOffsetY: 0,
                    visumStampLeft: true,
                    visumStampRight: true,
                    visumStampBlend: true
                });
            }
            tr.sppdTrips = nextTrips;
            changed = true;
        }

        const finalTrips = tr.sppdTrips;
        tr.sppdMode = finalTrips.length > 1 ? 'multi' : 'single';
        if (finalTrips.length === 1) {
            finalTrips[0].tanggalKembali = finalTrips[0].tanggal || tr.tanggal;
            finalTrips[0].lamaPerjalanan = '1 Hari';
            finalTrips[0].participantNames = allNames.slice();
        } else if (changedPtkIdx >= 0 && pts[changedPtkIdx]) {
            // Sinkronkan keikutsertaan PTK yang volumenya diubah agar tetap klop antar-SPPD
            const pTarget = pts[changedPtkIdx];
            const pName = pTarget.nama || '';
            const pKey = String(pName).replace(/\s+/g, ' ').trim().toUpperCase();
            const pVol = Math.max(1, Math.round(Number(pTarget.volume) || 1));
            if (pKey) {
                finalTrips.forEach((st, tIdx) => {
                    let cur = Array.isArray(st.participantNames) && st.participantNames.length > 0
                        ? st.participantNames.slice()
                        : allNames.slice();
                    const has = cur.some(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase() === pKey);
                    if (tIdx < pVol && !has) {
                        cur.push(pName);
                        st.participantNames = cur;
                        changed = true;
                    } else if (tIdx >= pVol && has && cur.length > 1) {
                        st.participantNames = cur.filter(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase() !== pKey);
                        changed = true;
                    }
                });
            }
        }
        if (_activeVisumTripIdx >= finalTrips.length) {
            _activeVisumTripIdx = Math.max(0, finalTrips.length - 1);
        }
    } else if (trips.length === 1) {
        // 2. Jika sedang dalam mode 1 SPPD Multi-Hari (misal 1 Tempat, 4 Hari → diturunkan jadi 2 atau 1):
        //    otomatis sesuaikan rentang tanggal & lamaPerjalanan agar tetap klop.
        const st0 = trips[0];
        const curDays = countTransporTripDays(st0.tanggal, st0.tanggalKembali);
        if (curDays > 1 && curDays !== maxVol) {
            const endIso = st0.tanggalKembali || st0.tanggal || tr.tanggal || '2026-01-02';
            const startIso = maxVol > 1 ? _stepWorkingDayIso(endIso, maxVol - 1) : endIso;
            const days = countTransporTripDays(startIso, endIso);
            st0.tanggal = startIso;
            st0.tanggalSurat = startIso;
            st0.tanggalKembali = endIso;
            st0.lamaPerjalanan = `${days} Hari`;
            st0.nomorSpt = composeTransporDocNumber('SPT', st0.noUrut || tr.noUrut, startIso);
            st0.nomorSppd = composeTransporDocNumber('SPPD', st0.noUrut || tr.noUrut, startIso);
            changed = true;
        }
    }

    if (changed) syncPrimaryFieldsFromTrips(tr);
    return changed;
}

function updateTransporPtkField(idx, field, val) {
    const tr = getActiveTransporTrip();
    if (!tr || !tr.participants || !tr.participants[idx]) return;
    const oldName = String(tr.participants[idx].nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
    tr.participants[idx][field] = val;
    if (field === 'nama' && oldName) {
        ensureTransporSppdTrips(tr).forEach(st => {
            if (Array.isArray(st.participantNames)) {
                st.participantNames = st.participantNames.map(n =>
                    String(n || '').replace(/\s+/g, ' ').trim().toUpperCase() === oldName ? val : n
                );
            }
        });
    }
    if (field === 'volume' || field === 'tarif') {
        const jml = Math.round((Number(tr.participants[idx].volume) || 0) * (Number(tr.participants[idx].tarif) || 0));
        const cell = document.getElementById(`tr-ptk-jml-${idx}`);
        if (cell) cell.textContent = fmtRp(jml, false);
    }
    let sppdSynced = false;
    if (field === 'volume' && Number(val) >= 1) {
        sppdSynced = autoSyncTransporSppdToVolume(tr, idx);
    }
    saveState();
    renderTransporTable();
    if (field === 'nama' || field === 'volume' || sppdSynced) renderTransporSppdCards();
    updateActiveTransporTotalSummary();
    renderTransporActivePrintSheets();
}

function deleteTransporPtk(idx) {
    const tr = getActiveTransporTrip();
    if (!tr || !Array.isArray(tr.participants)) return;
    const removed = tr.participants[idx];
    const remKey = String(removed?.nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
    tr.participants.splice(idx, 1);
    if (remKey) {
        ensureTransporSppdTrips(tr).forEach(st => {
            if (Array.isArray(st.participantNames)) {
                st.participantNames = st.participantNames.filter(n => String(n || '').replace(/\s+/g, ' ').trim().toUpperCase() !== remKey);
            }
        });
    }
    autoSyncTransporSppdToVolume(tr, -1);
    saveState();
    renderTransporTable();
    renderTransporPtkTable();
    renderTransporSppdCards();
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

function getActiveVisumTripObj(tr) {
    if (!tr) return { trip: null, trips: [], idx: 0 };
    const trips = ensureTransporSppdTrips(tr);
    if (_activeVisumTripIdx < 0 || _activeVisumTripIdx >= trips.length) _activeVisumTripIdx = 0;
    return { trip: trips[_activeVisumTripIdx], trips, idx: _activeVisumTripIdx };
}

function selectActiveVisumTripIndex(idx) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const trips = ensureTransporSppdTrips(tr);
    _activeVisumTripIdx = Math.max(0, Math.min(trips.length - 1, parseInt(idx, 10) || 0));
    syncVisumStampControls();
}

function syncVisumStampControls() {
    const tr = getActiveTransporTrip();
    const { trip: target, trips, idx: curIdx } = getActiveVisumTripObj(tr);
    const pickerWrap = document.getElementById('visum-trip-selector-bar');
    if (pickerWrap) {
        if (trips.length > 1) {
            pickerWrap.classList.remove('hidden');
            pickerWrap.innerHTML = `<span class="text-[11px] font-bold text-slate-600 shrink-0">Pilih SPPD untuk Cap Visum:</span>` +
                trips.map((st, i) => {
                    const on = i === curIdx;
                    const ok = isValidVisumStampUrl(st.visumStamp);
                    return `<button type="button" onclick="selectActiveVisumTripIndex(${i})" class="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 border transition ${on ? 'bg-[#0d5da6] text-white border-[#0d5da6] shadow-xs' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'}">
                        <span>SPPD #${i + 1}: ${esc(st.tempatTujuan || '(Belum diisi)')}</span>
                        ${ok ? `<i class="fa-solid fa-circle-check text-[10px] ${on ? 'text-emerald-200' : 'text-emerald-600'}"></i>` : ''}
                    </button>`;
                }).join('');
        } else {
            pickerWrap.classList.add('hidden');
            pickerWrap.innerHTML = '';
        }
    }

    const hasStamp = Boolean(target && isValidVisumStampUrl(target.visumStamp));
    const size = target && Number.isFinite(Number(target.visumStampSize)) ? Math.max(40, Math.min(260, Number(target.visumStampSize))) : 120;
    const thickness = target && Number.isFinite(Number(target.visumStampThickness)) ? Math.max(-5, Math.min(5, Math.round(Number(target.visumStampThickness)))) : 0;
    const offX = target && Number.isFinite(Number(target.visumStampOffsetX)) ? Math.max(-100, Math.min(100, Number(target.visumStampOffsetX))) : 0;
    const offY = target && Number.isFinite(Number(target.visumStampOffsetY)) ? Math.max(-80, Math.min(80, Number(target.visumStampOffsetY))) : 0;
    const showLeft = target ? target.visumStampLeft !== false : true;
    const showRight = target ? target.visumStampRight !== false : true;
    const useBlend = target ? target.visumStampBlend !== false : true;

    const thumb = document.getElementById('visum-stamp-thumb');
    if (thumb) {
        thumb.innerHTML = hasStamp
            ? `<img src="${esc(target.visumStamp)}" alt="TTD &amp; Cap Visum" class="w-full h-full object-contain">`
            : 'Kosong';
    }
    const masterBadge = document.getElementById('tr-master-visum-badge');
    if (masterBadge) {
        const stampedCount = trips.filter(st => isValidVisumStampUrl(st.visumStamp)).length;
        masterBadge.textContent = stampedCount > 0 ? (trips.length > 1 ? `${stampedCount}/${trips.length} SPPD Terpasang` : 'Terpasang') : 'Belum diupload';
        masterBadge.className = stampedCount > 0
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
    const { trip: target, idx } = getActiveVisumTripObj(tr);
    const r = new FileReader();
    r.onload = (ev) => {
        compressVisumStampDataUrl(ev.target.result, (compressedUrl) => {
            target.visumStamp = compressedUrl;
            if (!Number.isFinite(Number(target.visumStampSize))) target.visumStampSize = 120;
            if (!Number.isFinite(Number(target.visumStampThickness))) target.visumStampThickness = 0;
            if (!Number.isFinite(Number(target.visumStampOffsetX))) target.visumStampOffsetX = 0;
            if (!Number.isFinite(Number(target.visumStampOffsetY))) target.visumStampOffsetY = 0;
            if (typeof target.visumStampLeft !== 'boolean') target.visumStampLeft = true;
            if (typeof target.visumStampRight !== 'boolean') target.visumStampRight = true;
            if (typeof target.visumStampBlend !== 'boolean') target.visumStampBlend = true;
            syncPrimaryFieldsFromTrips(tr);
            saveState();
            syncVisumStampControls();
            renderTransporSppdCards();
            renderTransporActivePrintSheets();
            inp.value = '';
            toast(`Gambar TTD & Cap Visum terpasang untuk SPPD #${idx + 1} (${target.tempatTujuan || tr.nomorBnu})!`, 'success');
        });
    };
    r.readAsDataURL(f);
}

function updateVisumStampSetting(prop, val) {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const { trip: target } = getActiveVisumTripObj(tr);
    if (!target) return;
    target[prop] = val;
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    syncVisumStampControls();
    renderTransporActivePrintSheets();
}

function resetVisumStampSettings() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const { trip: target } = getActiveVisumTripObj(tr);
    if (!target) return;
    target.visumStampSize = 120;
    target.visumStampThickness = 0;
    target.visumStampOffsetX = 0;
    target.visumStampOffsetY = 0;
    target.visumStampLeft = true;
    target.visumStampRight = true;
    target.visumStampBlend = true;
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    syncVisumStampControls();
    renderTransporActivePrintSheets();
    toast('Ukuran & posisi TTD + Cap Visum dikembalikan ke default.', 'info');
}

function clearVisumStamp() {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const { trip: target } = getActiveVisumTripObj(tr);
    if (!target) return;
    target.visumStamp = '';
    syncPrimaryFieldsFromTrips(tr);
    saveState();
    syncVisumStampControls();
    renderTransporSppdCards();
    renderTransporActivePrintSheets();
    toast('Gambar TTD & Cap Visum dihapus dari SPPD ini.', 'info');
}

function applyVisumStampToMatchingTrips(scope = 'same') {
    const tr = getActiveTransporTrip();
    if (!tr) return;
    const { trip: srcTrip } = getActiveVisumTripObj(tr);
    if (!srcTrip || !srcTrip.visumStamp) {
        toast('Upload gambar TTD & Cap Visum terlebih dahulu.', 'error');
        return;
    }
    const srcTujuan = String(srcTrip.tempatTujuan || '').trim().toUpperCase();
    let count = 0;
    (appState.transporItems || []).forEach(t => {
        const tTrips = ensureTransporSppdTrips(t);
        tTrips.forEach(st => {
            if (t.id === tr.id && st.id === srcTrip.id) return;
            const match = scope === 'all' || (srcTujuan && String(st.tempatTujuan || '').trim().toUpperCase() === srcTujuan);
            if (!match) return;
            st.visumStamp = srcTrip.visumStamp;
            st.visumStampSize = srcTrip.visumStampSize;
            st.visumStampThickness = srcTrip.visumStampThickness;
            st.visumStampOffsetX = srcTrip.visumStampOffsetX;
            st.visumStampOffsetY = srcTrip.visumStampOffsetY;
            st.visumStampLeft = srcTrip.visumStampLeft;
            st.visumStampRight = srcTrip.visumStampRight;
            st.visumStampBlend = srcTrip.visumStampBlend;
            count++;
        });
        syncPrimaryFieldsFromTrips(t);
    });
    saveState();
    renderTransporSppdCards();
    renderTransporActivePrintSheets();
    if (scope === 'all') {
        toast(count > 0 ? `TTD & Cap Visum diterapkan ke ${count} lembar SPPD lainnya!` : 'Tidak ada SPPD lain untuk diperbarui.', count > 0 ? 'success' : 'info');
    } else {
        toast(count > 0 ? `TTD & Cap Visum diterapkan ke ${count} SPPD dengan tujuan sama (${srcTrip.tempatTujuan})!` : `Tidak ada SPPD lain dengan tujuan "${srcTrip.tempatTujuan || '-'}".`, count > 0 ? 'success' : 'info');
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
        const trips = ensureTransporSppdTrips(tr);
        const html = typeof buildTransporFullPaketHtml === 'function'
            ? buildTransporFullPaketHtml(tr)
            : (buildTransporBuktiDoc(tr) + buildTransporSptDoc(tr) + buildTransporSppdDoc(tr) + buildTransporVisumDoc(tr));
        showUniversalPreview(html, 'mixed', `Paket Lengkap Transpor + ${trips.length} SPPD - ${tr.nomorBnu} (${appState.paperSize})`);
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
    const trips = ensureTransporSppdTrips(tr);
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

    const sptRows = [];
    trips.forEach((st, tIdx) => {
        const tPts = getParticipantsForSppdTrip(tr, st);
        const rentang = (st.tanggalKembali && st.tanggalKembali !== st.tanggal)
            ? `${fmtDateId(st.tanggal)} s.d. ${fmtDateId(st.tanggalKembali)} (${st.lamaPerjalanan || '1 Hari'})`
            : `${fmtDateId(st.tanggal)} (${st.lamaPerjalanan || '1 Hari'})`;
        sptRows.push([`SPPD #${tIdx + 1} — SURAT PERINTAH TUGAS`, `Nomor SPT: ${st.nomorSpt}`]);
        sptRows.push(['Tujuan / Maksud', `${st.tempatTujuan || '-'} (${st.maksud || '-'})`]);
        sptRows.push(['Tanggal & Lama', rentang]);
        sptRows.push(['Nomor SPPD', st.nomorSppd]);
        sptRows.push(['No', 'Nama PTK', 'NIP', 'Pangkat/Gol', 'Jabatan', 'Peran SPPD']);
        tPts.forEach((p, i) => {
            sptRows.push([i + 1, p.nama, p.nip, p.pangkat, p.jabatan, i === 0 ? 'Utama' : 'Pengikut']);
        });
        sptRows.push([]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sptRows), 'SPT_DAN_SPPD');

    XLSX.writeFile(wb, `Transpor_SPPD_${(tr.nomorBnu || 'BNU').replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
    toast(`File Excel Transpor + ${trips.length} SPPD berhasil diunduh!`, 'success');
}
