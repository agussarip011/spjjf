// ==================== VALIDATOR PRE-AUDIT INSPEKTORAT (HARI KERJA, KRONOLOGI TANGGAL, NOMOR SURAT & NTPN) ====================

let _spjPreAuditFilter = 'all'; // 'all' | 'tanggal' | 'nomor' | 'pajak'

const INDONESIA_NATIONAL_HOLIDAYS = {
    // 2025
    '2025-01-01': 'Tahun Baru Masehi',
    '2025-01-27': 'Isra Mikraj Nabi Muhammad SAW',
    '2025-01-29': 'Tahun Baru Imlek',
    '2025-03-29': 'Hari Suci Nyepi',
    '2025-03-31': 'Hari Raya Idul Fitri',
    '2025-04-01': 'Hari Raya Idul Fitri',
    '2025-04-18': 'Wafat Yesus Kristus',
    '2025-05-01': 'Hari Buruh Internasional',
    '2025-05-12': 'Hari Raya Waisak',
    '2025-05-29': 'Kenaikan Yesus Kristus',
    '2025-06-01': 'Hari Lahir Pancasila',
    '2025-06-06': 'Hari Raya Idul Adha',
    '2025-06-27': 'Tahun Baru Islam 1447 H',
    '2025-08-17': 'HUT Kemerdekaan RI',
    '2025-09-05': 'Maulid Nabi Muhammad SAW',
    '2025-12-25': 'Hari Raya Natal',
    // 2026
    '2026-01-01': 'Tahun Baru 2026 Masehi',
    '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW',
    '2026-02-17': 'Tahun Baru Imlek 2577',
    '2026-03-19': 'Hari Suci Nyepi 1948 Saka',
    '2026-03-20': 'Hari Raya Idul Fitri 1447 H',
    '2026-03-21': 'Hari Raya Idul Fitri 1447 H',
    '2026-04-03': 'Wafat Yesus Kristus',
    '2026-04-05': 'Kebangkitan Yesus Kristus (Paskah)',
    '2026-05-01': 'Hari Buruh Internasional',
    '2026-05-14': 'Kenaikan Yesus Kristus',
    '2026-05-27': 'Hari Raya Idul Adha 1447 H',
    '2026-05-31': 'Hari Raya Waisak 2570 BE',
    '2026-06-01': 'Hari Lahir Pancasila',
    '2026-06-16': 'Tahun Baru Islam 1448 H',
    '2026-08-17': 'HUT Kemerdekaan RI Ke-81',
    '2026-08-25': 'Maulid Nabi Muhammad SAW',
    '2026-12-25': 'Hari Raya Natal',
    // 2027
    '2027-01-01': 'Tahun Baru 2027 Masehi',
    '2027-01-05': 'Isra Mikraj Nabi Muhammad SAW',
    '2027-02-06': 'Tahun Baru Imlek 2578',
    '2027-03-09': 'Hari Raya Idul Fitri 1448 H',
    '2027-03-10': 'Hari Raya Idul Fitri 1448 H',
    '2027-03-26': 'Wafat Yesus Kristus',
    '2027-03-28': 'Hari Suci Nyepi 1949 Saka',
    '2027-05-01': 'Hari Buruh Internasional',
    '2027-05-06': 'Kenaikan Yesus Kristus',
    '2027-05-16': 'Hari Raya Idul Adha 1448 H',
    '2027-05-20': 'Hari Raya Waisak 2571 BE',
    '2027-06-01': 'Hari Lahir Pancasila',
    '2027-06-06': 'Tahun Baru Islam 1449 H',
    '2027-08-15': 'Maulid Nabi Muhammad SAW',
    '2027-08-17': 'HUT Kemerdekaan RI Ke-82',
    '2027-12-25': 'Hari Raya Natal'
};

function _parseIsoLocalNoon(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate).trim())) return null;
    const [y, m, d] = String(isoDate).trim().split('-').map(Number);
    const dt = new Date(y, m - 1, d, 12, 0, 0);
    return isNaN(dt.getTime()) ? null : dt;
}

function _formatDateToIsoLocal(dt) {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getNonWorkingDayReason(isoDate) {
    const dt = _parseIsoLocalNoon(isoDate);
    if (!dt) return null;
    const iso = _formatDateToIsoLocal(dt);
    if (typeof getHolidayEntryFromCalendar === 'function') {
        const calEntry = getHolidayEntryFromCalendar(iso);
        if (calEntry) {
            return calEntry.isCutiBersama
                ? `Cuti Bersama (${calEntry.name})`
                : `Libur Nasional (${calEntry.name})`;
        }
    }
    if (INDONESIA_NATIONAL_HOLIDAYS[iso]) {
        return `Libur Nasional (${INDONESIA_NATIONAL_HOLIDAYS[iso]})`;
    }
    if (dt.getDay() === 0) {
        return 'Hari Minggu';
    }
    return null;
}

function findPreviousWorkingDay(isoDate, minStepBack = 0) {
    const dt = _parseIsoLocalNoon(isoDate);
    if (!dt) return isoDate;
    if (minStepBack > 0) dt.setDate(dt.getDate() - minStepBack);
    for (let guard = 0; guard < 15; guard++) {
        const cand = _formatDateToIsoLocal(dt);
        if (!getNonWorkingDayReason(cand)) return cand;
        dt.setDate(dt.getDate() - 1);
    }
    return _formatDateToIsoLocal(dt);
}

function runSpjPreAuditAnalysis() {
    const issues = [];
    const txs = typeof getFilteredTransactions === 'function' ? getFilteredTransactions() : (appState?.transactions || []);
    const mtgs = typeof getFilteredMeetings === 'function' ? getFilteredMeetings() : (appState?.meetings || []);
    const trs = typeof getFilteredTransporItems === 'function' ? getFilteredTransporItems() : (appState?.transporItems || []);

    const seenSpNo = new Map();
    const seenBastNo = new Map();
    const seenSptNo = new Map();
    let autoFixableCount = 0;

    // 1. Audit Transaksi SPJ Barang/Jasa/Modal
    txs.forEach(tx => {
        const bnu = tx.noBukti || '-';
        const tglSp = tx.tglPesanan || tx.tanggal || '';
        const tglBast = tx.tglBast || tx.tanggal || '';
        const tglKw = tx.tglKwitansi || tx.tanggal || '';

        const spReason = getNonWorkingDayReason(tglSp);
        if (spReason) {
            autoFixableCount++;
            issues.push({
                category: 'tanggal',
                severity: 'warning',
                autoFixable: true,
                module: 'spj',
                targetId: tx.id,
                bnu,
                title: `Tanggal Surat Pesanan jatuh pada ${spReason}`,
                detail: `SP (${tglSp}) pada "${tx.uraian || '-'}" disarankan digeser ke hari kerja sebelumnya (${findPreviousWorkingDay(tglSp, 1)}).`
            });
        }
        if (tglSp && tglBast && tglSp > tglBast) {
            autoFixableCount++;
            issues.push({
                category: 'tanggal',
                severity: 'danger',
                autoFixable: true,
                module: 'spj',
                targetId: tx.id,
                bnu,
                title: 'Urutan Tanggal Terbalik (Surat Pesanan > BAST)',
                detail: `Tanggal Surat Pesanan (${tglSp}) lebih baru daripada Tanggal BAST (${tglBast}).`
            });
        }
        if (tglBast && tglKw && tglBast > tglKw) {
            issues.push({
                category: 'tanggal',
                severity: 'danger',
                autoFixable: false,
                module: 'spj',
                targetId: tx.id,
                bnu,
                title: 'Urutan Tanggal Terbalik (BAST > Kuitansi Lunas)',
                detail: `Tanggal BAST (${tglBast}) melewati Tanggal Lunas Kuitansi (${tglKw}).`
            });
        }
        const bastReason = getNonWorkingDayReason(tglBast);
        if (bastReason) {
            issues.push({
                category: 'tanggal',
                severity: 'info',
                autoFixable: false,
                module: 'spj',
                targetId: tx.id,
                bnu,
                title: `Tanggal BAST/BKU bertepatan dengan ${bastReason}`,
                detail: `BAST tercatat pada ${tglBast} (mengikuti tanggal BKU ARKAS). Pastikan sesuai bukti fisik toko.`
            });
        }

        const spNo = String(tx.noPesanan || '').trim().toUpperCase();
        if (spNo) {
            if (seenSpNo.has(spNo) && seenSpNo.get(spNo) !== bnu) {
                issues.push({
                    category: 'nomor',
                    severity: 'danger',
                    autoFixable: false,
                    module: 'spj',
                    targetId: tx.id,
                    bnu,
                    title: 'Nomor Surat Pesanan Ganda',
                    detail: `Nomor SP "${tx.noPesanan}" dipakai juga pada ${seenSpNo.get(spNo)}.`
                });
            } else {
                seenSpNo.set(spNo, bnu);
            }
        }

        const bastNo = String(tx.noBast || '').trim().toUpperCase();
        if (bastNo) {
            if (seenBastNo.has(bastNo) && seenBastNo.get(bastNo) !== bnu) {
                issues.push({
                    category: 'nomor',
                    severity: 'danger',
                    autoFixable: false,
                    module: 'spj',
                    targetId: tx.id,
                    bnu,
                    title: 'Nomor BAST Ganda',
                    detail: `Nomor BAST "${tx.noBast}" dipakai juga pada ${seenBastNo.get(bastNo)}.`
                });
            } else {
                seenBastNo.set(bastNo, bnu);
            }
        }

        (tx.taxes || []).forEach(t => {
            if ((Number(t.nominal) || 0) > 0 && !String(t.ntpn || '').trim()) {
                issues.push({
                    category: 'pajak',
                    severity: 'warning',
                    autoFixable: false,
                    module: 'spj',
                    targetId: tx.id,
                    bnu,
                    title: `Potongan ${t.jenis || 'Pajak'} Belum Diisi NTPN`,
                    detail: `Potongan ${fmtRp(t.nominal)} pada "${tx.uraian || '-'}" belum memiliki kode NTPN 16 digit.`
                });
            }
        });
    });

    // 2. Audit Rapat Konsumsi
    const checkedMtgPairs = new Set();
    mtgs.forEach(m => {
        const pKey = m.pairGroupId || m.id;
        if (checkedMtgPairs.has(pKey)) return;
        checkedMtgPairs.add(pKey);
        const reason = getNonWorkingDayReason(m.tanggal);
        if (reason) {
            issues.push({
                category: 'tanggal',
                severity: 'info',
                autoFixable: false,
                module: 'konsumsi',
                targetId: m.id,
                bnu: m.nomorBnu || '-',
                title: `Tanggal Kegiatan Rapat jatuh pada ${reason}`,
                detail: `Kegiatan "${m.agenda || '-'}" tercatat tanggal ${m.tanggal}. Periksa tanggal pelaksanaan vs tanggal lunas BKU.`
            });
        }
    });

    // 3. Audit SPPD & SPT Transpor (mendukung Multi-SPPD per BNU)
    trs.forEach(tr => {
        const bnu = tr.nomorBnu || '-';
        const trips = typeof getNormalizedSppdTrips === 'function' ? getNormalizedSppdTrips(tr) : [tr];
        trips.forEach((st, tIdx) => {
            const tripTag = trips.length > 1 ? ` (SPPD #${tIdx + 1}: ${st.tempatTujuan || '-'})` : '';
            const tglSpt = st.tanggalSurat || st.tanggal || tr.tanggal || '';
            const tglTrip = st.tanggal || tr.tanggal || '';
            const sptReason = getNonWorkingDayReason(tglSpt);
            if (sptReason) {
                autoFixableCount++;
                issues.push({
                    category: 'tanggal',
                    severity: 'warning',
                    autoFixable: true,
                    module: 'transpor',
                    targetId: tr.id,
                    bnu,
                    title: `Tanggal SPT Perjalanan Dinas${tripTag} jatuh pada ${sptReason}`,
                    detail: `Tanggal Surat Tugas (${tglSpt}) ke ${st.tempatTujuan || '-'} dapat digeser ke hari kerja sebelumnya (${findPreviousWorkingDay(tglSpt, 1)}).`
                });
            }
            if (tglSpt && tglTrip && tglSpt > tglTrip) {
                autoFixableCount++;
                issues.push({
                    category: 'tanggal',
                    severity: 'danger',
                    autoFixable: true,
                    module: 'transpor',
                    targetId: tr.id,
                    bnu,
                    title: `Tanggal SPT${tripTag} Melewati Tanggal Perjalanan SPPD`,
                    detail: `Tanggal SPT (${tglSpt}) lebih baru daripada tanggal berangkat (${tglTrip}).`
                });
            }
            const sptNo = String(st.nomorSpt || '').trim().toUpperCase();
            if (sptNo) {
                const ownerKey = `${bnu}#${tIdx + 1}`;
                if (seenSptNo.has(sptNo) && seenSptNo.get(sptNo) !== ownerKey) {
                    issues.push({
                        category: 'nomor',
                        severity: 'danger',
                        autoFixable: false,
                        module: 'transpor',
                        targetId: tr.id,
                        bnu,
                        title: `Nomor SPT Perjalanan Dinas${tripTag} Ganda`,
                        detail: `Nomor SPT "${st.nomorSpt}" dipakai juga pada ${seenSptNo.get(sptNo)}.`
                    });
                } else {
                    seenSptNo.set(sptNo, ownerKey);
                }
            }
        });
        if (typeof computeTransporSppdAudit === 'function') {
            const trAudit = computeTransporSppdAudit(tr);
            if (!trAudit.allPtkMatched) {
                const diffTxt = trAudit.perPtk.filter(p => !p.matched).map(p => `${p.nama} (Vol ${p.buktiVol} vs SPPD ${p.sppdDays} Hr)`).join(', ');
                issues.push({
                    category: 'tanggal',
                    severity: 'warning',
                    autoFixable: false,
                    module: 'transpor',
                    targetId: tr.id,
                    bnu,
                    title: 'Volume Bukti Transpor Belum Klop dengan Jumlah SPPD / Hari',
                    detail: `${diffTxt}. Buka Transpor & SPPD lalu pilih "1 Tempat N Hari" atau "N Tempat Berbeda (Multi-SPPD)".`
                });
            }
            if (trAudit.missingTujuanTrips.length > 0) {
                issues.push({
                    category: 'nomor',
                    severity: 'warning',
                    autoFixable: false,
                    module: 'transpor',
                    targetId: tr.id,
                    bnu,
                    title: `Tempat Tujuan SPPD #${trAudit.missingTujuanTrips.join(', #')} Masih Kosong`,
                    detail: `Lengkapi nama tempat tujuan pada ${bnu} sebelum mencetak SPT & SPPD.`
                });
            }
        }
    });

    const byCat = {
        tanggal: issues.filter(i => i.category === 'tanggal').length,
        nomor: issues.filter(i => i.category === 'nomor').length,
        pajak: issues.filter(i => i.category === 'pajak').length
    };
    return {
        totalChecked: txs.length + checkedMtgPairs.size + trs.length,
        issues,
        byCat,
        autoFixableCount
    };
}

function refreshSpjAuditBadgeSilent() {
    const badge = document.getElementById('spj-audit-issue-badge');
    if (!badge || typeof appState !== 'object' || !appState) return;
    try {
        const res = runSpjPreAuditAnalysis();
        const actionable = res.issues.filter(i => i.severity !== 'info').length;
        if (actionable > 0) {
            badge.textContent = String(actionable);
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }
    } catch (e) {}
}

function setSpjPreAuditFilter(cat) {
    _spjPreAuditFilter = ['all', 'tanggal', 'nomor', 'pajak'].includes(cat) ? cat : 'all';
    renderSpjPreAuditModalContent();
}

function openSpjPreAuditModal() {
    const modal = document.getElementById('modal-spj-preaudit');
    if (!modal) return;
    _spjPreAuditFilter = 'all';
    renderSpjPreAuditModalContent();
    modal.classList.remove('hidden');
}

function jumpToPreAuditTarget(mod, targetId) {
    closeModal('modal-spj-preaudit');
    if (mod === 'spj') {
        switchMainModule('spj');
        switchSpjTab('transaksi');
        const idx = (appState.transactions || []).findIndex(t => t.id === targetId);
        if (idx >= 0) {
            appState.activeTxIndex = idx;
            saveState();
            renderTransactionsTable();
            renderActiveTxToMainSheet();
            switchSpjSheet('utama');
        }
    } else if (mod === 'konsumsi') {
        switchMainModule('konsumsi');
        const idx = (appState.meetings || []).findIndex(m => m.id === targetId);
        if (idx >= 0) {
            appState.activeMeetingIndex = idx;
            saveState();
            renderKonsumsiTable();
            renderKonsumsiActivePrintSheets();
        }
    } else if (mod === 'transpor') {
        switchMainModule('transpor');
        if (typeof selectTransporById === 'function') selectTransporById(targetId);
    }
}

async function autoFixSpjOrderWorkingDates() {
    if (typeof createAutoDiskSnapshot === 'function') {
        await createAutoDiskSnapshot('Sebelum Auto-Fix Tanggal Surat Pesanan').catch(() => {});
    }
    let fixedSpj = 0;
    let fixedSpt = 0;

    (appState.transactions || []).forEach(tx => {
        const tglBast = tx.tglBast || tx.tanggal || '';
        let tglSp = tx.tglPesanan || tglBast;
        if (!tglSp) return;
        let changed = false;
        if (tglBast && tglSp > tglBast) {
            tglSp = tglBast;
            changed = true;
        }
        if (getNonWorkingDayReason(tglSp)) {
            tglSp = findPreviousWorkingDay(tglSp, 1);
            changed = true;
        }
        if (changed && tglSp !== tx.tglPesanan) {
            tx.tglPesanan = tglSp;
            fixedSpj++;
        }
    });

    (appState.transporItems || []).forEach(tr => {
        const tglTrip = tr.tanggal || '';
        let tglSpt = tr.tanggalSurat || tglTrip;
        if (!tglSpt) return;
        let changed = false;
        if (tglTrip && tglSpt > tglTrip) {
            tglSpt = tglTrip;
            changed = true;
        }
        if (getNonWorkingDayReason(tglSpt)) {
            tglSpt = findPreviousWorkingDay(tglSpt, 1);
            changed = true;
        }
        if (changed && tglSpt !== tr.tanggalSurat) {
            tr.tanggalSurat = tglSpt;
            fixedSpt++;
        }
    });

    if (fixedSpj + fixedSpt > 0) {
        saveState();
        renderTransactionsTable();
        renderActiveTxToMainSheet();
        renderSpjActivePrintSheets();
        if (typeof renderTransporTable === 'function') renderTransporTable();
        if (typeof renderActiveTransporToMaster === 'function') renderActiveTransporToMaster();
        if (typeof renderTransporActivePrintSheets === 'function') renderTransporActivePrintSheets();
        refreshSpjAuditBadgeSilent();
        renderSpjPreAuditModalContent();
        toast(`Berhasil menggeser ${fixedSpj} Surat Pesanan SPJ & ${fixedSpt} SPT Perjalanan Dinas ke hari kerja yang valid (Tanggal BKU asli tetap utuh)!`, 'success');
    } else {
        toast('Seluruh tanggal Surat Pesanan & SPT sudah berada pada hari kerja yang sah.', 'info');
    }
}

function renderSpjPreAuditModalContent() {
    const res = runSpjPreAuditAnalysis();
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('preaudit-stat-checked', `${res.totalChecked} Dokumen`);
    setTxt('preaudit-stat-tanggal', String(res.byCat.tanggal));
    setTxt('preaudit-stat-nomor', String(res.byCat.nomor));
    setTxt('preaudit-stat-pajak', String(res.byCat.pajak));

    const fixBtn = document.getElementById('btn-preaudit-autofix');
    if (fixBtn) {
        fixBtn.classList.toggle('hidden', res.autoFixableCount === 0);
        const cntEl = document.getElementById('preaudit-autofix-count');
        if (cntEl) cntEl.textContent = String(res.autoFixableCount);
    }

    ['all', 'tanggal', 'nomor', 'pajak'].forEach(k => {
        const b = document.getElementById('preaudit-tab-' + k);
        if (!b) return;
        const active = _spjPreAuditFilter === k;
        b.className = active
            ? 'px-3 py-1.5 rounded-lg bg-[#0d5da6] text-white text-xs font-bold cursor-pointer transition'
            : 'px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition';
    });

    const filtered = _spjPreAuditFilter === 'all'
        ? res.issues
        : res.issues.filter(i => i.category === _spjPreAuditFilter);

    const listEl = document.getElementById('preaudit-issues-list');
    if (!listEl) return;
    if (filtered.length === 0) {
        listEl.innerHTML = `
            <div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-1.5">
                <div class="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-base">
                    <i class="fa-solid fa-check"></i>
                </div>
                <div class="font-bold text-sm text-emerald-950">Tidak Ditemukan Temuan pada Kategori Ini</div>
                <div class="text-xs text-emerald-800">Urutan tanggal surat, hari kerja, penomoran dokumen, dan kelengkapan NTPN pajak sudah tertib.</div>
            </div>`;
        return;
    }

    listEl.innerHTML = filtered.map(item => {
        const badgeCls = item.severity === 'danger'
            ? 'bg-rose-100 text-rose-800 border-rose-200'
            : (item.severity === 'warning' ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-slate-100 text-slate-700 border-slate-200');
        const sevLabel = item.severity === 'danger' ? 'Wajib Koreksi' : (item.severity === 'warning' ? 'Perlu Perhatian' : 'Catatan BKU');
        const modLabel = item.module === 'spj' ? 'SPJ' : (item.module === 'konsumsi' ? 'Rapat' : 'SPPD');
        return `
        <div class="rounded-xl border border-slate-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition">
            <div class="space-y-1 min-w-0">
                <div class="flex flex-wrap items-center gap-1.5">
                    <span class="px-2 py-0.5 rounded border text-[10px] font-bold ${badgeCls}">${sevLabel}</span>
                    <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[10px] font-bold">${esc(modLabel)} &bull; ${esc(item.bnu)}</span>
                    <span class="font-bold text-xs text-slate-900">${esc(item.title)}</span>
                </div>
                <p class="text-[11px] text-slate-600 leading-relaxed">${esc(item.detail)}</p>
            </div>
            <button type="button" onclick="jumpToPreAuditTarget('${esc(item.module)}', '${esc(item.targetId)}')" class="shrink-0 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition">
                Buka ${esc(item.bnu)}
            </button>
        </div>`;
    }).join('');
}
