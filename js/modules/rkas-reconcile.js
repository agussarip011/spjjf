// ==================== REKONSILIASI RKAS TAHUNAN VS BKU TAHUNAN & DETEKSI DANA MENGENDAP ====================
let _rkasRecSubView = 'kegiatan'; // 'kegiatan' | 'rincian' | 'bulanan'
let _rkasRecStatusFilter = 'unspent'; // 'unspent' | 'zero' | 'partial' | 'over' | 'done' | 'all'
let _rkasRecExpandedProgs = new Set();

const RKAS_MONTH_NAMES_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function normRkasProgCode(code) {
    const raw = String(code || '').trim().replace(/,/g, '.').replace(/\s+/g, '');
    if (!raw) return '';
    const parts = raw.split('.').filter(Boolean);
    if (parts.length < 2) return raw.endsWith('.') ? raw : (raw + '.');
    return parts.map(p => (/^\d+$/.test(p) ? p.padStart(2, '0') : p)).join('.') + '.';
}

function normRkasRekCode(code) {
    return String(code || '').replace(/\s+/g, '').replace(/\.$/, '').trim();
}

function stripRkasItemNumberPrefix(uraian) {
    return String(uraian || '')
        .replace(/^\s*\d{1,3}(?:\.\.\d{1,3})?\.\s*/, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function normRkasItemMatchKey(uraian) {
    return stripRkasItemNumberPrefix(uraian)
        .replace(/\bDraft\b/gi, ' ')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function ensureRkasRincianState() {
    const curYear = String(appState?.school?.tahun || '2026').trim();
    if (!appState.rkasRincian || typeof appState.rkasRincian !== 'object' || !Array.isArray(appState.rkasRincian.items)) {
        if (curYear === '2026' && typeof getDefaultRkasRincian2026 === 'function') {
            appState.rkasRincian = getDefaultRkasRincian2026();
        } else {
            appState.rkasRincian = {
                tahun: curYear,
                pagu: Number(appState?.rkas12?.pagu) || 0,
                sourceLabel: `Belum ada Rincian Kertas Kerja TA ${curYear}`,
                hasMonthlyColumns: false,
                monthlyTargets: {},
                kegiatan: [],
                items: []
            };
        }
    }
    const rr = appState.rkasRincian;
    if (!Array.isArray(rr.kegiatan)) rr.kegiatan = [];
    if (!Array.isArray(rr.items)) rr.items = [];
    if (!rr.monthlyTargets || typeof rr.monthlyTargets !== 'object') rr.monthlyTargets = {};
    if (!Number.isFinite(Number(rr.pagu))) rr.pagu = 0;
    if (!rr.tahun) rr.tahun = curYear;
    if (typeof rr.schoolNpsn !== 'string') rr.schoolNpsn = '';
    if (typeof rr.schoolName !== 'string') rr.schoolName = '';
    if (!rr.sourceLabel) rr.sourceLabel = `Kertas Kerja RKAS TA ${rr.tahun}`;
    return rr;
}

function _calcTokenSimilarity(keyA, keyB) {
    if (!keyA || !keyB) return 0;
    if (keyA === keyB) return 1;
    const tokFilter = w => w.length >= 2 || /^\d+$/.test(w);
    const setA = new Set(keyA.split(' ').filter(tokFilter));
    const setB = new Set(keyB.split(' ').filter(tokFilter));
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    setA.forEach(w => { if (setB.has(w)) inter++; });
    const union = setA.size + setB.size - inter;
    const jaccard = union > 0 ? (inter / union) : 0;
    if (keyA.length >= 8 && keyB.length >= 8 && (keyA.includes(keyB) || keyB.includes(keyA))) {
        return Math.max(jaccard, 0.90);
    }
    return jaccard;
}

function _getBankSnapshotFromLedger(yearStr) {
    const ledger = Array.isArray(appState?.bkuLedger) ? appState.bkuLedger : [];
    const drafts = Array.isArray(appState?.drafts) ? appState.drafts : [];
    const yr = String(yearStr || appState?.school?.tahun || '2026').trim();
    let totalDanaMasuk = 0;
    let saldoAkhirBku = 0;
    const monthlyLedger = {};
    for (let m = 1; m <= 12; m++) {
        const mk = `${yr}-${String(m).padStart(2, '0')}`;
        monthlyLedger[mk] = {
            monthIndex: m,
            monthKey: mk,
            monthName: RKAS_MONTH_NAMES_ID[m - 1],
            penerimaanBos: 0,
            belanjaBku: 0,
            bnuSet: new Set(),
            endSaldo: null,
            hasRows: false
        };
    }
    let runningLastSaldo = 0;
    ledger.forEach(row => {
        const mk = row.bulanKey || (typeof getMonthKeyFromIso === 'function' ? getMonthKeyFromIso(row.tanggal) : '');
        const uLow = String(row.uraian || '').toLowerCase();
        const pen = Math.max(0, Math.round(Number(row.penerimaan) || 0));
        const sld = Math.round(Number(row.saldo) || 0);
        const isInternalShift = /pergeseran\s+uang|tarik\s+tunai|setor\s+tunai/i.test(uLow);
        const isTaxRow = row.rowType === 'pajak' || /^(terima|setor|pungut)\s+(pajak|ppn|pph|ssp\b|pb1)/i.test(uLow);
        const isSaldoCarry = /^saldo\s+(bank|tunai|awal|kas)/i.test(uLow);
        if (pen > 0 && !isInternalShift && !isTaxRow) {
            if (!isSaldoCarry || mk.endsWith('-01')) {
                totalDanaMasuk += pen;
                if (monthlyLedger[mk]) monthlyLedger[mk].penerimaanBos += pen;
            }
        }
        if (monthlyLedger[mk]) {
            monthlyLedger[mk].hasRows = true;
            monthlyLedger[mk].endSaldo = sld;
        }
        runningLastSaldo = sld;
    });
    drafts.forEach(d => {
        const mk = d.bulanKey || (typeof getMonthKeyFromIso === 'function' ? getMonthKeyFromIso(d.tanggal) : '');
        const amt = Math.max(0, Math.round(Number(d.jumlah) || 0));
        if (monthlyLedger[mk] && amt > 0) {
            monthlyLedger[mk].belanjaBku += amt;
            if (d.noBukti) monthlyLedger[mk].bnuSet.add(String(d.noBukti).trim());
        }
    });
    const totalBelanjaBku = drafts.reduce((s, d) => s + Math.max(0, Math.round(Number(d?.jumlah) || 0)), 0);
    if (ledger.length > 0) {
        saldoAkhirBku = runningLastSaldo;
    } else {
        const fallbackPagu = Number(appState?.rkasRincian?.pagu || appState?.rkas12?.pagu || 0);
        totalDanaMasuk = fallbackPagu;
        saldoAkhirBku = Math.max(0, fallbackPagu - totalBelanjaBku);
    }
    let carrySaldo = 0;
    const months = [];
    for (let m = 1; m <= 12; m++) {
        const mk = `${yr}-${String(m).padStart(2, '0')}`;
        const slot = monthlyLedger[mk];
        if (slot.endSaldo !== null) {
            carrySaldo = slot.endSaldo;
        } else {
            carrySaldo = carrySaldo + slot.penerimaanBos - slot.belanjaBku;
        }
        months.push({
            monthIndex: m,
            monthKey: mk,
            monthName: slot.monthName,
            penerimaanBos: slot.penerimaanBos,
            belanjaBku: slot.belanjaBku,
            bnuCount: slot.bnuSet.size,
            hasActivity: slot.hasRows || slot.belanjaBku > 0,
            endSaldo: slot.hasRows || slot.belanjaBku > 0 || slot.penerimaanBos > 0 ? carrySaldo : carrySaldo
        });
    }
    return { totalDanaMasuk, totalBelanjaBku, saldoAkhirBku, months };
}

function computeRkasVsBkuReconciliation() {
    const rr = ensureRkasRincianState();
    const drafts = Array.isArray(appState?.drafts) ? appState.drafts : [];
    const yr = String(rr.tahun || appState?.school?.tahun || '2026').trim();
    const bank = _getBankSnapshotFromLedger(yr);
    const kegMetaMap = {};
    (rr.kegiatan || []).forEach(k => {
        const code = normRkasProgCode(k.kode);
        if (!code) return;
        kegMetaMap[code] = {
            kode: code,
            nama: String(k.nama || '').trim() || `Kegiatan ${code}`,
            operasi: Math.max(0, Math.round(Number(k.operasi) || 0)),
            modal: Math.max(0, Math.round(Number(k.modal) || 0)),
            jumlah: Math.max(0, Math.round(Number(k.jumlah) || 0))
        };
    });
    // Kelompokkan rincian RKAS per Kegiatan -> Grup Item Unik (Rekening + Nama Barang Ternormalisasi)
    const progGroupsMap = {};
    (rr.items || []).forEach((it, idx) => {
        const prog = normRkasProgCode(it.program);
        const rek = normRkasRekCode(it.rekening);
        const cleanUraian = stripRkasItemNumberPrefix(it.uraian) || String(it.uraian || `Rincian #${idx + 1}`);
        const matchKey = normRkasItemMatchKey(it.uraian) || `item_${idx}`;
        const jml = Math.max(0, Math.round(Number(it.jumlah) || ((Number(it.operasi) || 0) + (Number(it.modal) || 0))));
        if (!prog) return;
        if (!progGroupsMap[prog]) progGroupsMap[prog] = [];
        let grp = progGroupsMap[prog].find(g => g.rekening === rek && g.matchKey === matchKey);
        if (!grp) {
            const cls = typeof classifyBkuItem === 'function' ? classifyBkuItem(rek, cleanUraian, prog) : { kategori: 'spj', jenis: 'Belanja' };
            grp = {
                id: `${prog}|${rek}|${matchKey}`,
                program: prog,
                rekening: rek,
                uraian: cleanUraian,
                rawLabels: [],
                matchKey,
                kategori: cls.kategori || 'spj',
                anggaranRkas: 0,
                operasiRkas: 0,
                modalRkas: 0,
                rkasRowCount: 0,
                monthlyPlan: {},
                realisasiBku: 0,
                bkuRows: [],
                bnuList: [],
                monthsList: [],
                isUnplannedBku: false
            };
            progGroupsMap[prog].push(grp);
        }
        grp.anggaranRkas += jml;
        grp.operasiRkas += Math.max(0, Math.round(Number(it.operasi) || 0));
        grp.modalRkas += Math.max(0, Math.round(Number(it.modal) || 0));
        grp.rkasRowCount += 1;
        if (it.uraian && grp.rawLabels.length < 4) grp.rawLabels.push(String(it.uraian).trim());
        if (it.monthly && typeof it.monthly === 'object') {
            Object.entries(it.monthly).forEach(([mKey, val]) => {
                const v = Math.max(0, Math.round(Number(val) || 0));
                if (v > 0) grp.monthlyPlan[mKey] = (grp.monthlyPlan[mKey] || 0) + v;
            });
        }
    });
    // Pasangkan setiap baris belanja BKU ke Grup Item RKAS paling presisi
    drafts.forEach((d, dIdx) => {
        const amt = Math.max(0, Math.round(Number(d?.jumlah) || 0));
        if (!amt) return;
        const prog = normRkasProgCode(d?.program) || 'TANPA_KODE.';
        const rek = normRkasRekCode(d?.rekening);
        const uClean = stripRkasItemNumberPrefix(d?.uraian || '');
        const dKey = normRkasItemMatchKey(uClean);
        const mk = d?.bulanKey || (typeof getMonthKeyFromIso === 'function' ? getMonthKeyFromIso(d?.tanggal) : '');
        if (!progGroupsMap[prog]) progGroupsMap[prog] = [];
        const candidates = progGroupsMap[prog].filter(g => !g.isUnplannedBku);
        let target = candidates.find(g => g.rekening === rek && g.matchKey === dKey);
        if (!target && rek) {
            let bestSim = 0;
            candidates.filter(g => g.rekening === rek).forEach(g => {
                const sim = _calcTokenSimilarity(g.matchKey, dKey);
                if (sim > bestSim) {
                    bestSim = sim;
                    if (sim >= 0.55) target = g;
                }
            });
        }
        if (!target && rek) {
            const sameRek = candidates.filter(g => g.rekening === rek);
            if (sameRek.length === 1) target = sameRek[0];
        }
        if (!target) {
            let bestAny = 0;
            candidates.forEach(g => {
                const sim = _calcTokenSimilarity(g.matchKey, dKey);
                if (sim > bestAny && sim >= 0.82) {
                    bestAny = sim;
                    target = g;
                }
            });
        }
        if (!target) {
            target = progGroupsMap[prog].find(g => g.isUnplannedBku && g.rekening === rek && g.matchKey === dKey);
            if (!target) {
                target = {
                    id: `unplanned|${prog}|${rek}|${dKey || dIdx}`,
                    program: prog,
                    rekening: rek,
                    uraian: uClean || 'Belanja BKU Tanpa Padanan Rincian RKAS',
                    rawLabels: [],
                    matchKey: dKey || `bku_${dIdx}`,
                    kategori: d?.kategori || 'spj',
                    anggaranRkas: 0,
                    operasiRkas: 0,
                    modalRkas: 0,
                    rkasRowCount: 0,
                    monthlyPlan: {},
                    realisasiBku: 0,
                    bkuRows: [],
                    bnuList: [],
                    monthsList: [],
                    isUnplannedBku: true
                };
                progGroupsMap[prog].push(target);
            }
        }
        target.realisasiBku += amt;
        target.bkuRows.push({
            noBukti: String(d?.noBukti || '-').trim(),
            tanggal: d?.tanggal || '',
            bulanKey: mk,
            uraian: uClean,
            jumlah: amt
        });
        if (d?.noBukti && !target.bnuList.includes(d.noBukti)) target.bnuList.push(d.noBukti);
        if (mk && !target.monthsList.includes(mk)) target.monthsList.push(mk);
    });
    const allCodes = Array.from(new Set([...Object.keys(kegMetaMap), ...Object.keys(progGroupsMap)])).sort();
    const kegiatanRows = [];
    const flatUnspentItems = [];
    let totalRkas = 0;
    let totalRealisasi = 0;
    let totalSisaPositif = 0;
    let totalOverRealisasi = 0;
    let countZero = 0;
    let countPartial = 0;
    let countDone = 0;
    let countOver = 0;
    allCodes.forEach(code => {
        const meta = kegMetaMap[code];
        const itemGroups = (progGroupsMap[code] || []).map(g => {
            g.monthsList.sort();
            const sisa = g.anggaranRkas - g.realisasiBku;
            let status = 'done';
            if (g.anggaranRkas > 0 && g.realisasiBku === 0) status = 'zero';
            else if (sisa > 0) status = 'partial';
            else if (sisa < 0) status = 'over';
            const lastMonth = g.monthsList.length ? g.monthsList[g.monthsList.length - 1] : '';
            return { ...g, sisa, status, lastMonth };
        });
        const sumItemsRkas = itemGroups.reduce((s, g) => s + g.anggaranRkas, 0);
        const anggaran = sumItemsRkas > 0 ? sumItemsRkas : (meta ? meta.jumlah : 0);
        const realisasi = itemGroups.reduce((s, g) => s + g.realisasiBku, 0);
        const sisa = anggaran - realisasi;
        const pct = anggaran > 0 ? (realisasi / anggaran) * 100 : (realisasi > 0 ? 100 : 0);
        const activeMonths = Array.from(new Set(itemGroups.flatMap(g => g.monthsList))).sort();
        const lastActiveMonth = activeMonths.length ? activeMonths[activeMonths.length - 1] : '';
        const bnuAll = Array.from(new Set(itemGroups.flatMap(g => g.bnuList)));
        let status = 'done';
        if (anggaran > 0 && realisasi === 0) {
            status = 'zero';
            countZero++;
        } else if (sisa > 0) {
            status = 'partial';
            countPartial++;
        } else if (sisa < 0) {
            status = 'over';
            countOver++;
        } else {
            countDone++;
        }
        totalRkas += anggaran;
        totalRealisasi += realisasi;
        if (sisa > 0) totalSisaPositif += sisa;
        if (sisa < 0) totalOverRealisasi += Math.abs(sisa);
        const namaKegiatan = meta?.nama || (typeof getKegiatanNameByCode === 'function' ? getKegiatanNameByCode(code) : '') || `Kegiatan ${code}`;
        const unspentSubCount = itemGroups.filter(g => g.sisa > 0).length;
        itemGroups.forEach(g => {
            if (g.sisa !== 0) {
                flatUnspentItems.push({
                    ...g,
                    namaKegiatan,
                    kegiatanStatus: status,
                    kegiatanLastMonth: lastActiveMonth
                });
            }
        });
        kegiatanRows.push({
            kode: code,
            nama: namaKegiatan,
            komponenKode: (code.split('.')[1] || '').padStart(2, '0'),
            anggaran,
            realisasi,
            sisa,
            pct,
            status,
            activeMonths,
            lastActiveMonth,
            bnuCount: bnuAll.length,
            unspentSubCount,
            itemGroups
        });
    });
    // Analisis Bulanan (Jan-Des) + Kegiatan yang Menggantung Sejak Bulan Tersebut
    const monthlyAnalysis = bank.months.map(m => {
        const mm = String(m.monthIndex).padStart(2, '0');
        let autoMonthPlan = 0;
        if (rr.hasMonthlyColumns) {
            (rr.items || []).forEach(it => {
                autoMonthPlan += Math.max(0, Math.round(Number(it?.monthly?.[mm] || it?.monthly?.[m.monthKey] || 0)));
            });
        }
        const manualTarget = Number(rr.monthlyTargets?.[m.monthKey]);
        const hasTarget = Number.isFinite(manualTarget) && manualTarget > 0 ? true : (autoMonthPlan > 0);
        const rencanaBulan = (Number.isFinite(manualTarget) && manualTarget >= 0 && rr.monthlyTargets?.[m.monthKey] !== '' && rr.monthlyTargets?.[m.monthKey] !== undefined)
            ? Math.round(manualTarget)
            : autoMonthPlan;
        const selisihBulan = hasTarget ? (rencanaBulan - m.belanjaBku) : 0;
        // Kegiatan parsial yang terakhir kali jalan di bulan ini tapi masih menyisakan saldo!
        const hangingFromThisMonth = kegiatanRows.filter(k => k.status === 'partial' && k.lastActiveMonth === m.monthKey);
        const hangingSum = hangingFromThisMonth.reduce((s, k) => s + k.sisa, 0);
        return {
            ...m,
            hasTarget,
            isAutoPlan: autoMonthPlan > 0 && (rr.monthlyTargets?.[m.monthKey] === undefined || rr.monthlyTargets?.[m.monthKey] === ''),
            rencanaBulan,
            selisihBulan,
            hangingActivities: hangingFromThisMonth,
            hangingSum
        };
    });
    const tahap1Masuk = monthlyAnalysis.slice(0, 6).reduce((s, m) => s + m.penerimaanBos, 0);
    const tahap1Belanja = monthlyAnalysis.slice(0, 6).reduce((s, m) => s + m.belanjaBku, 0);
    const tahap1Endapan = Math.max(0, tahap1Masuk - tahap1Belanja);
    const tahap2Masuk = monthlyAnalysis.slice(6, 12).reduce((s, m) => s + m.penerimaanBos, 0);
    const tahap2Belanja = monthlyAnalysis.slice(6, 12).reduce((s, m) => s + m.belanjaBku, 0);
    return {
        tahun: yr,
        sourceLabel: rr.sourceLabel,
        rkasSchoolNpsn: String(rr.schoolNpsn || '').replace(/\D+/g, '').trim(),
        rkasSchoolName: String(rr.schoolName || '').trim(),
        bkuSchoolNpsn: String(appState?.bkuSchoolMeta?.npsn || appState?.school?.npsn || '').replace(/\D+/g, '').trim(),
        bkuSchoolName: String(appState?.bkuSchoolMeta?.sekolah || appState?.school?.sekolah || '').trim(),
        hasRkasItems: (rr.items || []).length > 0,
        hasMonthlyColumns: Boolean(rr.hasMonthlyColumns),
        paguRkas: rr.pagu > 0 ? rr.pagu : totalRkas,
        totalRkas,
        totalRealisasi,
        sisaNettoRkas: totalRkas - totalRealisasi,
        totalSisaPositif,
        totalOverRealisasi,
        totalDanaMasukBank: bank.totalDanaMasuk,
        saldoMengendapBank: bank.saldoAkhirBku,
        selisihKasVsSisaRkas: bank.saldoAkhirBku - (totalRkas - totalRealisasi),
        tahap1: { masuk: tahap1Masuk, belanja: tahap1Belanja, endapan: tahap1Endapan },
        tahap2: { masuk: tahap2Masuk, belanja: tahap2Belanja, saldoAkhir: bank.saldoAkhirBku },
        counts: {
            totalKegiatan: kegiatanRows.length,
            zero: countZero,
            partial: countPartial,
            unspentTotal: countZero + countPartial,
            over: countOver,
            done: countDone,
            unspentItems: flatUnspentItems.filter(i => i.sisa > 0).length
        },
        kegiatanRows,
        flatUnspentItems: flatUnspentItems.sort((a, b) => b.sisa - a.sisa),
        monthlyAnalysis
    };
}

// ==================== PARSER PDF & EXCEL RINCIAN KERTAS KERJA ARKAS ====================
async function extractRkasRincianFromPdf(arrayBuffer) {
    if (typeof pdfjsLib === 'undefined') throw new Error('Library PDF.js belum termuat.');
    pdfjsLib.GlobalWorkerOptions.workerSrc = window.__OFFLINE_VENDOR_READY
        ? 'vendor/pdf.worker.min.js'
        : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let detectedPagu = 0;
    let detectedTahun = '';
    let detectedNpsn = '';
    let detectedSchoolName = '';
    const kegiatanMap = {};
    const rawRekRows = [];
    const acc12 = {};
    if (typeof BOSP_12_KOMPONEN_MASTER !== 'undefined') {
        BOSP_12_KOMPONEN_MASTER.forEach(k => { acc12[k.kode] = { op: 0, mod: 0, refs: [] }; });
    }
    for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        const items = tc.items
            .filter(it => it.str && it.str.trim() !== '')
            .map(it => ({ str: it.str.trim(), x: it.transform[4], y: it.transform[5], w: it.width || 0 }));
        if (!items.length) continue;
        const lines = [];
        [...items].sort((a, b) => Math.abs(b.y - a.y) > 3.5 ? b.y - a.y : a.x - b.x).forEach(it => {
            const last = lines[lines.length - 1];
            if (last && Math.abs(last.y - it.y) <= 3.5) last.items.push(it);
            else lines.push({ y: it.y, items: [it] });
        });
        let tableTopY = vp.height + 20;
        let tableBottomY = 0;
        let jumlahColX = vp.width * 0.31;
        let exactJmlColX = -1;
        let volColX = -1;
        let satColX = -1;
        let hargaColX = -1;
        let hasUnitCols = false;
        lines.forEach(ln => {
            ln.items.sort((a, b) => a.x - b.x);
            const txt = ln.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
            if (!detectedTahun) {
                const ym = txt.match(/TAHUN\s+ANGGARAN\s*[:\-]?\s*(20\d{2})/i);
                if (ym) detectedTahun = ym[1];
            }
            if (!detectedNpsn && p <= 3) {
                const nm = txt.match(/NPSN\s*[:\-]?\s*(\d{8})\b/i);
                if (nm) detectedNpsn = nm[1].trim();
            }
            if (!detectedSchoolName && p <= 3) {
                const sm = txt.match(/Nama\s+Sekolah\s*[:\-]\s*(.+?)(?=$|\s+NPSN\b|\s+Kecamatan\b|\s+Kabupaten\b|\s+Halaman\b)/i);
                if (sm && !/NPSN/i.test(sm[1])) detectedSchoolName = sm[1].trim();
            }
            if (!detectedPagu && p <= 3 && /\bBOSP\s+Reguler\b/i.test(txt) && !/Komponen|SiLPA/i.test(txt)) {
                const nums = ln.items.map(i => parseRkasPdfMoneyToken(i.str)).filter(v => v !== null && v >= 1000000);
                if (nums.length) detectedPagu = nums[0];
            }
            const jmlHdr = ln.items.find(i => /^(Jumlah|Total)$/i.test(i.str) && i.x > vp.width * 0.25);
            const volHdr = ln.items.find(i => /^(Volume|Vol\.?|Koefisien)$/i.test(i.str) && i.x > vp.width * 0.25);
            const satHdr = ln.items.find(i => /^Satuan$/i.test(i.str) && i.x > vp.width * 0.30);
            const hargaHdr = ln.items.find(i => /^(Harga|Tarif)$/i.test(i.str) && i.x > vp.width * 0.35);
            if (volHdr && hargaHdr) {
                hasUnitCols = true;
                volColX = volHdr.x - 10;
                satColX = satHdr ? (satHdr.x - 10) : -1;
                hargaColX = hargaHdr.x - 12;
                if (jmlHdr && jmlHdr.x > hargaHdr.x) exactJmlColX = jmlHdr.x - 12;
                jumlahColX = Math.min(jumlahColX, volColX);
            } else if (jmlHdr && jmlHdr.x < vp.width * 0.45 && /Kode|Uraian/i.test(txt)) {
                jumlahColX = jmlHdr.x - 12;
            }
            if ((/\bOperasi\b/i.test(txt) && /\bModal\b/i.test(txt)) || (/Kode\s+Rekening/i.test(txt) && /Uraian/i.test(txt)) || (volHdr && hargaHdr)) {
                tableTopY = Math.min(tableTopY, ln.y - 3);
            }
        });
        lines.forEach(ln => {
            if (ln.y >= tableTopY) return;
            const txt = ln.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
            const hasLeftAnchor = ln.items.some(i => i.x < vp.width * 0.04 && /^\d{1,4}$/.test(i.str));
            if (!hasLeftAnchor && (/^Jumlah\b/i.test(txt) || /^Kertas\s+Kerja\s+-/i.test(txt) || /^Halaman\s+\d+\s+dari/i.test(txt) || /^Komite\s+Sekolah\b/i.test(txt) || /^Kepala\s+Sekolah\b/i.test(txt))) {
                tableBottomY = Math.max(tableBottomY, ln.y + 3.5);
            }
        });
        const tableItems = items.filter(it => it.y < tableTopY && it.y > tableBottomY);
        const anchors = tableItems
            .filter(it => it.x < vp.width * 0.04 && /^\d{1,4}$/.test(it.str))
            .sort((a, b) => b.y - a.y);
        if (!anchors.length) continue;
        anchors.forEach((anc, idx) => {
            // Setiap baris tabel Kertas Kerja ARKAS rata atas (top-aligned) pada Y nomor urut (anc.y)
            const topBound = idx === 0 ? Math.min(tableTopY, anc.y + 5) : (anc.y + 4.5);
            const botBound = idx === anchors.length - 1 ? tableBottomY : (anchors[idx + 1].y + 4.5);
            const band = tableItems.filter(it => it !== anc && it.y <= topBound && it.y > botBound);
            const leftTokens = band.filter(it => it.x < jumlahColX - 6);
            // Ambil angka hanya dari baris puncak (sejajar anc.y) agar tidak tercampur angka di dalam teks spesifikasi
            const rightPeakTokens = band
                .filter(it => it.x >= jumlahColX - 6 && Math.abs(it.y - anc.y) <= 5)
                .sort((a, b) => a.x - b.x);
            let pdfVol = 0, pdfSat = '', pdfHarga = 0;
            let moneySourceTokens = rightPeakTokens;
            if (hasUnitCols && volColX > 0 && hargaColX > volColX) {
                const volEnd = satColX > volColX ? satColX : hargaColX;
                const volTok = rightPeakTokens.find(t => t.x >= volColX && t.x < volEnd && /^\d+(?:[.,]\d+)?$/.test(t.str.replace(/\s+/g, '')));
                if (volTok) pdfVol = Math.round(parseFloat(volTok.str.replace(/\./g, '').replace(',', '.')) || 0);
                if (satColX > 0) {
                    pdfSat = rightPeakTokens
                        .filter(t => t.x >= satColX && t.x < hargaColX && !/^\d+(?:[.,]\d+)?$/.test(t.str))
                        .map(t => t.str).join(' ').trim();
                }
                const hargaEnd = exactJmlColX > hargaColX ? exactJmlColX : (vp.width * 0.85);
                const hargaTok = rightPeakTokens.find(t => t.x >= hargaColX && t.x < hargaEnd && parseRkasPdfMoneyToken(t.str) !== null);
                if (hargaTok) pdfHarga = parseRkasPdfMoneyToken(hargaTok.str) || 0;
                if (exactJmlColX > 0) {
                    moneySourceTokens = rightPeakTokens.filter(t => t.x >= exactJmlColX);
                } else {
                    moneySourceTokens = rightPeakTokens.filter(t => t !== volTok && t !== hargaTok);
                }
            }
            const rightNums = moneySourceTokens
                .map(it => parseRkasPdfMoneyToken(it.str))
                .filter(v => v !== null);
            if (!rightNums.length) return;
            const split = typeof splitLevel2OpModNumbers === 'function'
                ? splitLevel2OpModNumbers(rightNums)
                : { total: rightNums[0] || 0, op: rightNums[1] ?? (rightNums[0] || 0), mod: rightNums[2] || 0 };
            if (hasUnitCols && pdfVol > 0 && pdfHarga > 0 && split.total > 0) {
                const expectedTot = Math.round(pdfVol * pdfHarga);
                if (Math.abs(expectedTot - split.total) > Math.max(100, split.total * 0.02)) {
                    pdfVol = 0;
                    pdfHarga = 0;
                }
            } else if (hasUnitCols && pdfHarga > 0 && split.total > 0 && (pdfHarga > split.total || split.total % pdfHarga !== 0)) {
                pdfHarga = 0;
            }
            let kodeRek = '';
            let kodeKeg = '';
            let hasIndentPrefix = false;
            const rekTokParts = [];
            const uraianParts = [];
            const subLines = [];
            [...leftTokens].sort((a, b) => Math.abs(b.y - a.y) > 3.5 ? b.y - a.y : a.x - b.x).forEach(t => {
                const cTok = t.str.replace(/\s+/g, '');
                if (t.x < vp.width * 0.115 && (/^5\.\d+\.\d{2}(?:\.\d{2}){0,2}(?:\.\d{2,4})?\.?$/.test(cTok) || (rekTokParts.length > 0 && /^(?:\.?\d{2,4}|\d{2}\.\d{2,4})$/.test(cTok)))) {
                    rekTokParts.push(cTok);
                    return;
                }
                if (!kodeKeg && t.x >= vp.width * 0.09 && t.x < vp.width * 0.16 && /^\d{1,2}(?:\.\d{2,3}){0,2}\.?$/.test(cTok)) {
                    kodeKeg = cTok.endsWith('.') ? cTok : (cTok + '.');
                    return;
                }
                if (Math.abs(t.y - anc.y) <= 4 && /^\d{1,3}\.\s*/.test(t.str)) {
                    hasIndentPrefix = true;
                }
                const lastL = subLines[subLines.length - 1];
                if (lastL && Math.abs(lastL.y - t.y) <= 3.5) lastL.parts.push(t.str);
                else subLines.push({ y: t.y, parts: [t.str] });
            });
            if (rekTokParts.length > 0) {
                const joinedRek = rekTokParts.join('').replace(/\.{2,}/g, '.').replace(/\.$/, '');
                const mRek = joinedRek.match(/^5\.\d+\.\d{2}\.\d{2}\.\d{2}\.\d{2,4}$/);
                if (mRek) kodeRek = normRkasRekCode(mRek[0]);
            }
            subLines.forEach(sl => uraianParts.push(sl.parts.join(' ')));
            const uraian = uraianParts.join(' ').replace(/\s+/g, ' ').trim();
            if (!kodeRek && /^\d{1,2}\.\d{2}\.$/.test(kodeKeg)) {
                const k2 = kodeKeg.split('.')[1].padStart(2, '0');
                if (acc12[k2]) {
                    acc12[k2].op += split.op;
                    acc12[k2].mod += split.mod;
                    acc12[k2].refs.push(`${kodeKeg} (${fmtRp(split.total)})`);
                }
            } else if (!kodeRek && /^\d{1,2}\.\d{2}\.\d{2,3}\.$/.test(kodeKeg)) {
                const normK = normRkasProgCode(kodeKeg);
                kegiatanMap[normK] = {
                    kode: normK,
                    nama: uraian || `Kegiatan ${normK}`,
                    operasi: split.op,
                    modal: split.mod,
                    jumlah: split.total
                };
            } else if (kodeRek && kodeKeg) {
                const normK = normRkasProgCode(kodeKeg);
                const isNumberedLeaf = hasIndentPrefix || /^\d{1,3}\.\s*\S/.test(uraian);
                rawRekRows.push({
                    noUrut: Number(anc.str),
                    program: normK,
                    rekening: kodeRek,
                    uraian,
                    isNumberedLeaf,
                    operasi: split.op,
                    modal: split.mod,
                    jumlah: split.total,
                    volume: pdfVol,
                    satuan: pdfSat,
                    hargaSatuan: pdfHarga
                });
            }
        });
    }
    const leafItems = _selectLeafRowsWithoutDoubleCount(rawRekRows);
    if (!leafItems.length && Object.keys(kegiatanMap).length === 0) {
        throw new Error('Tidak ditemukan rincian kegiatan/rekening RKAS pada file PDF ini.');
    }
    return {
        detectedPagu,
        detectedTahun,
        detectedNpsn,
        detectedSchoolName,
        hasMonthlyColumns: false,
        kegiatan: Object.values(kegiatanMap),
        items: leafItems,
        acc12
    };
}

function _selectLeafRowsWithoutDoubleCount(rawRekRows) {
    const byProgRek = {};
    rawRekRows.forEach(r => {
        const k = `${r.program}|${r.rekening}`;
        if (!byProgRek[k]) byProgRek[k] = [];
        byProgRek[k].push(r);
    });
    const out = [];
    Object.values(byProgRek).forEach(group => {
        const numbered = group.filter(r => r.isNumberedLeaf);
        const chosen = numbered.length > 0 ? numbered : group;
        chosen.forEach((r, idx) => {
            out.push({
                id: `rkr-imp-${out.length + 1}`,
                program: r.program,
                rekening: r.rekening,
                uraian: r.uraian || `Rincian ${idx + 1}`,
                operasi: r.operasi,
                modal: r.modal,
                jumlah: r.jumlah,
                volume: r.volume || 0,
                satuan: r.satuan || '',
                hargaSatuan: r.hargaSatuan || 0,
                monthly: r.monthly || {}
            });
        });
    });
    return out;
}

function extractRkasRincianFromMatrix(aoa) {
    let detectedPagu = 0;
    let detectedTahun = '';
    let detectedNpsn = '';
    let detectedSchoolName = '';
    const monthCols = {};
    let colRek = -1, colKeg = -1, colUraian = -1, colJumlah = -1, colOp = -1, colMod = -1;
    let colHargaSatuan = -1, colVol = -1, colSatuan = -1;
    let hasMonthlyColumns = false;
    const monthAliases = [
        ['01', /^(januari|jan|bulan\s*1|bln\s*1)$/i],
        ['02', /^(februari|feb|bulan\s*2|bln\s*2)$/i],
        ['03', /^(maret|mar|bulan\s*3|bln\s*3)$/i],
        ['04', /^(april|apr|bulan\s*4|bln\s*4)$/i],
        ['05', /^(mei|may|bulan\s*5|bln\s*5)$/i],
        ['06', /^(juni|jun|bulan\s*6|bln\s*6)$/i],
        ['07', /^(juli|jul|bulan\s*7|bln\s*7)$/i],
        ['08', /^(agustus|agu|agt|aug|bulan\s*8|bln\s*8)$/i],
        ['09', /^(september|sep|sept|bulan\s*9|bln\s*9)$/i],
        ['10', /^(oktober|okt|oct|bulan\s*10|bln\s*10)$/i],
        ['11', /^(november|nov|bulan\s*11|bln\s*11)$/i],
        ['12', /^(desember|des|dec|bulan\s*12|bln\s*12)$/i]
    ];
    // Pindai 30 baris pertama untuk mengenali kolom header (termasuk header 2 baris bertumpuk khas ekspor Excel ARKAS)
    const scanHeaderRows = aoa.slice(0, 30);
    const matchHeaderCell = (s, idx) => {
        if (!s) return;
        if (colRek < 0 && /^kode\s*rekening$/i.test(s)) colRek = idx;
        if (colKeg < 0 && /^kode\s*(kegiatan|program)$/i.test(s)) colKeg = idx;
        if (colUraian < 0 && /^uraian(\s*kegiatan|\s*komponen)?$/i.test(s)) colUraian = idx;
        if (colJumlah < 0 && /^(jumlah|total)(\s*\(rp\))?$/i.test(s)) colJumlah = idx;
        if (colOp < 0 && /belanja\s*operasi/i.test(s)) colOp = idx;
        if (colMod < 0 && /belanja\s*modal/i.test(s)) colMod = idx;
        if (colHargaSatuan < 0 && (/^harga\s*satuan(?:\s*\(rp\))?$/i.test(s) || /^tarif(?:\s*harga)?$/i.test(s) || /^harga(?:\s*\(rp\))?$/i.test(s))) colHargaSatuan = idx;
        if (colVol < 0 && /^(volume|vol\.?|qty|koefisien)$/i.test(s)) colVol = idx;
        if (colSatuan < 0 && /^satuan$/i.test(s)) colSatuan = idx;
        monthAliases.forEach(([mm, rx]) => {
            if (rx.test(s) && monthCols[mm] === undefined) {
                monthCols[mm] = idx;
                hasMonthlyColumns = true;
            }
        });
    };
    scanHeaderRows.forEach((row, rIdx) => {
        if (!Array.isArray(row)) return;
        const nextRow = Array.isArray(scanHeaderRows[rIdx + 1]) ? scanHeaderRows[rIdx + 1] : null;
        row.forEach((cell, idx) => {
            const s1 = String(cell ?? '').replace(/\s+/g, ' ').trim();
            matchHeaderCell(s1, idx);
            if (nextRow) {
                const s2 = String(nextRow[idx] ?? '').replace(/\s+/g, ' ').trim();
                if (s1 && s2 && s1 !== s2) matchHeaderCell(`${s1} ${s2}`, idx);
            }
        });
    });
    const kegiatanMap = {};
    const rawRekRows = [];
    const acc12 = {};
    if (typeof BOSP_12_KOMPONEN_MASTER !== 'undefined') {
        BOSP_12_KOMPONEN_MASTER.forEach(k => { acc12[k.kode] = { op: 0, mod: 0, refs: [] }; });
    }
    let ctxKeg = '';
    let ctxRek = '';
    aoa.forEach(row => {
        if (!Array.isArray(row)) return;
        const cells = row.map(c => String(c ?? '').replace(/\s+/g, ' ').trim());
        const joined = cells.join(' ').trim();
        if (!joined) return;
        if (!detectedTahun) {
            const ym = joined.match(/TAHUN\s+ANGGARAN\s*[:\-]?\s*(20\d{2})/i);
            if (ym) detectedTahun = ym[1];
        }
        if (!detectedNpsn) {
            const nm = joined.match(/NPSN\s*[:\-]?\s*(\d{8})\b/i);
            if (nm) detectedNpsn = nm[1].trim();
        }
        if (!detectedSchoolName) {
            const sm = joined.match(/Nama\s+Sekolah\s*[:\-]\s*(.+?)(?=$|\s+NPSN\b|\s+Kecamatan\b|\s+Kabupaten\b)/i);
            if (sm && !/NPSN/i.test(sm[1])) detectedSchoolName = sm[1].trim();
        }
        if (!detectedPagu && /\bBOSP\s+Reguler\b/i.test(joined) && !/SiLPA|Komponen/i.test(joined)) {
            for (const c of row) {
                const v = parseIdNumber(c);
                if (v >= 1000000) { detectedPagu = v; break; }
            }
        }
        // Format Rincian Kertas Kerja seksi bertingkat ("Kegiatan : 03.03.02. - ..." / "Rekening Belanja : 5.1...")
        const secKegM = joined.match(/Kegiatan\s*:\s*(\d{1,2}\.\d{2}\.\d{2}\.?)\s*[-:]?\s*(.+)$/i);
        if (secKegM) {
            ctxKeg = normRkasProgCode(secKegM[1]);
            if (!kegiatanMap[ctxKeg]) {
                kegiatanMap[ctxKeg] = { kode: ctxKeg, nama: secKegM[2].trim(), operasi: 0, modal: 0, jumlah: 0 };
            }
            return;
        }
        const secRekM = joined.match(/Rekening(?:\s+Belanja)?\s*:\s*(5\.\d+\.\d{2}\.\d{2}\.\d{2}\.\d{2,4})/i);
        if (secRekM) {
            ctxRek = normRkasRekCode(secRekM[1]);
            return;
        }
        // Cari token Kode Rekening & Kode Kegiatan di baris ini
        let rek = colRek >= 0 ? normRkasRekCode(cells[colRek]) : '';
        if (!/^5\.\d+\.\d{2}\./.test(rek)) {
            const foundRek = cells.find(c => /^5\.\d+\.\d{2}\.\d{2}\.\d{2}\.\d{2,4}$/.test(c.replace(/\s+/g, '')));
            rek = foundRek ? normRkasRekCode(foundRek) : '';
        }
        let keg = colKeg >= 0 ? cells[colKeg] : '';
        if (!/^\d{1,2}(?:\.\d{2}){0,2}\.?$/.test(keg)) {
            const foundKeg = cells.find((c, idx) => idx <= 5 && /^\d{2}(?:\.\d{2}){1,2}\.?$/.test(c));
            keg = foundKeg || '';
        }
        let uraian = colUraian >= 0 ? cells[colUraian] : '';
        if (!uraian) {
            uraian = cells.find(c => c.length >= 4 && !/^5\.\d+\./.test(c) && !/^\d{1,2}(?:\.\d{2}){0,2}\.?$/.test(c) && !/^[\d.,-]+$/.test(c)) || '';
        }
        const extractRowMoney = () => {
            if (colJumlah >= 0) {
                const tot = parseIdNumber(row[colJumlah]);
                const op = colOp >= 0 ? parseIdNumber(row[colOp]) : (rek.startsWith('5.2.') ? 0 : tot);
                const mod = colMod >= 0 ? parseIdNumber(row[colMod]) : (rek.startsWith('5.2.') ? tot : 0);
                if (tot > 0) return { total: tot, op: op || (mod ? 0 : tot), mod };
            }
            const nums = [];
            row.forEach((raw, idx) => {
                if (idx === 0 && /^\d{1,4}$/.test(String(raw).trim())) return;
                if (typeof raw === 'number' && raw >= 0) nums.push(Math.round(raw));
                else if (typeof raw === 'string' && /^(?:0|\d{1,3}(?:\.\d{3})+(?:,\d+)?)$/.test(raw.trim())) nums.push(parseIdNumber(raw));
            });
            return typeof splitLevel2OpModNumbers === 'function'
                ? splitLevel2OpModNumbers(nums)
                : { total: nums[0] || 0, op: nums[0] || 0, mod: 0 };
        };
        const split = extractRowMoney();
        if (split.total <= 0) return;
        const monthly = {};
        if (hasMonthlyColumns) {
            Object.entries(monthCols).forEach(([mm, cIdx]) => {
                const v = parseIdNumber(row[cIdx]);
                if (v > 0) monthly[mm] = v;
            });
        }
        if (!rek && /^\d{2}\.\d{2}\.?$/.test(keg)) {
            const parts = keg.replace(/\.$/, '').split('.');
            const k2 = parts[1].padStart(2, '0');
            if (acc12[k2]) {
                acc12[k2].op += split.op;
                acc12[k2].mod += split.mod;
                acc12[k2].refs.push(`${parts[0]}.${k2}. (${fmtRp(split.total)})`);
            }
        } else if (!rek && /^\d{1,2}\.\d{2}\.\d{2}\.?$/.test(keg)) {
            const normK = normRkasProgCode(keg);
            kegiatanMap[normK] = { kode: normK, nama: uraian || `Kegiatan ${normK}`, operasi: split.op, modal: split.mod, jumlah: split.total };
        } else if ((rek && keg) || (ctxKeg && ctxRek && uraian && !/^(Jumlah|Sub\s*Jumlah|Total)/i.test(uraian))) {
            const finalKeg = normRkasProgCode(keg || ctxKeg);
            const finalRek = rek || ctxRek;
            let rowHs = colHargaSatuan >= 0 ? parseIdNumber(row[colHargaSatuan]) : 0;
            const rowVol = colVol >= 0 ? parseIdNumber(row[colVol]) : 0;
            const rowSat = colSatuan >= 0 ? String(row[colSatuan] ?? '').trim() : '';
            if (rowHs <= 0 && rowVol > 0 && split.total > 0 && split.total % rowVol === 0) {
                rowHs = Math.round(split.total / rowVol);
            }
            rawRekRows.push({
                program: finalKeg,
                rekening: finalRek,
                uraian,
                isNumberedLeaf: /^\d{1,3}\.\s*\S/.test(uraian) || Boolean(ctxKeg && !keg),
                operasi: split.op,
                modal: split.mod,
                jumlah: split.total,
                volume: rowVol,
                satuan: rowSat,
                hargaSatuan: rowHs,
                monthly
            });
        }
    });
    const leafItems = _selectLeafRowsWithoutDoubleCount(rawRekRows);
    if (!leafItems.length) {
        throw new Error('Tidak ditemukan baris rincian belanja RKAS (Kode Kegiatan & Kode Rekening) pada file Excel/CSV ini.');
    }
    // Hitung total kegiatan bila berasal dari format seksi bertingkat
    leafItems.forEach(it => {
        if (!kegiatanMap[it.program]) {
            kegiatanMap[it.program] = { kode: it.program, nama: `Kegiatan ${it.program}`, operasi: 0, modal: 0, jumlah: 0 };
        }
        if (kegiatanMap[it.program].jumlah === 0) {
            kegiatanMap[it.program].operasi += it.operasi;
            kegiatanMap[it.program].modal += it.modal;
        }
    });
    Object.values(kegiatanMap).forEach(k => {
        if (k.jumlah === 0) k.jumlah = k.operasi + k.modal;
    });
    return {
        detectedPagu,
        detectedTahun,
        detectedNpsn,
        detectedSchoolName,
        hasMonthlyColumns,
        kegiatan: Object.values(kegiatanMap),
        items: leafItems,
        acc12
    };
}

function applyParsedRkasRincianToState(res, fileName) {
    const rr = ensureRkasRincianState();
    const sumLeaf = (res.items || []).reduce((s, i) => s + (Number(i.jumlah) || 0), 0);
    const finalPagu = res.detectedPagu > 0 ? res.detectedPagu : sumLeaf;
    const finalYear = res.detectedTahun || appState?.school?.tahun || rr.tahun || '2026';
    const rkasNpsn = String(res.detectedNpsn || '').replace(/\D+/g, '').trim();
    const rkasSek = String(res.detectedSchoolName || '').trim();
    const hasDraftsNow = Array.isArray(appState?.drafts) && appState.drafts.length > 0;
    // Jika BKU belum diunggah (sekolah baru mulai dari RKAS), ikut setel identitas sekolah dari header RKAS
    if (!hasDraftsNow && appState?.school) {
        if (rkasNpsn) appState.school.npsn = rkasNpsn;
        if (rkasSek) appState.school.sekolah = rkasSek;
    }
    const finalSchoolNpsn = rkasNpsn || String(appState?.school?.npsn || '').replace(/\D+/g, '').trim();
    const finalSchoolName = rkasSek || String(appState?.school?.sekolah || '').trim();
    appState.rkasRincian = {
        tahun: finalYear,
        pagu: finalPagu,
        schoolNpsn: finalSchoolNpsn,
        schoolName: finalSchoolName,
        sourceLabel: `File: ${fileName}`,
        hasMonthlyColumns: Boolean(res.hasMonthlyColumns),
        monthlyTargets: rr.monthlyTargets || {},
        kegiatan: res.kegiatan || [],
        items: res.items || []
    };
    // Sinkronkan juga otomatis ke Tab 4 (12 Komponen Juknis BOSP) agar 1x upload memperbarui keduanya!
    if (typeof ensureRkas12State === 'function') {
        const r12 = ensureRkas12State();
        const hasAcc12 = res.acc12 && Object.values(res.acc12).some(v => (v.op + v.mod) > 0);
        if (hasAcc12) {
            r12.items.forEach(it => {
                const d = res.acc12[it.kode] || { op: 0, mod: 0, refs: [] };
                it.operasi = d.op;
                it.modal = d.mod;
                it.rincian = d.refs.length ? d.refs.join(' + ') : 'Tidak ada alokasi pada file RKAS';
            });
        } else if ((res.items || []).length > 0 && typeof getKomponenCodeFromProgram === 'function') {
            const byK = {};
            BOSP_12_KOMPONEN_MASTER.forEach(k => { byK[k.kode] = { op: 0, mod: 0 }; });
            res.items.forEach(it => {
                const kd = getKomponenCodeFromProgram(it.program) || '05';
                if (byK[kd]) {
                    byK[kd].op += Number(it.operasi) || 0;
                    byK[kd].mod += Number(it.modal) || 0;
                }
            });
            r12.items.forEach(it => {
                it.operasi = byK[it.kode]?.op || 0;
                it.modal = byK[it.kode]?.mod || 0;
            });
        }
        if (finalPagu > 0) r12.pagu = finalPagu;
        r12.tahun = finalYear;
        r12.schoolNpsn = finalSchoolNpsn;
        r12.schoolName = finalSchoolName;
        r12.sourceLabel = `Impor: ${fileName}`;
    }
    if (typeof enrichAllKonsumsiHargaFromRkas === 'function') {
        enrichAllKonsumsiHargaFromRkas(true);
    }
    saveState();
    if (typeof renderRkas12View === 'function') renderRkas12View();
    renderRkasReconcileView();
    renderRkasReconcileSummaryBanner();
}

async function handleRkasRincianFileUpload(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    try {
        if (typeof routeSmartArkasUpload === 'function') {
            toast(`Memindai file "${file.name}"...`, 'info');
            await routeSmartArkasUpload(file, 'rkas');
            return;
        }
        toast(`Memindai Rincian Kertas Kerja RKAS "${file.name}"...`, 'info');
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        const buf = await file.arrayBuffer();
        let res;
        if (ext === 'pdf') {
            res = await extractRkasRincianFromPdf(buf);
        } else if (['xlsx', 'xls', 'csv'].includes(ext)) {
            if (typeof XLSX === 'undefined') throw new Error('Library SheetJS (XLSX) belum termuat.');
            const wb = XLSX.read(buf, { type: 'array' });
            let bestAoa = null;
            for (const sName of wb.SheetNames) {
                const candidate = XLSX.utils.sheet_to_json(wb.Sheets[sName], { header: 1, defval: '' });
                if (candidate.some(r => Array.isArray(r) && r.some(c => /^5\.\d+\.\d{2}\./.test(String(c || '').trim())))) {
                    bestAoa = candidate;
                    break;
                }
            }
            res = extractRkasRincianFromMatrix(bestAoa || XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }));
        } else {
            throw new Error('Gunakan file RKAS berformat .pdf, .xlsx, .xls, atau .csv');
        }
        applyParsedRkasRincianToState(res, file.name);
        const rec = computeRkasVsBkuReconciliation();
        toast(`RKAS terbaca (${res.items.length} rincian • ${fmtRp(rec.totalRkas)}). Ditemukan ${rec.counts.unspentTotal} kegiatan belum lunas (${fmtRp(rec.totalSisaPositif)}).`, 'success');
    } catch (err) {
        toast('Gagal membaca Kertas Kerja RKAS: ' + (err?.message || err), 'error');
    } finally {
        if (inputEl) inputEl.value = '';
    }
}

function updateRkasMonthlyTarget(monthKey, rawVal) {
    const rr = ensureRkasRincianState();
    const trimmed = String(rawVal ?? '').trim();
    if (trimmed === '') {
        delete rr.monthlyTargets[monthKey];
    } else {
        rr.monthlyTargets[monthKey] = Math.max(0, parseIdNumber(trimmed));
    }
    saveState();
    renderRkasReconcileView();
}

function setRkasRecSubView(mode) {
    _rkasRecSubView = ['kegiatan', 'rincian', 'bulanan'].includes(mode) ? mode : 'kegiatan';
    renderRkasReconcileView();
}

function setRkasRecStatusFilter(st) {
    _rkasRecStatusFilter = st || 'unspent';
    renderRkasReconcileView();
}

function toggleRkasRecKegiatanDetail(progCode) {
    if (_rkasRecExpandedProgs.has(progCode)) _rkasRecExpandedProgs.delete(progCode);
    else _rkasRecExpandedProgs.add(progCode);
    renderRkasReconcileView();
}

function expandAllRkasRecKegiatan(expand) {
    if (!expand) {
        _rkasRecExpandedProgs.clear();
    } else {
        const rec = computeRkasVsBkuReconciliation();
        rec.kegiatanRows.forEach(k => _rkasRecExpandedProgs.add(k.kode));
    }
    renderRkasReconcileView();
}
