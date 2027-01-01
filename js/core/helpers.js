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
function getMeetingMonthKey(m) { return m?.bulanKey || getMonthKeyFromIso(m?.tanggalLunas || m?.tanggal); }
function getHonorPeriodMonthKey(p) { return p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas); }
function getTransporMonthKey(tr) { return tr?.bulanKey || getMonthKeyFromIso(tr?.tanggal); }

// ==================== HELPER UMUM ====================
function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function toast(msg, type = 'info', opts = null) {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const cfg = type === 'success'
        ? { cls: 'bg-slate-900/95 border-emerald-500/40 text-white', icon: 'fa-circle-check text-emerald-400' }
        : (type === 'error'
            ? { cls: 'bg-rose-950/95 border-rose-400/40 text-white', icon: 'fa-circle-exclamation text-rose-400' }
            : { cls: 'bg-slate-900/95 border-sky-400/35 text-white', icon: 'fa-circle-info text-sky-400' });
    const el = document.createElement('div');
    el.className = `spj-toast-item pointer-events-auto px-3.5 py-2.5 rounded-2xl border backdrop-blur-md text-xs font-semibold shadow-xl flex flex-wrap items-center gap-2.5 max-w-[460px] ${cfg.cls}`;
    el.innerHTML = `<i class="fa-solid ${cfg.icon} text-sm shrink-0"></i><span class="leading-snug flex-1 min-w-[160px]">${esc(msg)}</span>`;
    let removed = false;
    const dismiss = () => {
        if (removed) return;
        removed = true;
        el.style.opacity = '0';
        el.style.transform = 'translateX(12px)';
        el.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        setTimeout(() => el.remove(), 220);
    };
    if (opts && opts.actionLabel && typeof opts.onAction === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-extrabold cursor-pointer transition shrink-0';
        btn.textContent = String(opts.actionLabel);
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            try { opts.onAction(); } finally { dismiss(); }
        });
        el.appendChild(btn);
    }
    c.appendChild(el);
    const delayMs = (opts && Number(opts.durationMs) > 0)
        ? Number(opts.durationMs)
        : (opts && opts.actionLabel ? 6800 : 3400);
    setTimeout(dismiss, delayMs);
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
const KONSUMSI_TAMU_REKENING_CODES = ['5.1.02.01.01.0052', '5.1.02.01.01.0053'];

function detectKonsumsiSubtypeFromText(text = '') {
    const raw = String(text || '').trim();
    if (!raw) return 'other';
    // Lepas nomor urut RKAS (mis. "002. ") dan awalan nama rekening ARKAS agar kata "Makanan" pada "Beban Makanan dan Minuman ..." tidak menipu deteksi Snack
    const stripped = raw
        .replace(/^\s*\d{1,3}(?:\.\.\d{1,3})?\.\s*/, '')
        .replace(/(?:beban|belanja)?\s*makanan\s+dan\s+minuman\s+(?:rapat|jamuan\s+tamu|aktivitas\s+lapangan|kegiatan|pada\s+fasilitas[^-:]*)?\s*[-–—:]?\s*/gi, ' ')
        .trim();
    const hasSnack = /\b(snack|snak|snek|kudapan|kudap|kue|jajanan|jajan|roti|cemilan|camilan|penganan|ringan|coffee\s*break|teh|kopi|air\s*mineral|minuman\s*ringan)\b|snack\s*box|snackbox/i.test(raw);
    const hasExplicitMakan = /\b(makan|makanan|nasi|prasmanan|lauk|bento|santap)\b|makan\s*box|makanbox|nasi\s*box|nasibox|nasi\s*kotak/i.test(stripped);
    if (hasSnack && hasExplicitMakan) return 'makan';
    if (hasSnack) return 'snack';
    if (hasExplicitMakan) return 'makan';
    return 'other';
}

function reconcileKonsumsiPairAndResumeFlags(meetingsList) {
    if (!Array.isArray(meetingsList) || meetingsList.length === 0) return meetingsList;
    const byBnu = new Map();
    meetingsList.forEach((m, idx) => {
        if (!m || typeof m !== 'object') return;
        const mk = m.bulanKey || getMonthKeyFromIso(m.tanggalLunas || m.tanggal);
        const bnu = String(m.nomorBnu || '').replace(/\s+/g, '').trim().toUpperCase();
        const gKey = (bnu && bnu !== '-') ? `${mk}||${bnu}` : (m.pairGroupId ? `pg||${m.pairGroupId}` : `solo||${m.id || idx}`);
        if (!byBnu.has(gKey)) byBnu.set(gKey, []);
        byBnu.get(gKey).push(m);
    });

    byBnu.forEach((grp, gKey) => {
        if (grp.length === 1) {
            const m = grp[0];
            const txtType = detectKonsumsiSubtypeFromText(m.agenda);
            const sub = (txtType !== 'other') ? txtType : (m.konsumsiSubtype === 'snack' ? 'snack' : 'makan');
            m.konsumsiSubtype = sub;
            if (sub === 'snack') {
                m.cetakResume = false;
                m.cetakDaftarHadir = false;
            } else {
                if (typeof m.cetakDaftarHadir !== 'boolean') m.cetakDaftarHadir = true;
                if (typeof m.cetakResume !== 'boolean') m.cetakResume = true;
            }
            return;
        }

        const classified = grp.map(m => ({
            m,
            txtType: detectKonsumsiSubtypeFromText(m.agenda),
            nom: Math.max(0, Math.round(Number(m.nominal) || 0))
        }));

        // Penalaran sekolah lain: jika 1 BNU memiliki 2 baris tanpa label "snack" eksplisit (keduanya "other" atau "makan")
        // dengan rasio nominal wajar (mis. 300rb vs 150rb, 330rb vs 220rb, 100rb vs 40rb), nominal lebih tinggi = Makan, lebih rendah = Snack!
        if (classified.length === 2) {
            const [a, b] = classified;
            const bothNonSnack = a.txtType !== 'snack' && b.txtType !== 'snack';
            const bothSnack = a.txtType === 'snack' && b.txtType === 'snack';
            if (bothNonSnack && a.nom > 0 && b.nom > 0 && a.nom !== b.nom) {
                const hi = a.nom > b.nom ? a : b;
                const lo = a.nom > b.nom ? b : a;
                const ratio = hi.nom / lo.nom;
                if (ratio >= 1.15 && ratio <= 4.0) {
                    hi.txtType = 'makan';
                    lo.txtType = 'snack';
                }
            } else if (bothNonSnack && a.nom === b.nom) {
                // Jika nominal sama & tidak ada label snack, hanya baris pertama yang cetak resume agar tidak ganda
                a.txtType = 'makan';
            } else if (bothSnack && a.nom > 0 && b.nom > 0 && a.nom !== b.nom) {
                // Tetap snack keduanya
            }
            const makanRow = classified.find(x => x.txtType === 'makan') || (bothSnack ? null : classified[0]);
            const snackRow = classified.find(x => x !== makanRow && x.txtType === 'snack') || null;
            if (makanRow && snackRow) {
                const sharedPg = makanRow.m.pairGroupId || snackRow.m.pairGroupId || `pair-${gKey.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                makanRow.m.pairGroupId = sharedPg;
                snackRow.m.pairGroupId = sharedPg;
                makanRow.m.konsumsiSubtype = 'makan';
                snackRow.m.konsumsiSubtype = 'snack';
                makanRow.m.cetakDaftarHadir = true;
                if (typeof makanRow.m.cetakResume !== 'boolean') makanRow.m.cetakResume = true;
                snackRow.m.cetakDaftarHadir = false;
                snackRow.m.cetakResume = false;
                return;
            }
        }

        // Untuk BNU dengan >2 baris: pasangkan Makan <-> Snack & pastikan setiap Snack tidak pernah mencentang Resume
        const makanList = classified.filter(x => x.txtType === 'makan' || x.txtType === 'other');
        const snackList = classified.filter(x => x.txtType === 'snack');
        if (makanList.length >= 2 && snackList.length === 0) {
            // Cek apakah setengah baris bernominal lebih kecil merupakan Snack berlabel generik
            const sortedByNom = [...makanList].sort((x, y) => y.nom - x.nom);
            if (sortedByNom.length % 2 === 0 && sortedByNom[0].nom > 0 && sortedByNom[sortedByNom.length - 1].nom > 0) {
                const half = sortedByNom.length / 2;
                const hiMin = sortedByNom[half - 1].nom;
                const loMax = sortedByNom[half].nom;
                if (hiMin > loMax && (hiMin / loMax) >= 1.15 && (hiMin / loMax) <= 4.0) {
                    sortedByNom.slice(0, half).forEach(x => { x.txtType = 'makan'; });
                    sortedByNom.slice(half).forEach(x => { x.txtType = 'snack'; });
                }
            }
        }
        const finalMakan = classified.filter(x => x.txtType !== 'snack');
        const finalSnack = classified.filter(x => x.txtType === 'snack');
        const usedSnack = new Set();
        finalMakan.forEach((mkItem, mIdx) => {
            mkItem.m.konsumsiSubtype = 'makan';
            mkItem.m.cetakDaftarHadir = true;
            if (typeof mkItem.m.cetakResume !== 'boolean') mkItem.m.cetakResume = true;
            const snMatch = finalSnack.find(sn => !usedSnack.has(sn) && (
                (mkItem.m.pairGroupId && sn.m.pairGroupId === mkItem.m.pairGroupId) ||
                true
            ));
            if (snMatch) {
                usedSnack.add(snMatch);
                const sharedPg = mkItem.m.pairGroupId || snMatch.m.pairGroupId || `pair-${gKey.replace(/[^a-zA-Z0-9_-]/g, '-')}-${mIdx + 1}`;
                mkItem.m.pairGroupId = sharedPg;
                snMatch.m.pairGroupId = sharedPg;
            }
        });
        finalSnack.forEach(snItem => {
            snItem.m.konsumsiSubtype = 'snack';
            snItem.m.cetakDaftarHadir = false;
            snItem.m.cetakResume = false;
        });
    });

    return meetingsList;
}

function isKonsumsiTamuEntry(rekening = '', agenda = '') {
    const cleanRek = String(rekening || '').replace(/\s+/g, '').trim();
    const u = String(agenda || '').toLowerCase();
    if (/^5\.1\.02\.01\.01\.005[23]$/.test(cleanRek)) return true;
    if (/\b(jamuan\s+tamu|konsumsi\s+tamu|makan(an)?\s+dan\s+minuman\s+rapat\s*-\s*jamuan|jamuan\s+(makan|snack)\s+box)\b/i.test(u)) return true;
    return false;
}

function getContextualGuestRole(agenda, program = '', rekening = '') {
    const u = String(agenda || '').toLowerCase();
    const p = String(program || '').trim();
    const cleanRek = String(rekening || '').replace(/\s+/g, '').trim();
    if (isKonsumsiTamuEntry(cleanRek, agenda)) {
        if (p.startsWith('08.04') || /\b(tka|anbk|ujian|asesmen|monitoring)\b/i.test(u)) {
            return { jabatan: 'Pengawas / Tim Monitoring TKA', keterangan: 'Tamu Dinas / Monitoring', mode: 'tamu_only', isKonsumsiTamu: true };
        }
        if (p.startsWith('04.06') || /\b(kombel|komunitas|kompetensi|kurikulum|literasi|numerasi|supervisi|pembina)\b/i.test(u)) {
            return { jabatan: 'Pengawas Pembina / Narasumber', keterangan: 'Tamu Narasumber / Pembina', mode: 'tamu_only', isKonsumsiTamu: true };
        }
        if (p.startsWith('03.01') || /\b(mpls|spmb|ppdb)\b/i.test(u)) {
            return { jabatan: 'Komite Sekolah / Tamu Undangan', keterangan: 'Tamu Undangan MPLS/SPMB', mode: 'tamu_only', isKonsumsiTamu: true };
        }
        if (p.startsWith('03.03') || /\b(pramuka|phbn|phbi|lomba|ekskul)\b/i.test(u)) {
            return { jabatan: 'Tamu Undangan / Pembina Tamu', keterangan: 'Tamu Undangan Kegiatan', mode: 'tamu_only', isKonsumsiTamu: true };
        }
        if (cleanRek === '5.1.02.01.01.0052' || /makan(an)?\s+dan\s+minuman\s+rapat\s*-\s*jamuan/i.test(u)) {
            return { jabatan: 'Tamu Rapat / Undangan Dinas', keterangan: 'Konsumsi Tamu Rapat (0052)', mode: 'tamu_only', isKonsumsiTamu: true };
        }
        return { jabatan: 'Tamu Dinas / Tamu Undangan', keterangan: 'Konsumsi Jamuan Tamu (0053)', mode: 'tamu_only', isKonsumsiTamu: true };
    }
    if (u.includes('pemeliharaan') || u.includes('tukang') || p.startsWith('05.08')) {
        return { jabatan: 'Pekerja / Tukang Pemeliharaan', keterangan: 'Tim Pemeliharaan Sarpras', mode: 'tukang', isKonsumsiTamu: false };
    }
    if (u.includes('pramuka') || u.includes('perkemahan')) {
        return { jabatan: 'Pembina Pendamping / Tamu Kwarran', keterangan: 'Tamu (Pembina / Pendamping)', mode: 'guru_plus_tamu', isKonsumsiTamu: false };
    }
    if (u.includes('mpls') || u.includes('orientasi')) {
        return { jabatan: 'Komite Sekolah / Narasumber MPLS', keterangan: 'Tamu (Komite / Narasumber)', mode: 'guru_plus_tamu', isKonsumsiTamu: false };
    }
    if (u.includes('phbn') || u.includes('hari besar')) {
        return { jabatan: 'Komite Sekolah / Tamu Undangan', keterangan: 'Tamu (Unsur Komite / Tokoh)', mode: 'guru_plus_tamu', isKonsumsiTamu: false };
    }
    if (u.includes('tka') || p.startsWith('08.04')) {
        return { jabatan: 'Pengawas Ruang / Tim Monitoring', keterangan: 'Tamu (Pengawas / Pemantau)', mode: 'guru_plus_tamu', isKonsumsiTamu: false };
    }
    if (u.includes('komunitas belajar') || u.includes('kombel') || p.startsWith('04.06') || u.includes('kompetensi') || u.includes('kurikulum') || u.includes('literasi') || u.includes('numerasi') || u.includes('refleksi') || u.includes('perundungan')) {
        return { jabatan: 'Narasumber / Pengawas Pembina', keterangan: 'Tamu (Narasumber / Pengawas)', mode: 'guru_plus_tamu', isKonsumsiTamu: false };
    }
    return { jabatan: 'Narasumber / Komite Sekolah', keterangan: 'Tamu Undangan / Narasumber', mode: 'guru_plus_tamu', isKonsumsiTamu: false };
}

function getKonsumsiSshCeiling(isKonsumsiTamu, isSnack, yrNum = 2026) {
    if (isKonsumsiTamu) {
        if (isSnack) return yrNum >= 2027 ? 21000 : 20000;
        return 50000;
    }
    return isSnack ? 20000 : 30000;
}

function getKonsumsiTarifConfigSafe(overrideCfg = null) {
    const src = (overrideCfg && typeof overrideCfg === 'object')
        ? overrideCfg
        : ((typeof appState === 'object' && appState?.konsumsiTarifConfig && typeof appState.konsumsiTarifConfig === 'object')
            ? appState.konsumsiTarifConfig
            : {});
    const toPosInt = (v, fb) => {
        const n = Math.round(Number(v) || 0);
        return n > 0 ? n : fb;
    };
    return {
        biasaMakan: toPosInt(src.biasaMakan, 30000),
        biasaSnack: toPosInt(src.biasaSnack, 20000),
        tamuMakan: Math.max(0, Math.round(Number(src.tamuMakan) || 0)),
        tamuSnack: Math.max(0, Math.round(Number(src.tamuSnack) || 0))
    };
}

function findRkasKonsumsiUnitPrice(rekening = '', agenda = '', program = '', nominal = 0, rkasItemsOverride = null, forceSubtype = '') {
    const items = Array.isArray(rkasItemsOverride)
        ? rkasItemsOverride
        : (typeof appState === 'object' && Array.isArray(appState?.rkasRincian?.items) ? appState.rkasRincian.items : []);
    if (!items.length) return null;

    const cleanRek = String(rekening || '').replace(/\s+/g, '').replace(/\.$/, '').trim();
    const normProg = typeof normRkasProgCode === 'function' ? normRkasProgCode(program) : String(program || '').trim();
    const isSnackTarget = forceSubtype ? (forceSubtype === 'snack') : (detectKonsumsiSubtypeFromText(agenda) === 'snack');
    const targetKey = typeof normRkasItemMatchKey === 'function'
        ? normRkasItemMatchKey(agenda)
        : String(agenda || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const nom = Math.max(0, Math.round(Number(nominal) || 0));

    const candidates = [];
    items.forEach(it => {
        const hs = Math.round(Number(it?.hargaSatuan) || 0);
        if (hs <= 0) return;
        const itRek = String(it?.rekening || '').replace(/\s+/g, '').replace(/\.$/, '').trim();
        if (cleanRek && itRek && itRek !== cleanRek) return;
        const itUraian = String(it?.uraian || '');
        const itIsSnack = detectKonsumsiSubtypeFromText(itUraian) === 'snack';
        if (itIsSnack !== isSnackTarget) return;

        const itProg = typeof normRkasProgCode === 'function' ? normRkasProgCode(it?.program) : String(it?.program || '').trim();
        const itKey = typeof normRkasItemMatchKey === 'function'
            ? normRkasItemMatchKey(itUraian)
            : itUraian.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const sim = typeof _calcTokenSimilarity === 'function' ? _calcTokenSimilarity(targetKey, itKey) : (targetKey === itKey ? 1 : 0);
        const sameProg = Boolean(normProg && itProg && normProg === itProg);
        const exactDiv = nom > 0 && hs <= nom && (nom % hs === 0);
        const score = (sameProg ? 2.0 : 0) + sim + (exactDiv ? 0.6 : 0);
        candidates.push({
            hargaSatuan: hs,
            volumeRkas: Math.round(Number(it?.volume) || 0),
            satuan: String(it?.satuan || '').trim(),
            matchedUraian: itUraian,
            sameProg,
            exactDiv,
            sim,
            score
        });
    });

    if (!candidates.length) return null;
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];
    if (nom > 0 && !best.exactDiv) {
        const exactAlt = candidates.find(c => c.exactDiv && (c.sameProg || c.sim >= 0.25));
        if (exactAlt) return { ...exactAlt, source: 'rkas' };
    }
    return { ...best, source: 'rkas' };
}

function solvePairedKonsumsiTariff(makanNominal, snackNominal, isKonsumsiTamu = true, yrNum = 2026, empCount = 10) {
    const mNom = Math.max(0, Math.round(Number(makanNominal) || 0));
    const sNom = Math.max(0, Math.round(Number(snackNominal) || 0));
    if (mNom <= 0 || sNom <= 0) return null;

    const maxMakan = isKonsumsiTamu ? 50000 : 40000;
    const maxSnack = isKonsumsiTamu ? 21000 : 25000;
    let best = null;
    let bestScore = -1;

    for (let n = 1; n <= 240; n++) {
        if (mNom % n !== 0 || sNom % n !== 0) continue;
        const hM = Math.round(mNom / n);
        const hS = Math.round(sNom / n);
        if (hM < 15000 || hM > maxMakan || hM % 500 !== 0) continue;
        if (hS < 5000 || hS > maxSnack || hS % 500 !== 0) continue;
        if (hM <= hS) continue;

        let score = 0;
        if (hM % 5000 === 0) score += 25;
        else if (hM % 1000 === 0) score += 12;

        if (hS % 5000 === 0) score += 25;
        else if (hS === 21000 && yrNum >= 2027) score += 28;
        else if (hS === 21000) score += 18;
        else if (hS % 1000 === 0) score += 12;

        if (hM >= 30000 && hM <= 50000) score += 30;
        else if (hM >= 25000) score += 15;

        if (hS >= 15000 && hS <= maxSnack) score += 25;
        else if (hS >= 10000) score += 10;

        if (isKonsumsiTamu) {
            const commonTamuPair = (hM === 50000 && (hS === 20000 || hS === 21000))
                || (hM === 30000 && (hS === 15000 || hS === 20000))
                || (hM === 40000 && (hS === 15000 || hS === 20000))
                || (hM === 35000 && (hS === 15000 || hS === 20000))
                || (hM === 25000 && hS === 15000);
            if (commonTamuPair) score += 18;
        } else {
            if (hM === 30000 && hS === 20000) score += 35;
            if (empCount > 0 && (n === empCount || n === empCount + 1 || n % empCount === 0 || n % (empCount + 1) === 0)) {
                score += 15;
            }
        }

        if (score > bestScore) {
            bestScore = score;
            best = { porsi: n, hargaMakan: hM, hargaSnack: hS, score };
        }
    }
    return best;
}

function inferSmartKonsumsiFromNominal(nominal, agenda = '', kodeRekening = '', empCount = 10, program = '', tahunRef = '', opts = null) {
    const nom = Math.max(0, Math.round(Number(nominal) || 0));
    const u = String(agenda || '').toLowerCase();
    const rek = String(kodeRekening || '').replace(/\s+/g, '').trim();
    const optObj = (opts && typeof opts === 'object') ? opts : {};
    const forcedSub = optObj.forceSubtype === 'snack' || optObj.forceSubtype === 'makan' ? optObj.forceSubtype : '';
    const isSnack = forcedSub ? (forcedSub === 'snack') : (detectKonsumsiSubtypeFromText(agenda) === 'snack');
    const isKonsumsiTamu = isKonsumsiTamuEntry(rek, agenda);
    const roleInfo = getContextualGuestRole(agenda, program, rek);
    const gCount = Math.max(1, Number(empCount) || 10);

    let safeYear = String(tahunRef || '').trim();
    if (!safeYear) {
        try {
            if (typeof appState !== 'undefined' && appState?.school?.tahun) safeYear = String(appState.school.tahun);
        } catch (e) {}
    }
    const yrNum = parseInt(safeYear || '2026', 10) || 2026;
    const sshCeiling = getKonsumsiSshCeiling(isKonsumsiTamu, isSnack, yrNum);
    const tarifCfg = getKonsumsiTarifConfigSafe(optObj.tarifConfig);
    const manualHarga = Math.max(0, Math.round(Number(optObj.manualHarga) || 0));
    const pairedNominal = Math.max(0, Math.round(Number(optObj.pairedNominal) || 0));

    let hargaSatuan = 0;
    let hargaSource = 'estimasi';
    let isAmbiguousEstimate = false;
    let rkasMatchedUraian = '';

    // 1. Prioritas 1: Harga dikunci manual oleh bendahara pada baris rapat
    if (manualHarga > 0) {
        hargaSatuan = manualHarga;
        hargaSource = 'manual';
    }

    // 2. Prioritas 2: Harga Satuan langsung dari file RKAS Pertahun yang diimpor sekolah
    if (!hargaSatuan) {
        const rkasHit = findRkasKonsumsiUnitPrice(rek, agenda, program, nom, optObj.rkasItems, forcedSub);
        if (rkasHit && rkasHit.hargaSatuan > 0) {
            hargaSatuan = rkasHit.hargaSatuan;
            hargaSource = 'rkas';
            rkasMatchedUraian = rkasHit.matchedUraian || '';
        }
    }

    // 3. Prioritas 3: Pengaturan Standar Tarif Konsumsi Sekolah
    if (!hargaSatuan) {
        const cfgTarif = isKonsumsiTamu
            ? (isSnack ? tarifCfg.tamuSnack : tarifCfg.tamuMakan)
            : (isSnack ? tarifCfg.biasaSnack : tarifCfg.biasaMakan);
        if (isKonsumsiTamu && cfgTarif > 0) {
            hargaSatuan = cfgTarif;
            hargaSource = 'tarif_sekolah';
        } else if (!isKonsumsiTamu && cfgTarif > 0 && (nom === 0 || nom % cfgTarif === 0)) {
            hargaSatuan = cfgTarif;
            hargaSource = (cfgTarif !== (isSnack ? 20000 : 30000)) ? 'tarif_sekolah' : 'tarif_sekolah';
        }
    }

    // 4. Prioritas 4: Analisis Pasangan Makan + Snack Se-BNU (mencegah salah baca 300rb+150rb jadi 6 org x 50rb)
    if (!hargaSatuan && nom > 0 && pairedNominal > 0) {
        const makanNom = isSnack ? pairedNominal : nom;
        const snackNom = isSnack ? nom : pairedNominal;
        const pairSolved = solvePairedKonsumsiTariff(makanNom, snackNom, isKonsumsiTamu, yrNum, gCount);
        if (pairSolved) {
            hargaSatuan = isSnack ? pairSolved.hargaSnack : pairSolved.hargaMakan;
            hargaSource = 'pair_bku';
        }
    }

    // 5. Prioritas 5: Estimasi Fallback (Plafon SSH hanya acuan batas atas, ditandai bila ambigu)
    if (!hargaSatuan) {
        if (isKonsumsiTamu) {
            if (isSnack) {
                const snackOrder = yrNum >= 2027
                    ? [21000, 20000, 15000, 10000]
                    : [20000, 15000, 21000, 10000];
                const matching = nom > 0 ? snackOrder.filter(c => nom % c === 0) : [];
                hargaSatuan = matching.length > 0 ? matching[0] : snackOrder[0];
                isAmbiguousEstimate = matching.length >= 2 && nom >= 60000;
            } else {
                const makanOrder = [50000, 45000, 40000, 35000, 30000, 25000];
                const matching = nom > 0 ? makanOrder.filter(c => nom % c === 0) : [];
                hargaSatuan = matching.length > 0 ? matching[0] : 50000;
                isAmbiguousEstimate = matching.length >= 2 && nom >= 150000;
            }
        } else {
            const defTarif = isSnack ? tarifCfg.biasaSnack : tarifCfg.biasaMakan;
            hargaSatuan = defTarif;
            if (nom > 0 && (nom % hargaSatuan !== 0)) {
                const candidates = isSnack ? [20000, 15000, 21000, 25000, 10000] : [30000, 35000, 25000, 40000, 50000];
                const found = candidates.find(c => nom % c === 0);
                if (found) hargaSatuan = found;
            }
        }
        hargaSource = 'estimasi';
    }

    const totalPorsi = nom > 0 ? Math.max(1, Math.round(nom / hargaSatuan)) : (roleInfo.mode === 'tamu_only' ? 2 : gCount);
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
        isKonsumsiTamu,
        jenisLabel: isSnack ? 'Snack' : 'Makan',
        hargaSatuan,
        hargaSource,
        sshCeiling,
        isOverSsh: hargaSatuan > sshCeiling,
        isAmbiguousEstimate,
        rkasMatchedUraian,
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
function detectSchoolJenjang(schoolNameOverride = '', ignoreManual = false) {
    const cfg = (typeof appState === 'object' && appState?.pajakConfig) ? appState.pajakConfig : {};
    const manual = ignoreManual ? '' : String(cfg.jenjang || '').trim();
    if (manual && manual.toUpperCase() !== 'AUTO') return manual;
    const nm = String(schoolNameOverride || appState?.school?.sekolah || '').toUpperCase().trim();
    if (/\b(SMK|SMKN|SMKS)\b/.test(nm)) return 'SMK';
    if (/\b(SMA|SMAN|SMAS|MA|MAN)\b/.test(nm)) return 'SMA';
    if (/\b(SMP|SMPN|SMPS)\b/.test(nm)) return 'SMP';
    if (/\b(MTS|MTSN)\b/.test(nm)) return 'MTs';
    if (/\b(MI|MIN|MIS)\b/.test(nm)) return 'MI';
    if (/\b(TK|TKN|TKS|RA|PAUD|KB|SPS|TPA)\b/.test(nm)) return 'PAUD/TK';
    if (/\b(SLB|SDLB|SMPLB|SMALB)\b/.test(nm)) return 'SLB';
    if (/\b(SD|SDN|SDS|SDI|SDIT)\b/.test(nm)) return 'SD';
    return 'SD';
}

function ensurePajakState() {
    if (!Array.isArray(appState.pajakItems)) appState.pajakItems = [];
    if (!appState.pajakConfig || typeof appState.pajakConfig !== 'object') {
        appState.pajakConfig = {
            periodeFilter: 'all',
            modeRincian: 'per_bnu',
            tampilBulanKosong: false,
            _emptyDefaultV2: true,
            jenjang: '',
            kotaTtd: 'BANDUNG BARAT',
            tanggalTtd: ''
        };
    }
    if (!appState.pajakConfig.modeRincian) appState.pajakConfig.modeRincian = 'per_bnu';
    if (typeof appState.pajakConfig.jenjang !== 'string') appState.pajakConfig.jenjang = '';
    if (!appState.pajakConfig._emptyDefaultV2) {
        appState.pajakConfig.tampilBulanKosong = false;
        appState.pajakConfig._emptyDefaultV2 = true;
    }
    if (typeof appState.pajakConfig.tampilBulanKosong !== 'boolean') appState.pajakConfig.tampilBulanKosong = false;
    if (!appState.pajakConfig.kotaTtd) appState.pajakConfig.kotaTtd = (appState.school?.kota || 'BANDUNG BARAT').toUpperCase();
    return appState.pajakConfig;
}

function detectDefaultBosSumberPajak(rawText = '') {
    const combined = `${rawText || ''} ${appState.school?.sumberDana || ''}`;
    if (/\bbos[p]?\s*kinerja\b|\bkinerja\b/i.test(String(rawText || ''))) return 'BOS Kinerja';
    if (/\bbos[p]?\s*kinerja\b/i.test(combined)) return 'BOS Kinerja';
    return 'BOS Reguler';
}

function extractTaxIdentifiersFromText(rawText, rawNoBukti = '') {
    const txt = String(rawText || '');
    const buktiClean = String(rawNoBukti || '').replace(/[\s-]+/g, '').toUpperCase();
    let ntpn = '';
    let kodeBilling = '';

    // 1. Cek pola berlabel eksplisit NTPN (16 karakter alfanumerik)
    const labeledNtpn = txt.match(/(?:NO\.?\s*NTPN|KODE\s*NTPN|NOMOR\s*NTPN|NTPN)\s*[:=\-#]?\s*([A-Z0-9]{16})\b/i);
    if (labeledNtpn && /\d/.test(labeledNtpn[1])) {
        ntpn = labeledNtpn[1].toUpperCase();
    }
    // 2. Cek kolom No. Bukti jika berisi 16 karakter NTPN (bukan BNU/BPU/BBU/KKP/STS)
    if (!ntpn && /^[A-Z0-9]{16}$/.test(buktiClean) && /\d/.test(buktiClean) && !/^(BNU|BPU|BBU|KKP|STS)/.test(buktiClean)) {
        ntpn = buktiClean;
    }
    // 3. Cek token terpisah 16 karakter alfanumerik (mengandung huruf & angka, pola standar MPN-G2/G3)
    if (!ntpn) {
        const tokens = txt.toUpperCase().match(/(?:^|[\s(,;:/-])([A-Z0-9]{16})(?=$|[\s),;:/.-])/g) || [];
        for (const rawTok of tokens) {
            const tok = rawTok.replace(/[^A-Z0-9]/g, '');
            if (tok.length === 16 && /[A-Z]/.test(tok) && /\d/.test(tok) && !/^(BNU|BPU|BBU|KKP|STS)/.test(tok)) {
                ntpn = tok;
                break;
            }
        }
    }

    // 4. Cek Kode Billing / ID Billing (15 digit angka)
    const labeledBill = txt.match(/(?:KODE\s*BILLING|ID\s*BILLING|NO\.?\s*BILLING|BILLING)\s*[:=\-#]?\s*(\d{15})\b/i);
    if (labeledBill) {
        kodeBilling = labeledBill[1];
    } else {
        const billMatch = txt.match(/(?:^|[^\d])(\d{15})(?=[^\d]|$)/);
        if (billMatch) kodeBilling = billMatch[1];
    }

    return { ntpn, kodeBilling };
}

function detectTaxTypeFromUraian(uraian) {
    const u = String(uraian || '').toLowerCase();
    if (/411121\b|pph\s*(pasal\s*)?21\b/.test(u)) return 'pph21';
    if (/411122\b|pph\s*(pasal\s*)?22\b/.test(u)) return 'pph22';
    if (/41121[12]\b|\bppn\b/.test(u)) return 'ppn';
    if (/411124\b|pph\s*(pasal\s*)?23\b/.test(u)) return 'pph23';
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

function _buildPajakNormKeys(bulanKey, noBukti, jenisPajak = '') {
    const mk = String(bulanKey || '').trim();
    const bnu = String(noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
    const jp = String(jenisPajak || '').trim().toLowerCase();
    const keys = [];
    if (mk && bnu && bnu !== '-') {
        if (jp) keys.push(`norm::${mk}::${bnu}::${jp}`);
        keys.push(`norm::${mk}::${bnu}`);
    }
    return keys;
}

function autoSyncPajakFromBku(silent = true, forceRebuild = false) {
    ensurePajakState();
    const modeRincian = appState.pajakConfig.modeRincian || 'per_bnu';
    const taxRows = extractBkuTaxSourceRows();
    const drafts = Array.isArray(appState.drafts) ? appState.drafts : [];

    const prevByKey = new Map();
    const mergeMeta = (existing, incoming) => {
        if (!existing) return { ...incoming };
        return {
            tanggalBayar: existing.tanggalBayar || incoming.tanggalBayar || '',
            tanggalNtpn: existing.tanggalNtpn || incoming.tanggalNtpn || '',
            ntpn: existing.ntpn || incoming.ntpn || '',
            kodeBilling: existing.kodeBilling || incoming.kodeBilling || '',
            keterangan: existing.keterangan || incoming.keterangan || ''
        };
    };
    const savePrevMeta = (k, meta) => {
        if (!k) return;
        prevByKey.set(k, mergeMeta(prevByKey.get(k), meta));
    };
    (appState.pajakItems || []).forEach(it => {
        if (it.isManual && !forceRebuild) return;
        const userMeta = {
            tanggalBayar: it.tanggalBayar || '',
            tanggalNtpn: it.tanggalNtpn || '',
            ntpn: it.ntpn || '',
            kodeBilling: it.kodeBilling || '',
            keterangan: it.keterangan || ''
        };
        if (it.syncKey) savePrevMeta(it.syncKey, userMeta);
        if (it.bnuKey) savePrevMeta(it.bnuKey, userMeta);
        _buildPajakNormKeys(it.bulanKey, it.noBukti, it.jenisPajak).forEach(nk => savePrevMeta(nk, userMeta));
    });
    const manualItems = forceRebuild ? [] : (appState.pajakItems || []).filter(it => it.isManual);

    const lookupPrevMeta = (syncKey, bnuKey, mk, noBukti, jenisPajak) => {
        const candidates = [syncKey, bnuKey, ..._buildPajakNormKeys(mk, noBukti, jenisPajak)];
        let merged = null;
        candidates.forEach(k => {
            if (k && prevByKey.has(k)) merged = mergeMeta(merged, prevByKey.get(k));
        });
        return merged || {};
    };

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

        const extractedCodes = extractTaxIdentifiersFromText(tr.uraian, tr.noBukti);
        const autoNtpn = String(tr.ntpn || extractedCodes.ntpn || '').trim().toUpperCase();
        const autoBilling = String(tr.kodeBilling || extractedCodes.kodeBilling || '').trim();
        const autoTanggalBayar = /^\d{4}-\d{2}-\d{2}$/.test(String(tr.tanggal || '').trim()) ? String(tr.tanggal).trim() : '';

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
                const bnuClean = String(d.noBukti || tr.noBukti || tIdx).replace(/\s+/g, '').trim().toUpperCase();
                const syncKey = `item-${mk}-${bnuClean}-${dIdx}-${d.uraian}`;
                const bnuKey = `bnu-${mk}-${bnuClean}`;
                const prev = lookupPrevMeta(syncKey, bnuKey, mk, d.noBukti || tr.noBukti, jenisPajak);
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
                    tanggalBayar: prev.tanggalBayar || autoTanggalBayar || '',
                    tanggalNtpn: prev.tanggalNtpn || prev.tanggalBayar || autoTanggalBayar || '',
                    ntpn: prev.ntpn || autoNtpn || '',
                    kodeBilling: prev.kodeBilling || autoBilling || '',
                    keterangan: prev.keterangan || detectDefaultBosSumberPajak(`${d.uraian || ''} ${tr.uraian || ''}`),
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
            const bnuClean = String(bnu || tIdx).replace(/\s+/g, '').trim().toUpperCase();
            const bnuKey = `bnu-${mk}-${bnuClean}`;
            const syncKey = `bnu-${mk}-${bnuClean}-${jenisPajak}`;
            const prev = lookupPrevMeta(syncKey, bnuKey, mk, bnu, jenisPajak);
            built.push({
                id: `pjk-${mk}-${tIdx}`,
                syncKey,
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
                tanggalBayar: prev.tanggalBayar || autoTanggalBayar || '',
                tanggalNtpn: prev.tanggalNtpn || prev.tanggalBayar || autoTanggalBayar || '',
                ntpn: prev.ntpn || autoNtpn || '',
                kodeBilling: prev.kodeBilling || autoBilling || '',
                keterangan: prev.keterangan || detectDefaultBosSumberPajak(`${combinedUraian} ${tr.uraian || ''}`),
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
        const prevBayar = field === 'tanggalBayar' ? (item.tanggalBayar || '') : '';
        item[field] = val;
        if (field === 'tanggalBayar') {
            if (!item.tanggalNtpn || item.tanggalNtpn === prevBayar) {
                item.tanggalNtpn = val;
                const ntpnDateInp = document.getElementById(`pajak-tgl-ntpn-${item.id}`);
                if (ntpnDateInp) ntpnDateInp.value = val || '';
            }
            if (item.noBukti && item.noBukti !== '-' && val) {
                (appState.pajakItems || []).forEach(sib => {
                    if (sib.id !== item.id && sib.bulanKey === item.bulanKey && sib.noBukti === item.noBukti && sib.jenisPajak === item.jenisPajak) {
                        if (!sib.tanggalBayar) sib.tanggalBayar = val;
                        if (!sib.tanggalNtpn) {
                            sib.tanggalNtpn = val;
                            const sibInp = document.getElementById(`pajak-tgl-ntpn-${sib.id}`);
                            if (sibInp) sibInp.value = val || '';
                        }
                    }
                });
            }
        } else if (field === 'tanggalNtpn' && item.noBukti && item.noBukti !== '-' && val) {
            (appState.pajakItems || []).forEach(sib => {
                if (sib.id !== item.id && sib.bulanKey === item.bulanKey && sib.noBukti === item.noBukti && sib.jenisPajak === item.jenisPajak && !sib.tanggalNtpn) {
                    sib.tanggalNtpn = val;
                    const sibInp = document.getElementById(`pajak-tgl-ntpn-${sib.id}`);
                    if (sibInp) sibInp.value = val || '';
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
    filtered.forEach(it => {
        const prevBayar = it.tanggalBayar || '';
        it.tanggalBayar = dt;
        if (!it.tanggalNtpn || it.tanggalNtpn === prevBayar) it.tanggalNtpn = dt;
    });
    if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState();
    renderPendukungPajakView();
    if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
    toast(`Tanggal bayar ${fmtDateId(dt)} diterapkan ke ${filtered.length} baris pajak & Kwitansi Model A2!`, 'success');
}

function addManualPajakRow(defaultKeterangan = 'BOS Reguler') {
    ensurePajakState();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const mk = (appState.activeMonth && appState.activeMonth !== 'all') ? appState.activeMonth : `${yr}-01`;
    const isKinerja = /kinerja/i.test(String(defaultKeterangan || ''));
    appState.pajakItems.push({
        id: 'pjk-man-' + Date.now(),
        syncKey: '',
        bnuKey: '',
        bulanKey: mk,
        tanggalBku: `${mk}-15`,
        noBukti: 'BNU-',
        program: '',
        rekening: '',
        uraianPajak: isKinerja ? 'Kegiatan BOS Kinerja (Isi uraian belanja)...' : 'Uraian objek pajak...',
        nilaiBelanja: 500000,
        jenisPajak: 'pph23',
        nominalPajak: 10000,
        tanggalBayar: '',
        tanggalNtpn: '',
        ntpn: '',
        kodeBilling: '',
        keterangan: defaultKeterangan || 'BOS Reguler',
        isManual: true
    });
    saveState();
    renderPendukungPajakView();
    toast(isKinerja ? 'Baris pajak BOS Kinerja ditambahkan ke rincian pajak.' : 'Baris pajak manual ditambahkan.', 'success');
}

function handlePajakKeteranganSelect(id, val) {
    if (val === '__custom__') {
        const cur = (appState.pajakItems || []).find(x => x.id === id)?.keterangan || '';
        const custom = prompt('Masukkan keterangan sumber dana / catatan pajak:', cur);
        if (custom === null) {
            renderPendukungPajakView();
            return;
        }
        updatePajakItemField(id, 'keterangan', custom.trim());
        renderPendukungPajakView();
        return;
    }
    updatePajakItemField(id, 'keterangan', val);
    renderPendukungPajakView();
}

function applyBulkKeteranganPajak(targetLabel, onlyEmpty = false) {
    const filtered = getFilteredPajakItems();
    let count = 0;
    filtered.forEach(it => {
        if (onlyEmpty && String(it.keterangan || '').trim()) return;
        it.keterangan = targetLabel;
        count++;
    });
    if (count === 0) {
        toast('Semua baris pajak sudah memiliki keterangan sumber BOS.', 'info');
        return;
    }
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState();
    renderPendukungPajakView();
    toast(`Keterangan "${targetLabel}" diterapkan ke ${count} baris pajak.`, 'success');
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
        const kinerjaTotal = filtered.filter(it => /kinerja/i.test(String(it.keterangan || ''))).reduce((s, it) => s + Math.round(Number(it.nominalPajak) || 0), 0);
        const regulerTotal = Math.max(0, tot.totalPajak - kinerjaTotal);
        const bosSplitHtml = kinerjaTotal > 0
            ? ` &bull; <span class="px-2 py-0.5 rounded-full bg-blue-100 text-[#0d5da6] font-bold">BOS Reguler: ${fmtRp(regulerTotal)}</span> <span class="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 font-bold">BOS Kinerja: ${fmtRp(kinerjaTotal)}</span>`
            : '';
        fxEl.innerHTML = `<span class="font-bold text-[#107c41]">[REKAP PAJAK BKU]</span> ` +
            `<span>Total Nilai Belanja Objek Pajak: <strong>${fmtRp(tot.belanja)}</strong></span> &bull; ` +
            `<span>PPh 21: <strong>${fmtRp(tot.pph21)}</strong></span> &bull; ` +
            `<span>PPh 22: <strong>${fmtRp(tot.pph22)}</strong></span> &bull; ` +
            `<span>PPh 23: <strong class="text-emerald-700">${fmtRp(tot.pph23)}</strong></span> &bull; ` +
            `<span>PPN: <strong>${fmtRp(tot.ppn)}</strong></span>${bosSplitHtml} &bull; ` +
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
            <td colspan="6" class="py-2 px-3 text-[11px] text-slate-600">PPh 21: ${fmtRp(tot.pph21)} | PPh 22: ${fmtRp(tot.pph22)} | PPh 23: ${fmtRp(tot.pph23)} | PPN: ${fmtRp(tot.ppn)}</td>
        </tr>`;
    }
}

function backfillEmptyPajakMetaFromBku() {
    const items = Array.isArray(appState.pajakItems) ? appState.pajakItems : [];
    if (items.length === 0) return false;
    const taxRows = extractBkuTaxSourceRows();
    let changed = false;

    items.forEach(it => {
        if (it.isManual) return;
        const matchedTaxRow = taxRows.find(tr => {
            const trMk = tr.bulanKey || getMonthKeyFromIso(tr.tanggal);
            if (trMk !== it.bulanKey) return false;
            if (it.program && tr.program && it.program !== tr.program) return false;
            if (it.rekening && tr.rekening && it.rekening !== tr.rekening) return false;
            return true;
        });
        if (!it.tanggalBayar) {
            const candidateDate = (matchedTaxRow && /^\d{4}-\d{2}-\d{2}$/.test(String(matchedTaxRow.tanggal || '')))
                ? String(matchedTaxRow.tanggal)
                : (/^\d{4}-\d{2}-\d{2}$/.test(String(it.tanggalBku || '')) ? String(it.tanggalBku) : '');
            if (candidateDate) {
                it.tanggalBayar = candidateDate;
                if (!it.tanggalNtpn) it.tanggalNtpn = candidateDate;
                changed = true;
            }
        } else if (typeof it.tanggalNtpn === 'undefined') {
            it.tanggalNtpn = it.tanggalBayar;
            changed = true;
        }
        if (matchedTaxRow) {
            const codes = extractTaxIdentifiersFromText(matchedTaxRow.uraian, matchedTaxRow.noBukti);
            const autoNtpn = String(matchedTaxRow.ntpn || codes.ntpn || '').trim().toUpperCase();
            const autoBill = String(matchedTaxRow.kodeBilling || codes.kodeBilling || '').trim();
            if (!it.ntpn && autoNtpn) {
                it.ntpn = autoNtpn;
                changed = true;
            }
            if (!it.kodeBilling && autoBill) {
                it.kodeBilling = autoBill;
                changed = true;
            }
        }
    });

    if (changed) {
        if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
        if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
        saveState();
    }
    return changed;
}

function parseIndonesianFlexibleDateToIso(text) {
    const s = String(text || '').trim();
    if (!s) return '';
    const isoM = s.match(/\b(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})\b/);
    if (isoM) return `${isoM[1]}-${isoM[2].padStart(2, '0')}-${isoM[3].padStart(2, '0')}`;
    const dmyM = s.match(/\b(\d{1,2})[-\/](\d{1,2})[-\/](20\d{2})\b/);
    if (dmyM) {
        const dd = parseInt(dmyM[1], 10);
        const mm = parseInt(dmyM[2], 10);
        if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
            return `${dmyM[3]}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
        }
    }
    const blnMap = {
        januari: '01', jan: '01', februari: '02', feb: '02', maret: '03', mar: '03',
        april: '04', apr: '04', mei: '05', may: '05', juni: '06', jun: '06',
        juli: '07', jul: '07', agustus: '08', agu: '08', agt: '08', aug: '08',
        september: '09', sep: '09', sept: '09', oktober: '10', okt: '10', oct: '10',
        november: '11', nov: '11', nop: '11', desember: '12', des: '12', dec: '12'
    };
    const txtM = s.toLowerCase().match(/\b(\d{1,2})\s+(januari|jan|februari|feb|maret|mar|april|apr|mei|may|juni|jun|juli|jul|agustus|agu|agt|aug|september|sept|sep|oktober|okt|oct|november|nov|nop|desember|des|dec)\.?\s+(20\d{2})\b/);
    if (txtM && blnMap[txtM[2]]) {
        return `${txtM[3]}-${blnMap[txtM[2]]}-${txtM[1].padStart(2, '0')}`;
    }
    return '';
}

function parseBpnTaxReceiptText(rawText, fileName = '') {
    const txt = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!txt) return null;
    const codes = extractTaxIdentifiersFromText(txt);
    let tanggalBayar = '';
    const labeledDate = txt.match(/(?:TANGGAL\s*(?:BAYAR|SETOR|TRANSAKSI|BUKU|PEMBAYARAN)|TGL\.?\s*(?:BAYAR|SETOR|TRANSAKSI|BUKU)|WAKTU\s*(?:BAYAR|TRANSAKSI))\s*[:=\-]?\s*([0-9A-Za-z\/\-., ]{6,28})/i);
    if (labeledDate) tanggalBayar = parseIndonesianFlexibleDateToIso(labeledDate[1]);
    if (!tanggalBayar) tanggalBayar = parseIndonesianFlexibleDateToIso(txt);

    let nominalPajak = 0;
    const labeledAmt = txt.match(/(?:JUMLAH\s*(?:SETOR|SETORAN|BAYAR|PEMBAYARAN|PAJAK)?|TOTAL\s*(?:BAYAR|SETOR|PEMBAYARAN)|NOMINAL(?:\s*SETOR)?|NILAI\s*SETORAN)\s*[:=\-]?\s*(?:RP\.?\s*|IDR\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d+)/i);
    if (labeledAmt && typeof parseIdNumber === 'function') {
        nominalPajak = parseIdNumber(labeledAmt[1]);
    } else {
        const rpM = txt.match(/(?:RP\.?|IDR)\s*(\d{1,3}(?:\.\d{3})+(?:,\d{2})?)/i);
        if (rpM && typeof parseIdNumber === 'function') nominalPajak = parseIdNumber(rpM[1]);
    }

    const jenisPajak = /(411121|411122|411124|41121[12]|pph|ppn)/i.test(txt) ? detectTaxTypeFromUraian(txt) : '';
    const bnuM = (txt + ' ' + fileName).match(/\b((?:BNU|BPU)[-\s]?\d+[A-Z0-9]*)\b/i);
    const noBukti = bnuM ? bnuM[1].replace(/\s+/g, '').toUpperCase() : '';

    if (!codes.ntpn && !codes.kodeBilling && !tanggalBayar) return null;
    return {
        ntpn: codes.ntpn,
        kodeBilling: codes.kodeBilling,
        tanggalBayar,
        nominalPajak,
        jenisPajak,
        noBukti,
        sourceName: fileName
    };
}

function matchAndApplyTaxRecordsToPajakItems(records) {
    ensurePajakState();
    const items = Array.isArray(appState.pajakItems) ? appState.pajakItems : [];
    if (items.length === 0 || !Array.isArray(records) || records.length === 0) {
        return { matchedGroups: 0, updatedRows: 0, unmatched: (records || []).length };
    }

    // Kelompokkan pajakItems per BNU/Setoran agar 1 BPN untuk BNU yg dipecah per_item (Makan+Snack) langsung mengisi semua itemnya
    const groupMap = new Map();
    items.forEach(it => {
        const key = (it.noBukti && it.noBukti !== '-')
            ? `${it.bulanKey || ''}::${String(it.noBukti).toUpperCase()}::${it.jenisPajak || 'pph23'}`
            : `row::${it.id}`;
        if (!groupMap.has(key)) {
            groupMap.set(key, {
                key,
                bulanKey: it.bulanKey || '',
                noBukti: String(it.noBukti || '').toUpperCase(),
                jenisPajak: it.jenisPajak || 'pph23',
                tanggalRef: it.tanggalBayar || it.tanggalBku || '',
                totalPajak: 0,
                items: []
            });
        }
        const g = groupMap.get(key);
        g.totalPajak += Math.round(Number(it.nominalPajak) || 0);
        g.items.push(it);
    });
    const groups = Array.from(groupMap.values());
    const usedGroups = new Set();
    let matchedGroups = 0;
    let updatedRows = 0;
    let unmatched = 0;

    const dayDiff = (isoA, isoB) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(isoA) || !/^\d{4}-\d{2}-\d{2}$/.test(isoB)) return 9999;
        return Math.abs((new Date(isoA).getTime() - new Date(isoB).getTime()) / 86400000);
    };

    records.forEach(rec => {
        if (!rec || (!rec.ntpn && !rec.kodeBilling && !rec.tanggalBayar)) return;
        let bestGroup = null;
        let bestScore = -1;

        groups.forEach(g => {
            if (usedGroups.has(g.key)) return;
            let score = 0;
            if (rec.noBukti && g.noBukti && rec.noBukti === g.noBukti) {
                score += 1000;
            }
            if (rec.nominalPajak > 0) {
                if (Math.abs(g.totalPajak - rec.nominalPajak) <= 5) {
                    score += 500;
                } else if (!rec.noBukti) {
                    return; // Jika tanpa No. Bukti dan nominal berbeda, jangan paksakan cocok
                }
            }
            if (rec.jenisPajak && g.jenisPajak === rec.jenisPajak) {
                score += 120;
            } else if (rec.jenisPajak && g.jenisPajak !== rec.jenisPajak && !rec.noBukti) {
                score -= 200;
            }
            if (rec.tanggalBayar) {
                const recMk = rec.tanggalBayar.slice(0, 7);
                if (g.bulanKey && recMk === g.bulanKey) score += 200;
                const dd = dayDiff(rec.tanggalBayar, g.tanggalRef);
                if (dd <= 3) score += 150;
                else if (dd <= 15) score += 100;
                else if (dd <= 45) score += 50;
            }
            const hasEmptyNtpn = g.items.some(x => !String(x.ntpn || '').trim());
            if (hasEmptyNtpn) score += 40;

            if (score > bestScore && score >= 450) {
                bestScore = score;
                bestGroup = g;
            }
        });

        if (bestGroup) {
            usedGroups.add(bestGroup.key);
            matchedGroups++;
            bestGroup.items.forEach(it => {
                const prevBayar = it.tanggalBayar || '';
                if (rec.ntpn) it.ntpn = rec.ntpn;
                if (rec.kodeBilling) it.kodeBilling = rec.kodeBilling;
                if (rec.tanggalBayar) it.tanggalBayar = rec.tanggalBayar;
                if (rec.tanggalNtpn) {
                    it.tanggalNtpn = rec.tanggalNtpn;
                } else if (rec.tanggalBayar && (!it.tanggalNtpn || it.tanggalNtpn === prevBayar)) {
                    it.tanggalNtpn = rec.tanggalBayar;
                }
                updatedRows++;
            });
        } else {
            unmatched++;
        }
    });

    return { matchedGroups, updatedRows, unmatched };
}

async function handleImportPajakNtpnFiles(inputEl) {
    const files = Array.from(inputEl?.files || []);
    if (files.length === 0) return;
    try {
        toast(`Memindai ${files.length} file bukti setor pajak (BPN / Excel)...`, 'info');
        const records = [];

        for (const f of files) {
            const lower = f.name.toLowerCase();
            if (lower.endsWith('.pdf')) {
                if (typeof pdfjsLib === 'undefined') throw new Error('Library PDF.js belum termuat.');
                pdfjsLib.GlobalWorkerOptions.workerSrc = window.__OFFLINE_VENDOR_READY ? 'vendor/pdf.worker.min.js' : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                const buf = await f.arrayBuffer();
                const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
                for (let p = 1; p <= pdf.numPages; p++) {
                    const page = await pdf.getPage(p);
                    const tc = await page.getTextContent();
                    const pageText = tc.items.map(it => it.str || '').join(' ');
                    const parsed = parseBpnTaxReceiptText(pageText, f.name);
                    if (parsed) records.push(parsed);
                }
            } else if (/\.(xlsx|xls|csv)$/.test(lower)) {
                if (typeof XLSX === 'undefined') throw new Error('Library SheetJS belum termuat.');
                const buf = await f.arrayBuffer();
                const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
                wb.SheetNames.forEach(sn => {
                    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' });
                    let colMap = null;
                    for (const row of aoa) {
                        if (!Array.isArray(row) || row.every(c => !String(c || '').trim())) continue;
                        const low = row.map(c => String(c || '').toLowerCase().trim());
                        if (!colMap && (low.some(c => c.includes('ntpn')) || low.some(c => c.includes('billing')))) {
                            colMap = {
                                bukti: low.findIndex(c => c.includes('bukti') || c.includes('bnu') || c.includes('bpu')),
                                tgl: low.findIndex(c => (c.includes('tgl') || c.includes('tanggal')) && !c.includes('ntpn')),
                                tglNtpn: low.findIndex(c => (c.includes('tgl') || c.includes('tanggal')) && c.includes('ntpn')),
                                ntpn: low.findIndex(c => c.includes('ntpn') && !c.includes('tgl') && !c.includes('tanggal')),
                                billing: low.findIndex(c => c.includes('billing')),
                                nominal: low.findIndex(c => c.includes('setoran') || c.includes('nominal') || c.includes('pajak') || c.includes('jumlah') || c === 'total'),
                                jenis: low.findIndex(c => c.includes('jenis'))
                            };
                            continue;
                        }
                        if (colMap) {
                            const rawNtpn = colMap.ntpn >= 0 ? String(row[colMap.ntpn] || '').trim() : '';
                            const rawBill = colMap.billing >= 0 ? String(row[colMap.billing] || '').trim() : '';
                            const codes = extractTaxIdentifiersFromText(`${rawNtpn} ${rawBill} ${row.join(' ')}`, rawNtpn);
                            const rawTgl = colMap.tgl >= 0 ? row[colMap.tgl] : '';
                            const tanggalBayar = (typeof normDateIso === 'function' && rawTgl)
                                ? (typeof rawTgl === 'number' ? normDateIso(rawTgl) : parseIndonesianFlexibleDateToIso(rawTgl))
                                : parseIndonesianFlexibleDateToIso(rawTgl);
                            const rawTglNtpn = colMap.tglNtpn >= 0 ? row[colMap.tglNtpn] : '';
                            const tanggalNtpn = (typeof normDateIso === 'function' && rawTglNtpn)
                                ? (typeof rawTglNtpn === 'number' ? normDateIso(rawTglNtpn) : parseIndonesianFlexibleDateToIso(rawTglNtpn))
                                : parseIndonesianFlexibleDateToIso(rawTglNtpn);
                            const nominalPajak = (colMap.nominal >= 0 && typeof parseIdNumber === 'function') ? parseIdNumber(row[colMap.nominal]) : 0;
                            const noBukti = colMap.bukti >= 0 ? String(row[colMap.bukti] || '').replace(/\s+/g, '').toUpperCase() : '';
                            const jenisRaw = colMap.jenis >= 0 ? String(row[colMap.jenis] || '') : row.join(' ');
                            const jenisPajak = /(pph|ppn|411)/i.test(jenisRaw) ? detectTaxTypeFromUraian(jenisRaw) : '';
                            if (codes.ntpn || codes.kodeBilling || tanggalBayar || tanggalNtpn) {
                                records.push({ ntpn: codes.ntpn, kodeBilling: codes.kodeBilling, tanggalBayar, tanggalNtpn, nominalPajak, jenisPajak, noBukti, sourceName: f.name });
                            }
                        } else {
                            const parsed = parseBpnTaxReceiptText(row.join(' '), f.name);
                            if (parsed) records.push(parsed);
                        }
                    }
                });
            }
        }

        if (records.length === 0) {
            toast('Tidak ditemukan nomor NTPN / Kode Billing / Tanggal Bayar pada file yang dipilih. Pastikan PDF berisi teks (bukan scan gambar).', 'error');
            return;
        }

        const res = matchAndApplyTaxRecordsToPajakItems(records);
        if (res.updatedRows > 0) {
            if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
            if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
            saveState();
            renderPendukungPajakView();
            if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
            if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
            const unmNote = res.unmatched > 0 ? ` (${res.unmatched} bukti belum cocok nominal/bulannya)` : '';
            toast(`Berhasil mengisi otomatis ${res.updatedRows} baris pajak (${res.matchedGroups} setoran) dari ${files.length} file BPN/Excel!${unmNote}`, 'success');
        } else {
            toast(`Ditemukan ${records.length} bukti pajak, tetapi nominal/bulannya belum cocok dengan baris pajak BKU saat ini.`, 'info');
        }
    } catch (err) {
        toast('Gagal memindai bukti setor pajak: ' + (err?.message || err), 'error');
    } finally {
        if (inputEl) inputEl.value = '';
    }
}

function renderPendukungPajakView() {
    const cfg = ensurePajakState();
    backfillEmptyPajakMetaFromBku();
    const list = getFilteredPajakItems();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');

    const selPer = document.getElementById('pajak-periode-select');
    if (selPer) selPer.value = cfg.periodeFilter || 'all';
    const selMode = document.getElementById('pajak-mode-rincian');
    if (selMode) selMode.value = cfg.modeRincian || 'per_bnu';
    const chkEmpty = document.getElementById('pajak-show-empty-months');
    if (chkEmpty) chkEmpty.checked = cfg.tampilBulanKosong === true;
    const selJenjang = document.getElementById('pajak-jenjang-select');
    if (selJenjang) {
        selJenjang.value = cfg.jenjang || '';
        const autoOpt = selJenjang.querySelector('option[value=""]');
        if (autoOpt) {
            const autoVal = detectSchoolJenjang(appState.school?.sekolah || '', true);
            autoOpt.textContent = `Otomatis (${autoVal})`;
        }
    }
    const inpKota = document.getElementById('pajak-kota-ttd');
    if (inpKota && document.activeElement !== inpKota) inpKota.value = cfg.kotaTtd || 'BANDUNG BARAT';
    const inpTglTtd = document.getElementById('pajak-tgl-ttd');
    if (inpTglTtd && document.activeElement !== inpTglTtd) inpTglTtd.value = cfg.tanggalTtd || '';

    const tbody = document.getElementById('pajak-master-tbody');
    if (tbody) {
        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="13" class="py-8 text-center text-slate-400 italic">Belum ada data Lapor/Setor Pajak pada periode ini. Klik <strong>"Sinkron dari BKU"</strong> atau <strong>"+ Tambah Baris"</strong>.</td></tr>`;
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
                    <td class="p-0 bg-teal-50/60"><input type="date" id="pajak-tgl-ntpn-${esc(it.id)}" value="${esc(it.tanggalNtpn || '')}" onchange="updatePajakItemField('${esc(it.id)}', 'tanggalNtpn', this.value)" class="excel-cell-input font-bold text-teal-950"></td>
                    <td class="p-0 bg-emerald-50/60"><input type="text" maxlength="20" placeholder="Isi 16 digit NTPN..." value="${esc(it.ntpn || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'ntpn', this.value)" class="excel-cell-input font-mono font-extrabold text-emerald-950 uppercase"></td>
                    <td class="p-0 bg-sky-50/60"><input type="text" maxlength="20" placeholder="Kode Billing (15 digit)..." value="${esc(it.kodeBilling || '')}" oninput="updatePajakItemField('${esc(it.id)}', 'kodeBilling', this.value)" class="excel-cell-input font-mono font-semibold text-sky-950"></td>
                    <td class="p-0 ${/kinerja/i.test(String(it.keterangan || '')) ? 'bg-violet-50/80' : (it.keterangan === 'BOS Reguler' ? 'bg-blue-50/50' : '')}">
                        ${(() => {
                            const kv = String(it.keterangan || '').trim();
                            const isStd = kv === '' || kv === 'BOS Reguler' || kv === 'BOS Kinerja';
                            const cls = /kinerja/i.test(kv) ? 'text-violet-800 font-bold' : (kv === 'BOS Reguler' ? 'text-[#0d5da6] font-bold' : 'text-slate-600');
                            return `<select onchange="handlePajakKeteranganSelect('${esc(it.id)}', this.value)" class="excel-cell-input cursor-pointer ${cls}">
                                <option value="" ${kv === '' ? 'selected' : ''}>— Pilih Sumber BOS —</option>
                                <option value="BOS Reguler" ${kv === 'BOS Reguler' ? 'selected' : ''}>BOS Reguler</option>
                                <option value="BOS Kinerja" ${kv === 'BOS Kinerja' ? 'selected' : ''}>BOS Kinerja</option>
                                ${!isStd ? `<option value="${esc(kv)}" selected>${esc(kv)}</option>` : ''}
                                <option value="__custom__">Tulis Manual...</option>
                            </select>`;
                        })()}
                    </td>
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
