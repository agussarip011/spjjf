// ==================== MODUL KONSUMSI & RAPAT (INTEGRASI LENGKAP) ====================
function getConsumptionType(agenda) {
    const s = String(agenda || '').toLowerCase();
    if (/\b(snack|kudapan|kue|ringan)\b/.test(s)) return 'snack';
    if (/\b(makan|makanan|nasi|prasmanan|jamuan)\b/.test(s)) return 'makan';
    return 'other';
}

function convertMakanAgendaToSnack(agendaText) {
    const raw = String(agendaText || '').trim();
    if (!raw) return '';
    if (/\bjamuan\s+makan\b/i.test(raw)) {
        return raw.replace(/\bjamuan\s+makan\b/gi, (match) => {
            if (match === match.toUpperCase()) return 'JAMUAN SNACK';
            if (match[0] === match[0].toUpperCase()) return 'Jamuan Snack';
            return 'jamuan snack';
        });
    }
    if (/\bmakan(an)?\b/i.test(raw)) {
        return raw.replace(/\bmakan(an)?\b/gi, (match) => {
            if (match === match.toUpperCase()) return 'SNACK';
            if (match[0] === match[0].toUpperCase()) return 'Snack';
            return 'snack';
        });
    }
    if (/\bsnack\b/i.test(raw)) return raw;
    if (/^konsumsi\b/i.test(raw)) return raw.replace(/^konsumsi\s*/i, 'Konsumsi (Snack) ');
    return `Konsumsi (Snack) ${raw}`;
}

function normalizeBaseAgenda(agenda) {
    return String(agenda || '')
        .toLowerCase()
        .replace(/\(?\b(konsumsi|makan|makanan|snack|kudapan|kue|ringan|nasi\s*box|nasi\s*kotak|kegiatan|pelaksanaan)\b\)?/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function isAgendaSimilar(baseA, baseB) {
    if (!baseA || !baseB) return false;
    if (baseA === baseB || baseA.includes(baseB) || baseB.includes(baseA)) return true;
    const stopWords = new Set(['untuk', 'dan', 'yang', 'pada', 'dari', 'dengan', 'dalam', 'sekolah', 'tingkat']);
    const wordsA = baseA.split(' ').filter(w => w.length >= 3 && !stopWords.has(w));
    const wordsB = baseB.split(' ').filter(w => w.length >= 3 && !stopWords.has(w));
    if (wordsA.length === 0 || wordsB.length === 0) return false;
    const setB = new Set(wordsB);
    const overlap = wordsA.filter(w => setB.has(w)).length;
    return (overlap / Math.min(wordsA.length, wordsB.length)) >= 0.5;
}

function findPairedConsumptionMeetings(sourceMtg) {
    if (sourceMtg.pairGroupId) {
        const byGroup = appState.meetings.filter(other => other.id !== sourceMtg.id && other.pairGroupId === sourceMtg.pairGroupId);
        if (byGroup.length > 0) return byGroup;
    }
    const srcType = getConsumptionType(sourceMtg.agenda);
    if (srcType !== 'makan' && srcType !== 'snack') return [];
    const targetType = srcType === 'makan' ? 'snack' : 'makan';
    const srcBnu = String(sourceMtg.nomorBnu || '').replace(/\s+/g, '').toUpperCase();
    const srcProg = String(sourceMtg.program || '').trim();
    const srcBase = normalizeBaseAgenda(sourceMtg.agenda);

    const candidates = appState.meetings.filter(other => other.id !== sourceMtg.id && getConsumptionType(other.agenda) === targetType);
    const byBnu = candidates.filter(other => {
        const othBnu = String(other.nomorBnu || '').replace(/\s+/g, '').toUpperCase();
        return Boolean(srcBnu && othBnu && srcBnu === othBnu && isAgendaSimilar(srcBase, normalizeBaseAgenda(other.agenda)));
    });
    if (byBnu.length === 1) return byBnu;
    const byDateAndAgenda = candidates.filter(other =>
        Boolean(sourceMtg.tanggal && other.tanggal && sourceMtg.tanggal === other.tanggal) && isAgendaSimilar(srcBase, normalizeBaseAgenda(other.agenda))
    );
    if (byDateAndAgenda.length === 1) return byDateAndAgenda;
    const byProg = candidates.filter(other => Boolean(srcProg && other.program && srcProg === other.program.trim()) && isAgendaSimilar(srcBase, normalizeBaseAgenda(other.agenda)));
    return byProg.length === 1 ? byProg : [];
}

function getActiveMeeting() {
    const filtered = getFilteredMeetings();
    if (!filtered || filtered.length === 0) return null;
    const cur = appState.meetings[appState.activeMeetingIndex];
    if (cur && filtered.some(m => m.id === cur.id)) return cur;
    const firstIdx = appState.meetings.findIndex(m => m.id === filtered[0].id);
    appState.activeMeetingIndex = firstIdx >= 0 ? firstIdx : 0;
    return filtered[0];
}

function getSmartMeetingMeta(mtg) {
    const hadirList = appState.employees.filter(e => e.hadir);
    const empCount = hadirList.length || 10;
    if (!mtg) {
        return {
            isSnack: false, isKonsumsiTamu: false, jenisLabel: 'Makan', hargaSatuan: 30000, totalPorsi: empCount,
            jumlahPeserta: empCount, volumePerOrang: 1, guruCount: empCount, tamuCount: 0, tukangCount: 0,
            participantMode: 'guru_plus_tamu', ketTamu: 'Narasumber / Pengawas Pembina', namaTamu: '',
            nominal: 0, isKlop: true
        };
    }
    const smart = typeof inferSmartKonsumsiFromNominal === 'function'
        ? inferSmartKonsumsiFromNominal(mtg.nominal, mtg.agenda, mtg.kodeKegiatan, empCount, mtg.program)
        : { isSnack: getConsumptionType(mtg.agenda) === 'snack', isKonsumsiTamu: false, jenisLabel: 'Makan', hargaSatuan: 30000, totalPorsi: empCount, jumlahPeserta: empCount, volumePerOrang: 1, guruCount: empCount, tamuCount: 0, tukangCount: 0, participantMode: 'guru_plus_tamu', ketTamu: 'Narasumber / Pengawas Pembina' };

    const nominal = Math.max(0, Math.round(Number(mtg.nominal) || 0));
    const savedHarga = Number(mtg.hargaSatuan) || 0;
    const isStaleTamuHarga = Boolean(smart.isKonsumsiTamu) && nominal > 0 && savedHarga > 0 && savedHarga !== smart.hargaSatuan && (nominal % smart.hargaSatuan === 0) && (!smart.isSnack ? savedHarga === 30000 : (nominal % savedHarga !== 0));
    const hargaSatuan = (!isStaleTamuHarga && savedHarga > 0) ? savedHarga : smart.hargaSatuan;
    const rawQty = parseInt(mtg.jumlahPeserta, 10);
    const jumlahPeserta = (!isNaN(rawQty) && rawQty > 0) ? rawQty : smart.jumlahPeserta;
    const totalPorsi = nominal > 0 ? Math.max(1, Math.round(nominal / hargaSatuan)) : (jumlahPeserta * (Number(mtg.volumePerOrang) || 1));

    let volumePerOrang = Number(mtg.volumePerOrang) > 0 ? Number(mtg.volumePerOrang) : smart.volumePerOrang;
    if (nominal > 0 && jumlahPeserta > 0 && totalPorsi % jumlahPeserta === 0) {
        volumePerOrang = Math.max(1, Math.round(totalPorsi / jumlahPeserta));
    }

    let guruCount = 0, tamuCount = 0, tukangCount = 0;
    if (smart.participantMode === 'tukang') {
        tukangCount = jumlahPeserta;
    } else if (smart.participantMode === 'tamu_only') {
        tamuCount = jumlahPeserta;
    } else {
        guruCount = Math.min(jumlahPeserta, empCount);
        tamuCount = Math.max(0, jumlahPeserta - empCount);
    }

    const ketTamu = (typeof mtg.ketTamu === 'string' && mtg.ketTamu.trim()) ? mtg.ketTamu.trim() : smart.ketTamu;
    const namaTamu = typeof mtg.namaTamu === 'string' ? mtg.namaTamu.trim() : '';
    const isKlop = nominal > 0 ? (jumlahPeserta * volumePerOrang * hargaSatuan === nominal) : true;

    return {
        isSnack: smart.isSnack,
        isKonsumsiTamu: Boolean(smart.isKonsumsiTamu),
        jenisLabel: smart.jenisLabel,
        hargaSatuan,
        totalPorsi,
        jumlahPeserta,
        volumePerOrang,
        guruCount,
        tamuCount,
        tukangCount,
        participantMode: smart.participantMode,
        ketTamu,
        namaTamu,
        nominal,
        isKlop
    };
}

function getMeetingParticipants(mtg) {
    const hadirList = appState.employees.filter(e => e.hadir);
    if (!mtg) {
        return hadirList.map(e => ({
            ...e, isGuest: false, isTukang: false, statusLabel: 'Guru / PTK',
            keterangan: 'Guru / PTK Internal', volume: 1, satuan: 'Porsi', hargaSatuan: 30000, jumlahRp: 30000
        }));
    }
    const meta = getSmartMeetingMeta(mtg);
    const guestNames = meta.namaTamu ? meta.namaTamu.split(',').map(s => s.trim()).filter(Boolean) : [];
    const vol = meta.volumePerOrang || 1;
    const hrg = meta.hargaSatuan || 30000;

    if (meta.participantMode === 'tukang') {
        const tukangSrc = (appState.tukangRecipients && appState.tukangRecipients.length > 0)
            ? appState.tukangRecipients
            : [
                { nama: 'UJANG SURYANA', nuptk: '-', jabatan: 'TUKANG BATU / CAT' },
                { nama: 'DEDI KUSNADI', nuptk: '-', jabatan: 'PEKERJA / LADEN' }
            ];
        const out = [];
        for (let i = 0; i < meta.jumlahPeserta; i++) {
            const tk = tukangSrc[i] || { nama: guestNames[i] || `Pekerja Pemeliharaan ${i + 1}`, nuptk: '-', jabatan: 'PEKERJA / TUKANG' };
            out.push({
                nama: tk.nama || '',
                nip: tk.nuptk || '-',
                jabatan: tk.jabatan || 'TUKANG / PEKERJA',
                golongan: '-',
                isGuest: false,
                isTukang: true,
                statusLabel: 'Tukang / Pekerja',
                keterangan: 'Tim Pemeliharaan Sarpras',
                volume: vol,
                satuan: 'Porsi',
                hargaSatuan: hrg,
                jumlahRp: vol * hrg
            });
        }
        return out;
    }

    if (meta.participantMode === 'tamu_only') {
        const cleanRek = String(mtg.kodeKegiatan || '').replace(/\s+/g, '').trim();
        const tamuStatus = cleanRek === '5.1.02.01.01.0052' ? 'Tamu Rapat' : 'Tamu Dinas';
        const out = [];
        for (let i = 0; i < meta.jumlahPeserta; i++) {
            const gName = guestNames[i] || '';
            out.push({
                nama: gName,
                nip: '-',
                jabatan: meta.ketTamu,
                golongan: '-',
                isGuest: true,
                isTukang: false,
                statusLabel: tamuStatus,
                keterangan: `Tamu #${i + 1} (${meta.ketTamu})`,
                volume: vol,
                satuan: 'Porsi',
                hargaSatuan: hrg,
                jumlahRp: vol * hrg
            });
        }
        return out;
    }

    const result = [];
    const internalTake = Math.min(meta.jumlahPeserta, hadirList.length);
    for (let i = 0; i < internalTake; i++) {
        const e = hadirList[i];
        result.push({
            nama: e.nama || '',
            nip: e.nip || '-',
            jabatan: e.jabatan || 'GURU',
            golongan: e.golongan || '-',
            isGuest: false,
            isTukang: false,
            statusLabel: 'Guru / PTK',
            keterangan: 'Guru / PTK Internal',
            volume: vol,
            satuan: 'Porsi',
            hargaSatuan: hrg,
            jumlahRp: vol * hrg
        });
    }
    for (let i = internalTake; i < meta.jumlahPeserta; i++) {
        const gIdx = i - internalTake;
        const gName = guestNames[gIdx] || '';
        const suffix = meta.tamuCount > 1 ? ` #${gIdx + 1}` : '';
        result.push({
            nama: gName,
            nip: '-',
            jabatan: meta.ketTamu,
            golongan: '-',
            isGuest: true,
            isTukang: false,
            statusLabel: `Tamu${suffix}`,
            keterangan: `Tamu${suffix} — ${meta.ketTamu}`,
            volume: vol,
            satuan: 'Porsi',
            hargaSatuan: hrg,
            jumlahRp: vol * hrg
        });
    }
    return result;
}

function getKonsumsiPrintMode() {
    return 'pisah';
}

function setKonsumsiPrintMode() {
    return 'pisah';
}

function syncKonsumsiPrintModeButtons() {}

// ==================== AUTO-GENERATE TANGGAL KEGIATAN KONSUMSI PINTAR ====================
// Aturan:
// 1) Setiap nomor bukti (dan setiap pasangan kegiatan rapel) wajib mendapat tanggal kegiatan BERBEDA di hari kerja efektif.
// 2) Jika bulan sebelumnya 0 transaksi (mis. Juli kosong karena BOS belum cair lalu dirapel di Agustus),
//    kegiatan bulan sebelumnya (mis. MPLS / Kombel ke-1) ditempatkan di bulan sebelumnya,
//    sedangkan Tgl. Lunas Bayar & bulanKey BKU TETAP mengikuti bulan berjalan (Agustus).
const KONSUMSI_NATIONAL_HOLIDAYS = new Set([
    // 2026
    '2026-01-01', '2026-01-16', '2026-02-17', '2026-03-19', '2026-03-20', '2026-03-21', '2026-03-22',
    '2026-04-03', '2026-05-01', '2026-05-14', '2026-05-27', '2026-05-31', '2026-06-01', '2026-06-16',
    '2026-08-17', '2026-08-25', '2026-12-25',
    // 2027
    '2027-01-01', '2027-01-05', '2027-02-06', '2027-03-09', '2027-03-10', '2027-03-11',
    '2027-03-26', '2027-05-01', '2027-05-06', '2027-05-16', '2027-05-20', '2027-06-01',
    '2027-06-06', '2027-08-14', '2027-08-17', '2027-12-25'
]);

function _formatIsoLocalDate(dt) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getKonsumsiMultiDayDates(m, explicitDays = null) {
    const startIso = String(m?.tanggal || '').trim();
    const meta = (typeof getSmartMeetingMeta === 'function' && m) ? getSmartMeetingMeta(m) : null;
    const totalDays = Math.max(1, Number(explicitDays) || Number(meta?.volumePerOrang) || Number(m?.volumePerOrang) || 1);
    const startDt = parseIsoDateLocal(startIso);
    if (!startDt || totalDays <= 1) return [startIso || ''];

    const isCamping = /\b(perkemahan|persami|kemah)\b/i.test(String(m?.agenda || ''));
    const dates = [_formatIsoLocalDate(startDt)];
    const cur = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate(), 12, 0, 0);
    let safety = 0;
    while (dates.length < totalDays && safety < 35) {
        safety++;
        cur.setDate(cur.getDate() + 1);
        const dow = cur.getDay();
        const iso = _formatIsoLocalDate(cur);
        if (KONSUMSI_NATIONAL_HOLIDAYS.has(iso)) continue;
        if (!isCamping && (dow === 0 || dow === 6)) continue;
        dates.push(iso);
    }
    return dates;
}

function _multiDayCountWordsId(n) {
    const w = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh'];
    return w[n] || String(n);
}

function formatKonsumsiDateRange(m, explicitDays = null) {
    const dates = getKonsumsiMultiDayDates(m, explicitDays);
    const totalDays = dates.length;
    const firstIso = dates[0] || String(m?.tanggal || '');
    const lastIso = dates[dates.length - 1] || firstIso;
    if (totalDays <= 1) {
        const hari = fmtHariId(firstIso);
        const tgl = fmtDateId(firstIso, false);
        return {
            dates,
            totalDays: 1,
            firstIso,
            lastIso,
            hariLabel: hari,
            tanggalLabel: tgl,
            hariTanggalLabel: fmtDateId(firstIso, true),
            durasiWords: '1 (satu) hari'
        };
    }

    const parsed = dates.map(iso => parseIsoDateLocal(iso)).filter(Boolean);
    const firstDt = parsed[0];
    const lastDt = parsed[parsed.length - 1];
    let isStrictlyConsecutive = parsed.length === totalDays;
    for (let i = 1; i < parsed.length; i++) {
        const diffDays = Math.round((parsed[i].getTime() - parsed[i - 1].getTime()) / 86400000);
        if (diffDays !== 1) {
            isStrictlyConsecutive = false;
            break;
        }
    }

    const sameMonthYear = firstDt && lastDt
        && firstDt.getFullYear() === lastDt.getFullYear()
        && firstDt.getMonth() === lastDt.getMonth();
    const blnFirst = firstDt ? (NAMA_BULAN[firstDt.getMonth()] || '') : '';
    const blnLast = lastDt ? (NAMA_BULAN[lastDt.getMonth()] || '') : '';
    const yrLast = lastDt ? lastDt.getFullYear() : '';

    const hariFirst = fmtHariId(firstIso);
    const hariLast = fmtHariId(lastIso);
    const hariLabel = isStrictlyConsecutive
        ? `${hariFirst} s.d. ${hariLast} (${totalDays} Hari)`
        : `${dates.map(d => fmtHariId(d)).join(', ')} (${totalDays} Hari)`;

    let tanggalLabel = '';
    if (isStrictlyConsecutive) {
        if (sameMonthYear) {
            const d1 = String(firstDt.getDate()).padStart(2, '0');
            const d2 = String(lastDt.getDate()).padStart(2, '0');
            tanggalLabel = `${d1} s.d. ${d2} ${blnLast} ${yrLast}`;
        } else {
            const d1 = String(firstDt.getDate()).padStart(2, '0');
            const d2 = String(lastDt.getDate()).padStart(2, '0');
            tanggalLabel = `${d1} ${blnFirst} s.d. ${d2} ${blnLast} ${yrLast}`;
        }
    } else if (sameMonthYear) {
        const dayNums = parsed.map(d => String(d.getDate()).padStart(2, '0'));
        tanggalLabel = `${dayNums.join(', ')} ${blnLast} ${yrLast}`;
    } else {
        tanggalLabel = parsed.map(d => `${String(d.getDate()).padStart(2, '0')} ${NAMA_BULAN[d.getMonth()] || ''}`).join(', ') + ` ${yrLast}`;
    }

    const hariRangeShort = isStrictlyConsecutive
        ? `${hariFirst} s.d. ${hariLast}`
        : dates.map(d => fmtHariId(d)).join(', ');

    return {
        dates,
        totalDays,
        firstIso,
        lastIso,
        hariLabel,
        tanggalLabel,
        hariTanggalLabel: `${hariRangeShort}, ${tanggalLabel} (${totalDays} Hari)`,
        durasiWords: `${totalDays} (${_multiDayCountWordsId(totalDays)}) hari`
    };
}

function _getKonsumsiWorkingDays(year, month) {
    const yr = parseInt(year, 10) || 2026;
    const mo = Math.max(1, Math.min(12, parseInt(month, 10) || 1));
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const out = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(yr, mo - 1, d, 12, 0, 0);
        const dow = dt.getDay();
        if (dow === 0 || dow === 6) continue;
        const iso = `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (KONSUMSI_NATIONAL_HOLIDAYS.has(iso)) continue;
        out.push({ iso, day: d, dow });
    }
    return out;
}

function _parseBnuNumericOrder(bnu) {
    const m = String(bnu || '').trim().toUpperCase().match(/^([A-Z]+)(\d+)/);
    return m ? parseInt(m[2], 10) : 999999;
}

function _pickUnusedWorkingDay(workDays, usedDates, opts = {}) {
    if (!workDays || !workDays.length) return '';
    const minDay = opts.minDay || 1;
    const maxDay = opts.maxDay || 31;
    const preferredDay = opts.preferredDay || 0;
    const preferDow = opts.preferDow || 0; // mis. 4 = Kamis untuk Kombel
    const minGapDays = opts.minGapDays || 0;
    const usedNumsInMonth = Array.from(usedDates)
        .filter(iso => workDays[0] && iso.startsWith(workDays[0].iso.slice(0, 7)))
        .map(iso => parseInt(iso.slice(8, 10), 10))
        .filter(Number.isFinite);

    const inWindow = workDays.filter(w => w.day >= minDay && w.day <= maxDay && !usedDates.has(w.iso));
    const fallbackUnused = workDays.filter(w => !usedDates.has(w.iso));
    const pool = inWindow.length > 0 ? inWindow : (fallbackUnused.length > 0 ? fallbackUnused : workDays);

    if (preferredDay > 0) {
        const sorted = pool.slice().sort((a, b) => {
            const dowBonusA = (preferDow && a.dow === preferDow) ? -2 : 0;
            const dowBonusB = (preferDow && b.dow === preferDow) ? -2 : 0;
            return (Math.abs(a.day - preferredDay) + dowBonusA) - (Math.abs(b.day - preferredDay) + dowBonusB);
        });
        return sorted[0].iso;
    }

    if (preferDow > 0) {
        const dowPool = pool.filter(w => w.dow === preferDow);
        if (dowPool.length > 0) {
            if (minGapDays > 0 && usedNumsInMonth.length > 0) {
                const spaced = dowPool.find(w => usedNumsInMonth.every(u => Math.abs(w.day - u) >= minGapDays));
                if (spaced) return spaced.iso;
            }
            return dowPool[0].iso;
        }
    }

    if (minGapDays > 0 && usedNumsInMonth.length > 0) {
        const spaced = pool.find(w => usedNumsInMonth.every(u => Math.abs(w.day - u) >= minGapDays));
        if (spaced) return spaced.iso;
    }
    return pool[0].iso;
}

function autoAssignSmartKonsumsiDates(meetingsList = appState?.meetings, opts = null) {
    const list = Array.isArray(meetingsList) ? meetingsList : [];
    if (list.length === 0) return { updatedUnits: 0, movedToPrevMonth: 0 };
    const respectManual = opts?.respectManual !== false;
    const targetMonthFilter = (opts?.monthKey && opts.monthKey !== 'all') ? String(opts.monthKey) : '';
    const draftsSrc = Array.isArray(opts?.drafts) ? opts.drafts : (Array.isArray(appState?.drafts) ? appState.drafts : []);

    // Kumpulkan bulan yang memiliki transaksi belanja (untuk mendeteksi bulan kosong seperti Juli = 0 transaksi)
    const monthsWithBelanja = new Set();
    draftsSrc.forEach(d => {
        const mk = typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : (d?.bulanKey || getMonthKeyFromIso(d?.tanggal));
        if (mk && /^\d{4}-\d{2}$/.test(mk)) monthsWithBelanja.add(mk);
    });
    const monthsWithKonsumsi = new Set();
    list.forEach(m => {
        const payMk = m.bulanKey || getMonthKeyFromIso(m.tanggalLunas || m.tanggal);
        if (payMk && /^\d{4}-\d{2}$/.test(payMk)) {
            monthsWithKonsumsi.add(payMk);
            monthsWithBelanja.add(payMk);
        }
    });

    // Kelompokkan per bulan pembayaran BKU -> per unit kegiatan (pairGroupId agar Makan+Snack 1 acara sama tanggalnya, tapi BNU berbeda / rapel 2 pasangan berbeda tanggalnya!)
    const unitsByPayMonth = new Map();
    const globalUsedDates = new Set();

    list.forEach((m, idx) => {
        const payMk = m.bulanKey || getMonthKeyFromIso(m.tanggalLunas || m.tanggal);
        if (!payMk || !/^\d{4}-\d{2}$/.test(payMk)) return;
        m.bulanKey = payMk;
        if (!m.tanggalLunas) m.tanggalLunas = m.tanggal || `${payMk}-01`;

        const bnuUp = String(m.nomorBnu || '').trim().toUpperCase();
        const uKey = String(m.pairGroupId || '').trim() || (bnuUp ? `bnu:${payMk}:${bnuUp}` : `row:${m.id || idx}`);
        if (!unitsByPayMonth.has(payMk)) unitsByPayMonth.set(payMk, new Map());
        const mMap = unitsByPayMonth.get(payMk);
        if (!mMap.has(uKey)) {
            mMap.set(uKey, {
                unitKey: uKey,
                payMk,
                bnu: bnuUp,
                rows: [],
                isManual: false
            });
        }
        const unit = mMap.get(uKey);
        unit.rows.push(m);
        if (m.tanggalManual === true) unit.isManual = true;
    });

    // Cadangkan tanggal dari bulan di luar filter atau yang sudah diedit manual
    unitsByPayMonth.forEach((mMap, payMk) => {
        mMap.forEach(unit => {
            const skipThis = (targetMonthFilter && payMk !== targetMonthFilter) || (respectManual && unit.isManual);
            if (skipThis && unit.rows[0]?.tanggal) {
                globalUsedDates.add(unit.rows[0].tanggal);
            }
        });
    });

    let updatedUnits = 0;
    let movedToPrevMonth = 0;

    const sortedPayMonths = Array.from(unitsByPayMonth.keys()).sort();
    sortedPayMonths.forEach(payMk => {
        if (targetMonthFilter && payMk !== targetMonthFilter) return;
        const mMap = unitsByPayMonth.get(payMk);
        const units = Array.from(mMap.values()).sort((a, b) => {
            const dNum = _parseBnuNumericOrder(a.bnu) - _parseBnuNumericOrder(b.bnu);
            if (dNum !== 0) return dNum;
            return a.unitKey.localeCompare(b.unitKey);
        });

        const [yrStr, moStr] = payMk.split('-');
        const yr = parseInt(yrStr, 10) || 2026;
        const mo = parseInt(moStr, 10) || 1;
        const prevMk = mo > 1 ? `${yr}-${String(mo - 1).padStart(2, '0')}` : '';
        const prevMonthZeroBelanja = Boolean(prevMk && !monthsWithBelanja.has(prevMk));
        const prevMonthZeroKonsumsi = Boolean(prevMk && !monthsWithKonsumsi.has(prevMk));

        // Hitung metadata tiap unit untuk klasifikasi cerdas bulan kemarin vs bulan berjalan
        units.forEach(u => {
            const agAll = u.rows.map(r => String(r.agenda || '')).join(' ').toLowerCase();
            const prog = String(u.rows[0]?.program || '').trim();
            u.agendaJoined = agAll;
            u.program = prog;
            u.isMpls = /\b(mpls|masa\s+pengenalan\s+lingkungan)\b/i.test(agAll) || prog.startsWith('03.01.03');
            u.isPramuka = /\b(pramuka|perkemahan)\b/i.test(agAll) || prog.startsWith('03.03.06');
            u.isPhbn = /\b(phbn|hut\s*ri|kemerdekaan|17\s*agustus)\b/i.test(agAll) || prog.startsWith('03.03.21');
            u.isKombel = /\b(komunitas\s+belajar|kombel)\b/i.test(agAll) || prog.startsWith('04.06.01');
            u.lunasIso = u.rows[0]?.tanggalLunas || u.rows[0]?.tanggal || `${payMk}-01`;
            u.payDay = parseInt(String(u.lunasIso).slice(8, 10), 10) || 1;
            u.targetMonthKey = payMk;
            u.preferredDay = 0;
            u.preferDow = 0;
        });

        // Deteksi kegiatan rapel dari bulan kosong sebelumnya (contoh: Juli = 0 transaksi, dibayar di Agustus)
        const hasCatchUpSignals = prevMonthZeroBelanja || (prevMonthZeroKonsumsi && units.length >= 4 && (
            units.some(u => u.isMpls && mo === 8) ||
            units.filter(u => u.isKombel).length >= 2
        ));

        if (prevMk && hasCatchUpSignals) {
            const prevAssigned = new Set();
            // 1. MPLS pada bulan pembayaran Agustus selalu kegiatan bulan Juli (awal masuk sekolah)
            if (mo === 8) {
                units.forEach(u => {
                    if (u.isMpls) {
                        u.targetMonthKey = prevMk;
                        u.preferredDay = 14;
                        prevAssigned.add(u.unitKey);
                    }
                });
            }
            // 2. Kegiatan berulang yang muncul >= 2 kali dalam bulan rapel (mis. Kombel 04.06.01 2 pasang di BNU93)
            const byRecurringProg = new Map();
            units.forEach(u => {
                if (prevAssigned.has(u.unitKey) || (mo === 8 && (u.isPramuka || u.isPhbn))) return;
                const pKey = u.isKombel ? 'KOMBEL' : (u.program || '');
                if (!pKey) return;
                if (!byRecurringProg.has(pKey)) byRecurringProg.set(pKey, []);
                byRecurringProg.get(pKey).push(u);
            });
            byRecurringProg.forEach((grpList, pKey) => {
                if (grpList.length >= 2) {
                    const takePrev = Math.floor(grpList.length / 2);
                    for (let i = 0; i < takePrev; i++) {
                        grpList[i].targetMonthKey = prevMk;
                        if (pKey === 'KOMBEL') {
                            grpList[i].preferDow = 4; // Kamis
                            grpList[i].preferredDay = 23;
                        }
                        prevAssigned.add(grpList[i].unitKey);
                    }
                }
            });
            // 3. Fallback umum jika bulan sebelumnya benar-benar 0 transaksi tetapi belum ada yg masuk prevMk
            if (prevMonthZeroBelanja && prevAssigned.size === 0 && units.length >= 2) {
                const eligible = units.filter(u => !(mo === 8 && (u.isPramuka || u.isPhbn)));
                const takePrev = Math.max(1, Math.floor(eligible.length / 2));
                for (let i = 0; i < takePrev; i++) {
                    eligible[i].targetMonthKey = prevMk;
                    prevAssigned.add(eligible[i].unitKey);
                }
            }
        }

        // Tetapkan anchor kalender untuk bulan berjalan (Agustus: Pramuka ~13/14, PHBN ~18; Kombel: Kamis)
        units.forEach(u => {
            if (u.targetMonthKey === payMk) {
                if (mo === 8 && u.isPramuka) u.preferredDay = 13;
                else if (mo === 8 && u.isPhbn) u.preferredDay = 18;
                else if (u.isKombel) u.preferDow = 4;
            }
        });

        // Proses penjadwalan tanggal: prioritaskan yang punya anchor kalender (MPLS/Pramuka/PHBN), lalu Kombel, lalu lainnya
        const assignOrder = units.slice().sort((a, b) => {
            const prio = (u) => (u.preferredDay > 0 ? 0 : (u.preferDow > 0 ? 1 : 2));
            const dp = prio(a) - prio(b);
            if (dp !== 0) return dp;
            return _parseBnuNumericOrder(a.bnu) - _parseBnuNumericOrder(b.bnu);
        });

        // Untuk kasus 1 bulan punya 1 BNU di tanggal lunas awal/akhir bulan, pertahankan tgl lunas jika hari kerja & belum terpakai
        const sameMonthUnits = assignOrder.filter(u => u.targetMonthKey === payMk);
        const maxPayDayInMonth = Math.max(...units.map(u => u.payDay), 1);

        assignOrder.forEach((u, orderIdx) => {
            if (respectManual && u.isManual) return;

            const [tYrStr, tMoStr] = u.targetMonthKey.split('-');
            const tYr = parseInt(tYrStr, 10) || yr;
            const tMo = parseInt(tMoStr, 10) || mo;
            const workDays = _getKonsumsiWorkingDays(tYr, tMo);

            let chosenIso = '';
            if (u.targetMonthKey === prevMk) {
                // Bulan kemarin yang 0 transaksi: tempatkan pada pertengahan s.d. akhir bulan kemarin (hari kerja efektif)
                chosenIso = _pickUnusedWorkingDay(workDays, globalUsedDates, {
                    minDay: u.isMpls ? 13 : 8,
                    maxDay: 30,
                    preferredDay: u.preferredDay,
                    preferDow: u.preferDow,
                    minGapDays: 3
                });
            } else {
                // Bulan berjalan:
                // Jika tanggal lunas BKU berada di tengah/akhir bulan (>= tgl 15, mis. 24 Agt atau 29 Jan),
                // semua kegiatan bulan berjalan jatuh pada hari kerja 1..payDay (sebelum/pada tanggal bayar).
                const useBeforePayWindow = u.payDay >= 15 || maxPayDayInMonth >= 15;
                if (sameMonthUnits.length === 1 && !globalUsedDates.has(u.lunasIso) && workDays.some(w => w.iso === u.lunasIso)) {
                    chosenIso = u.lunasIso;
                } else if (useBeforePayWindow) {
                    const maxCap = Math.max(u.payDay, 15);
                    chosenIso = _pickUnusedWorkingDay(workDays, globalUsedDates, {
                        minDay: 2,
                        maxDay: maxCap,
                        preferredDay: u.preferredDay,
                        preferDow: u.preferDow,
                        minGapDays: 3
                    });
                } else {
                    // Pembayaran di awal bulan (mis. tgl 02 Mar, 07 Apr, 03 Jun, 03 Des):
                    // Unit pertama boleh mulai dari tgl lunas (jika hari kerja), unit berikutnya tersebar rapi di bulan berjalan!
                    const isFirstInMonth = (sameMonthUnits[0] && sameMonthUnits[0].unitKey === u.unitKey) && !u.preferredDay;
                    if (isFirstInMonth && !globalUsedDates.has(u.lunasIso) && workDays.some(w => w.iso === u.lunasIso)) {
                        chosenIso = u.lunasIso;
                    } else {
                        const targetSpacing = Math.max(2, Math.floor(20 / Math.max(1, sameMonthUnits.length)));
                        const idealDay = Math.min(26, Math.max(u.payDay, 2) + (sameMonthUnits.findIndex(x => x.unitKey === u.unitKey) * targetSpacing));
                        chosenIso = _pickUnusedWorkingDay(workDays, globalUsedDates, {
                            minDay: Math.min(u.payDay, 2),
                            maxDay: 28,
                            preferredDay: u.preferredDay || idealDay,
                            preferDow: u.preferDow,
                            minGapDays: 2
                        });
                    }
                }
            }

            if (!chosenIso) return;
            globalUsedDates.add(chosenIso);

            // Jika kegiatan multi-hari (mis. MPLS 3-4 hari, TKA 3 hari, Perkemahan 3 hari), cadangkan rentang harinya agar BNU lain tidak menabrak
            const maxSpan = Math.min(6, Math.max(1, ...u.rows.map(r => Number(r.volumePerOrang) || 1)));
            if (maxSpan > 1) {
                const spanDates = getKonsumsiMultiDayDates({ tanggal: chosenIso, agenda: u.agendaJoined, volumePerOrang: maxSpan }, maxSpan);
                spanDates.forEach(dIso => { if (dIso) globalUsedDates.add(dIso); });
            }

            let changedUnit = false;
            u.rows.forEach(r => {
                if (r.tanggal !== chosenIso) {
                    r.tanggal = chosenIso;
                    changedUnit = true;
                    // Jika surat undangan/kombel masih autoGenerated, segarkan tanda sinkron agar tgl surat (H-2/H-1) ikut menyesuaikan
                    if (r.surat && r.surat.autoGenerated) {
                        r.surat._syncedSignature = '';
                    }
                }
                if (r.tanggalManual && !respectManual) {
                    r.tanggalManual = false;
                }
            });
            if (changedUnit) updatedUnits++;
            if (u.targetMonthKey === prevMk) movedToPrevMonth++;
        });
    });

    return { updatedUnits, movedToPrevMonth };
}

function runAutoAssignKonsumsiDatesUI() {
    const scopeMk = (appState.activeMonth && appState.activeMonth !== 'all') ? appState.activeMonth : '';
    const res = autoAssignSmartKonsumsiDates(appState.meetings, {
        respectManual: false,
        monthKey: scopeMk,
        drafts: appState.drafts
    });
    saveState({ immediate: true });
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    const scopeLbl = scopeMk ? formatMonthKeyLabel(scopeMk) : 'seluruh bulan';
    const prevNote = res.movedToPrevMonth > 0 ? ` (${res.movedToPrevMonth} kegiatan rapel bulan kosong ditempatkan ke bulan sebelumnya, Tgl. Lunas tetap bulan berjalan)` : '';
    toast(`Tanggal kegiatan ${scopeLbl} berhasil diatur otomatis tanpa bentrok antar-BNU${prevNote}!`, 'success');
}

function recalculateAllMeetingsSmartKonsumsi(silent = false) {
    const empCount = appState.employees.filter(e => e.hadir).length || 10;
    let updated = 0;
    (appState.meetings || []).forEach(m => {
        if (!(Number(m.nominal) > 0)) {
            const mKey = getMeetingMonthKey(m);
            const cType = getConsumptionType(m.agenda);
            const matchDraft = (appState.drafts || []).find(d =>
                d.kategori === 'konsumsi' &&
                getDraftMonthKey(d) === mKey &&
                (d.noBukti || '').trim().toUpperCase() === (m.nomorBnu || '').trim().toUpperCase() &&
                getConsumptionType(d.uraian) === cType
            );
            if (matchDraft) m.nominal = Number(matchDraft.jumlah) || 0;
        }
        const smart = inferSmartKonsumsiFromNominal(m.nominal, m.agenda, m.kodeKegiatan, empCount, m.program);
        m.jumlahPeserta = smart.jumlahPeserta;
        m.volumePerOrang = smart.volumePerOrang;
        m.hargaSatuan = smart.hargaSatuan;
        m.totalPorsi = smart.totalPorsi;
        const genericRoles = new Set(['', 'Narasumber / Komite Sekolah', 'Narasumber / Pengawas Pembina']);
        if (!m.ketTamu || !m.ketTamu.trim() || (smart.isKonsumsiTamu && genericRoles.has(m.ketTamu.trim()))) {
            m.ketTamu = smart.ketTamu;
        }
        m.cetakDaftarHadir = !smart.isSnack;
        updated++;
    });
    saveState();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    if (!silent) {
        toast(`${updated} baris Konsumsi Rapat telah disinkronkan dengan perhitungan porsi RKAS & jumlah Guru + Tamu!`, 'success');
    }
}

function switchKonsumsiSheet(sheetName) {
    const valid = ['master', 'surat', 'hadir', 'konsumsi', 'resume', 'foto'];
    if (!valid.includes(sheetName)) sheetName = 'master';
    appState.activeKonsumsiSheet = sheetName;
    saveState();

    valid.forEach(s => {
        document.getElementById('konsumsi-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        document.getElementById('konsumsi-tab-' + s)?.classList.toggle('active', s === sheetName);
    });
    if (sheetName !== 'master') renderKonsumsiActivePrintSheets();
}

function updateKonsumsiHeaderAndFormula() {
    syncKonsumsiPrintModeButtons();
    const filtered = getFilteredMeetings();
    const mtg = getActiveMeeting();
    const total = filtered.length;
    const idx = (total > 0 && mtg) ? (filtered.findIndex(m => m.id === mtg.id) + 1) : 0;
    const lbl = document.getElementById('nav-meeting-label');
    const sum = document.getElementById('active-meeting-summary');
    const hadirInfo = document.getElementById('konsumsi-emp-hadir-info');
    const bannerEl = document.getElementById('konsumsi-smart-calc-banner');

    if (hadirInfo) {
        const cnt = appState.employees.filter(e => e.hadir).length;
        hadirInfo.textContent = `${cnt} Guru/PTK Hadir Aktif`;
    }
    if (lbl) lbl.textContent = `Rapat #${idx} / ${total}`;
    if (!mtg) {
        if (sum) sum.textContent = `Belum ada data rapat/konsumsi (${formatMonthKeyLabel(appState.activeMonth || 'all')}).`;
        if (bannerEl) bannerEl.innerHTML = `<span class="text-slate-500 italic">Pilih atau impor data rapat dari BKU untuk melihat perhitungan otomatis porsi RKAS &amp; komposisi Guru + Tamu.</span>`;
        return;
    }

    const meta = getSmartMeetingMeta(mtg);
    const paired = findPairedConsumptionMeetings(mtg)[0] || null;
    const pairedMeta = paired ? getSmartMeetingMeta(paired) : null;
    const compText = meta.participantMode === 'tukang'
        ? `${meta.tukangCount} Tukang/Pekerja`
        : (meta.participantMode === 'tamu_only'
            ? `Konsumsi Tamu (${meta.tamuCount} Orang • ${meta.ketTamu})`
            : `${meta.guruCount} Guru/PTK${meta.tamuCount > 0 ? ` + ${meta.tamuCount} Tamu (${meta.ketTamu})` : ' Internal (Tanpa Tamu)'}`);
    const freqText = meta.volumePerOrang > 1 ? ` &times; ${meta.volumePerOrang} Hari/Sesi (${meta.totalPorsi} Porsi)` : ` (${meta.totalPorsi} Porsi)`;
    const nominalTxt = meta.nominal ? ` &bull; <span class="font-bold text-amber-700">${fmtRp(meta.nominal)}</span>` : '';

    if (sum) {
        sum.innerHTML = `<span class="font-bold text-[#107c41]">[${esc(mtg.nomorBnu || '-')}]</span> ` +
            `<span class="font-semibold">${esc(fmtDateId(mtg.tanggal, true))}</span> &bull; ` +
            `<span>${esc(mtg.agenda || '-')}</span>${nominalTxt} &bull; ` +
            `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[11px]">${meta.jumlahPeserta} Orang: ${esc(compText)}${freqText} @ ${fmtRp(meta.hargaSatuan)}</span>`;
    }

    if (bannerEl) {
        const totalBnuNominal = meta.nominal + (pairedMeta ? pairedMeta.nominal : 0);
        const daysInfo = meta.volumePerOrang > 1
            ? `Cetak Otomatis ${meta.volumePerOrang} Hari (Hari Pertama s.d. Hari Ke-${meta.volumePerOrang} @ 1 Porsi/Hari)`
            : '1 Hari Kegiatan (1 Porsi/Orang)';
        const mkMtg = getMeetingMonthKey(mtg);
        const bnuUp = String(mtg.nomorBnu || '').trim().toUpperCase();
        const kDraft = (appState.drafts || []).find(d => d.kategori === 'konsumsi' && getDraftMonthKey(d) === mkMtg && String(d.noBukti || '').trim().toUpperCase() === bnuUp);
        const jalur = (kDraft?.jalurPengadaan === 'non_siplah' || mtg.jalurPengadaan === 'non_siplah') ? 'non_siplah' : 'siplah';
        const isNon = jalur === 'non_siplah';
        const nextJalur = isNon ? 'siplah' : 'non_siplah';
        const pbjBtn = document.getElementById('btn-konsumsi-open-pbj');
        const pbjLbl = document.getElementById('lbl-konsumsi-open-pbj');
        if (pbjBtn && pbjLbl) {
            pbjLbl.textContent = isNon ? 'Buka 7 Sheet (Non-SIPLah)' : 'Buka Workplan (SIPLah)';
            pbjBtn.className = isNon
                ? 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-sm bg-violet-500 hover:bg-violet-400 text-white border border-violet-300/60 transition'
                : 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-sm bg-sky-500 hover:bg-sky-400 text-slate-950 border border-sky-300/60 transition';
            pbjBtn.title = isNon
                ? `Buka 7 Sheet PBJ Lengkap (Non-SIPLah) untuk ${bnuUp || 'BNU aktif'}`
                : `Buka Workplan SIPLah untuk ${bnuUp || 'BNU aktif'}`;
        }
        const jalurBarHtml = bnuUp ? `
            <div class="flex flex-wrap items-center gap-1.5 pt-1.5 mt-1.5 border-t border-slate-200/80 text-[11px]">
                <span class="px-2 py-0.5 rounded-md font-extrabold ${isNon ? 'bg-rose-100 text-rose-900 border border-rose-200' : 'bg-amber-100 text-amber-900 border border-amber-200'}">
                    <i class="fa-solid ${isNon ? 'fa-folder-open' : 'fa-file-invoice-dollar'} mr-1"></i>Jalur PBJ ${esc(bnuUp)}: ${isNon ? 'Non-SIPLah (7 Sheet Lengkap)' : 'SIPLah (Workplan saja)'}
                </span>
                <button type="button" onclick="openKonsumsiPbjDoc('${esc(mkMtg)}', '${esc(bnuUp)}')" class="px-2.5 py-0.5 rounded-lg font-bold cursor-pointer inline-flex items-center gap-1 transition ${isNon ? 'bg-violet-700 hover:bg-violet-800 text-white' : 'bg-[#0d5da6] hover:bg-[#0b4f90] text-white'}">
                    <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                    <span>${isNon ? 'Buka 7 Sheet (Non-SIPLah)' : 'Buka Workplan (SIPLah)'}</span>
                </button>
                <button type="button" onclick="updateKonsumsiJalurFromBku('${esc(bnuUp)}', '${esc(mkMtg)}', '${nextJalur}')" class="px-2 py-0.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 font-semibold cursor-pointer transition" title="Ganti jalur PBJ untuk BNU konsumsi ini">
                    Ubah ke ${isNon ? 'SIPLah' : 'Non-SIPLah'}
                </button>
            </div>` : '';
        bannerEl.innerHTML = `
            <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="px-2.5 py-1 rounded-lg bg-[#107c41] text-white font-extrabold inline-flex items-center gap-1.5">
                    <i class="fa-solid fa-calculator"></i>
                    <span>Smart RKAS [${esc(mtg.nomorBnu || '-')}]: ${meta.jumlahPeserta} Orang</span>
                </span>
                <span class="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950 font-bold">
                    <i class="fa-solid fa-user-check text-emerald-600 mr-1"></i>${esc(compText)}
                </span>
                <span class="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 font-bold">
                    ${esc(meta.jenisLabel)}: ${meta.totalPorsi} Porsi &times; ${fmtRp(meta.hargaSatuan)} = <strong>${fmtRp(meta.nominal)}</strong>
                    ${pairedMeta ? ` + ${esc(pairedMeta.jenisLabel)}: ${pairedMeta.totalPorsi} Porsi &times; ${fmtRp(pairedMeta.hargaSatuan)} = <strong>${fmtRp(pairedMeta.nominal)}</strong> (Total BNU: <strong class="text-[#107c41]">${fmtRp(totalBnuNominal)}</strong>)` : ''}
                </span>
                <span class="text-[11px] text-slate-500 font-medium ml-auto"><i class="fa-solid fa-print mr-1 text-slate-400"></i>${esc(daysInfo)}</span>
            </div>${jalurBarHtml}`;
    }
}

function selectMeetingById(id) {
    const idx = appState.meetings.findIndex(m => m.id === id);
    if (idx < 0) return;
    appState.activeMeetingIndex = idx;
    saveState();
    updateKonsumsiHeaderAndFormula();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
}

function selectMeetingIndex(idx) {
    const filtered = getFilteredMeetings();
    if (idx < 0 || idx >= filtered.length) return;
    selectMeetingById(filtered[idx].id);
}

function prevMeeting() {
    const filtered = getFilteredMeetings();
    if (filtered.length === 0) return;
    const cur = getActiveMeeting();
    const relIdx = cur ? Math.max(0, filtered.findIndex(m => m.id === cur.id)) : 0;
    selectMeetingById(filtered[(relIdx - 1 + filtered.length) % filtered.length].id);
}

function nextMeeting() {
    const filtered = getFilteredMeetings();
    if (filtered.length === 0) return;
    const cur = getActiveMeeting();
    const relIdx = cur ? Math.max(0, filtered.findIndex(m => m.id === cur.id)) : 0;
    selectMeetingById(filtered[(relIdx + 1) % filtered.length].id);
}

function isKonsumsiCompactTable() {
    try { return localStorage.getItem('spj_kons_compact_v1') !== '0'; } catch { return true; }
}

function applyKonsumsiTableCompactMode() {
    const compact = isKonsumsiCompactTable();
    const tbl = document.getElementById('konsumsi-master-table');
    if (tbl) tbl.classList.toggle('kons-compact', compact);
    const lbl = document.getElementById('lbl-konsumsi-table-mode');
    if (lbl) lbl.textContent = compact ? 'Tampilan: Ringkas' : 'Tampilan: Lengkap (Semua Kolom)';
}

function toggleKonsumsiCompactTable() {
    const next = !isKonsumsiCompactTable();
    try { localStorage.setItem('spj_kons_compact_v1', next ? '1' : '0'); } catch {}
    applyKonsumsiTableCompactMode();
    renderKonsumsiTable();
}

function renderKonsumsiTable() {
    updateKonsumsiHeaderAndFormula();
    applyKonsumsiTableCompactMode();
    const tbody = document.getElementById('konsumsi-tbody');
    if (!tbody) return;
    const visCols = isKonsumsiCompactTable() ? 11 : 15;
    const filtered = getFilteredMeetings();
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${visCols}" class="py-8 text-center text-slate-400 italic">Belum ada data rapat/konsumsi untuk ${esc(formatMonthKeyLabel(appState.activeMonth || 'all'))}. Upload BKU bulan terkait atau klik "+ Tambah Rapat Baru (Makan + Snack)".</td></tr>`;
        return;
    }
    const curActive = getActiveMeeting();
    const hadirDefault = appState.employees.filter(e => e.hadir).length;
    tbody.innerHTML = filtered.map((m, idx) => {
        const isSelected = Boolean(curActive && curActive.id === m.id);
        const rowBg = isSelected ? 'bg-emerald-50/90' : 'bg-white hover:bg-slate-50';
        const cType = getConsumptionType(m.agenda);
        const meta = getSmartMeetingMeta(m);
        const badge = cType === 'snack'
            ? '<span class="block text-[9px] font-semibold text-sky-700 mt-0.5"><i class="fa-solid fa-link"></i> Snack</span>'
            : (cType === 'makan' ? '<span class="block text-[9px] font-semibold text-emerald-700 mt-0.5"><i class="fa-solid fa-link"></i> Makan</span>' : '');
        const monthTag = `<span class="block text-[9px] text-slate-500 mt-0.5">${esc(formatMonthKeyLabel(getMeetingMonthKey(m)))}</span>`;
        const notulisOpts = appState.employees.map(e => `<option value="${esc(e.id)}" ${e.id === m.notulisId ? 'selected' : ''}>${esc(e.nama)}</option>`).join('');

        const compBadge = meta.participantMode === 'tukang'
            ? `<span class="block text-[9px] font-bold text-amber-800">${meta.tukangCount} Tukang</span>`
            : (meta.participantMode === 'tamu_only'
                ? `<span class="block text-[9px] font-bold text-amber-900">Konsumsi Tamu (${meta.tamuCount} Org)</span>`
                : `<span class="block text-[9px] font-bold ${meta.tamuCount > 0 ? 'text-blue-700' : 'text-emerald-700'}">${meta.guruCount} Guru${meta.tamuCount > 0 ? ` + ${meta.tamuCount} Tamu` : ''}${meta.volumePerOrang > 1 ? ` &times; ${meta.volumePerOrang} Hr` : ''}</span>`);

        const combos = typeof getValidPorsiCombinations === 'function'
            ? getValidPorsiCombinations(meta.totalPorsi, hadirDefault, meta.participantMode)
            : [{ key: `${meta.jumlahPeserta}x${meta.volumePerOrang}`, orang: meta.jumlahPeserta, hari: meta.volumePerOrang, label: `${meta.jumlahPeserta} Org × ${meta.volumePerOrang} Hr` }];
        const curSchemeKey = `${meta.jumlahPeserta}x${meta.volumePerOrang}`;
        const hasExactScheme = combos.some(c => c.key === curSchemeKey);
        const schemeOptionsHtml = (!hasExactScheme
            ? `<option value="${esc(curSchemeKey)}" selected>⚠ ${meta.jumlahPeserta} Org × ${meta.volumePerOrang} Hr (Belum Klop ${meta.totalPorsi})</option>`
            : '') + combos.map(c =>
            `<option value="${esc(c.key)}" ${c.key === curSchemeKey ? 'selected' : ''}>${c.key === curSchemeKey ? '✓ ' : ''}${esc(c.label)}</option>`
        ).join('');

        const porsiInfoHtml = `
            <div class="px-1.5 py-1 text-right leading-tight">
                <div class="font-extrabold text-[11px] text-slate-800">${meta.nominal > 0 ? fmtRp(meta.nominal) : '-'}</div>
                <div class="text-[9px] font-semibold text-slate-500">${meta.totalPorsi} Porsi &times; ${fmtRp(meta.hargaSatuan, false)}</div>
                <select onchange="applyMeetingPorsiScheme('${esc(m.id)}', this.value)" class="mt-0.5 w-full px-1 py-0.5 rounded border ${meta.isKlop ? 'border-emerald-300 bg-emerald-50/90 text-emerald-950' : 'border-rose-400 bg-rose-50 text-rose-900'} text-[9.5px] font-extrabold cursor-pointer outline-none" title="Pilih skema pembagian porsi (Jumlah Orang x Jumlah Hari) agar klop dengan ${meta.totalPorsi} Porsi RKAS">
                    ${schemeOptionsHtml}
                </select>
            </div>`;

        const tamuCellHtml = (meta.tamuCount > 0 || meta.participantMode === 'tamu_only')
            ? `<input type="text" data-mtg-id="${esc(m.id)}" data-field="ketTamu" value="${esc(meta.ketTamu)}" placeholder="Jabatan/Ket. Tamu" oninput="updateMeetingField('${esc(m.id)}','ketTamu',this.value)" class="w-full px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 border-b border-slate-200 bg-transparent outline-none" title="Jabatan / Keterangan Unsur Tamu">
               <input type="text" data-mtg-id="${esc(m.id)}" data-field="namaTamu" value="${esc(meta.namaTamu)}" placeholder="Nama Tamu (opsional, kosong = titik-titik)" oninput="updateMeetingField('${esc(m.id)}','namaTamu',this.value)" class="w-full px-1.5 py-0.5 text-[10px] text-blue-800 bg-transparent outline-none" title="Ketik nama tamu jika sudah ada, atau kosongkan agar tercetak garis titik-titik tulis tangan">`
            : `<div class="px-1.5 py-1 text-[10px] text-emerald-800 font-semibold bg-emerald-50/60 rounded border border-emerald-200/70 leading-tight">
                <div><i class="fa-solid fa-user-check mr-1 text-emerald-600"></i>${meta.participantMode === 'tukang' ? `${meta.tukangCount} Tukang Internal` : `${meta.guruCount} Guru Internal`}</div>
                <div class="text-[9px] text-slate-400 font-normal">(Tanpa tamu eksternal)</div>
               </div>`;

        return `
        <tr class="${rowBg}" data-mtg-id="${esc(m.id)}">
            <td class="p-1 text-center">
                <button type="button" onclick="selectMeetingById('${esc(m.id)}')" class="w-full py-1 px-1.5 rounded font-bold cursor-pointer ${isSelected ? 'bg-[#107c41] text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">#${idx + 1}</button>
                ${badge}${monthTag}
            </td>
            <td class="p-0"><input type="text" data-mtg-id="${esc(m.id)}" data-field="nomorBnu" value="${esc(m.nomorBnu)}" oninput="updateMeetingField('${esc(m.id)}','nomorBnu',this.value)" class="excel-cell-input font-bold text-center"></td>
            <td class="kons-adv-col p-0"><input type="text" data-mtg-id="${esc(m.id)}" data-field="program" value="${esc(m.program)}" oninput="updateMeetingField('${esc(m.id)}','program',this.value)" class="excel-cell-input text-center"></td>
            <td class="kons-adv-col p-0"><input type="text" data-mtg-id="${esc(m.id)}" data-field="kodeKegiatan" value="${esc(m.kodeKegiatan)}" oninput="updateMeetingField('${esc(m.id)}','kodeKegiatan',this.value)" class="excel-cell-input font-mono text-[11px] text-center"></td>
            <td class="p-0"><input type="date" data-mtg-id="${esc(m.id)}" data-field="tanggal" value="${esc(m.tanggal)}" onchange="updateMeetingField('${esc(m.id)}','tanggal',this.value)" class="excel-cell-input"></td>
            <td class="kons-adv-col p-0"><input type="date" data-mtg-id="${esc(m.id)}" data-field="tanggalLunas" value="${esc(m.tanggalLunas || m.tanggal)}" onchange="updateMeetingField('${esc(m.id)}','tanggalLunas',this.value)" class="excel-cell-input"></td>
            <td class="kons-adv-col p-0"><input type="text" data-mtg-id="${esc(m.id)}" data-field="waktu" value="${esc(m.waktu)}" oninput="updateMeetingField('${esc(m.id)}','waktu',this.value)" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" data-mtg-id="${esc(m.id)}" data-field="tempat" value="${esc(m.tempat || '')}" oninput="updateMeetingField('${esc(m.id)}','tempat',this.value)" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" data-mtg-id="${esc(m.id)}" data-field="agenda" value="${esc(m.agenda)}" oninput="updateMeetingField('${esc(m.id)}','agenda',this.value)" class="excel-cell-input font-medium"></td>
            <td class="p-0 bg-slate-50/70 whitespace-nowrap">${porsiInfoHtml}</td>
            <td class="p-0.5 text-center whitespace-nowrap">
                <div class="inline-flex items-center gap-0.5">
                    <input type="number" data-mtg-id="${esc(m.id)}" data-field="jumlahPeserta" min="1" max="200" value="${esc(meta.jumlahPeserta)}" placeholder="${hadirDefault}" onchange="updateMeetingField('${esc(m.id)}','jumlahPeserta',this.value===''?'':Math.max(1,parseInt(this.value,10)||1))" class="w-11 px-1 py-0.5 rounded border border-slate-300 text-center font-extrabold text-[#107c41] bg-white" title="Jumlah Orang / Peserta per Hari">
                    <span class="text-[9px] font-bold text-slate-400">&times;</span>
                    <input type="number" data-mtg-id="${esc(m.id)}" data-field="volumePerOrang" min="1" max="30" value="${esc(meta.volumePerOrang)}" onchange="updateMeetingField('${esc(m.id)}','volumePerOrang',Math.max(1,parseInt(this.value,10)||1))" class="w-9 px-1 py-0.5 rounded border border-amber-300 text-center font-extrabold text-amber-800 bg-amber-50/60" title="Jumlah Hari Kegiatan (otomatis mencetak Hari Pertama s.d. Hari Ke-N)">
                    <span class="text-[9px] font-bold text-slate-500">Hr</span>
                </div>
                ${compBadge}
            </td>
            <td class="p-0.5">${tamuCellHtml}</td>
            <td class="p-0"><select data-mtg-id="${esc(m.id)}" data-field="notulisId" onchange="updateMeetingField('${esc(m.id)}','notulisId',this.value)" class="excel-cell-input bg-transparent">${notulisOpts}</select></td>
            <td class="p-1 text-center"><input type="checkbox" ${m.cetakResume !== false ? 'checked' : ''} onchange="updateMeetingField('${esc(m.id)}','cetakResume',this.checked)" class="w-4 h-4 accent-[#107c41] cursor-pointer" title="Centang agar mencetak Resume/Notulen"></td>
            <td class="p-1 text-center whitespace-nowrap">
                <button type="button" onclick="openResumeEditor('${esc(m.id)}')" class="px-2 py-1 rounded bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold text-[10px] cursor-pointer mr-1" title="Isi / Edit Resume">Isi</button>
                <button type="button" onclick="deleteMeeting('${esc(m.id)}')" class="px-2 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10px] cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('konsumsi') : null;
    if (focus && typeof buildFocusedBnuTableFooterRow === 'function') {
        const mk = appState.activeMonth || 'all';
        const fullInMonth = mk === 'all' ? (appState.meetings || []).length : (appState.meetings || []).filter(m => getMeetingMonthKey(m) === mk).length;
        tbody.innerHTML += buildFocusedBnuTableFooterRow(visCols, filtered.length, fullInMonth, focus.noBukti, 'baris konsumsi');
    }
}

function syncPairedDomField(targetMtgId, field, value) {
    const el = document.querySelector(`[data-mtg-id="${targetMtgId}"][data-field="${field}"]`);
    if (el) el.value = value === undefined || value === null ? '' : value;
}

function applyMeetingPorsiScheme(id, schemeKey) {
    const mtg = appState.meetings.find(m => m.id === id);
    if (!mtg || !schemeKey) return;
    const parts = String(schemeKey).split('x').map(Number);
    const orang = Math.max(1, parts[0] || 1);
    const hari = Math.max(1, parts[1] || 1);
    mtg.jumlahPeserta = orang;
    mtg.volumePerOrang = hari;
    findPairedConsumptionMeetings(mtg).forEach(pMtg => {
        pMtg.jumlahPeserta = orang;
        pMtg.volumePerOrang = hari;
    });
    saveState();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    toast(`Skema porsi [${mtg.nomorBnu}] diatur menjadi ${orang} Orang × ${hari} Hari (${orang * hari} Porsi)!`, 'success');
}

function updateMeetingField(id, field, value) {
    const mtg = appState.meetings.find(m => m.id === id);
    if (!mtg) return;
    const prevType = getConsumptionType(mtg.agenda);
    const prevWasTamu = typeof isKonsumsiTamuEntry === 'function' ? isKonsumsiTamuEntry(mtg.kodeKegiatan, mtg.agenda) : false;
    mtg[field] = value;

    let modeToggled = false;
    if ((field === 'kodeKegiatan' || field === 'agenda') && typeof inferSmartKonsumsiFromNominal === 'function') {
        const nowIsTamu = typeof isKonsumsiTamuEntry === 'function' ? isKonsumsiTamuEntry(mtg.kodeKegiatan, mtg.agenda) : false;
        if (nowIsTamu !== prevWasTamu || field === 'kodeKegiatan') {
            const empCount = appState.employees.filter(e => e.hadir).length || 10;
            const smartNow = inferSmartKonsumsiFromNominal(mtg.nominal, mtg.agenda, mtg.kodeKegiatan, empCount, mtg.program);
            if (nowIsTamu !== prevWasTamu) {
                mtg.hargaSatuan = smartNow.hargaSatuan;
                mtg.totalPorsi = smartNow.totalPorsi;
                mtg.jumlahPeserta = smartNow.jumlahPeserta;
                mtg.volumePerOrang = smartNow.volumePerOrang;
                mtg.ketTamu = smartNow.ketTamu;
                modeToggled = true;
            }
        }
    }

    const meta = getSmartMeetingMeta(mtg);
    if (field === 'jumlahPeserta' && Number(value) > 0 && meta.totalPorsi > 0 && (meta.totalPorsi % Number(value) === 0)) {
        mtg.volumePerOrang = Math.max(1, Math.round(meta.totalPorsi / Number(value)));
    } else if (field === 'volumePerOrang' && Number(value) > 0 && meta.totalPorsi > 0 && (meta.totalPorsi % Number(value) === 0)) {
        mtg.jumlahPeserta = Math.max(1, Math.round(meta.totalPorsi / Number(value)));
    }

    if (field === 'tanggal') {
        mtg.tanggalManual = true;
        // Pertahankan bulanKey tetap pada bulan pembayaran BKU (tanggalLunas) agar kegiatan rapel bulan kemarin (mis. Juli dibayar Agustus) tetap tampil di BKU Agustus!
        if (!mtg.tanggalLunas) {
            mtg.bulanKey = getMonthKeyFromIso(value);
            if (appState.activeMonth !== 'all' && mtg.bulanKey !== appState.activeMonth) {
                appState.activeMonth = mtg.bulanKey;
            }
        }
    } else if (field === 'tanggalLunas') {
        const lunasMk = getMonthKeyFromIso(value);
        if (lunasMk) mtg.bulanKey = lunasMk;
    }

    const paired = findPairedConsumptionMeetings(mtg);
    if (paired.length > 0) {
        const isSourceMakan = prevType === 'makan' || getConsumptionType(mtg.agenda) === 'makan' || (Boolean(mtg.pairGroupId) && prevType !== 'snack');
        const sharedFields = ['nomorBnu', 'program', 'kodeKegiatan', 'tanggal', 'tanggalLunas', 'waktu', 'tempat', 'jumlahPeserta', 'volumePerOrang', 'notulisId', 'ketTamu', 'namaTamu'];

        if (['jumlahPeserta', 'volumePerOrang', 'ketTamu', 'namaTamu'].includes(field)) {
            paired.forEach(pMtg => {
                pMtg.jumlahPeserta = mtg.jumlahPeserta;
                pMtg.volumePerOrang = mtg.volumePerOrang;
                pMtg[field] = value;
                syncPairedDomField(pMtg.id, field, value);
            });
        } else if (isSourceMakan && sharedFields.includes(field)) {
            paired.forEach(pMtg => {
                if (getConsumptionType(pMtg.agenda) === 'snack' || pMtg.pairGroupId === mtg.pairGroupId) {
                    pMtg[field] = value;
                    if (field === 'tanggal') {
                        pMtg.tanggalManual = true;
                        if (!pMtg.tanggalLunas) pMtg.bulanKey = mtg.bulanKey;
                    } else if (field === 'tanggalLunas') {
                        pMtg.bulanKey = mtg.bulanKey;
                    }
                    if (modeToggled && typeof inferSmartKonsumsiFromNominal === 'function') {
                        const empCount = appState.employees.filter(e => e.hadir).length || 10;
                        const pSmart = inferSmartKonsumsiFromNominal(pMtg.nominal, pMtg.agenda, pMtg.kodeKegiatan, empCount, pMtg.program);
                        pMtg.hargaSatuan = pSmart.hargaSatuan;
                        pMtg.totalPorsi = pSmart.totalPorsi;
                        pMtg.jumlahPeserta = pSmart.jumlahPeserta;
                        pMtg.volumePerOrang = pSmart.volumePerOrang;
                        pMtg.ketTamu = pSmart.ketTamu;
                    }
                    syncPairedDomField(pMtg.id, field, value);
                }
            });
        } else if (isSourceMakan && field === 'agenda') {
            const snackAgenda = convertMakanAgendaToSnack(value);
            paired.forEach(pMtg => {
                if (getConsumptionType(pMtg.agenda) === 'snack' || pMtg.pairGroupId === mtg.pairGroupId) {
                    pMtg.agenda = snackAgenda;
                    syncPairedDomField(pMtg.id, 'agenda', snackAgenda);
                }
            });
        }
    }
    saveState();
    if (field === 'tanggal') renderAllMonthBars();
    if (field === 'jumlahPeserta' || field === 'volumePerOrang' || modeToggled) renderKonsumsiTable();
    else updateKonsumsiHeaderAndFormula();
    renderKonsumsiActivePrintSheets();
}

function addKonsumsiPair() {
    if (typeof clearActiveBnuFocus === 'function') clearActiveBnuFocus(false);
    const actMk = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : '';
    const existingInMonth = actMk ? appState.meetings.filter(m => getMeetingMonthKey(m) === actMk) : [];
    const defDate = existingInMonth.length > 0
        ? existingInMonth[existingInMonth.length - 1].tanggal
        : (actMk ? `${actMk}-15` : new Date().toISOString().slice(0, 10));
    const mKey = actMk || getMonthKeyFromIso(defDate);
    const qty = appState.employees.filter(e => e.hadir).length || 10;
    const ts = Date.now();
    const bnu = 'BNU' + (90 + appState.meetings.length + 1);
    const defNot = appState.employees[2]?.id || appState.employees[0]?.id || '';
    const m1 = {
        id: 'mtg-' + ts + '-m', bulanKey: mKey, pairGroupId: 'pair-' + ts, nomorBnu: bnu, program: '04.06.01.', kodeKegiatan: '5.1.02.01.01.0055',
        tanggal: defDate, tanggalLunas: defDate, waktu: '12.30 s/d Selesai', tempat: 'Ruang Guru ' + (appState.school.sekolah || 'Sekolah'),
        agenda: 'Konsumsi (Makan) Kegiatan Rapat Koordinasi Sekolah', jumlahPeserta: qty, nominal: 0, notulisId: defNot, cetakResume: true, resume: ''
    };
    m1.resume = buildOfflineSmartResume(m1);
    const m2 = {
        ...m1, id: 'mtg-' + ts + '-s', waktu: '10.00 s/d Selesai',
        agenda: 'Konsumsi (Snack) Kegiatan Rapat Koordinasi Sekolah', cetakResume: false, resume: ''
    };
    appState.meetings.push(m1, m2);
    appState.activeMeetingIndex = appState.meetings.length - 2;
    saveState();
    renderAllMonthBars();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    toast(`Paket Rapat (${formatMonthKeyLabel(mKey)}) ditambahkan & tersinkronisasi!`, 'success');
}

function deleteMeeting(id) {
    if (appState.meetings.length <= 1) { toast('Minimal harus tersisa 1 data rapat.', 'error'); return; }
    appState.meetings = appState.meetings.filter(m => m.id !== id);
    if (appState.activeMeetingIndex >= appState.meetings.length) appState.activeMeetingIndex = appState.meetings.length - 1;
    saveState();
    renderAllMonthBars();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
}

// --- SMART IMPOR & IMPOR MANUAL KONSUMSI ---
function openKonsumsiArkasModal() {
    konsArkasCandidates = [];
    const fi = document.getElementById('kons-arkas-file');
    if (fi) fi.value = '';
    const pi = document.getElementById('kons-arkas-paste');
    if (pi) pi.value = '';
    renderKonsumsiArkasTable();
    document.getElementById('modal-konsumsi-arkas').classList.remove('hidden');
}

function draftsToKonsumsiCandidates(draftList) {
    return draftList.map(d => {
        const isSnack = /\b(snack|kudapan|kue|ringan)\b/i.test(d.uraian);
        const isKombel = /\b(komunitas\s+belajar|kombel)\b/i.test(String(d.uraian || '')) || String(d.program || '').startsWith('04.06');
        return {
            selected: true,
            sourceDraftId: d.id,
            tanggal: d.tanggal,
            nomorBnu: d.noBukti,
            program: d.program || '04.06.01.',
            kodeKegiatan: d.rekening || '5.1.02.01.01.0055',
            waktu: isKombel ? '12.30 s/d Selesai' : (isSnack ? '10.00 s/d Selesai' : '12.30 s/d Selesai'),
            tempat: 'Ruang Guru ' + (appState.school.sekolah || 'Sekolah'),
            agenda: d.uraian,
            nominal: Number(d.jumlah) || 0,
            jenis: isSnack ? 'Snack' : 'Makan',
            cetakResume: !isSnack
        };
    });
}

function pullKonsumsiCandidatesFromDrafts() {
    const konsDrafts = getFilteredDrafts().filter(d => d.kategori === 'konsumsi');
    if (konsDrafts.length === 0) { toast(`Belum ada draf konsumsi pada ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`, 'error'); return; }
    konsArkasCandidates = draftsToKonsumsiCandidates(konsDrafts);
    renderKonsumsiArkasTable();
    toast(`Ditemukan ${konsArkasCandidates.length} transaksi konsumsi (${formatMonthKeyLabel(appState.activeMonth || 'all')}).`, 'success');
}

async function handleKonsumsiArkasFile(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    try {
        const buf = await file.arrayBuffer();
        let aoa = [];
        if (file.name.toLowerCase().endsWith('.pdf')) {
            aoa = await extractRowsFromArkasPdf(buf);
        } else {
            if (typeof XLSX === 'undefined') throw new Error('Library SheetJS belum siap.');
            const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
            wb.SheetNames.forEach(sn => { aoa = aoa.concat(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' })); });
        }
        const drafts = parseMatrixToDrafts(aoa).filter(d => d.kategori === 'konsumsi');
        konsArkasCandidates = draftsToKonsumsiCandidates(drafts);
        renderKonsumsiArkasTable();
        toast(konsArkasCandidates.length ? `Ditemukan ${konsArkasCandidates.length} transaksi konsumsi!` : 'Tidak ditemukan transaksi konsumsi.', konsArkasCandidates.length ? 'success' : 'error');
    } catch (err) {
        toast('Gagal membaca BKU ARKAS: ' + err.message, 'error');
    }
}

function processKonsumsiPasteArkas() {
    const raw = (document.getElementById('kons-arkas-paste')?.value || '').trim();
    if (!raw) { toast('Tempel baris BKU terlebih dahulu.', 'error'); return; }
    const aoa = parsePastedBkuToMatrix(raw);
    const drafts = parseMatrixToDrafts(aoa).filter(d => d.kategori === 'konsumsi');
    konsArkasCandidates = draftsToKonsumsiCandidates(drafts);
    renderKonsumsiArkasTable();
}

function toggleAllKonsumsiArkasCandidates(checked) {
    konsArkasCandidates.forEach(c => { c.selected = checked; });
    renderKonsumsiArkasTable();
}

function renderKonsumsiArkasTable() {
    document.getElementById('kons-arkas-count').textContent = String(konsArkasCandidates.length);
    const tbody = document.getElementById('kons-arkas-tbody');
    if (konsArkasCandidates.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="py-6 text-center text-slate-400 italic">Silakan pilih file BKU ARKAS, paste teks, atau klik "Ambil dari Draf BKU Modul 1".</td></tr>';
        return;
    }
    tbody.innerHTML = konsArkasCandidates.map((it, idx) => `
        <tr class="bg-white hover:bg-amber-50/40">
            <td class="p-1 text-center"><input type="checkbox" ${it.selected ? 'checked' : ''} onchange="konsArkasCandidates[${idx}].selected=this.checked" class="w-4 h-4 accent-[#107c41] cursor-pointer"></td>
            <td class="p-0.5"><input type="date" value="${esc(it.tanggal)}" onchange="konsArkasCandidates[${idx}].tanggal=this.value" class="w-full px-1 py-1 text-[11px] bg-transparent outline-none"></td>
            <td class="p-0.5"><input type="text" value="${esc(it.nomorBnu)}" oninput="konsArkasCandidates[${idx}].nomorBnu=this.value" class="w-full px-1 py-1 text-[11px] font-bold text-center bg-transparent outline-none"></td>
            <td class="p-0.5"><input type="text" value="${esc(it.program)}" oninput="konsArkasCandidates[${idx}].program=this.value" class="w-full px-1 py-1 text-[11px] text-center bg-transparent outline-none"></td>
            <td class="p-0.5"><input type="text" value="${esc(it.kodeKegiatan)}" oninput="konsArkasCandidates[${idx}].kodeKegiatan=this.value" class="w-full px-1 py-1 text-[10px] font-mono text-center bg-transparent outline-none"></td>
            <td class="p-0.5"><input type="text" value="${esc(it.agenda)}" oninput="konsArkasCandidates[${idx}].agenda=this.value" class="w-full px-1.5 py-1 text-[11px] font-medium bg-transparent outline-none"></td>
            <td class="p-1 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${it.jenis === 'Snack' ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'}">${esc(it.jenis)}</span></td>
            <td class="p-1 text-center"><input type="checkbox" ${it.cetakResume ? 'checked' : ''} onchange="konsArkasCandidates[${idx}].cetakResume=this.checked" class="w-4 h-4 accent-[#107c41] cursor-pointer"></td>
        </tr>`).join('');
}

function confirmKonsumsiArkasImport() {
    const chosen = konsArkasCandidates.filter(c => c.selected);
    if (chosen.length === 0) { toast('Pilih minimal 1 transaksi konsumsi.', 'error'); return; }
    const mode = document.querySelector('input[name="kons-arkas-mode"]:checked')?.value || 'append';
    const defNot = appState.employees[2]?.id || appState.employees[0]?.id || '';
    const defQty = appState.employees.filter(e => e.hadir).length || appState.employees.length;

    const fakeDrafts = chosen.map((it, idx) => ({
        id: it.sourceDraftId || ('ka-' + Date.now() + '-' + idx),
        tanggal: it.tanggal,
        program: it.program,
        rekening: it.kodeKegiatan,
        noBukti: it.nomorBnu,
        uraian: it.agenda,
        jumlah: it.nominal
    }));
    const newMeetings = createMeetingObjectsFromDraftList(fakeDrafts, defNot, defQty).map((m, idx) => {
        m.cetakResume = chosen[idx].cetakResume;
        m.resume = m.cetakResume ? buildOfflineSmartResume(m) : '';
        return m;
    });

    if (mode === 'replace') {
        const impMonths = new Set(newMeetings.map(m => getMeetingMonthKey(m)));
        const kept = appState.meetings.filter(m => !impMonths.has(getMeetingMonthKey(m)));
        appState.meetings = kept.concat(newMeetings);
        appState.activeMeetingIndex = kept.length;
    } else {
        appState.meetings = appState.meetings.concat(newMeetings);
        appState.activeMeetingIndex = appState.meetings.length - newMeetings.length;
    }
    const lastMk = getMeetingMonthKey(newMeetings[newMeetings.length - 1]);
    if (lastMk) appState.activeMonth = lastMk;

    saveState();
    closeModal('modal-konsumsi-arkas');
    renderAllMonthBars();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    toast(`${newMeetings.length} kegiatan konsumsi (${formatMonthKeyLabel(appState.activeMonth)}) berhasil dimasukkan! Bulan lain tetap tersimpan.`, 'success');
}

function openImportManualMeetingsModal() {
    document.getElementById('import-manual-mtg-paste').value = '';
    const fi = document.getElementById('import-manual-mtg-file');
    if (fi) fi.value = '';
    document.getElementById('modal-import-manual-meetings').classList.remove('hidden');
}

function downloadManualMeetingTemplate() {
    if (typeof XLSX === 'undefined') { toast('Library Excel belum siap.', 'error'); return; }
    const qty = appState.employees.filter(e => e.hadir).length || 10;
    const ws = XLSX.utils.aoa_to_sheet([
        ['Nomor (BNU)', 'Program', 'Kode Rekening', 'Tgl. Kegiatan (YYYY-MM-DD)', 'Tgl. Lunas Bayar (YYYY-MM-DD)', 'Waktu', 'Tempat', 'Jenis Kegiatan / Acara', 'Jml. Guru', 'Cetak Resume (YA/TIDAK)'],
        ['BNU87', '03.03.06.', '5.1.02.01.01.0055', '2026-08-24', '2026-08-24', '12.30 s/d Selesai', 'Ruang Guru ' + (appState.school.sekolah || 'Sekolah'), 'Konsumsi (Makan) Kegiatan Perkemahan HUT Pramuka', qty, 'YA'],
        ['BNU87', '03.03.06.', '5.1.02.01.01.0055', '2026-08-24', '2026-08-24', '10.00 s/d Selesai', 'Ruang Guru ' + (appState.school.sekolah || 'Sekolah'), 'Konsumsi (Snack) Kegiatan Perkemahan Pramuka Tk. Sekolah', qty, 'TIDAK']
    ]);
    ws['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 22 }, { wch: 24 }, { wch: 26 }, { wch: 18 }, { wch: 28 }, { wch: 46 }, { wch: 12 }, { wch: 22 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Rapat');
    XLSX.writeFile(wb, 'Template_Impor_Rapat_Konsumsi.xlsx');
}

function applyImportedManualMeetings(rows) {
    const valid = rows.filter(r => r.agenda && r.agenda.trim().length > 0);
    if (valid.length === 0) { toast('Tidak ada baris kegiatan valid ditemukan.', 'error'); return; }
    const mode = document.querySelector('input[name="import-manual-mtg-mode"]:checked')?.value || 'append';
    const autoRes = document.getElementById('import-manual-auto-resume')?.checked !== false;
    const defNot = appState.employees[2]?.id || appState.employees[0]?.id || '';
    const defQty = appState.employees.filter(e => e.hadir).length || appState.employees.length;
    const today = new Date().toISOString().slice(0, 10);

    const mapped = valid.map((r, idx) => {
        const tgl = r.tanggal ? normDateIso(r.tanggal) : today;
        const tglL = r.tanggalLunas ? normDateIso(r.tanggalLunas) : tgl;
        const qty = parseInt(r.jumlahPeserta, 10);
        const crRaw = String(r.cetakResume || '').trim().toLowerCase();
        const isSnack = /\b(snack|kudapan|kue|ringan)\b/i.test(r.agenda);
        let cetakResume = !isSnack;
        if (['ya', 'yes', 'true', '1', 'y'].includes(crRaw)) cetakResume = true;
        else if (['tidak', 'no', 'false', '0', 't', 'n'].includes(crRaw)) cetakResume = false;
        const m = {
            id: 'mtg-man-' + Date.now() + '-' + idx,
            bulanKey: getMonthKeyFromIso(tgl),
            pairGroupId: 'pair-man-' + (r.nomorBnu || idx),
            nomorBnu: (r.nomorBnu || ('BNU' + (50 + idx + 1))).trim(),
            program: (r.program || '04.06.01.').trim(),
            kodeKegiatan: (r.kodeKegiatan || '5.1.02.01.01.0055').replace(/\s+/g, ''),
            tanggal: tgl, tanggalLunas: tglL,
            waktu: (r.waktu || ((/\b(komunitas\s+belajar|kombel)\b/i.test(String(r.agenda || '')) || String(r.program || '').startsWith('04.06')) ? '12.30 s/d Selesai' : (isSnack ? '10.00 s/d Selesai' : '12.30 s/d Selesai'))).trim(),
            tempat: (r.tempat || ('Ruang Guru ' + (appState.school.sekolah || 'Sekolah'))).trim(),
            agenda: r.agenda.trim(),
            jumlahPeserta: (!isNaN(qty) && qty > 0) ? qty : defQty,
            nominal: 0, notulisId: defNot, cetakResume, resume: ''
        };
        if (autoRes && cetakResume) m.resume = buildOfflineSmartResume(m);
        return m;
    });

    if (mode === 'replace') {
        const impMonths = new Set(mapped.map(m => getMeetingMonthKey(m)));
        const kept = appState.meetings.filter(m => !impMonths.has(getMeetingMonthKey(m)));
        appState.meetings = kept.concat(mapped);
        appState.activeMeetingIndex = kept.length;
    } else {
        appState.meetings = appState.meetings.concat(mapped);
        appState.activeMeetingIndex = appState.meetings.length - mapped.length;
    }
    const lastMk = getMeetingMonthKey(mapped[mapped.length - 1]);
    if (lastMk) appState.activeMonth = lastMk;
    saveState();
    closeModal('modal-import-manual-meetings');
    renderAllMonthBars();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    toast(`${mapped.length} data rapat (${formatMonthKeyLabel(appState.activeMonth)}) berhasil diimpor!`, 'success');
}

function handleManualMeetingExcelFile(inp) {
    const f = inp.files && inp.files[0];
    if (!f || typeof XLSX === 'undefined') return;
    const r = new FileReader();
    r.onload = (ev) => {
        try {
            const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
            const aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
            const parsed = [];
            aoa.forEach((row, idx) => {
                const cells = row.map(c => (typeof c === 'number' ? c : String(c || '').trim()));
                if (!cells.some(c => String(c).trim() !== '')) return;
                const j = cells.join(' ').toLowerCase();
                if (idx === 0 && (j.includes('bnu') || j.includes('kegiatan'))) return;
                const c8 = String(cells[8] || '').trim(), c9 = String(cells[9] || '').trim();
                const hasQty = /^\d+$/.test(c8) || c9 !== '';
                parsed.push({
                    nomorBnu: String(cells[0] || ''), program: String(cells[1] || ''), kodeKegiatan: String(cells[2] || ''),
                    tanggal: cells[3], tanggalLunas: cells[4], waktu: String(cells[5] || ''), tempat: String(cells[6] || ''),
                    agenda: String(cells[7] || ''), jumlahPeserta: hasQty ? c8 : '', cetakResume: hasQty ? c9 : c8
                });
            });
            applyImportedManualMeetings(parsed);
        } catch (err) { toast('Gagal membaca template: ' + err.message, 'error'); }
    };
    r.readAsArrayBuffer(f);
}

function processPasteManualMeetings() {
    const raw = (document.getElementById('import-manual-mtg-paste')?.value || '').trim();
    if (!raw) { toast('Tempel baris rapat dari Excel terlebih dahulu.', 'error'); return; }
    const parsed = [];
    raw.split(/\r?\n/).filter(l => l.trim()).forEach((line, idx) => {
        const cols = (line.includes('\t') ? line.split('\t') : line.split(';')).map(c => c.trim());
        const j = cols.join(' ').toLowerCase();
        if (idx === 0 && (j.includes('bnu') || j.includes('jenis kegiatan'))) return;
        const c8 = (cols[8] || '').trim(), c9 = (cols[9] || '').trim();
        const hasQty = /^\d+$/.test(c8) || c9 !== '';
        parsed.push({
            nomorBnu: cols[0] || '', program: cols[1] || '', kodeKegiatan: cols[2] || '',
            tanggal: cols[3] || '', tanggalLunas: cols[4] || '', waktu: cols[5] || '', tempat: cols[6] || '',
            agenda: cols[7] || '', jumlahPeserta: hasQty ? c8 : '', cetakResume: hasQty ? c9 : c8
        });
    });
    applyImportedManualMeetings(parsed);
}
