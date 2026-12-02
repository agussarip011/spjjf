// ==================== HELPER MANAJEMEN MULTI-BULAN ====================
function getMonthKeyFromIso(isoStr) {
    const s = String(isoStr || '').trim();
    if (/^\d{4}-\d{2}/.test(s)) return s.slice(0, 7);
    const norm = typeof normDateIso === 'function' ? normDateIso(s) : '';
    if (/^\d{4}-\d{2}/.test(norm)) return norm.slice(0, 7);
    return '2026-08';
}

function getMonthKeyFromLabel(str) {
    const s = String(str || '').trim().toLowerCase();
    if (!s) return '';
    if (/^\d{4}-\d{2}$/.test(s)) return s;
    const yrM = s.match(/(20\d{2})/);
    const idx = NAMA_BULAN.findIndex(b => s.includes(b.toLowerCase()));
    if (yrM && idx >= 0) return `${yrM[1]}-${String(idx + 1).padStart(2, '0')}`;
    return '';
}

function formatMonthKeyLabel(monthKey) {
    if (!monthKey || monthKey === 'all') return 'Semua Bulan';
    const m = String(monthKey).match(/^(\d{4})-(\d{2})$/);
    if (!m) return String(monthKey);
    const idx = parseInt(m[2], 10) - 1;
    const bln = NAMA_BULAN[idx] || m[2];
    return `${bln} ${m[1]}`;
}

function getDraftMonthKey(d) { return d?.bulanKey || getMonthKeyFromIso(d?.tanggal); }
function getTxMonthKey(tx) { return tx?.bulanKey || getMonthKeyFromIso(tx?.tanggal); }
function getMeetingMonthKey(m) { return m?.bulanKey || getMonthKeyFromIso(m?.tanggal || m?.tanggalLunas); }
function getHonorPeriodMonthKey(p) { return p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas); }
function getTransporMonthKey(tr) { return tr?.bulanKey || getMonthKeyFromIso(tr?.tanggal); }

// ==================== HELPER UMUM ====================
function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function toast(msg, type = 'info') {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const cfg = type === 'success'
        ? { cls: 'bg-slate-900/95 border-emerald-500/40 text-white', icon: 'fa-circle-check text-emerald-400' }
        : (type === 'error'
            ? { cls: 'bg-rose-950/95 border-rose-400/40 text-white', icon: 'fa-circle-exclamation text-rose-400' }
            : { cls: 'bg-slate-900/95 border-sky-400/35 text-white', icon: 'fa-circle-info text-sky-400' });
    const el = document.createElement('div');
    el.className = `spj-toast-item pointer-events-auto px-3.5 py-2.5 rounded-2xl border backdrop-blur-md text-xs font-semibold shadow-xl flex items-center gap-2.5 ${cfg.cls}`;
    el.innerHTML = `<i class="fa-solid ${cfg.icon} text-sm shrink-0"></i><span class="leading-snug">${esc(msg)}</span>`;
    c.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateX(12px)';
        el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        setTimeout(() => el.remove(), 220);
    }, 3400);
}

function fmtRp(n, prefix = true) {
    const v = Math.round(Number(n) || 0).toLocaleString('id-ID');
    return prefix ? `Rp ${v}` : v;
}

function terbilangNum(n) {
    const k = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
    n = Math.floor(Math.abs(Number(n) || 0));
    if (n < 12) return k[n];
    if (n < 20) return terbilangNum(n - 10) + ' Belas';
    if (n < 100) return terbilangNum(Math.floor(n / 10)) + ' Puluh' + (n % 10 ? ' ' + terbilangNum(n % 10) : '');
    if (n < 200) return 'Seratus' + (n - 100 ? ' ' + terbilangNum(n - 100) : '');
    if (n < 1000) return terbilangNum(Math.floor(n / 100)) + ' Ratus' + (n % 100 ? ' ' + terbilangNum(n % 100) : '');
    if (n < 2000) return 'Seribu' + (n - 1000 ? ' ' + terbilangNum(n - 1000) : '');
    if (n < 1000000) return terbilangNum(Math.floor(n / 1000)) + ' Ribu' + (n % 1000 ? ' ' + terbilangNum(n % 1000) : '');
    if (n < 1000000000) return terbilangNum(Math.floor(n / 1000000)) + ' Juta' + (n % 1000000 ? ' ' + terbilangNum(n % 1000000) : '');
    return terbilangNum(Math.floor(n / 1000000000)) + ' Miliar' + (n % 1000000000 ? ' ' + terbilangNum(n % 1000000000) : '');
}

function terbilangRp(n) {
    const v = Math.round(Number(n) || 0);
    return v === 0 ? 'Nol Rupiah' : `${terbilangNum(v).replace(/\s+/g, ' ').trim()} Rupiah`;
}

function parseIsoDateLocal(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    const parts = isoStr.trim().split('-');
    if (parts.length !== 3) return null;
    const y = parseInt(parts[0], 10), m = parseInt(parts[1], 10) - 1, d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
    return new Date(y, m, d);
}

function fmtDateId(iso, withDay = false) {
    if (!iso) return '-';
    const dt = parseIsoDateLocal(iso);
    if (!dt || !NAMA_BULAN[dt.getMonth()]) return iso;
    const str = `${String(dt.getDate()).padStart(2, '0')} ${NAMA_BULAN[dt.getMonth()]} ${dt.getFullYear()}`;
    return withDay ? `${NAMA_HARI[dt.getDay()]}, ${str}` : str;
}

function fmtHariId(iso) {
    const dt = parseIsoDateLocal(iso);
    return dt ? (NAMA_HARI[dt.getDay()] || '-') : '-';
}

function fmtBulanTahun(iso) {
    const dt = parseIsoDateLocal(iso);
    if (!dt || !NAMA_BULAN[dt.getMonth()]) return '';
    return `BULAN ${NAMA_BULAN[dt.getMonth()].toUpperCase()} ${dt.getFullYear()}`;
}

function fmtTanggalSlash(iso) {
    const dt = parseIsoDateLocal(iso);
    if (!dt) return iso || '-';
    return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
}

function fmtNip(nip) {
    const s = String(nip || '').trim();
    if (!s || s === '-') return 'NIP. -';
    return s.toUpperCase().startsWith('NIP') ? s : `NIP. ${s}`;
}

function closeModal(id) { document.getElementById(id)?.classList.add('hidden'); }
function toggleDropdown(id) { document.getElementById(id)?.classList.toggle('hidden'); }

// --- FORMAT TANGGAL DASH (SHARED) ---
function fmtTanggalDash(iso) {
    const dt = parseIsoDateLocal(iso);
    if (!dt) return iso || '-';
    return `${String(dt.getDate()).padStart(2, '0')}-${String(dt.getMonth() + 1).padStart(2, '0')}-${dt.getFullYear()}`;
}

// --- HELPER PENANDATANGAN DOKUMEN CETAK & EXCEL (SHARED) ---
function getKepalaSekolahForPrint() {
    const sc = appState.school;
    const found = appState.employees.find(e => (e.jabatan || '').trim().toUpperCase().includes('KEPALA SEKOLAH'));
    const nama = (sc.kepsekNama && sc.kepsekNama.trim()) ? sc.kepsekNama.trim() : (found?.nama || '-');
    const nip = (sc.kepsekNip && sc.kepsekNip.trim() && sc.kepsekNip.trim() !== '-') ? sc.kepsekNip.trim() : (found?.nip || '-');
    return { nama, nip: fmtNip(nip) };
}

function getBendaharaForPrint() {
    const sc = appState.school;
    const found = appState.employees.find(e => e.id === sc.bendaharaId) || appState.employees.find(e => (e.jabatan || '').toUpperCase().includes('BENDAHARA'));
    const nama = (sc.bendaharaNama && sc.bendaharaNama.trim()) ? sc.bendaharaNama.trim() : (found?.nama || '-');
    const nip = (sc.bendaharaNip && sc.bendaharaNip.trim() && sc.bendaharaNip.trim() !== '-') ? sc.bendaharaNip.trim() : (found?.nip || '-');
    return { nama, nip: fmtNip(nip) };
}

function getNotulisForPrint(mtg) {
    const found = appState.employees.find(e => e.id === (mtg && mtg.notulisId)) || appState.employees[0];
    if (found) return { nama: found.nama, nip: fmtNip(found.nip) };
    const bend = getBendaharaForPrint();
    return { nama: bend.nama, nip: bend.nip };
}

// --- SMART PERHITUNGAN KONSUMSI (AUTO-LINK BKU TAHUNAN + RKAS TAHUNAN + GURU & TAMU) ---
function getContextualGuestRole(agenda, program = '', rekening = '') {
    const u = String(agenda || '').toLowerCase();
    const p = String(program || '').trim();
    const r = String(rekening || '').trim();
    if (r.includes('0053') || u.includes('jamuan tamu')) {
        return { jabatan: 'Pengawas / Tim Monitoring TKA', keterangan: 'Tamu Dinas / Monitoring', mode: 'tamu_only' };
    }
    if (u.includes('pemeliharaan') || u.includes('tukang') || p.startsWith('05.08')) {
        return { jabatan: 'Pekerja / Tukang Pemeliharaan', keterangan: 'Tim Pemeliharaan Sarpras', mode: 'tukang' };
    }
    if (u.includes('pramuka') || u.includes('perkemahan')) {
        return { jabatan: 'Pembina Pendamping / Tamu Kwarran', keterangan: 'Tamu (Pembina / Pendamping)', mode: 'guru_plus_tamu' };
    }
    if (u.includes('mpls') || u.includes('orientasi')) {
        return { jabatan: 'Komite Sekolah / Narasumber MPLS', keterangan: 'Tamu (Komite / Narasumber)', mode: 'guru_plus_tamu' };
    }
    if (u.includes('phbn') || u.includes('hari besar')) {
        return { jabatan: 'Komite Sekolah / Tamu Undangan', keterangan: 'Tamu (Unsur Komite / Tokoh)', mode: 'guru_plus_tamu' };
    }
    if (u.includes('tka') || p.startsWith('08.04')) {
        return { jabatan: 'Pengawas Ruang / Tim Monitoring', keterangan: 'Tamu (Pengawas / Pemantau)', mode: 'guru_plus_tamu' };
    }
    if (u.includes('komunitas belajar') || u.includes('kombel') || p.startsWith('04.06') || u.includes('kompetensi') || u.includes('kurikulum') || u.includes('literasi') || u.includes('numerasi') || u.includes('refleksi') || u.includes('perundungan')) {
        return { jabatan: 'Narasumber / Pengawas Pembina', keterangan: 'Tamu (Narasumber / Pengawas)', mode: 'guru_plus_tamu' };
    }
    return { jabatan: 'Narasumber / Komite Sekolah', keterangan: 'Tamu Undangan / Narasumber', mode: 'guru_plus_tamu' };
}

function inferSmartKonsumsiFromNominal(nominal, agenda = '', kodeRekening = '', empCount = 10, program = '') {
    const nom = Math.max(0, Math.round(Number(nominal) || 0));
    const u = String(agenda || '').toLowerCase();
    const rek = String(kodeRekening || '').trim();
    const isSnack = /\b(snack|kudapan|kue|ringan)\b/i.test(u);
    const isJamuanTamu = rek.includes('0053') || u.includes('jamuan tamu');
    const roleInfo = getContextualGuestRole(agenda, program, rek);
    const gCount = Math.max(1, Number(empCount) || 10);

    let hargaSatuan = isJamuanTamu ? (isSnack ? 20000 : 50000) : (isSnack ? 20000 : 30000);
    if (nom > 0 && (nom % hargaSatuan !== 0)) {
        const candidates = isSnack ? [20000, 15000, 25000, 10000] : [30000, 50000, 25000, 35000, 40000];
        const found = candidates.find(c => nom % c === 0);
        if (found) hargaSatuan = found;
    }

    const totalPorsi = nom > 0 ? Math.max(1, Math.round(nom / hargaSatuan)) : gCount;
    let jumlahPeserta = gCount;
    let volumePerOrang = 1;

    if (roleInfo.mode === 'tukang' || roleInfo.mode === 'tamu_only') {
        jumlahPeserta = totalPorsi;
        volumePerOrang = 1;
    } else if (totalPorsi === gCount + 1) {
        jumlahPeserta = gCount + 1;
        volumePerOrang = 1;
    } else if (totalPorsi === gCount) {
        jumlahPeserta = gCount;
        volumePerOrang = 1;
    } else if (totalPorsi > gCount + 1) {
        if (totalPorsi % (gCount + 1) === 0) {
            jumlahPeserta = gCount + 1;
            volumePerOrang = Math.round(totalPorsi / (gCount + 1));
        } else if (totalPorsi % gCount === 0) {
            jumlahPeserta = gCount;
            volumePerOrang = Math.round(totalPorsi / gCount);
        } else {
            const dayPref = (u.includes('perkemahan') || u.includes('pramuka') || u.includes('kemah'))
                ? [3, 2, 4, 5, 6]
                : [2, 3, 4, 5, 6];
            const matchDay = dayPref.find(d => totalPorsi % d === 0 && (totalPorsi / d) >= 2 && (totalPorsi / d) <= gCount + 1);
            if (matchDay) {
                jumlahPeserta = Math.round(totalPorsi / matchDay);
                volumePerOrang = matchDay;
            } else {
                jumlahPeserta = totalPorsi;
                volumePerOrang = 1;
            }
        }
    } else {
        jumlahPeserta = totalPorsi;
        volumePerOrang = 1;
    }

    let guruCount = 0, tamuCount = 0, tukangCount = 0;
    if (roleInfo.mode === 'tukang') {
        tukangCount = jumlahPeserta;
    } else if (roleInfo.mode === 'tamu_only') {
        tamuCount = jumlahPeserta;
    } else {
        guruCount = Math.min(jumlahPeserta, gCount);
        tamuCount = Math.max(0, jumlahPeserta - gCount);
    }

    return {
        isSnack,
        jenisLabel: isSnack ? 'Snack' : 'Makan',
        hargaSatuan,
        totalPorsi,
        jumlahPeserta,
        volumePerOrang,
        guruCount,
        tamuCount,
        tukangCount,
        participantMode: roleInfo.mode,
        ketTamu: roleInfo.jabatan,
        statusTamuLabel: roleInfo.keterangan
    };
}

function getValidPorsiCombinations(totalPorsi, empCount = 10, participantMode = 'guru_plus_tamu') {
    const tot = Math.max(1, Math.round(Number(totalPorsi) || 1));
    const gCount = Math.max(1, Number(empCount) || 10);
    const list = [];
    for (let hari = 1; hari <= tot; hari++) {
        if (tot % hari !== 0) continue;
        const orang = Math.round(tot / hari);
        if (orang < 1 || orang > 120) continue;
        let compLbl = '';
        if (participantMode === 'tukang') compLbl = `${orang} Tukang`;
        else if (participantMode === 'tamu_only') compLbl = `${orang} Tamu`;
        else {
            const g = Math.min(orang, gCount);
            const t = Math.max(0, orang - gCount);
            compLbl = t > 0 ? `${g} Guru+${t} Tamu` : `${g} Guru`;
        }
        const priority = (orang === gCount || orang === gCount + 1) ? 0
            : ((orang >= 4 && orang <= gCount && hari <= 6) ? 1 : (hari === 1 ? 2 : 3));
        list.push({
            key: `${orang}x${hari}`,
            orang,
            hari,
            priority,
            label: `${orang} Org × ${hari} Hr (${compLbl})`
        });
    }
    list.sort((a, b) => a.priority !== b.priority ? a.priority - b.priority : a.hari - b.hari);
    return list;
}

// ==================== MODUL DATA PENDUKUNG: BUKTI REKAP RINCIAN PEMBAYARAN PAJAK (AUTO-LINK BKU) ====================
function ensurePajakState() {
    if (!Array.isArray(appState.pajakItems)) appState.pajakItems = [];
    if (!appState.pajakConfig || typeof appState.pajakConfig !== 'object') {
        appState.pajakConfig = {
            periodeFilter: 'all',
            modeRincian: 'per_item',
            tampilBulanKosong: true,
            kotaTtd: 'BANDUNG BARAT',
            tanggalTtd: ''
        };
    }
    if (!appState.pajakConfig.modeRincian) appState.pajakConfig.modeRincian = 'per_item';
    if (typeof appState.pajakConfig.tampilBulanKosong !== 'boolean') appState.pajakConfig.tampilBulanKosong = true;
    if (!appState.pajakConfig.kotaTtd) appState.pajakConfig.kotaTtd = (appState.school?.kota || 'BANDUNG BARAT').toUpperCase();
    return appState.pajakConfig;
}

function detectTaxTypeFromUraian(uraian) {
    const u = String(uraian || '').toLowerCase();
    if (/pph\s*(pasal\s*)?21\b/.test(u)) return 'pph21';
    if (/pph\s*(pasal\s*)?22\b/.test(u)) return 'pph22';
    if (/\bppn\b/.test(u)) return 'ppn';
    return 'pph23';
}

function detectTaxRateFromUraian(uraian, taxType) {
    const m = String(uraian || '').match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (m) {
        const pct = parseFloat(m[1].replace(',', '.'));
        if (pct > 0 && pct <= 50) return pct / 100;
    }
    if (taxType === 'ppn') return 0.11;
    if (taxType === 'pph22') return 0.015;
    if (taxType === 'pph21') return 0.05;
    return 0.02;
}

function extractBkuTaxSourceRows() {
    const ledger = Array.isArray(appState.bkuLedger) ? appState.bkuLedger : [];
    const setorRows = ledger.filter(r =>
        r.rowType === 'pajak' &&
        (Number(r.pengeluaran) || 0) > 0 &&
        !/pajak\s+bunga/i.test(String(r.uraian || ''))
    );
    if (setorRows.length > 0) return setorRows;
    return ledger.filter(r =>
        r.rowType === 'pajak' &&
        (Number(r.penerimaan) || 0) > 0 &&
        !/pajak\s+bunga/i.test(String(r.uraian || ''))
    );
}

function autoSyncPajakFromBku(silent = true, forceRebuild = false) {
    ensurePajakState();
    const modeRincian = appState.pajakConfig.modeRincian || 'per_item';
    const taxRows = extractBkuTaxSourceRows();
    const drafts = Array.isArray(appState.drafts) ? appState.drafts : [];

    const prevByKey = new Map();
    const prevByIdx = [];
    (appState.pajakItems || []).forEach(it => {
        if (it.isManual && !forceRebuild) return;
        const userMeta = {
            tanggalBayar: it.tanggalBayar || '',
            ntpn: it.ntpn || '',
            kodeBilling: it.kodeBilling || '',
            keterangan: it.keterangan || ''
        };
        if (it.syncKey) prevByKey.set(it.syncKey, userMeta);
        if (it.bnuKey) prevByKey.set(it.bnuKey, userMeta);
        prevByIdx.push(userMeta);
    });
    const manualItems = forceRebuild ? [] : (appState.pajakItems || []).filter(it => it.isManual);

    const usedDraftIds = new Set();
    const built = [];

    taxRows.forEach((tr, tIdx) => {
        const mk = tr.bulanKey || getMonthKeyFromIso(tr.tanggal);
        const taxAmt = Math.round(Number(tr.pengeluaran || tr.penerimaan) || 0);
        if (taxAmt <= 0) return;
        const jenisPajak = detectTaxTypeFromUraian(tr.uraian);
        const rate = detectTaxRateFromUraian(tr.uraian, jenisPajak);
        const expectedBelanja = rate > 0 ? Math.round(taxAmt / rate) : 0;

        let candidates = drafts.filter(d =>
            !usedDraftIds.has(d.id) &&
            getDraftMonthKey(d) === mk &&
            (!tr.program || d.program === tr.program) &&
            (!tr.rekening || d.rekening === tr.rekening)
        );
        if (candidates.length === 0 && tr.rekening) {
            candidates = drafts.filter(d => !usedDraftIds.has(d.id) && getDraftMonthKey(d) === mk && d.rekening === tr.rekening);
        }

        let matchedDrafts = [];
        if (candidates.length > 0) {
            const byBnu = {};
            candidates.forEach(d => {
                const bk = d.noBukti || d.id;
                if (!byBnu[bk]) byBnu[bk] = [];
                byBnu[bk].push(d);
            });
            const groups = Object.values(byBnu);
            groups.sort((a, b) => {
                const sumA = a.reduce((s, x) => s + (Number(x.jumlah) || 0), 0);
                const sumB = b.reduce((s, x) => s + (Number(x.jumlah) || 0), 0);
                const diffA = Math.abs(sumA - expectedBelanja) + (a[0].tanggal === tr.tanggal ? 0 : 5000);
                const diffB = Math.abs(sumB - expectedBelanja) + (b[0].tanggal === tr.tanggal ? 0 : 5000);
                return diffA - diffB;
            });
            matchedDrafts = groups[0] || [];
            matchedDrafts.forEach(d => usedDraftIds.add(d.id));
        }

        const cleanFallbackUraian = String(tr.uraian || '')
            .replace(/^(setor|terima|pungut|potong)\s+(pph\s*(pasal\s*)?\d+|ppn)\s*(\d+([.,]\d+)?%\s*)?/i, '')
            .trim() || tr.uraian || 'Pembayaran Pajak BOSP';

        if (modeRincian === 'per_item' && matchedDrafts.length > 0) {
            const sumBelanja = matchedDrafts.reduce((s, x) => s + (Number(x.jumlah) || 0), 0);
            let allocatedTax = 0;
            matchedDrafts.forEach((d, dIdx) => {
                const isLast = dIdx === matchedDrafts.length - 1;
                const nilaiBel = Math.round(Number(d.jumlah) || 0);
                const itemTax = isLast
                    ? Math.max(0, taxAmt - allocatedTax)
                    : (sumBelanja > 0 ? Math.round((taxAmt * nilaiBel) / sumBelanja) : Math.round(taxAmt / matchedDrafts.length));
                allocatedTax += itemTax;
                const syncKey = `item-${mk}-${d.noBukti || tIdx}-${dIdx}-${d.uraian}`;
                const bnuKey = `bnu-${mk}-${d.noBukti || tIdx}`;
                const prev = prevByKey.get(syncKey) || prevByKey.get(bnuKey) || prevByIdx[built.length] || {};
                built.push({
                    id: `pjk-${mk}-${tIdx}-${dIdx}`,
                    syncKey,
                    bnuKey,
                    bulanKey: mk,
                    tanggalBku: d.tanggal || tr.tanggal,
                    noBukti: d.noBukti || tr.noBukti || '-',
                    program: d.program || tr.program || '',
                    rekening: d.rekening || tr.rekening || '',
                    uraianPajak: d.uraian || cleanFallbackUraian,
                    nilaiBelanja: nilaiBel,
                    jenisPajak,
                    nominalPajak: itemTax,
                    tanggalBayar: prev.tanggalBayar || '',
                    ntpn: prev.ntpn || '',
                    kodeBilling: prev.kodeBilling || '',
                    keterangan: prev.keterangan || '',
                    isManual: false
                });
            });
        } else {
            const sumBelanja = matchedDrafts.reduce((s, x) => s + (Number(x.jumlah) || 0), 0) || expectedBelanja;
            const bnu = matchedDrafts[0]?.noBukti || tr.noBukti || '-';
            let combinedUraian = cleanFallbackUraian;
            if (matchedDrafts.length === 1) {
                combinedUraian = matchedDrafts[0].uraian;
            } else if (matchedDrafts.length > 1) {
                const hasMakan = matchedDrafts.some(d => /\bmakan\b/i.test(d.uraian));
                const hasSnack = matchedDrafts.some(d => /\bsnack\b/i.test(d.uraian));
                if (hasMakan && hasSnack) {
                    combinedUraian = matchedDrafts[0].uraian.replace(/\((makan|snack)\)/i, '(makan & snack)');
                } else {
                    combinedUraian = matchedDrafts.map(d => d.uraian).join(' + ');
                }
            }
            const bnuKey = `bnu-${mk}-${bnu}-${tIdx}`;
            const prev = prevByKey.get(bnuKey) || prevByIdx[built.length] || {};
            built.push({
                id: `pjk-${mk}-${tIdx}`,
                syncKey: bnuKey,
                bnuKey,
                bulanKey: mk,
                tanggalBku: matchedDrafts[0]?.tanggal || tr.tanggal,
                noBukti: bnu,
                program: matchedDrafts[0]?.program || tr.program || '',
                rekening: matchedDrafts[0]?.rekening || tr.rekening || '',
                uraianPajak: combinedUraian,
                nilaiBelanja: sumBelanja,
                jenisPajak,
                nominalPajak: taxAmt,
                tanggalBayar: prev.tanggalBayar || '',
                ntpn: prev.ntpn || '',
                kodeBilling: prev.kodeBilling || '',
                keterangan: prev.keterangan || '',
                isManual: false
            });
        }
    });

    appState.pajakItems = built.concat(manualItems);
    if (typeof syncHonorTaxesToPajakRekap === 'function') syncHonorTaxesToPajakRekap();
    if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
    if (!silent) {
        saveState();
        renderPendukungPajakView();
        if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
        toast(`${built.length} baris Rekap Pembayaran Pajak berhasil disinkronkan otomatis ke BKU & Kwitansi Model A2!`, 'success');
    }
    return appState.pajakItems.length;
}

function getFilteredPajakItems() {
    ensurePajakState();
    if (!Array.isArray(appState.pajakItems) || appState.pajakItems.length === 0) {
        if (extractBkuTaxSourceRows().length > 0) autoSyncPajakFromBku(true);
    }
    const list = appState.pajakItems || [];
    const pf = appState.pajakConfig.periodeFilter || 'all';
    if (pf === 'smt1') {
        return list.filter(it => {
            const m = parseInt(String(it.bulanKey || '').slice(5, 7), 10);
            return m >= 1 && m <= 6;
        });
    }
    if (pf === 'smt2') {
        return list.filter(it => {
            const m = parseInt(String(it.bulanKey || '').slice(5, 7), 10);
            return m >= 7 && m <= 12;
        });
    }
    if (pf === 'active_month' && appState.activeMonth && appState.activeMonth !== 'all') {
        return list.filter(it => it.bulanKey === appState.activeMonth);
    }
    return list;
}

function switchPajakRincianMode(mode) {
    ensurePajakState();
    appState.pajakConfig.modeRincian = mode === 'per_bnu' ? 'per_bnu' : 'per_item';
    autoSyncPajakFromBku(true, false);
    saveState();
    renderPendukungPajakView();
    toast(`Mode tampilan pajak diubah ke: ${mode === 'per_bnu' ? 'Gabung per Setor BKU' : 'Rinci per Item Belanja (Acuan Excel)'}.`, 'info');
}

function updatePajakConfig(field, val) {
    const cfg = ensurePajakState();
    cfg[field] = val;
    saveState();
    renderPendukungPajakView();
}

function updatePajakItemField(id, field, val) {
    const item = (appState.pajakItems || []).find(x => x.id === id);
    if (!item) return;
    if (field === 'nilaiBelanja' || field === 'nominalPajak') {
        item[field] = Math.max(0, Math.round(Number(val) || 0));
    } else if (field === 'ntpn' || field === 'kodeBilling') {
        item[field] = String(val || '').trim().toUpperCase();
        // Jika 1 BNU terdiri dari 2 rincian (misal Makan & Snack), samakan NTPN/Kode Billing kosong pada BNU & jenis pajak yang sama
        if (item.noBukti && item.noBukti !== '-' && item[field]) {
            (appState.pajakItems || []).forEach(sib => {
                if (sib.id !== item.id && sib.bulanKey === item.bulanKey && sib.noBukti === item.noBukti && sib.jenisPajak === item.jenisPajak && !sib[field]) {
                    sib[field] = item[field];
                }
            });
        }
    } else {
        item[field] = val;
        if (field === 'tanggalBayar' && item.noBukti && item.noBukti !== '-' && val) {
            (appState.pajakItems || []).forEach(sib => {
                if (sib.id !== item.id && sib.bulanKey === item.bulanKey && sib.noBukti === item.noBukti && sib.jenisPajak === item.jenisPajak && !sib.tanggalBayar) {
                    sib.tanggalBayar = val;
                }
            });
        }
    }
    if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState();
    renderRekapPajakPreviewOnly();
    updatePajakHeaderSummary();
    if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
}

function applyBulkTanggalBayarPajak() {
    const dt = document.getElementById('pajak-bulk-date')?.value || '';
    if (!dt) {
        toast('Pilih tanggal bayar pajak terlebih dahulu di sebelah tombol.', 'error');
        return;
    }
    const filtered = getFilteredPajakItems();
    filtered.forEach(it => { it.tanggalBayar = dt; });
    if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState();
    renderPendukungPajakView();
    if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
    toast(`Tanggal bayar ${fmtDateId(dt)} diterapkan ke ${filtered.length} baris pajak & Kwitansi Model A2!`, 'success');
}

function addManualPajakRow() {
    ensurePajakState();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const mk = (appState.activeMonth && appState.activeMonth !== 'all') ? appState.activeMonth : `${yr}-01`;
    appState.pajakItems.push({
        id: 'pjk-man-' + Date.now(),
        syncKey: '',
        bnuKey: '',
        bulanKey: mk,
        tanggalBku: `${mk}-15`,
        noBukti: 'BNU-',
        program: '',
        rekening: '',
        uraianPajak: 'Uraian objek pajak...',
        nilaiBelanja: 500000,
        jenisPajak: 'pph23',
        nominalPajak: 10000,
        tanggalBayar: '',
        ntpn: '',
        kodeBilling: '',
        keterangan: '',
        isManual: true
    });
    saveState();
    renderPendukungPajakView();
    toast('Baris pajak manual ditambahkan.', 'success');
}

function deletePajakRow(id) {
    appState.pajakItems = (appState.pajakItems || []).filter(x => x.id !== id);
    saveState();
    renderPendukungPajakView();
}

function computePajakTotals(list) {
    let belanja = 0, pph21 = 0, pph22 = 0, pph23 = 0, ppn = 0;
    (list || []).forEach(it => {
        const nom = Math.round(Number(it.nominalPajak) || 0);
        belanja += Math.round(Number(it.nilaiBelanja) || 0);
        if (it.jenisPajak === 'pph21') pph21 += nom;
        else if (it.jenisPajak === 'pph22') pph22 += nom;
        else if (it.jenisPajak === 'ppn') ppn += nom;
        else pph23 += nom;
    });
    return { belanja, pph21, pph22, pph23, ppn, totalPajak: pph21 + pph22 + pph23 + ppn };
}

function updatePajakHeaderSummary() {
    const filtered = getFilteredPajakItems();
    const tot = computePajakTotals(filtered);
    const filledNtpn = filtered.filter(it => (it.ntpn || '').trim().length > 0).length;
    const badgeEl = document.getElementById('pajak-ribbon-badge');
    if (badgeEl) badgeEl.textContent = `${filtered.length} Baris Pajak • ${fmtRp(tot.totalPajak)}`;
    const sbBadge = document.getElementById('sb-badge-pendukung');
    if (sbBadge) sbBadge.textContent = String((appState.pajakItems || []).length);
    const fxEl = document.getElementById('pajak-formula-summary');
    if (fxEl) {
        fxEl.innerHTML = `<span class="font-bold text-[#107c41]">[REKAP PAJAK BKU]</span> ` +
            `<span>Total Nilai Belanja Objek Pajak: <strong>${fmtRp(tot.belanja)}</strong></span> &bull; ` +
            `<span>PPh 21: <strong>${fmtRp(tot.pph21)}</strong></span> &bull; ` +
            `<span>PPh 22: <strong>${fmtRp(tot.pph22)}</strong></span> &bull; ` +
            `<span>PPh 23: <strong class="text-emerald-700">${fmtRp(tot.pph23)}</strong></span> &bull; ` +
            `<span>PPN: <strong>${fmtRp(tot.ppn)}</strong></span> &bull; ` +
            `<span class="px-2 py-0.5 rounded-full ${filledNtpn === filtered.length && filtered.length > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'} font-bold">NTPN Terisi: ${filledNtpn}/${filtered.length}</span>`;
    }
    const tfoot = document.getElementById('pajak-master-tfoot');
    if (tfoot) {
        tfoot.innerHTML = `
        <tr class="bg-emerald-50 font-extrabold text-slate-900">
            <td colspan="4" class="py-2 px-3 text-right uppercase">JUMLAH TOTAL (${filtered.length} BARIS)</td>
            <td class="py-2 px-2 text-right font-mono">${fmtRp(tot.belanja, false)}</td>
            <td class="py-2 px-1.5 text-center text-[10px] text-emerald-800">TOTAL PAJAK</td>
            <td class="py-2 px-2 text-right font-mono text-emerald-800">${fmtRp(tot.totalPajak, false)}</td>
            <td colspan="5" class="py-2 px-3 text-[11px] text-slate-600">PPh 21: ${fmtRp(tot.pph21)} | PPh 22: ${fmtRp(tot.pph22)} | PPh 23: ${fmtRp(tot.pph23)} | PPN: ${fmtRp(tot.ppn)}</td>
        </tr>`;
    }
}

function renderPendukungPajakView() {
    const cfg = ensurePajakState();
    const list = getFilteredPajakItems();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');

    const selPer = document.getElementById('pajak-periode-select');
    if (selPer) selPer.value = cfg.periodeFilter || 'all';
    const selMode = document.getElementById('pajak-mode-rincian');
    if (selMode) selMode.value = cfg.modeRincian || 'per_item';
    const chkEmpty = document.getElementById('pajak-show-empty-months');
    if (chkEmpty) chkEmpty.checked = cfg.tampilBulanKosong !== false;
    const inpKota = document.getElementById('pajak-kota-ttd');
    if (inpKota && document.activeElement !== inpKota) inpKota.value = cfg.kotaTtd || 'BANDUNG BARAT';
    const inpTglTtd = document.getElementById('pajak-tgl-ttd');
    if (inpTglTtd && document.activeElement !== inpTglTtd) inpTglTtd.value = cfg.tanggalTtd || '';

    const tbody = document.getElementById('pajak-master-tbody');
    if (tbody) {
        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="12" class="py-8 text-center text-slate-400 italic">Belum ada data Lapor/Setor Pajak pada periode ini. Klik <strong>"Sinkron dari BKU"</strong> atau <strong>"+ Tambah Baris"</strong>.</td></tr>`;
        } else {
            const monthOpts = NAMA_BULAN.map((b, idx) => {
                const mk = `${yr}-${String(idx + 1).padStart(2, '0')}`;
                return { mk, label: b.toUpperCase() };
            });
            tbody.innerHTML = list.map((it, idx) => {
                const mOptsHtml = monthOpts.map(m => `<option value="${esc(m.mk)}" ${it.bulanKey === m.mk ? 'selected' : ''}>${esc(m.label)}</option>`).join('');
                return `
                <tr class="hover:bg-emerald-50/40">
                    <td class="py-1.5 px-1.5 text-center font-bold text-slate-500">${idx + 1}</td>
                    <td class="p-0">
                        <select onchange="updatePajakItemField('${esc(it.id)}', 'bulanKey', this.value); renderPendukungPajakView();" class="excel-cell-input font-bold text-slate-800 cursor-pointer">${mOptsHtml}</select>
                    </td>
                    <td class="p-0"><input type="text" value="${esc(it.noBukti || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'noBukti', this.value)" class="excel-cell-input text-center font-mono font-bold text-slate-700"></td>
                    <td class="p-0"><input type="text" value="${esc(it.uraianPajak || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'uraianPajak', this.value)" class="excel-cell-input font-semibold text-slate-900"></td>
                    <td class="p-0"><input type="number" min="0" step="1000" value="${Number(it.nilaiBelanja) || 0}" oninput="updatePajakItemField('${esc(it.id)}', 'nilaiBelanja', this.value)" class="excel-cell-input text-right font-mono"></td>
                    <td class="p-0">
                        <select onchange="updatePajakItemField('${esc(it.id)}', 'jenisPajak', this.value)" class="excel-cell-input font-bold text-center text-[#107c41] cursor-pointer">
                            <option value="pph21" ${it.jenisPajak === 'pph21' ? 'selected' : ''}>PPh 21</option>
                            <option value="pph22" ${it.jenisPajak === 'pph22' ? 'selected' : ''}>PPh 22</option>
                            <option value="pph23" ${(!it.jenisPajak || it.jenisPajak === 'pph23') ? 'selected' : ''}>PPh 23</option>
                            <option value="ppn" ${it.jenisPajak === 'ppn' ? 'selected' : ''}>PPN</option>
                        </select>
                    </td>
                    <td class="p-0"><input type="number" min="0" step="100" value="${Number(it.nominalPajak) || 0}" oninput="updatePajakItemField('${esc(it.id)}', 'nominalPajak', this.value)" class="excel-cell-input text-right font-mono font-bold text-emerald-800"></td>
                    <td class="p-0 bg-amber-50/60"><input type="date" value="${esc(it.tanggalBayar || '')}" onchange="updatePajakItemField('${esc(it.id)}', 'tanggalBayar', this.value)" class="excel-cell-input font-bold text-slate-900"></td>
                    <td class="p-0 bg-emerald-50/60"><input type="text" maxlength="20" placeholder="Isi 16 digit NTPN..." value="${esc(it.ntpn || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'ntpn', this.value)" class="excel-cell-input font-mono font-extrabold text-emerald-950 uppercase"></td>
                    <td class="p-0 bg-sky-50/60"><input type="text" maxlength="20" placeholder="Kode Billing (15 digit)..." value="${esc(it.kodeBilling || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'kodeBilling', this.value)" class="excel-cell-input font-mono font-semibold text-sky-950"></td>
                    <td class="p-0"><input type="text" placeholder="Ket..." value="${esc(it.keterangan || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'keterangan', this.value)" class="excel-cell-input text-slate-700"></td>
                    <td class="py-1 px-1 text-center">
                        <button type="button" onclick="deletePajakRow('${esc(it.id)}')" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus baris"><i class="fa-solid fa-trash-can text-[11px]"></i></button>
                    </td>
                </tr>`;
            }).join('');
        }
    }
    updatePajakHeaderSummary();
    renderRekapPajakPreviewOnly();
    if (typeof renderRealisasiBosView === 'function') renderRealisasiBosView();
}
