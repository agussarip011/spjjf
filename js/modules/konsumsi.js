// ==================== MODUL KONSUMSI & RAPAT (INTEGRASI LENGKAP) ====================
function getConsumptionType(agenda, mtgRef = null) {
    if (mtgRef && (mtgRef.konsumsiSubtype === 'snack' || mtgRef.konsumsiSubtype === 'makan')) {
        const txtT = typeof detectKonsumsiSubtypeFromText === 'function' ? detectKonsumsiSubtypeFromText(agenda) : 'other';
        if (txtT === 'snack' || txtT === 'makan') return txtT;
        return mtgRef.konsumsiSubtype;
    }
    if (typeof detectKonsumsiSubtypeFromText === 'function') {
        return detectKonsumsiSubtypeFromText(agenda);
    }
    const s = String(agenda || '').toLowerCase();
    if (/\b(snack|snak|snek|kudapan|kudap|kue|jajanan|roti|cemilan|ringan)\b|snack\s*box|snackbox/.test(s)) return 'snack';
    if (/\b(makan|makanan|nasi|prasmanan|jamuan)\b/.test(s)) return 'makan';
    return 'other';
}

function buildUnifiedKonsumsiGroups(meetingList = null) {
    const list = Array.isArray(meetingList) ? meetingList : (typeof getFilteredMeetings === 'function' ? getFilteredMeetings() : (appState.meetings || []));
    const idSet = new Set(list.map(m => m.id));
    const usedIds = new Set();
    const groups = [];

    list.forEach(m => {
        if (!m || usedIds.has(m.id)) return;
        const partners = findPairedConsumptionMeetings(m).filter(p => p && idSet.has(p.id) && !usedIds.has(p.id));
        const members = [m, ...partners];
        members.forEach(x => usedIds.add(x.id));

        let makan = members.find(x => getConsumptionType(x.agenda, x) === 'makan') || null;
        let snack = members.find(x => x !== makan && getConsumptionType(x.agenda, x) === 'snack') || null;
        if (!makan && !snack) {
            if (members.length >= 2) {
                const sorted = [...members].sort((a, b) => (Number(b.nominal) || 0) - (Number(a.nominal) || 0));
                makan = sorted[0];
                snack = sorted[1];
            } else {
                makan = members[0];
            }
        } else if (!makan && members.length >= 2) {
            makan = members.find(x => x !== snack) || null;
        }
        // Jamin aturan Resume hanya pada Konsumsi Makan
        if (snack) {
            snack.cetakResume = false;
            snack.cetakDaftarHadir = false;
        }
        const primary = makan || snack || m;
        groups.push({
            id: primary.id,
            primary,
            makan,
            snack,
            members,
            isPaired: Boolean(makan && snack)
        });
    });

    return groups;
}

function getActiveMeetingGroup() {
    const groups = buildUnifiedKonsumsiGroups();
    if (!groups.length) return null;
    const cur = appState.meetings[appState.activeMeetingIndex];
    if (cur) {
        const hit = groups.find(g => g.members.some(x => x.id === cur.id));
        if (hit) {
            // Arahkan activeMeetingIndex ke primary (Makan) agar tab Daftar Hadir/Notulen/Surat konsisten
            const pIdx = appState.meetings.findIndex(m => m.id === hit.primary.id);
            if (pIdx >= 0) appState.activeMeetingIndex = pIdx;
            return hit;
        }
    }
    const firstIdx = appState.meetings.findIndex(m => m.id === groups[0].primary.id);
    appState.activeMeetingIndex = firstIdx >= 0 ? firstIdx : 0;
    return groups[0];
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
    if (!sourceMtg) return [];
    if (sourceMtg.pairGroupId) {
        const byGroup = appState.meetings.filter(other => other.id !== sourceMtg.id && other.pairGroupId === sourceMtg.pairGroupId);
        if (byGroup.length > 0) return byGroup;
    }
    const srcType = getConsumptionType(sourceMtg.agenda, sourceMtg);
    const srcMk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(sourceMtg) : (sourceMtg.bulanKey || '');
    const srcBnu = String(sourceMtg.nomorBnu || '').replace(/\s+/g, '').toUpperCase();
    const srcProg = String(sourceMtg.program || '').trim();
    const srcBase = normalizeBaseAgenda(sourceMtg.agenda);

    if (srcType === 'makan' || srcType === 'snack') {
        const targetType = srcType === 'makan' ? 'snack' : 'makan';
        const candidates = appState.meetings.filter(other => other.id !== sourceMtg.id && getConsumptionType(other.agenda, other) === targetType);
        const byBnu = candidates.filter(other => {
            const othBnu = String(other.nomorBnu || '').replace(/\s+/g, '').toUpperCase();
            const othMk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(other) : (other.bulanKey || '');
            return Boolean(srcBnu && othBnu && srcBnu === othBnu && (!srcMk || !othMk || srcMk === othMk) && (isAgendaSimilar(srcBase, normalizeBaseAgenda(other.agenda)) || srcBase === '' || normalizeBaseAgenda(other.agenda) === ''));
        });
        if (byBnu.length === 1) return byBnu;
        const byBnuExact = candidates.filter(other => {
            const othBnu = String(other.nomorBnu || '').replace(/\s+/g, '').toUpperCase();
            const othMk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(other) : (other.bulanKey || '');
            return Boolean(srcBnu && othBnu && srcBnu === othBnu && (!srcMk || !othMk || srcMk === othMk));
        });
        if (byBnuExact.length === 1) return byBnuExact;
        const byDateAndAgenda = candidates.filter(other =>
            Boolean(sourceMtg.tanggal && other.tanggal && sourceMtg.tanggal === other.tanggal) && isAgendaSimilar(srcBase, normalizeBaseAgenda(other.agenda))
        );
        if (byDateAndAgenda.length === 1) return byDateAndAgenda;
        const byProg = candidates.filter(other => Boolean(srcProg && other.program && srcProg === other.program.trim()) && isAgendaSimilar(srcBase, normalizeBaseAgenda(other.agenda)));
        return byProg.length === 1 ? byProg : [];
    }

    // Fallback untuk uraian generik sekolah lain (tanpa kata Makan/Snack): pasangkan 2 baris pada BNU & bulan yang sama
    if (srcBnu && srcBnu !== '-') {
        const sameBnu = appState.meetings.filter(other => {
            if (other.id === sourceMtg.id) return false;
            const othBnu = String(other.nomorBnu || '').replace(/\s+/g, '').toUpperCase();
            const othMk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(other) : (other.bulanKey || '');
            return othBnu === srcBnu && (!srcMk || !othMk || srcMk === othMk);
        });
        if (sameBnu.length === 1) return sameBnu;
    }
    return [];
}

function getActiveMeeting() {
    const grp = getActiveMeetingGroup();
    return grp ? grp.primary : null;
}

function getSmartMeetingMeta(mtg) {
    const hadirList = appState.employees.filter(e => e.hadir);
    const empCount = hadirList.length || 10;
    if (!mtg) {
        return {
            isSnack: false, isKonsumsiTamu: false, jenisLabel: 'Makan', hargaSatuan: 30000,
            hargaSource: 'tarif_sekolah', sshCeiling: 30000, isOverSsh: false, isExactDiv: true,
            isAmbiguousEstimate: false, hargaManual: false, totalPorsi: empCount,
            jumlahPeserta: empCount, volumePerOrang: 1, guruCount: empCount, tamuCount: 0, tukangCount: 0,
            participantMode: 'guru_plus_tamu', ketTamu: 'Narasumber / Pengawas Pembina', namaTamu: '',
            nominal: 0, isKlop: true
        };
    }
    const paired = findPairedConsumptionMeetings(mtg)[0] || null;
    const savedHarga = Math.max(0, Math.round(Number(mtg.hargaSatuan) || 0));
    const isManualHarga = Boolean(mtg.hargaManual) && savedHarga > 0;
    const forcedSub = getConsumptionType(mtg.agenda, mtg) === 'snack' ? 'snack' : 'makan';
    const smart = typeof inferSmartKonsumsiFromNominal === 'function'
        ? inferSmartKonsumsiFromNominal(mtg.nominal, mtg.agenda, mtg.kodeKegiatan, empCount, mtg.program, '', {
            pairedNominal: Number(paired?.nominal) || 0,
            manualHarga: isManualHarga ? savedHarga : 0,
            forceSubtype: forcedSub
        })
        : { isSnack: getConsumptionType(mtg.agenda) === 'snack', isKonsumsiTamu: false, jenisLabel: 'Makan', hargaSatuan: 30000, hargaSource: 'estimasi', sshCeiling: 30000, isOverSsh: false, isAmbiguousEstimate: false, totalPorsi: empCount, jumlahPeserta: empCount, volumePerOrang: 1, guruCount: empCount, tamuCount: 0, tukangCount: 0, participantMode: 'guru_plus_tamu', ketTamu: 'Narasumber / Pengawas Pembina' };

    const nominal = Math.max(0, Math.round(Number(mtg.nominal) || 0));
    // Hormati harga satuan yang dikunci manual atau sudah klop dengan nominal BKU (jangan pernah dipaksa ke pagu tertinggi SSH!)
    const savedDividesClean = savedHarga > 0 && (nominal === 0 || nominal % savedHarga === 0);
    const preferRkasOverride = !isManualHarga && smart.hargaSource === 'rkas' && savedHarga !== smart.hargaSatuan;
    const hargaSatuan = isManualHarga
        ? savedHarga
        : (!preferRkasOverride && savedDividesClean ? savedHarga : smart.hargaSatuan);
    const hargaSource = isManualHarga
        ? 'manual'
        : (!preferRkasOverride && savedDividesClean && savedHarga === Number(mtg.hargaSatuan) ? (mtg.hargaSource || smart.hargaSource || 'tarif_sekolah') : (smart.hargaSource || 'estimasi'));
    const sshCeiling = Number(smart.sshCeiling) || (smart.isKonsumsiTamu ? (smart.isSnack ? 21000 : 50000) : (smart.isSnack ? 20000 : 30000));
    const isOverSsh = hargaSatuan > sshCeiling;
    const isExactDiv = nominal > 0 ? (nominal % hargaSatuan === 0) : true;
    const isAmbiguousEstimate = Boolean(smart.isAmbiguousEstimate && !isManualHarga && hargaSource === 'estimasi');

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
        hargaSource,
        hargaManual: isManualHarga,
        sshCeiling,
        isOverSsh,
        isExactDiv,
        isAmbiguousEstimate,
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

    const agendaStr = String(m?.agenda || '');
    const progStr = String(m?.program || '').trim();
    const isCamping = /\b(kemping|camping|perkemahan|persami|kemah|jambore)\b/i.test(agendaStr);
    const isSpmb = /\b(spmb|ppdb|pmb|penerimaan\s+(murid|peserta\s+didik)\s+baru)\b/i.test(agendaStr) || progStr.startsWith('03.01.01');
    const startInBreak = typeof getSchoolBreakReasonFromCalendar === 'function' ? Boolean(getSchoolBreakReasonFromCalendar(startIso)) : false;
    const allowBreak = isSpmb || isCamping || startInBreak;

    const dates = [_formatIsoLocalDate(startDt)];
    const cur = new Date(startDt.getFullYear(), startDt.getMonth(), startDt.getDate(), 12, 0, 0);
    let safety = 0;
    while (dates.length < totalDays && safety < 45) {
        safety++;
        cur.setDate(cur.getDate() + 1);
        const dow = cur.getDay();
        const iso = _formatIsoLocalDate(cur);
        if (typeof isCalendarSchoolWorkingDay === 'function') {
            if (!isCalendarSchoolWorkingDay(iso, { allowWeekend: isCamping, allowSchoolBreak: allowBreak })) continue;
        } else {
            if (KONSUMSI_NATIONAL_HOLIDAYS.has(iso)) continue;
            if (!isCamping && (dow === 0 || dow === 6)) continue;
        }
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

function _getKonsumsiWorkingDays(year, month, opts = {}) {
    if (typeof getCalendarWorkingDaysInMonth === 'function') {
        return getCalendarWorkingDaysInMonth(year, month, opts);
    }
    const yr = parseInt(year, 10) || 2026;
    const mo = Math.max(1, Math.min(12, parseInt(month, 10) || 1));
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const out = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(yr, mo - 1, d, 12, 0, 0);
        const dow = dt.getDay();
        if (!opts.allowWeekend && (dow === 0 || dow === 6)) continue;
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
    const spanDays = Math.max(1, Number(opts.spanDays) || 1);
    const usedNumsInMonth = Array.from(usedDates)
        .filter(iso => workDays[0] && iso.startsWith(workDays[0].iso.slice(0, 7)))
        .map(iso => parseInt(iso.slice(8, 10), 10))
        .filter(Number.isFinite);

    const workDaySet = new Set(workDays.map(w => w.day));
    const hasCleanSpan = (startDay) => {
        if (spanDays <= 1) return true;
        // Cek apakah minimal spanDays hari kerja tersedia berdekatan tanpa melompati libur panjang (>4 hari)
        let found = 1;
        let last = startDay;
        for (let d = startDay + 1; d <= 31 && found < spanDays; d++) {
            if (!workDaySet.has(d)) continue;
            if (d - last > 4) return false;
            found++;
            last = d;
        }
        return found >= spanDays;
    };

    const inWindow = workDays.filter(w => w.day >= minDay && w.day <= maxDay && !usedDates.has(w.iso));
    const fallbackUnused = workDays.filter(w => !usedDates.has(w.iso));
    const basePool = inWindow.length > 0 ? inWindow : (fallbackUnused.length > 0 ? fallbackUnused : workDays);
    const cleanSpanPool = spanDays > 1 ? basePool.filter(w => hasCleanSpan(w.day)) : basePool;
    const pool = cleanSpanPool.length > 0 ? cleanSpanPool : basePool;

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
    if (list.length === 0) return { updatedUnits: 0, movedToPrevMonth: 0, anchoredCount: 0 };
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
    let anchoredCount = 0;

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
            u.maxSpan = Math.min(6, Math.max(1, ...u.rows.map(r => Number(r.volumePerOrang) || 1)));
            u.isSpmb = /\b(spmb|ppdb|pmb|penerimaan\s+(murid|peserta\s+didik)\s+baru)\b/i.test(agAll) || prog.startsWith('03.01.01');
            u.isMpls = /\b(mpls|masa\s+pengenalan\s+lingkungan)\b/i.test(agAll) || prog.startsWith('03.01.03');
            u.isPramuka = /\b(pramuka|perkemahan|kemping|camping|persami|kemah|jambore)\b/i.test(agAll) || prog.startsWith('03.03.06');
            u.isPhbn = /\b(phbn|hari\s+besar\s+nasional|hut\s*ri|kemerdekaan|17\s*agustus|kartini|hardiknas|harkitnas|pancasila|sumpah\s+pemuda|hari\s+pahlawan|hari\s+guru|pgri|hari\s+ibu)\b/i.test(agAll) || prog.startsWith('03.03.21');
            u.isPhba = /\b(phba|phbi|hari\s+besar\s+(agama|islam|keagamaan)|isra\s*mi'?k?raj|maulid|ramad[ah]n|pesantren\s+kilat|sanlat|smarttren|halal\s*bihalal|idul\s*adha|qurban|muharam|tahun\s+baru\s+islam)\b/i.test(agAll) || prog.startsWith('03.03.20') || prog.startsWith('03.03.22');
            u.isKombel = /\b(komunitas\s+belajar|kombel)\b/i.test(agAll) || prog.startsWith('04.06.01');
            u.lunasIso = u.rows[0]?.tanggalLunas || u.rows[0]?.tanggal || `${payMk}-01`;
            u.payDay = parseInt(String(u.lunasIso).slice(8, 10), 10) || 1;
            u.targetMonthKey = payMk;
            u.preferredDay = 0;
            u.preferDow = 0;
            u.calendarAnchor = null;
        });

        // Deteksi kegiatan rapel dari bulan kosong sebelumnya (contoh: Juli = 0 transaksi, dibayar di Agustus)
        const hasCatchUpSignals = prevMonthZeroBelanja || (prevMonthZeroKonsumsi && units.length >= 4 && (
            units.some(u => (u.isMpls || u.isSpmb) && mo === 8) ||
            units.filter(u => u.isKombel).length >= 2
        ));

        if (prevMk && hasCatchUpSignals) {
            const prevAssigned = new Set();
            // 1. SPMB (03.01.01.) & MPLS (03.01.03.) pada bulan pembayaran Agustus selalu kegiatan bulan Juli (awal tahun ajaran baru)
            if (mo === 8) {
                units.forEach(u => {
                    if (u.isSpmb) {
                        u.targetMonthKey = prevMk;
                        u.preferredDay = 6; // Awal Juli sebelum MPLS Kaldik
                        prevAssigned.add(u.unitKey);
                    } else if (u.isMpls) {
                        u.targetMonthKey = prevMk;
                        u.preferredDay = 13; // Akan disempurnakan oleh anchor Kaldik MPLS
                        prevAssigned.add(u.unitKey);
                    }
                });
            }
            // 2. Kegiatan berulang yang muncul >= 2 kali dalam bulan rapel (mis. Kombel 04.06.01 2 pasang di BNU93)
            const byRecurringProg = new Map();
            units.forEach(u => {
                if (prevAssigned.has(u.unitKey) || (mo === 8 && (u.isPramuka || u.isPhbn || u.isPhba))) return;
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
                const eligible = units.filter(u => !(mo === 8 && (u.isPramuka || u.isPhbn || u.isPhba)));
                const takePrev = Math.max(1, Math.floor(eligible.length / 2));
                for (let i = 0; i < takePrev; i++) {
                    eligible[i].targetMonthKey = prevMk;
                    prevAssigned.add(eligible[i].unitKey);
                }
            }
        }

        const maxPayDayInMonth = Math.max(...units.map(u => u.payDay), 1);

        // Jalankan Mesin Penalaran Kaldik KBB & Hari Libur Nasional untuk setiap unit
        units.forEach(u => {
            const isPrevTarget = u.targetMonthKey === prevMk;
            const useBeforePay = !isPrevTarget && (u.payDay >= 14 || maxPayDayInMonth >= 15);
            const effectiveMaxDay = isPrevTarget ? 31 : (useBeforePay ? Math.max(u.payDay, 14) : 31);

            if (typeof resolveSmartEventCalendarAnchor === 'function') {
                const anchor = resolveSmartEventCalendarAnchor({
                    agenda: u.agendaJoined,
                    program: u.program,
                    targetMonthKey: u.targetMonthKey,
                    volumeDays: u.maxSpan,
                    maxAllowedDay: effectiveMaxDay
                });
                if (anchor) {
                    u.calendarAnchor = anchor;
                    if (anchor.preferredDay > 0) u.preferredDay = anchor.preferredDay;
                    if (anchor.preferDow > 0 && !u.preferDow) u.preferDow = anchor.preferDow;
                    if (anchor.kind !== 'kombel') anchoredCount++;
                }
            }
            // Fallback bila modul kalender tidak tersedia
            if (!u.calendarAnchor && u.targetMonthKey === payMk) {
                if (mo === 8 && u.isPramuka) u.preferredDay = u.maxSpan >= 3 ? 13 : 14;
                else if (mo === 8 && u.isPhbn) u.preferredDay = 18;
                else if (u.isKombel) u.preferDow = 4;
            }
        });

        // Proses penjadwalan tanggal: prioritaskan anchor kalender (MPLS/SPMB/PHBN/PHBA/Pramuka/Sumatif/Rapor), lalu Kombel, lalu lainnya
        const assignOrder = units.slice().sort((a, b) => {
            const prio = (u) => {
                if (u.calendarAnchor && u.calendarAnchor.kind !== 'kombel') return 0;
                if (u.preferredDay > 0) return 1;
                if (u.preferDow > 0) return 2;
                return 3;
            };
            const dp = prio(a) - prio(b);
            if (dp !== 0) return dp;
            return _parseBnuNumericOrder(a.bnu) - _parseBnuNumericOrder(b.bnu);
        });

        const sameMonthUnits = assignOrder.filter(u => u.targetMonthKey === payMk);

        assignOrder.forEach((u) => {
            if (respectManual && u.isManual) return;

            const [tYrStr, tMoStr] = u.targetMonthKey.split('-');
            const tYr = parseInt(tYrStr, 10) || yr;
            const tMo = parseInt(tMoStr, 10) || mo;
            const anchor = u.calendarAnchor;
            const workDays = _getKonsumsiWorkingDays(tYr, tMo, {
                allowWeekend: Boolean(anchor?.allowWeekend),
                allowSchoolBreak: Boolean(anchor?.allowSchoolBreak)
            });

            let chosenIso = '';
            if (u.targetMonthKey === prevMk) {
                // Bulan kemarin yang 0 transaksi: SPMB/MPLS mengikuti Kaldik KBB, lainnya pertengahan-akhir bulan aktif
                chosenIso = _pickUnusedWorkingDay(workDays, globalUsedDates, {
                    minDay: anchor?.minDay || (u.isSpmb ? 1 : (u.isMpls ? 13 : 8)),
                    maxDay: anchor?.maxDay || (u.isSpmb ? 12 : 31),
                    preferredDay: u.preferredDay,
                    preferDow: u.preferDow,
                    minGapDays: anchor && anchor.kind !== 'kombel' ? 0 : 3,
                    spanDays: u.maxSpan
                });
            } else {
                const useBeforePayWindow = u.payDay >= 14 || maxPayDayInMonth >= 15;
                const hasSpecificCalendarAnchor = Boolean(anchor && anchor.kind !== 'kombel' && (anchor.preferredDay > 0 || anchor.preferDow > 0));

                if (hasSpecificCalendarAnchor) {
                    const maxCap = useBeforePayWindow ? Math.min(anchor.maxDay || 31, Math.max(u.payDay, 14)) : (anchor.maxDay || 31);
                    chosenIso = _pickUnusedWorkingDay(workDays, globalUsedDates, {
                        minDay: anchor.minDay || 1,
                        maxDay: Math.max(anchor.minDay || 1, maxCap),
                        preferredDay: anchor.preferredDay || 0,
                        preferDow: anchor.preferDow || 0,
                        minGapDays: 0,
                        spanDays: u.maxSpan
                    });
                } else if (sameMonthUnits.length === 1 && !globalUsedDates.has(u.lunasIso) && workDays.some(w => w.iso === u.lunasIso)) {
                    chosenIso = u.lunasIso;
                } else if (useBeforePayWindow) {
                    const maxCap = Math.max(u.payDay, 14);
                    chosenIso = _pickUnusedWorkingDay(workDays, globalUsedDates, {
                        minDay: 2,
                        maxDay: maxCap,
                        preferredDay: u.preferredDay,
                        preferDow: u.preferDow,
                        minGapDays: 3,
                        spanDays: u.maxSpan
                    });
                } else {
                    const isFirstInMonth = (sameMonthUnits[0] && sameMonthUnits[0].unitKey === u.unitKey) && !u.preferredDay && !anchor;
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
                            minGapDays: 2,
                            spanDays: u.maxSpan
                        });
                    }
                }
            }

            if (!chosenIso) return;
            globalUsedDates.add(chosenIso);

            // Jika kegiatan multi-hari (mis. MPLS 3-4 hari, TKA 3 hari, Perkemahan 3 hari), cadangkan rentang harinya agar BNU lain tidak menabrak
            if (u.maxSpan > 1) {
                const spanDates = getKonsumsiMultiDayDates({
                    tanggal: chosenIso,
                    agenda: u.agendaJoined,
                    program: u.program,
                    volumePerOrang: u.maxSpan
                }, u.maxSpan);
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
                if (anchor?.reasonLabel) {
                    r._calendarReason = anchor.reasonLabel;
                }
                if (r.tanggalManual && !respectManual) {
                    r.tanggalManual = false;
                }
            });
            if (changedUnit) updatedUnits++;
            if (u.targetMonthKey === prevMk) movedToPrevMonth++;
        });
    });

    return { updatedUnits, movedToPrevMonth, anchoredCount };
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
    const anchorNote = res.anchoredCount > 0 ? ` • ${res.anchoredCount} agenda diselaraskan ke Kaldik KBB/Hari Besar (PHBN/PHBA/Pramuka/MPLS)` : '';
    const prevNote = res.movedToPrevMonth > 0 ? ` • ${res.movedToPrevMonth} kegiatan rapel bulan kosong ditempatkan ke bulan sebelumnya (Tgl. Lunas tetap bulan berjalan)` : '';
    toast(`Tanggal kegiatan ${scopeLbl} berhasil diatur otomatis sesuai Kaldik KBB & Libur Nasional${anchorNote}${prevNote}!`, 'success');
}

async function syncKaldikAndHolidayNowUI() {
    if (typeof syncCalendarApisFromNetwork !== 'function') {
        toast('Modul Kaldik & Libur Nasional belum termuat.', 'error');
        return;
    }
    const targetYears = typeof collectRelevantCalendarYears === 'function'
        ? collectRelevantCalendarYears()
        : [parseInt(String(appState?.school?.tahun || new Date().getFullYear()), 10) || 2026];
    const activeYr = parseInt(String(appState?.school?.tahun || new Date().getFullYear()), 10) || 2026;
    toast(`Menyinkronkan Kalender Pendidikan KBB & Hari Libur Nasional (${targetYears.join(', ')}) dari API…`, 'info');
    const res = await syncCalendarApisFromNetwork(targetYears, true);
    const s = res?.summary || (typeof getCalendarSyncSummary === 'function' ? getCalendarSyncSummary(activeYr) : null);
    const cov = s?.activeCoverage;
    if (res?.ok && s) {
        const missingKaldik = (cov?.missingKaldikCodes || []).map(c => typeof formatKaldikCodeToLabel === 'function' ? formatKaldikCodeToLabel(c) : c);
        const yearDetail = cov && cov.hasHolidays
            ? (missingKaldik.length > 0
                ? `TA aktif ${cov.year}: Libur Nasional (${cov.holidayCount} tgl) aktif; Kaldik KBB ${missingKaldik.join(', ')} belum terbit di Disdik KBB (aturan PHBN/Pramuka/Kombel tetap aktif).`
                : `TA aktif ${cov.year}: Lengkap (${cov.holidayCount} libur + Kaldik ${s.kaldikLabels.join(', ')}).`)
            : `Total ${s.kaldikEventCount} agenda Kaldik & ${s.holidayCount} tanggal Libur Nasional.`;
        toast(`Sinkronisasi API selesai! ${yearDetail} Klik "Atur Tanggal Otomatis" untuk menerapkan.`, 'success');
    } else if (s) {
        toast(`Mode offline / API sedang tidak terjangkau: menggunakan data tertanam Kaldik KBB (${s.kaldikLabels.join(', ')}) & ${s.holidayCount} tanggal Libur Nasional.`, 'info');
    }
}

function formatKonsumsiPriceInput(val, emptyIfZero = false) {
    const n = Math.max(0, Math.round(Number(val) || 0));
    if (n <= 0) return emptyIfZero ? '' : '0';
    return n.toLocaleString('id-ID');
}

function parseKonsumsiPriceInput(rawVal) {
    if (typeof rawVal === 'number') return Number.isFinite(rawVal) ? Math.max(0, Math.round(rawVal)) : 0;
    const digits = String(rawVal ?? '').replace(/[^\d]/g, '');
    if (!digits) return 0;
    const n = parseInt(digits, 10);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function handleKonsumsiPriceLiveInput(el) {
    if (!el) return;
    const raw = String(el.value || '');
    const start = typeof el.selectionStart === 'number' ? el.selectionStart : raw.length;
    const digitsBeforeCursor = raw.slice(0, start).replace(/[^\d]/g, '').length;
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
        el.value = '';
        return;
    }
    const formatted = parseInt(digits, 10).toLocaleString('id-ID');
    el.value = formatted;
    if (typeof el.setSelectionRange === 'function') {
        let pos = 0;
        let seen = 0;
        while (pos < formatted.length && seen < digitsBeforeCursor) {
            if (/\d/.test(formatted[pos])) seen++;
            pos++;
        }
        try { el.setSelectionRange(pos, pos); } catch (_) {}
    }
}

function syncKonsumsiTarifInputs() {
    const cfg = typeof getKonsumsiTarifConfigSafe === 'function'
        ? getKonsumsiTarifConfigSafe()
        : { biasaMakan: 30000, biasaSnack: 20000, tamuMakan: 0, tamuSnack: 0 };
    const setVal = (id, val, emptyIfZero = false) => {
        const el = document.getElementById(id);
        if (!el || document.activeElement === el) return;
        el.value = formatKonsumsiPriceInput(val, emptyIfZero);
    };
    setVal('kons-tarif-biasa-makan', cfg.biasaMakan, false);
    setVal('kons-tarif-biasa-snack', cfg.biasaSnack, false);
    setVal('kons-tarif-tamu-makan', cfg.tamuMakan, true);
    setVal('kons-tarif-tamu-snack', cfg.tamuSnack, true);
}

function updateKonsumsiTarifConfig(field, rawVal) {
    if (!appState.konsumsiTarifConfig || typeof appState.konsumsiTarifConfig !== 'object') {
        appState.konsumsiTarifConfig = { biasaMakan: 30000, biasaSnack: 20000, tamuMakan: 0, tamuSnack: 0 };
    }
    const cleanNum = parseKonsumsiPriceInput(rawVal);
    if (field === 'biasaMakan') appState.konsumsiTarifConfig.biasaMakan = cleanNum > 0 ? cleanNum : 30000;
    else if (field === 'biasaSnack') appState.konsumsiTarifConfig.biasaSnack = cleanNum > 0 ? cleanNum : 20000;
    else if (field === 'tamuMakan') appState.konsumsiTarifConfig.tamuMakan = cleanNum;
    else if (field === 'tamuSnack') appState.konsumsiTarifConfig.tamuSnack = cleanNum;

    const yrNum = parseInt(String(appState?.school?.tahun || '2026'), 10) || 2026;
    if (field === 'tamuMakan' && cleanNum > 50000) {
        toast(`Catatan: Tarif Makan Tamu ${fmtRp(cleanNum)} melebihi pagu tertinggi SSH (Rp 50.000). Tetap disimpan sesuai input Anda.`, 'info');
    } else if (field === 'tamuSnack' && cleanNum > (yrNum >= 2027 ? 21000 : 20000)) {
        toast(`Catatan: Tarif Snack Tamu ${fmtRp(cleanNum)} melebihi pagu tertinggi SSH (Rp ${yrNum >= 2027 ? '21.000' : '20.000'}). Tetap disimpan sesuai input Anda.`, 'info');
    }
    saveState();
    syncKonsumsiTarifInputs();
}

function applyKonsumsiTarifConfigToMeetings() {
    recalculateAllMeetingsSmartKonsumsi(false);
}

function enrichAllKonsumsiHargaFromRkas(silent = true) {
    if (!Array.isArray(appState?.meetings) || appState.meetings.length === 0) return 0;
    if (typeof findRkasKonsumsiUnitPrice !== 'function' || typeof inferSmartKonsumsiFromNominal !== 'function') return 0;
    const empCount = appState.employees.filter(e => e.hadir).length || 10;
    let updated = 0;

    appState.meetings.forEach(m => {
        if (!m || m.hargaManual === true) return;
        const hit = findRkasKonsumsiUnitPrice(m.kodeKegiatan, m.agenda, m.program, m.nominal);
        if (!hit || !(hit.hargaSatuan > 0)) return;
        const paired = findPairedConsumptionMeetings(m)[0] || null;
        const smart = inferSmartKonsumsiFromNominal(m.nominal, m.agenda, m.kodeKegiatan, empCount, m.program, '', {
            pairedNominal: Number(paired?.nominal) || 0
        });
        if (smart.hargaSource === 'rkas' && (Number(m.hargaSatuan) !== smart.hargaSatuan || Number(m.totalPorsi) !== smart.totalPorsi)) {
            m.hargaSatuan = smart.hargaSatuan;
            m.hargaSource = 'rkas';
            m.totalPorsi = smart.totalPorsi;
            m.jumlahPeserta = smart.jumlahPeserta;
            m.volumePerOrang = smart.volumePerOrang;
            updated++;
        }
    });

    if (updated > 0) {
        saveState();
        if (typeof renderKonsumsiTable === 'function') renderKonsumsiTable();
        if (typeof renderKonsumsiActivePrintSheets === 'function') renderKonsumsiActivePrintSheets();
        if (!silent) {
            toast(`${updated} baris Konsumsi diperbarui mengikuti Harga Satuan dari RKAS Pertahun!`, 'success');
        }
    }
    return updated;
}

function updateMeetingHargaSatuan(id, rawVal) {
    const mtg = appState.meetings.find(m => m.id === id);
    if (!mtg) return;
    const empCount = appState.employees.filter(e => e.hadir).length || 10;
    const pairedList = findPairedConsumptionMeetings(mtg);
    const paired = pairedList[0] || null;
    const parsedNum = parseKonsumsiPriceInput(rawVal);

    if (parsedNum <= 0) {
        // Kosongkan / 0 -> buka kunci manual dan kembalikan ke hitung otomatis (RKAS / Tarif Sekolah / Pasangan)
        mtg.hargaManual = false;
        const smartAuto = inferSmartKonsumsiFromNominal(mtg.nominal, mtg.agenda, mtg.kodeKegiatan, empCount, mtg.program, '', {
            pairedNominal: Number(paired?.nominal) || 0
        });
        mtg.hargaSatuan = smartAuto.hargaSatuan;
        mtg.hargaSource = smartAuto.hargaSource || 'estimasi';
        mtg.totalPorsi = smartAuto.totalPorsi;
        mtg.jumlahPeserta = smartAuto.jumlahPeserta;
        mtg.volumePerOrang = smartAuto.volumePerOrang;
        saveState();
        renderKonsumsiTable();
        renderKonsumsiActivePrintSheets();
        toast(`Harga satuan [${mtg.nomorBnu}] dikembalikan ke hitung otomatis (${fmtRp(mtg.hargaSatuan)}).`, 'info');
        return;
    }

    const smartManual = inferSmartKonsumsiFromNominal(mtg.nominal, mtg.agenda, mtg.kodeKegiatan, empCount, mtg.program, '', {
        pairedNominal: Number(paired?.nominal) || 0,
        manualHarga: parsedNum
    });
    mtg.hargaSatuan = parsedNum;
    mtg.hargaManual = true;
    mtg.hargaSource = 'manual';
    mtg.totalPorsi = smartManual.totalPorsi;
    mtg.jumlahPeserta = smartManual.jumlahPeserta;
    mtg.volumePerOrang = smartManual.volumePerOrang;

    // Jika pasangan Makan/Snack-nya ada dan nominal pasangan habis dibagi totalPorsi baru dengan tarif wajar, ikut selaraskan!
    if (paired) {
        const pNom = Math.max(0, Math.round(Number(paired.nominal) || 0));
        if (pNom > 0 && mtg.totalPorsi > 0 && pNom % mtg.totalPorsi === 0) {
            const pUnit = Math.round(pNom / mtg.totalPorsi);
            if (!paired.hargaManual && pUnit >= 5000 && pUnit <= 50000) {
                paired.hargaSatuan = pUnit;
                paired.hargaSource = 'pair_bku';
                paired.totalPorsi = mtg.totalPorsi;
                paired.jumlahPeserta = mtg.jumlahPeserta;
                paired.volumePerOrang = mtg.volumePerOrang;
            } else if (Number(paired.totalPorsi) === mtg.totalPorsi) {
                paired.jumlahPeserta = mtg.jumlahPeserta;
                paired.volumePerOrang = mtg.volumePerOrang;
            }
        }
    }

    saveState();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();

    const nom = Math.max(0, Math.round(Number(mtg.nominal) || 0));
    if (nom > 0 && nom % parsedNum !== 0) {
        toast(`Harga satuan diubah ke ${fmtRp(parsedNum)}, namun nominal ${fmtRp(nom)} tidak habis dibagi ${fmtRp(parsedNum)}. Cek kembali nominal/tarif.`, 'error');
    } else if (smartManual.isOverSsh) {
        toast(`Harga satuan [${mtg.nomorBnu}] dikunci ke ${fmtRp(parsedNum)} (${mtg.jumlahPeserta} Org × ${mtg.volumePerOrang} Hr). Catatan: melebihi plafon SSH ${fmtRp(smartManual.sshCeiling)}.`, 'info');
    } else {
        toast(`Harga satuan [${mtg.nomorBnu}] dikunci ke ${fmtRp(parsedNum)} → ${mtg.jumlahPeserta} Orang × ${mtg.volumePerOrang} Hari (${mtg.totalPorsi} Porsi)!`, 'success');
    }
}

function recalculateAllMeetingsSmartKonsumsi(silent = false) {
    if (typeof reconcileKonsumsiPairAndResumeFlags === 'function') {
        reconcileKonsumsiPairAndResumeFlags(appState.meetings);
    }
    const empCount = appState.employees.filter(e => e.hadir).length || 10;
    let updated = 0;
    let keptManual = 0;
    (appState.meetings || []).forEach(m => {
        if (!(Number(m.nominal) > 0)) {
            const mKey = getMeetingMonthKey(m);
            const cType = getConsumptionType(m.agenda, m);
            const matchDraft = (appState.drafts || []).find(d =>
                d.kategori === 'konsumsi' &&
                getDraftMonthKey(d) === mKey &&
                (d.noBukti || '').trim().toUpperCase() === (m.nomorBnu || '').trim().toUpperCase() &&
                getConsumptionType(d.uraian) === cType
            );
            if (matchDraft) m.nominal = Number(matchDraft.jumlah) || 0;
        }
        const paired = findPairedConsumptionMeetings(m)[0] || null;
        const isManual = Boolean(m.hargaManual) && Number(m.hargaSatuan) > 0;
        const mSub = getConsumptionType(m.agenda, m) === 'snack' ? 'snack' : 'makan';
        if (isManual) keptManual++;
        const smart = inferSmartKonsumsiFromNominal(m.nominal, m.agenda, m.kodeKegiatan, empCount, m.program, '', {
            pairedNominal: Number(paired?.nominal) || 0,
            manualHarga: isManual ? Number(m.hargaSatuan) : 0,
            forceSubtype: mSub
        });
        m.konsumsiSubtype = mSub;
        m.jumlahPeserta = smart.jumlahPeserta;
        m.volumePerOrang = smart.volumePerOrang;
        m.hargaSatuan = smart.hargaSatuan;
        m.hargaSource = isManual ? 'manual' : (smart.hargaSource || 'estimasi');
        m.totalPorsi = smart.totalPorsi;
        const genericRoles = new Set(['', 'Narasumber / Komite Sekolah', 'Narasumber / Pengawas Pembina']);
        if (!m.ketTamu || !m.ketTamu.trim() || (smart.isKonsumsiTamu && genericRoles.has(m.ketTamu.trim()))) {
            m.ketTamu = smart.ketTamu;
        }
        m.cetakDaftarHadir = mSub !== 'snack';
        if (mSub === 'snack') m.cetakResume = false;
        updated++;
    });
    saveState();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    if (!silent) {
        const manualNote = keptManual > 0 ? ` (${keptManual} baris bertarif manual tetap terlindungi)` : '';
        toast(`${updated} rincian Konsumsi Rapat telah disinkronkan dengan RKAS & Tarif Sekolah${manualNote}!`, 'success');
    }
}

function switchKonsumsiSheet(sheetName) {
    const valid = ['master', 'surat', 'hadir', 'konsumsi', 'resume', 'foto'];
    if (!valid.includes(sheetName)) sheetName = 'master';
    appState.activeKonsumsiSheet = sheetName;
    saveState();

    valid.forEach(s => {
        document.getElementById('konsumsi-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        const tabEl = document.getElementById('konsumsi-tab-' + s);
        if (tabEl) {
            tabEl.classList.toggle('active', s === sheetName);
            tabEl.setAttribute('aria-selected', s === sheetName ? 'true' : 'false');
        }
    });
    if (sheetName !== 'master') renderKonsumsiActivePrintSheets();
}

function _fmtKonsumsiSlashDate(iso) {
    const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || '-');
}

function _stripKonsumsiPrefixClean(agenda) {
    const raw = String(agenda || '').trim();
    if (!raw) return 'Kegiatan Rapat Sekolah';
    return raw.replace(/^konsumsi\s*\(\s*(makan|snack)\s*\)\s*/i, 'Konsumsi ').trim();
}

function toggleActiveKonsumsiPbjJalur() {
    const activeGrp = getActiveMeetingGroup();
    const mtg = activeGrp ? activeGrp.primary : null;
    if (!mtg) return;
    const mkMtg = getMeetingMonthKey(mtg);
    const bnuUp = String(mtg.nomorBnu || '').trim().toUpperCase();
    if (!bnuUp) {
        toast('Nomor BNU rapat ini masih kosong.', 'error');
        return;
    }
    const kDraft = (appState.drafts || []).find(d => d.kategori === 'konsumsi' && getDraftMonthKey(d) === mkMtg && String(d.noBukti || '').trim().toUpperCase() === bnuUp);
    const curJalur = (kDraft?.jalurPengadaan === 'non_siplah' || mtg.jalurPengadaan === 'non_siplah') ? 'non_siplah' : 'siplah';
    const nextJalur = curJalur === 'non_siplah' ? 'siplah' : 'non_siplah';
    if (typeof updateKonsumsiJalurFromBku === 'function') {
        updateKonsumsiJalurFromBku(bnuUp, mkMtg, nextJalur);
    } else {
        activeGrp.members.forEach(x => { x.jalurPengadaan = nextJalur; });
        saveState();
        updateKonsumsiHeaderAndFormula();
    }
}

function renderKonsumsiInspectorCard(activeGrp) {
    const titleEl = document.getElementById('kons-insp-title');
    const totalEl = document.getElementById('kons-insp-total');
    const detailsEl = document.getElementById('kons-insp-details');
    const pbjWrap = document.getElementById('kons-insp-pbj-actions');
    const pbjBtn = document.getElementById('btn-konsumsi-open-pbj');
    const pbjLbl = document.getElementById('lbl-konsumsi-open-pbj');
    const toggleJalurBtn = document.getElementById('btn-konsumsi-toggle-jalur');
    const quickEditEl = document.getElementById('kons-insp-quick-edit');

    if (!activeGrp || !activeGrp.primary) {
        if (titleEl) titleEl.textContent = 'Rincian rapat';
        if (totalEl) totalEl.textContent = 'Rp 0';
        if (detailsEl) detailsEl.innerHTML = '<div class="text-xs text-slate-400 italic">Pilih kegiatan rapat di daftar sebelah kiri untuk melihat rincian porsi, peserta, dan jalur PBJ.</div>';
        if (pbjWrap) pbjWrap.classList.add('hidden');
        if (quickEditEl) quickEditEl.innerHTML = '';
        return;
    }

    const m = activeGrp.primary;
    const makanMtg = activeGrp.makan;
    const snackMtg = activeGrp.snack;
    const meta = getSmartMeetingMeta(m);
    const makanMeta = makanMtg ? getSmartMeetingMeta(makanMtg) : null;
    const snackMeta = snackMtg ? getSmartMeetingMeta(snackMtg) : null;
    const totalBnuNominal = (makanMeta ? makanMeta.nominal : 0) + (snackMeta ? snackMeta.nominal : 0) || meta.nominal;

    const compText = meta.participantMode === 'tukang'
        ? `${meta.tukangCount} Tukang / Pekerja`
        : (meta.participantMode === 'tamu_only'
            ? `Konsumsi Tamu (${meta.tamuCount} orang · ${meta.ketTamu})`
            : `${meta.guruCount} Guru/PTK${meta.tamuCount > 0 ? ` + ${meta.tamuCount} tamu (${meta.ketTamu})` : ' internal'}`);
    const dateRange = typeof formatKonsumsiDateRange === 'function' ? formatKonsumsiDateRange(m) : null;
    const durasiText = meta.volumePerOrang > 1
        ? `${meta.volumePerOrang} hari${dateRange?.tanggalLabel ? ` (${dateRange.tanggalLabel})` : ''}`
        : '1 hari, 1 porsi/orang';

    const mkMtg = getMeetingMonthKey(m);
    const bnuUp = String(m.nomorBnu || '').trim().toUpperCase();
    const kDraft = (appState.drafts || []).find(d => d.kategori === 'konsumsi' && getDraftMonthKey(d) === mkMtg && String(d.noBukti || '').trim().toUpperCase() === bnuUp);
    const isNon = (kDraft?.jalurPengadaan === 'non_siplah' || m.jalurPengadaan === 'non_siplah');

    if (titleEl) titleEl.textContent = `Rincian ${bnuUp || 'Rapat'}`;
    if (totalEl) totalEl.textContent = fmtRp(totalBnuNominal);

    if (detailsEl) {
        const rows = [];
        if (makanMeta) {
            rows.push(`
                <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                        <div class="font-medium text-slate-800">Makan</div>
                        <div class="text-xs text-slate-500 mt-0.5 tabular-nums">${makanMeta.totalPorsi} porsi &times; ${fmtRp(makanMeta.hargaSatuan)}</div>
                    </div>
                    <div class="font-bold text-[#0f172a] tabular-nums shrink-0">${fmtRp(makanMeta.nominal)}</div>
                </div>`);
        }
        if (snackMeta) {
            rows.push(`
                <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                        <div class="font-medium text-slate-800">Snack</div>
                        <div class="text-xs text-slate-500 mt-0.5 tabular-nums">${snackMeta.totalPorsi} porsi &times; ${fmtRp(snackMeta.hargaSatuan)}</div>
                    </div>
                    <div class="font-bold text-[#0f172a] tabular-nums shrink-0">${fmtRp(snackMeta.nominal)}</div>
                </div>`);
        }
        rows.push(`
            <div class="flex items-start justify-between gap-3 pt-1">
                <div class="min-w-0">
                    <div class="font-medium text-slate-800">Peserta</div>
                    <div class="text-xs text-slate-500 mt-0.5 leading-snug">${esc(compText)}</div>
                </div>
                <div class="font-bold text-[#0f172a] tabular-nums shrink-0 text-right">${meta.jumlahPeserta} orang</div>
            </div>
            <div class="flex items-baseline justify-between gap-3 pt-1">
                <span class="font-medium text-slate-800">Durasi</span>
                <span class="font-semibold text-[#0f172a] text-right">${esc(durasiText)}</span>
            </div>
            <div class="flex items-baseline justify-between gap-3">
                <span class="font-medium text-slate-800">Jalur PBJ</span>
                <span class="font-semibold text-[#0f172a] text-right">${isNon ? 'Non-SIPLah (7 Sheet)' : 'SIPLah (Workplan saja)'}</span>
            </div>`);
        detailsEl.innerHTML = rows.join('');
    }

    if (pbjWrap) pbjWrap.classList.toggle('hidden', !bnuUp);
    if (pbjBtn && pbjLbl) {
        pbjLbl.textContent = isNon ? 'Buka 7 Sheet (Non-SIPLah)' : 'Buka Workplan (SIPLah)';
        pbjBtn.className = 'min-h-[38px] px-4 py-2 rounded-[10px] bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-xs sm:text-[13px] font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-2xs transition';
        pbjBtn.title = isNon
            ? `Buka 7 Sheet PBJ Lengkap (Non-SIPLah) untuk ${bnuUp}`
            : `Buka Workplan SIPLah untuk ${bnuUp}`;
    }
    if (toggleJalurBtn) {
        toggleJalurBtn.textContent = isNon ? 'Ubah ke SIPLah' : 'Ubah ke Non-SIPLah';
    }

    const isTypingInQuickEdit = Boolean(
        quickEditEl &&
        typeof document !== 'undefined' &&
        document.activeElement &&
        typeof quickEditEl.contains === 'function' &&
        quickEditEl.contains(document.activeElement) &&
        quickEditEl.dataset &&
        quickEditEl.dataset.activeMtgId === String(m.id)
    );
    if (quickEditEl && !isTypingInQuickEdit) {
        if (quickEditEl.dataset) quickEditEl.dataset.activeMtgId = String(m.id);
        const hadirDefault = appState.employees.filter(e => e.hadir).length;
        const combos = typeof getValidPorsiCombinations === 'function'
            ? getValidPorsiCombinations(meta.totalPorsi, hadirDefault, meta.participantMode)
            : [{ key: `${meta.jumlahPeserta}x${meta.volumePerOrang}`, orang: meta.jumlahPeserta, hari: meta.volumePerOrang, label: `${meta.jumlahPeserta} Org × ${meta.volumePerOrang} Hr` }];
        const curSchemeKey = `${meta.jumlahPeserta}x${meta.volumePerOrang}`;
        const hasExact = combos.some(c => c.key === curSchemeKey);
        const schemeOpts = (!hasExact
            ? `<option value="${esc(curSchemeKey)}" selected>⚠ ${meta.jumlahPeserta} Org × ${meta.volumePerOrang} Hr</option>`
            : '') + combos.map(c => `<option value="${esc(c.key)}" ${c.key === curSchemeKey ? 'selected' : ''}>${esc(c.label)}</option>`).join('');
        const eligibleNotulis = typeof getEligibleNotulisEmployees === 'function' ? getEligibleNotulisEmployees() : appState.employees;
        const activeNotulisId = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId(m.notulisId) : m.notulisId;
        const notulisOpts = eligibleNotulis.map(e => `<option value="${esc(e.id)}" ${e.id === activeNotulisId ? 'selected' : ''}>${esc(e.nama)}</option>`).join('');
        const makanHargaInput = makanMtg && makanMeta ? `
            <label class="block">
                <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Tarif Makan (Rp)</span>
                <input type="text" inputmode="numeric" autocomplete="off" value="${esc(formatKonsumsiPriceInput(makanMeta.hargaSatuan))}" oninput="handleKonsumsiPriceLiveInput(this)" onfocus="this.select()" onchange="updateMeetingHargaSatuan('${esc(makanMtg.id)}', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-right font-mono font-semibold text-slate-900 tabular-nums outline-none focus:border-[#0d5da6]">
            </label>` : '';
        const snackHargaInput = snackMtg && snackMeta ? `
            <label class="block">
                <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Tarif Snack (Rp)</span>
                <input type="text" inputmode="numeric" autocomplete="off" value="${esc(formatKonsumsiPriceInput(snackMeta.hargaSatuan))}" oninput="handleKonsumsiPriceLiveInput(this)" onfocus="this.select()" onchange="updateMeetingHargaSatuan('${esc(snackMtg.id)}', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-right font-mono font-semibold text-slate-900 tabular-nums outline-none focus:border-[#0d5da6]">
            </label>` : '';
        const tamuFields = (meta.tamuCount > 0 || meta.participantMode === 'tamu_only') ? `
            <div class="grid grid-cols-1 gap-2">
                <label class="block">
                    <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Jabatan / Unsur Tamu</span>
                    <input type="text" value="${esc(meta.ketTamu)}" oninput="updateMeetingField('${esc(m.id)}','ketTamu',this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-[#0d5da6]">
                </label>
                <label class="block">
                    <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Nama Tamu (opsional, kosong = titik-titik)</span>
                    <input type="text" value="${esc(meta.namaTamu)}" placeholder="Kosongkan untuk tulis tangan" oninput="updateMeetingField('${esc(m.id)}','namaTamu',this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-[#0d5da6]">
                </label>
            </div>` : '';

        quickEditEl.innerHTML = `
            <div class="grid grid-cols-2 gap-2">
                <label class="block">
                    <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Tgl. Kegiatan</span>
                    <input type="date" value="${esc(m.tanggal)}" onchange="updateMeetingField('${esc(m.id)}','tanggal',this.value)" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-[#0d5da6]">
                </label>
                <label class="block">
                    <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Waktu</span>
                    <input type="text" value="${esc(m.waktu || '')}" oninput="updateMeetingField('${esc(m.id)}','waktu',this.value)" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-[#0d5da6]">
                </label>
            </div>
            <label class="block">
                <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Tempat</span>
                <input type="text" value="${esc(m.tempat || '')}" oninput="updateMeetingField('${esc(m.id)}','tempat',this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-[#0d5da6]">
            </label>
            <label class="block">
                <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Jenis Kegiatan / Acara</span>
                <textarea rows="2" oninput="updateMeetingField('${esc(m.id)}','agenda',this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-[#0d5da6]">${esc(m.agenda || '')}</textarea>
            </label>
            <div class="grid grid-cols-2 gap-2">
                ${makanHargaInput}
                ${snackHargaInput}
            </div>
            <label class="block">
                <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Skema Porsi (Orang &times; Hari)</span>
                <select onchange="applyMeetingPorsiScheme('${esc(m.id)}', this.value)" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-800 outline-none cursor-pointer focus:border-[#0d5da6]">${schemeOpts}</select>
            </label>
            ${tamuFields}
            <label class="block">
                <span class="block text-[11px] font-medium text-slate-500 mb-0.5">Notulis Rapat</span>
                <select onchange="updateMeetingField('${esc(m.id)}','notulisId',this.value)" class="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none cursor-pointer focus:border-[#0d5da6]">${notulisOpts}</select>
            </label>
            ${makanMtg ? `
            <label class="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-0.5">
                <input type="checkbox" ${makanMtg.cetakResume !== false ? 'checked' : ''} onchange="updateMeetingField('${esc(makanMtg.id)}','cetakResume',this.checked)" class="w-4 h-4 accent-[#0d5da6] cursor-pointer">
                <span>Cetak notulen / resume rapat (Makan)</span>
            </label>` : ''}
            <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                ${makanMtg ? `<button type="button" onclick="openResumeEditor('${esc(makanMtg.id)}')" class="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-semibold cursor-pointer transition">Isi / Edit Notulen</button>` : '<span></span>'}
                <button type="button" onclick="deleteMeetingGroup('${esc(m.id)}')" class="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-medium cursor-pointer transition">Hapus rapat</button>
            </div>`;
    }
}

function updateKonsumsiHeaderAndFormula() {
    syncKonsumsiPrintModeButtons();
    syncKonsumsiTarifInputs();
    const groups = buildUnifiedKonsumsiGroups();
    const activeGrp = getActiveMeetingGroup();
    const mtg = activeGrp ? activeGrp.primary : null;
    const total = groups.length;
    const idx = (total > 0 && activeGrp) ? (groups.findIndex(g => g.id === activeGrp.id) + 1) : 0;
    const lbl = document.getElementById('nav-meeting-label');
    const sum = document.getElementById('active-meeting-summary');
    const hadirInfo = document.getElementById('konsumsi-emp-hadir-info');
    const bannerEl = document.getElementById('konsumsi-smart-calc-banner');

    if (hadirInfo) {
        const cnt = appState.employees.filter(e => e.hadir).length;
        hadirInfo.textContent = `${cnt} Guru/PTK aktif`;
    }
    if (lbl) lbl.textContent = `Rapat ${idx} dari ${total}`;
    renderKonsumsiInspectorCard(activeGrp);

    if (!mtg) {
        if (sum) sum.textContent = `Belum ada data rapat/konsumsi (${formatMonthKeyLabel(appState.activeMonth || 'all')}).`;
        if (bannerEl) bannerEl.innerHTML = `<span class="text-slate-500 italic">Pilih atau impor data rapat dari BKU untuk melihat rincian otomatis porsi RKAS &amp; komposisi Guru + Tamu.</span>`;
        return;
    }

    const meta = getSmartMeetingMeta(mtg);
    const paired = findPairedConsumptionMeetings(mtg)[0] || null;
    const pairedMeta = paired ? getSmartMeetingMeta(paired) : null;
    const compText = meta.participantMode === 'tukang'
        ? `${meta.tukangCount} Tukang/Pekerja`
        : (meta.participantMode === 'tamu_only'
            ? `Konsumsi Tamu (${meta.tamuCount} Orang · ${meta.ketTamu})`
            : `${meta.guruCount} Guru/PTK${meta.tamuCount > 0 ? ` + ${meta.tamuCount} Tamu (${meta.ketTamu})` : ' Internal'}`);
    const freqText = meta.volumePerOrang > 1 ? ` × ${meta.volumePerOrang} Hari (${meta.totalPorsi} Porsi)` : ` (${meta.totalPorsi} Porsi)`;
    const totalBnuNominal = meta.nominal + (pairedMeta ? pairedMeta.nominal : 0);

    if (sum) {
        sum.textContent = `[${mtg.nomorBnu || '-'}] ${fmtDateId(mtg.tanggal, true)} · ${mtg.agenda || '-'} · ${fmtRp(totalBnuNominal)} · ${meta.jumlahPeserta} Orang: ${compText}${freqText}`;
    }

    if (bannerEl) {
        const daysInfo = meta.volumePerOrang > 1
            ? `Cetak otomatis ${meta.volumePerOrang} hari (Hari Pertama s.d. Hari Ke-${meta.volumePerOrang} @ 1 porsi/hari)`
            : '1 hari kegiatan (1 porsi/orang)';
        bannerEl.innerHTML = `Aktif: <strong>${esc(mtg.nomorBnu || '-')}</strong> &mdash; ${meta.jumlahPeserta} orang (${esc(compText)}), ${esc(meta.jenisLabel)} ${meta.totalPorsi} porsi &times; ${fmtRp(meta.hargaSatuan)}${pairedMeta ? ` + ${esc(pairedMeta.jenisLabel)} ${pairedMeta.totalPorsi} porsi &times; ${fmtRp(pairedMeta.hargaSatuan)}` : ''} = <strong>${fmtRp(totalBnuNominal)}</strong>. ${esc(daysInfo)}.`;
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
    const groups = buildUnifiedKonsumsiGroups();
    if (idx < 0 || idx >= groups.length) return;
    selectMeetingById(groups[idx].primary.id);
}

function prevMeeting() {
    const groups = buildUnifiedKonsumsiGroups();
    if (groups.length === 0) return;
    const curGrp = getActiveMeetingGroup();
    const relIdx = curGrp ? Math.max(0, groups.findIndex(g => g.id === curGrp.id)) : 0;
    selectMeetingById(groups[(relIdx - 1 + groups.length) % groups.length].primary.id);
}

function nextMeeting() {
    const groups = buildUnifiedKonsumsiGroups();
    if (groups.length === 0) return;
    const curGrp = getActiveMeetingGroup();
    const relIdx = curGrp ? Math.max(0, groups.findIndex(g => g.id === curGrp.id)) : 0;
    selectMeetingById(groups[(relIdx + 1) % groups.length].primary.id);
}

function isKonsumsiCompactTable() {
    try { return localStorage.getItem('spj_kons_compact_v1') !== '0'; } catch { return true; }
}

function applyKonsumsiTableCompactMode() {
    const compact = isKonsumsiCompactTable();
    const compactWrap = document.getElementById('konsumsi-compact-list-wrap');
    const fullWrap = document.getElementById('konsumsi-full-table-wrap');
    const leftCol = document.getElementById('kons-master-left-col');
    const rightCol = document.getElementById('kons-master-right-col');
    if (compactWrap) compactWrap.classList.toggle('hidden', !compact);
    if (fullWrap) fullWrap.classList.toggle('hidden', compact);
    if (leftCol) {
        leftCol.classList.toggle('xl:col-span-8', compact);
        leftCol.classList.toggle('xl:col-span-12', !compact);
    }
    if (rightCol) {
        rightCol.classList.toggle('xl:col-span-4', compact);
        rightCol.classList.toggle('xl:col-span-12', !compact);
    }
    const tbl = document.getElementById('konsumsi-master-table');
    if (tbl) tbl.classList.toggle('kons-compact', false);
    const lbl = document.getElementById('lbl-konsumsi-table-mode');
    if (lbl) lbl.textContent = compact ? 'Tampilan lengkap' : 'Tampilan ringkas';
}

function toggleKonsumsiCompactTable() {
    const next = !isKonsumsiCompactTable();
    try { localStorage.setItem('spj_kons_compact_v1', next ? '1' : '0'); } catch {}
    applyKonsumsiTableCompactMode();
    renderKonsumsiTable();
}

function renderKonsumsiCompactList(groups, curActiveGrp) {
    const compactTbody = document.getElementById('konsumsi-compact-tbody');
    if (!compactTbody) return;
    if (groups.length === 0) {
        compactTbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400 italic">Belum ada data rapat/konsumsi untuk ${esc(formatMonthKeyLabel(appState.activeMonth || 'all'))}.</td></tr>`;
        return;
    }
    compactTbody.innerHTML = groups.map((grp) => {
        const m = grp.primary;
        const makanMtg = grp.makan;
        const snackMtg = grp.snack;
        const isSelected = Boolean(curActiveGrp && curActiveGrp.id === grp.id);
        const meta = getSmartMeetingMeta(m);
        const totalGabunganNom = (makanMtg ? (Number(makanMtg.nominal) || 0) : 0) + (snackMtg ? (Number(snackMtg.nominal) || 0) : 0) || meta.nominal;
        const jenisTxt = grp.isPaired ? 'Makan dan snack' : (snackMtg && !makanMtg ? 'Snack' : 'Makan');
        const hariSuffix = meta.volumePerOrang > 1 ? ` · ${meta.volumePerOrang} hari` : '';
        const cleanAgenda = _stripKonsumsiPrefixClean(m.agenda);
        const tglKeg = _fmtKonsumsiSlashDate(m.tanggal);
        const tglLunas = _fmtKonsumsiSlashDate(m.tanggalLunas || m.tanggal);
        const waktuShort = String(m.waktu || '12.30 s/d selesai').trim();
        const rowCls = isSelected
            ? 'bg-[#eff6ff]/80 cursor-pointer transition'
            : 'bg-white hover:bg-slate-50/90 cursor-pointer transition';
        const radioDot = isSelected
            ? '<span class="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-[#0d5da6] bg-white"><span class="w-2.5 h-2.5 rounded-full bg-[#0d5da6]"></span></span>'
            : '<span class="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-slate-300 bg-white"></span>';

        return `
        <tr class="${rowCls}" onclick="selectMeetingById('${esc(m.id)}')" data-compact-mtg-id="${esc(m.id)}">
            <td class="py-3.5 pl-2 pr-2 text-center align-top pt-4">
                <button type="button" onclick="event.stopPropagation(); selectMeetingById('${esc(m.id)}')" aria-label="Pilih ${esc(m.nomorBnu || 'rapat')}" class="cursor-pointer inline-flex items-center justify-center">${radioDot}</button>
            </td>
            <td class="py-3.5 px-2.5 align-top">
                <div class="font-bold text-[13px] text-[#0f172a] tabular-nums">${esc(m.nomorBnu || '-')}</div>
                <div class="text-[11px] text-slate-500 mt-0.5 tabular-nums">${esc(String(m.program || '').replace(/\.$/, '') || '-')}</div>
                <div class="text-[11px] text-slate-400 font-mono mt-0.5">${esc(m.kodeKegiatan || '')}</div>
            </td>
            <td class="py-3.5 px-2.5 align-top">
                <div class="font-semibold text-[13px] text-[#0f172a] leading-snug">${esc(cleanAgenda)}</div>
                <div class="text-[11.5px] text-slate-500 mt-1">${esc(jenisTxt)}, ${meta.jumlahPeserta} orang${esc(hariSuffix)}</div>
            </td>
            <td class="py-3.5 px-2.5 align-top">
                <div class="text-[12.5px] font-medium text-slate-800 tabular-nums">${esc(tglKeg)}, ${esc(waktuShort)}</div>
                <div class="text-[11.5px] text-slate-500 mt-0.5 leading-snug">${esc(m.tempat || '-')}</div>
                <div class="text-[11px] text-slate-400 mt-0.5 tabular-nums">Lunas ${esc(tglLunas)}</div>
            </td>
            <td class="py-3.5 pl-2.5 pr-3 text-right align-top">
                <div class="font-bold text-[13.5px] text-[#0f172a] tabular-nums whitespace-nowrap">${totalGabunganNom > 0 ? fmtRp(totalGabunganNom) : '-'}</div>
            </td>
        </tr>`;
    }).join('');
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('konsumsi') : null;
    if (focus && typeof buildFocusedBnuTableFooterRow === 'function') {
        const mk = appState.activeMonth || 'all';
        const fullGroupsCount = buildUnifiedKonsumsiGroups(mk === 'all' ? (appState.meetings || []) : (appState.meetings || []).filter(m => getMeetingMonthKey(m) === mk)).length;
        compactTbody.innerHTML += buildFocusedBnuTableFooterRow(5, groups.length, fullGroupsCount, focus.noBukti, 'kegiatan konsumsi');
    }
}

function renderKonsumsiTable() {
    updateKonsumsiHeaderAndFormula();
    applyKonsumsiTableCompactMode();
    if (typeof renderCalendarApiStatusBadge === 'function') renderCalendarApiStatusBadge();
    const tbody = document.getElementById('konsumsi-tbody');
    const filtered = getFilteredMeetings();
    const groups = buildUnifiedKonsumsiGroups(filtered);
    const curActiveGrp = getActiveMeetingGroup();
    renderKonsumsiCompactList(groups, curActiveGrp);
    if (!tbody) return;
    const visCols = 15;
    if (groups.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${visCols}" class="py-8 text-center text-slate-400 italic">Belum ada data rapat/konsumsi untuk ${esc(formatMonthKeyLabel(appState.activeMonth || 'all'))}. Upload BKU bulan terkait atau klik "+ Tambah rapat (makan + snack)".</td></tr>`;
        return;
    }
    const hadirDefault = appState.employees.filter(e => e.hadir).length;
    const srcBadgeMap = {
        rkas: { text: 'RKAS', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200', title: 'Harga satuan diambil langsung dari file RKAS Pertahun' },
        manual: { text: 'Manual', cls: 'bg-blue-100 text-blue-900 border-blue-200', title: 'Harga satuan dikunci manual oleh bendahara' },
        tarif_sekolah: { text: 'Tarif', cls: 'bg-sky-100 text-sky-900 border-sky-200', title: 'Menggunakan Standar Tarif Sekolah' },
        pair_bku: { text: 'Pasangan', cls: 'bg-teal-100 text-teal-900 border-teal-200', title: 'Dihitung otomatis dari pasangan Makan + Snack se-BNU' },
        estimasi: { text: 'Estimasi', cls: 'bg-slate-200 text-slate-700 border-slate-300', title: 'Estimasi otomatis dari nominal BKU' }
    };

    tbody.innerHTML = groups.map((grp, idx) => {
        const m = grp.primary;
        const makanMtg = grp.makan;
        const snackMtg = grp.snack;
        const isSelected = Boolean(curActiveGrp && curActiveGrp.id === grp.id);
        const rowBg = isSelected ? 'bg-emerald-50/90' : 'bg-white hover:bg-slate-50';
        const meta = getSmartMeetingMeta(m);
        const snackMeta = snackMtg ? getSmartMeetingMeta(snackMtg) : null;

        const badge = grp.isPaired
            ? '<span class="inline-flex items-center justify-center gap-1 mt-1 px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-200 text-[9px] font-bold whitespace-nowrap"><i class="fa-solid fa-layer-group text-[8px]"></i>Makan + Snack</span>'
            : (snackMtg && !makanMtg
                ? '<span class="inline-flex items-center justify-center gap-0.5 mt-1 px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 text-[9px] font-bold whitespace-nowrap">Snack</span>'
                : '<span class="inline-flex items-center justify-center gap-0.5 mt-1 px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[9px] font-bold whitespace-nowrap">Makan</span>');
        const monthTag = `<span class="block text-[9.5px] text-slate-500 mt-0.5 whitespace-nowrap">${esc(formatMonthKeyLabel(getMeetingMonthKey(m)))}</span>`;
        const eligibleNotulis = typeof getEligibleNotulisEmployees === 'function' ? getEligibleNotulisEmployees() : appState.employees;
        const activeNotulisId = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId(m.notulisId) : m.notulisId;
        const notulisOpts = eligibleNotulis.map(e => `<option value="${esc(e.id)}" ${e.id === activeNotulisId ? 'selected' : ''}>${esc(e.nama)}</option>`).join('');

        const compBadge = meta.participantMode === 'tukang'
            ? `<span class="block text-[9.5px] font-bold text-amber-800 mt-0.5">${meta.tukangCount} Tukang</span>`
            : (meta.participantMode === 'tamu_only'
                ? `<span class="block text-[9.5px] font-bold text-amber-900 mt-0.5">Konsumsi Tamu (${meta.tamuCount} Org)</span>`
                : `<span class="block text-[9.5px] font-bold mt-0.5 ${meta.tamuCount > 0 ? 'text-blue-700' : 'text-emerald-700'}">${meta.guruCount} Guru${meta.tamuCount > 0 ? ` + ${meta.tamuCount} Tamu` : ''}${meta.volumePerOrang > 1 ? ` &times; ${meta.volumePerOrang} Hr` : ''}</span>`);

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

        const totalGabunganNom = (makanMtg ? (Number(makanMtg.nominal) || 0) : 0) + (snackMtg ? (Number(snackMtg.nominal) || 0) : 0);
        const effectiveBadge = (meta.isAmbiguousEstimate && !grp.isPaired)
            ? { text: 'Cek Tarif!', cls: 'bg-amber-200 text-amber-950 border-amber-400', title: 'Nominal punya beberapa kemungkinan harga satuan; silakan klik angka harga di bawah bila berbeda dari RKAS' }
            : (srcBadgeMap[meta.hargaSource] || srcBadgeMap.estimasi);
        const anyOverSsh = meta.isOverSsh || Boolean(snackMeta?.isOverSsh);
        const anyNotDiv = !meta.isExactDiv || Boolean(snackMeta && !snackMeta.isExactDiv);
        const warnPillHtml = anyOverSsh
            ? `<span class="px-1 py-0 rounded bg-rose-100 text-rose-800 border border-rose-300 text-[8.5px] font-extrabold" title="Melebihi plafon tertinggi SSH">&gt;SSH</span>`
            : (anyNotDiv ? `<span class="px-1 py-0 rounded bg-rose-100 text-rose-800 border border-rose-300 text-[8.5px] font-extrabold" title="Nominal BKU tidak habis dibagi harga satuan ini">Tak Klop</span>` : '');

        const buildTarifRowLine = (itemMtg, itemMeta, labelTxt, labelCls) => {
            const unlockBtn = itemMeta.hargaManual
                ? `<button type="button" onclick="updateMeetingHargaSatuan('${esc(itemMtg.id)}', 0)" class="text-[10px] text-slate-400 hover:text-[#0d5da6] cursor-pointer px-0.5 shrink-0" title="Buka kunci manual &amp; kembalikan ke otomatis RKAS"><i class="fa-solid fa-rotate-left"></i></button>`
                : '';
            return `
            <div class="mt-1 flex items-center justify-between gap-1.5 text-[10px]">
                <span class="font-bold ${labelCls} shrink-0 whitespace-nowrap">${labelTxt}</span>
                <span class="inline-flex items-center gap-1 font-semibold text-slate-600 shrink-0">
                    <span class="whitespace-nowrap tabular-nums">${itemMeta.totalPorsi}p&times;</span>
                    <input type="text" inputmode="numeric" autocomplete="off" value="${esc(formatKonsumsiPriceInput(itemMeta.hargaSatuan))}" oninput="handleKonsumsiPriceLiveInput(this)" onfocus="this.select()" onchange="updateMeetingHargaSatuan('${esc(itemMtg.id)}', this.value)" class="w-[74px] px-1.5 py-0.5 rounded border ${itemMeta.isOverSsh || !itemMeta.isExactDiv ? 'border-rose-400 bg-rose-50 text-rose-900' : (itemMeta.hargaManual ? 'border-blue-300 bg-blue-50/70 text-blue-950' : (itemMeta.isAmbiguousEstimate ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-slate-300 bg-white text-slate-800'))} text-right font-mono font-bold text-[11px] tabular-nums outline-none focus:border-[#0d5da6]" title="Klik untuk edit Harga Satuan ${labelTxt} (contoh: 30.000)">
                    ${unlockBtn}
                </span>
            </div>`;
        };

        const porsiLinesHtml = grp.isPaired
            ? buildTarifRowLine(makanMtg, meta, `Makan (${fmtRp(meta.nominal, false)})`, 'text-emerald-800')
              + buildTarifRowLine(snackMtg, snackMeta, `Snack (${fmtRp(snackMeta.nominal, false)})`, 'text-sky-800')
            : buildTarifRowLine(m, meta, snackMtg && !makanMtg ? 'Snack' : 'Makan', snackMtg && !makanMtg ? 'text-sky-800' : 'text-emerald-800');

        const porsiInfoHtml = `
            <div class="px-2 py-1.5 leading-tight">
                <div class="flex items-center justify-between gap-1">
                    <span class="inline-flex items-center gap-0.5">
                        <span class="px-1 py-0 rounded border text-[8.5px] font-bold ${effectiveBadge.cls}" title="${esc(effectiveBadge.title)}">${esc(effectiveBadge.text)}</span>
                        ${warnPillHtml}
                    </span>
                    <span class="font-extrabold text-[11px] text-slate-900" title="${grp.isPaired ? 'Total gabungan Makan + Snack dalam 1 kegiatan' : 'Nominal BKU'}">${totalGabunganNom > 0 ? fmtRp(totalGabunganNom) : '-'}</span>
                </div>
                ${porsiLinesHtml}
                <select onchange="applyMeetingPorsiScheme('${esc(m.id)}', this.value)" class="mt-1 w-full px-1 py-0.5 rounded border ${meta.isKlop && (!snackMeta || snackMeta.isKlop) ? 'border-emerald-300 bg-emerald-50/90 text-emerald-950' : 'border-rose-400 bg-rose-50 text-rose-900'} text-[9.5px] font-extrabold cursor-pointer outline-none" title="Pilih skema pembagian porsi (Jumlah Orang x Jumlah Hari) agar klop dengan ${meta.totalPorsi} Porsi RKAS">
                    ${schemeOptionsHtml}
                </select>
            </div>`;

        const tamuCellHtml = (meta.tamuCount > 0 || meta.participantMode === 'tamu_only')
            ? `<div class="p-1 space-y-0.5">
                 <input type="text" data-mtg-id="${esc(m.id)}" data-field="ketTamu" value="${esc(meta.ketTamu)}" placeholder="Jabatan/Ket. Tamu" oninput="updateMeetingField('${esc(m.id)}','ketTamu',this.value)" class="w-full px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-800 border-b border-slate-200 bg-transparent outline-none focus:bg-white" title="Jabatan / Keterangan Unsur Tamu">
                 <input type="text" data-mtg-id="${esc(m.id)}" data-field="namaTamu" value="${esc(meta.namaTamu)}" placeholder="Nama Tamu (kosong = titik-titik)" oninput="updateMeetingField('${esc(m.id)}','namaTamu',this.value)" class="w-full px-1.5 py-0.5 text-[10.5px] text-blue-800 bg-transparent outline-none focus:bg-white" title="Ketik nama tamu jika sudah ada, atau kosongkan agar tercetak garis titik-titik tulis tangan">
               </div>`
            : `<div class="m-1 px-2 py-1.5 text-[10.5px] text-emerald-800 font-semibold bg-emerald-50/60 rounded border border-emerald-200/70 leading-snug">
                <div><i class="fa-solid fa-user-check mr-1 text-emerald-600"></i>${meta.participantMode === 'tukang' ? `${meta.tukangCount} Tukang Internal` : `${meta.guruCount} Guru Internal`}</div>
                <div class="text-[9.5px] text-slate-400 font-normal">(Tanpa tamu eksternal)</div>
               </div>`;

        const tempatRows = Math.min(3, Math.max(2, Math.ceil((String(m.tempat || '').length || 20) / 22)));
        const agendaRows = Math.min(4, Math.max(2, Math.ceil((String(m.agenda || '').length || 30) / 30)));
        const resumeCellHtml = makanMtg
            ? `<label class="inline-flex flex-col items-center gap-0.5 cursor-pointer" title="Resume/Notulen dicetak khusus pada Konsumsi Makan">
                 <input type="checkbox" ${makanMtg.cetakResume !== false ? 'checked' : ''} onchange="updateMeetingField('${esc(makanMtg.id)}','cetakResume',this.checked)" class="w-4 h-4 accent-[#107c41] cursor-pointer">
                 <span class="text-[8.5px] font-bold text-emerald-700">Makan</span>
               </label>`
            : `<span class="inline-block text-[9.5px] text-slate-400 font-semibold" title="Resume/Notulen hanya untuk Konsumsi Makan (bukan Snack)">—</span>`;

        return `
        <tr class="${rowBg}" data-mtg-id="${esc(m.id)}">
            <td class="p-1 text-center min-w-[78px] w-[78px]">
                <button type="button" onclick="selectMeetingById('${esc(m.id)}')" class="w-full py-1 px-1.5 rounded font-bold cursor-pointer ${isSelected ? 'bg-[#107c41] text-white shadow-2xs' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">#${idx + 1}</button>
                ${badge}${monthTag}
            </td>
            <td class="p-0 min-w-[68px] w-[68px]"><input type="text" data-mtg-id="${esc(m.id)}" data-field="nomorBnu" value="${esc(m.nomorBnu)}" oninput="updateMeetingField('${esc(m.id)}','nomorBnu',this.value)" class="excel-cell-input font-bold text-center !px-1"></td>
            <td class="kons-adv-col p-0 min-w-[66px] w-[66px]"><input type="text" data-mtg-id="${esc(m.id)}" data-field="program" value="${esc(m.program)}" oninput="updateMeetingField('${esc(m.id)}','program',this.value)" class="excel-cell-input text-center !px-1 text-[11px]"></td>
            <td class="kons-adv-col p-0 min-w-[116px] w-[116px]"><input type="text" data-mtg-id="${esc(m.id)}" data-field="kodeKegiatan" value="${esc(m.kodeKegiatan)}" oninput="updateMeetingField('${esc(m.id)}','kodeKegiatan',this.value)" class="excel-cell-input font-mono text-[10.5px] text-center !px-1"></td>
            <td class="p-0 min-w-[106px] w-[106px]"><input type="date" data-mtg-id="${esc(m.id)}" data-field="tanggal" value="${esc(m.tanggal)}" onchange="updateMeetingField('${esc(m.id)}','tanggal',this.value)" class="excel-cell-input text-[11px] !px-1"></td>
            <td class="kons-adv-col p-0 min-w-[106px] w-[106px]"><input type="date" data-mtg-id="${esc(m.id)}" data-field="tanggalLunas" value="${esc(m.tanggalLunas || m.tanggal)}" onchange="updateMeetingField('${esc(m.id)}','tanggalLunas',this.value)" class="excel-cell-input text-[11px] !px-1"></td>
            <td class="kons-adv-col p-0 min-w-[104px] w-[104px]"><input type="text" data-mtg-id="${esc(m.id)}" data-field="waktu" value="${esc(m.waktu)}" oninput="updateMeetingField('${esc(m.id)}','waktu',this.value)" class="excel-cell-input text-[11px] !px-1.5"></td>
            <td class="p-0 min-w-[144px] max-w-[176px]"><textarea rows="${tempatRows}" data-mtg-id="${esc(m.id)}" data-field="tempat" oninput="updateMeetingField('${esc(m.id)}','tempat',this.value)" class="kons-wrap-textarea text-slate-700">${esc(m.tempat || '')}</textarea></td>
            <td class="p-0 min-w-[205px] max-w-[260px]"><textarea rows="${agendaRows}" data-mtg-id="${esc(m.id)}" data-field="agenda" oninput="updateMeetingField('${esc(m.id)}','agenda',this.value)" class="kons-wrap-textarea font-medium text-slate-900">${esc(m.agenda || '')}</textarea></td>
            <td class="p-0 bg-slate-50/70 min-w-[238px]">${porsiInfoHtml}</td>
            <td class="p-1 text-center whitespace-nowrap min-w-[112px]">
                <div class="inline-flex items-center gap-0.5">
                    <input type="number" data-mtg-id="${esc(m.id)}" data-field="jumlahPeserta" min="1" max="200" value="${esc(meta.jumlahPeserta)}" placeholder="${hadirDefault}" onchange="updateMeetingField('${esc(m.id)}','jumlahPeserta',this.value===''?'':Math.max(1,parseInt(this.value,10)||1))" class="w-11 px-1 py-0.5 rounded border border-slate-300 text-center font-extrabold text-[#107c41] bg-white" title="Jumlah Orang / Peserta per Hari">
                    <span class="text-[9px] font-bold text-slate-400">&times;</span>
                    <input type="number" data-mtg-id="${esc(m.id)}" data-field="volumePerOrang" min="1" max="30" value="${esc(meta.volumePerOrang)}" onchange="updateMeetingField('${esc(m.id)}','volumePerOrang',Math.max(1,parseInt(this.value,10)||1))" class="w-9 px-1 py-0.5 rounded border border-amber-300 text-center font-extrabold text-amber-800 bg-amber-50/60" title="Jumlah Hari Kegiatan (otomatis mencetak Hari Pertama s.d. Hari Ke-N)">
                    <span class="text-[9px] font-bold text-slate-500">Hr</span>
                </div>
                ${compBadge}
            </td>
            <td class="p-0 min-w-[164px]">${tamuCellHtml}</td>
            <td class="p-0 min-w-[136px]"><select data-mtg-id="${esc(m.id)}" data-field="notulisId" onchange="updateMeetingField('${esc(m.id)}','notulisId',this.value)" class="excel-cell-input bg-transparent cursor-pointer">${notulisOpts}</select></td>
            <td class="p-1 text-center min-w-[56px]">${resumeCellHtml}</td>
            <td class="p-1 text-center whitespace-nowrap min-w-[76px]">
                ${makanMtg ? `<button type="button" onclick="openResumeEditor('${esc(makanMtg.id)}')" class="px-2 py-1 rounded bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-[10px] cursor-pointer mr-1" title="Isi / Edit Resume (Makan)">Isi</button>` : ''}
                <button type="button" onclick="deleteMeetingGroup('${esc(m.id)}')" class="px-2 py-1 rounded bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-[10px] cursor-pointer" title="${grp.isPaired ? 'Hapus paket Makan + Snack ini' : 'Hapus rapat ini'}"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('konsumsi') : null;
    if (focus && typeof buildFocusedBnuTableFooterRow === 'function') {
        const mk = appState.activeMonth || 'all';
        const fullGroupsCount = buildUnifiedKonsumsiGroups(mk === 'all' ? (appState.meetings || []) : (appState.meetings || []).filter(m => getMeetingMonthKey(m) === mk)).length;
        tbody.innerHTML += buildFocusedBnuTableFooterRow(visCols, groups.length, fullGroupsCount, focus.noBukti, 'kegiatan konsumsi');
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
            const pairedFirst = findPairedConsumptionMeetings(mtg)[0] || null;
            const smartNow = inferSmartKonsumsiFromNominal(mtg.nominal, mtg.agenda, mtg.kodeKegiatan, empCount, mtg.program, '', {
                pairedNominal: Number(pairedFirst?.nominal) || 0,
                manualHarga: mtg.hargaManual ? Number(mtg.hargaSatuan) : 0
            });
            if (nowIsTamu !== prevWasTamu) {
                if (!mtg.hargaManual) {
                    mtg.hargaSatuan = smartNow.hargaSatuan;
                    mtg.hargaSource = smartNow.hargaSource || 'estimasi';
                }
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
                        const pSmart = inferSmartKonsumsiFromNominal(pMtg.nominal, pMtg.agenda, pMtg.kodeKegiatan, empCount, pMtg.program, '', {
                            pairedNominal: Number(mtg.nominal) || 0,
                            manualHarga: pMtg.hargaManual ? Number(pMtg.hargaSatuan) : 0
                        });
                        if (!pMtg.hargaManual) {
                            pMtg.hargaSatuan = pSmart.hargaSatuan;
                            pMtg.hargaSource = pSmart.hargaSource || 'estimasi';
                        }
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
    const defNot = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId() : (appState.employees[1]?.id || appState.employees[0]?.id || '');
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
    appState.meetings = appState.meetings.filter(m => m.id !== id);
    if (appState.activeMeetingIndex >= appState.meetings.length) appState.activeMeetingIndex = Math.max(0, appState.meetings.length - 1);
    saveState();
    renderAllMonthBars();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
}

function deleteMeetingGroup(primaryId) {
    const groups = buildUnifiedKonsumsiGroups(appState.meetings);
    const grp = groups.find(g => g.id === primaryId || g.members.some(x => x.id === primaryId));
    if (!grp) { deleteMeeting(primaryId); return; }
    const rmIds = new Set(grp.members.map(x => x.id));
    appState.meetings = appState.meetings.filter(m => !rmIds.has(m.id));
    if (appState.activeMeetingIndex >= appState.meetings.length) appState.activeMeetingIndex = Math.max(0, appState.meetings.length - 1);
    saveState();
    renderAllMonthBars();
    renderKonsumsiTable();
    renderKonsumsiActivePrintSheets();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
    toast(grp.isPaired ? `Paket rapat Makan & Snack [${grp.primary.nomorBnu}] dihapus.` : `Data rapat [${grp.primary.nomorBnu}] dihapus.`, 'info');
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
    const subTypes = draftList.map(d =>
        typeof detectKonsumsiSubtypeFromText === 'function'
            ? detectKonsumsiSubtypeFromText(d.uraian)
            : (/\b(snack|snak|kudapan|kue|ringan)\b|snackbox/i.test(d.uraian) ? 'snack' : 'makan')
    );
    const byBnu = new Map();
    draftList.forEach((d, idx) => {
        const key = `${getDraftMonthKey(d)}||${String(d.noBukti || idx).replace(/\s+/g, '').trim().toUpperCase()}`;
        if (!byBnu.has(key)) byBnu.set(key, []);
        byBnu.get(key).push(idx);
    });
    byBnu.forEach(idxList => {
        if (idxList.length === 2) {
            const [a, b] = idxList;
            const nA = Math.max(0, Math.round(Number(draftList[a].jumlah) || 0));
            const nB = Math.max(0, Math.round(Number(draftList[b].jumlah) || 0));
            if (subTypes[a] !== 'snack' && subTypes[b] !== 'snack' && nA > 0 && nB > 0 && nA !== nB) {
                const ratio = Math.max(nA, nB) / Math.min(nA, nB);
                if (ratio >= 1.15 && ratio <= 4.0) {
                    subTypes[nA > nB ? a : b] = 'makan';
                    subTypes[nA > nB ? b : a] = 'snack';
                }
            }
        }
    });
    return draftList.map((d, idx) => {
        const isSnack = subTypes[idx] === 'snack';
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
    const defNot = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId() : (appState.employees[1]?.id || appState.employees[0]?.id || '');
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
    const defNot = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId() : (appState.employees[1]?.id || appState.employees[0]?.id || '');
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
