// ==================== DAYA SERAP 12 KOMPONEN JUKNIS BOSP (RKAS & BKU) ====================
function ensureRkas12State() {
    const def = getDefaultRkas12State();
    if (!appState.rkas12 || typeof appState.rkas12 !== 'object') {
        appState.rkas12 = def;
    }
    const r = appState.rkas12;
    const curItems = Array.isArray(r.items) ? r.items : [];
    r.items = BOSP_12_KOMPONEN_MASTER.map(m => {
        const found = curItems.find(it => String(it?.kode || '').padStart(2, '0') === m.kode);
        const hasOp = found && Number.isFinite(Number(found.operasi));
        const hasMod = found && Number.isFinite(Number(found.modal));
        return {
            kode: m.kode,
            uraian: m.uraian,
            operasi: hasOp ? Math.max(0, Math.round(Number(found.operasi))) : (curItems.length ? 0 : m.defaultOp),
            modal: hasMod ? Math.max(0, Math.round(Number(found.modal))) : (curItems.length ? 0 : m.defaultMod),
            rincian: (found && typeof found.rincian === 'string' && found.rincian.trim()) ? found.rincian : m.rincian
        };
    });
    if (!Number.isFinite(Number(r.pagu))) r.pagu = def.pagu;
    if (!r.tahun) r.tahun = appState.school?.tahun || def.tahun;
    if (typeof r.schoolNpsn !== 'string') r.schoolNpsn = '';
    if (typeof r.schoolName !== 'string') r.schoolName = '';
    if (r.viewMode !== 'rkas' && r.viewMode !== 'bku') r.viewMode = 'rkas';
    if (!r.sourceLabel) r.sourceLabel = def.sourceLabel;
    if (typeof r.kotaTtd !== 'string') r.kotaTtd = def.kotaTtd;
    if (typeof r.tglDok !== 'string') r.tglDok = def.tglDok;
    if (typeof r.tglVerif !== 'string') r.tglVerif = '';
    if (typeof r.pengawasNama !== 'string') r.pengawasNama = '';
    if (typeof r.pengawasNip !== 'string') r.pengawasNip = '';
    return r;
}

function fmtPctId(num) {
    return (Number(num) || 0).toFixed(2).replace('.', ',') + '%';
}

function getKomponenCodeFromProgram(programStr) {
    const m = String(programStr || '').trim().match(/^\d{1,2}\.(\d{1,2})(?:\.|$)/);
    if (!m) return '';
    const code = m[1].padStart(2, '0');
    return BOSP_12_KOMPONEN_MASTER.some(k => k.kode === code) ? code : '';
}

function mapDraftToKomponen12(d) {
    const byProg = getKomponenCodeFromProgram(d?.program);
    if (byProg) return byProg;
    const rek = String(d?.rekening || '').replace(/\s+/g, '');
    const kat = String(d?.kategori || '').toLowerCase();
    const ur = String(d?.uraian || '').toLowerCase();
    // Rekening-First fallback ketika kode program kosong: lindungi 0031 Alat Listrik & barang lain agar tidak nyasar ke 07
    if (/^5\.1\.02\.02\.01\.0013$/.test(rek) || kat === 'honor') return '12';
    if (/^5\.1\.02\.02\.01\.00(59|60|61|62|63|65)$/.test(rek) || kat === 'listrik' || kat === 'kuota') return '07';
    if (rek.startsWith('5.2.05.')) return '02';
    if (rek.startsWith('5.1.02.03.') || rek === '5.1.02.01.01.0001' || rek === '5.1.02.01.01.0031' || /^5\.1\.02\.02\.01\.0016$/.test(rek) || kat === 'tukang') return '08';
    if (kat === 'ekskul') return '03';
    if (!rek) {
        if (/\b(tagihan\s+listrik|token\s+listrik|internet|wifi|bandwidth|paket\s*data)\b/.test(ur)) return '07';
        if (/\b(buku\s+siswa|buku\s+guru|perpustakaan)\b/.test(ur)) return '02';
        if (/\b(pemeliharaan|renovasi|tukang|pengecatan|pompa air)\b/.test(ur)) return '08';
    }
    if (/\b(ekskul|ekstra\s*kurikuler|pramuka|pembelajaran|literasi|numerasi|phbn)\b/.test(ur)) return '03';
    if (/\b(asesmen|anbk|ujian|sumatif|pts|pas|supervisi|evaluasi)\b/.test(ur)) return '04';
    if (/\b(workshop|kombel|komunitas\s+belajar|kompetensi\s+guru|pelatihan)\b/.test(ur)) return '06';
    if (/\b(ppdb|spmb|mpls|peserta\s+didik\s+baru)\b/.test(ur)) return '01';
    return '05';
}

function computeBkuRealizationBy12Komponen() {
    const byKode = {};
    BOSP_12_KOMPONEN_MASTER.forEach(k => { byKode[k.kode] = { jumlah: 0, count: 0 }; });
    let totalJumlah = 0;
    let totalRows = 0;
    (appState.drafts || []).forEach(d => {
        const nominal = Number.isFinite(Number(d?.jumlah)) ? Math.round(Number(d.jumlah)) : parseIdNumber(d?.jumlah);
        if (!nominal) return;
        const kode = mapDraftToKomponen12(d);
        if (byKode[kode]) {
            byKode[kode].jumlah += nominal;
            byKode[kode].count += 1;
        }
        totalJumlah += nominal;
        totalRows += 1;
    });
    return { byKode, totalJumlah, totalRows };
}

function getRkas12Analytics() {
    const r = ensureRkas12State();
    const bku = computeBkuRealizationBy12Komponen();
    const pagu = Math.max(0, Math.round(Number(r.pagu) || 0));
    let totalOp = 0;
    let totalMod = 0;
    const rawRows = r.items.map(it => {
        const op = Math.max(0, Math.round(Number(it.operasi) || 0));
        const mod = Math.max(0, Math.round(Number(it.modal) || 0));
        const jmlRkas = op + mod;
        totalOp += op;
        totalMod += mod;
        const b = bku.byKode[it.kode] || { jumlah: 0, count: 0 };
        return {
            kode: it.kode,
            uraian: it.uraian,
            rincian: it.rincian || '',
            operasi: op,
            modal: mod,
            jumlahRkas: jmlRkas,
            bkuJumlah: b.jumlah,
            bkuCount: b.count
        };
    });
    const totalRkas = totalOp + totalMod;
    const rkasDenom = pagu > 0 ? pagu : totalRkas;
    const rows = rawRows.map(row => ({
        ...row,
        pctRkas: rkasDenom > 0 ? (row.jumlahRkas / rkasDenom) * 100 : 0,
        pctBku: rkasDenom > 0 ? (row.bkuJumlah / rkasDenom) * 100 : 0,
        pctSerapVsRkas: row.jumlahRkas > 0 ? (row.bkuJumlah / row.jumlahRkas) * 100 : 0,
        sisa: row.jumlahRkas - row.bkuJumlah
    }));
    const diff = totalRkas - pagu;
    const pctTotal = rkasDenom > 0 ? (totalRkas / rkasDenom) * 100 : 0;
    const bkuPct = rkasDenom > 0 ? (bku.totalJumlah / rkasDenom) * 100 : 0;
    return {
        r,
        bku,
        rows,
        pagu,
        totalOp,
        totalMod,
        totalRkas,
        totalBku: bku.totalJumlah,
        totalSisa: totalRkas - bku.totalJumlah,
        diff,
        pctTotal,
        bkuPct
    };
}

function buildRkas12JuknisCheckHtml(data) {
    const { rows, pagu, totalRkas, totalBku, totalSisa, diff } = data;
    const denom = pagu > 0 ? pagu : totalRkas;
    const getRow = (k) => rows.find(x => x.kode === k) || { jumlahRkas: 0, pctRkas: 0 };
    const pos02 = getRow('02');
    const pos08 = getRow('08');
    const pos12 = getRow('12');

    const isKlop = pagu > 0 && diff === 0;
    const rkasNpsn = String(data?.r?.schoolNpsn || appState?.rkasRincian?.schoolNpsn || '').replace(/\D+/g, '').trim();
    const bkuNpsn = String(appState?.bkuSchoolMeta?.npsn || appState?.school?.npsn || '').replace(/\D+/g, '').trim();
    const isSchoolNpsnMismatch = Boolean(rkasNpsn && bkuNpsn && rkasNpsn !== bkuNpsn && totalBku > 0);
    const isBkuExceedsRkas = isSchoolNpsnMismatch || (pagu > 0 && totalBku > pagu + 1000);
    const isPos02Ok = denom > 0 && pos02.pctRkas >= 9.995;
    const isPos12Ok = denom > 0 && pos12.pctRkas <= 20.005;
    const isPos08Ok = denom > 0 && pos08.pctRkas <= 20.005;

    const cards = [
        {
            ok: isKlop && !isBkuExceedsRkas,
            icon: (isKlop && !isBkuExceedsRkas) ? 'fa-circle-check' : 'fa-triangle-exclamation',
            title: isSchoolNpsnMismatch ? 'RKAS & BKU Beda Sekolah' : (isBkuExceedsRkas ? 'RKAS & BKU Tidak Sepasang' : 'Validasi Pagu RKAS'),
            value: isSchoolNpsnMismatch
                ? `NPSN ${rkasNpsn} vs ${bkuNpsn}`
                : (isBkuExceedsRkas
                    ? `Selisih ${fmtRp(totalSisa)}`
                    : (isKlop ? '100,00% KLOP' : `Selisih ${fmtRp(Math.abs(diff))}`)),
            desc: isSchoolNpsnMismatch
                ? `Kertas Kerja RKAS milik ${data?.r?.schoolName || appState?.rkasRincian?.schoolName || ('NPSN ' + rkasNpsn)}, sedangkan BKU aktif milik ${appState?.bkuSchoolMeta?.sekolah || appState?.school?.sekolah || ('NPSN ' + bkuNpsn)}. Unggah pasangan RKAS yang sama di Kotak B.`
                : (isBkuExceedsRkas
                    ? `Realisasi BKU (${fmtRp(totalBku)}) melebihi Pagu RKAS (${fmtRp(pagu)}). Kemungkinan file RKAS masih milik sekolah/revisi lain — unggah ulang RKAS sekolah aktif di Smart Import (Kotak B).`
                    : (isKlop ? 'Total 12 Komponen sama persis dengan Pagu BOSP Reguler.' : (diff > 0 ? 'Melebihi Pagu RKAS (cek duplikasi/kelebihan).' : 'Kurang dari Pagu RKAS (ada pos belum masuk).')))
        },
        {
            ok: isPos02Ok,
            icon: 'fa-book',
            title: 'Pos 02 Buku & Perpustakaan',
            value: `${fmtPctId(pos02.pctRkas)} (${fmtRp(pos02.jumlahRkas)})`,
            desc: isPos02Ok ? 'Memenuhi syarat minimal 10% pengadaan buku BOSP.' : 'Di bawah 10% pagu (anjuran Juknis BOSP min. 10%).'
        },
        {
            ok: isPos12Ok,
            icon: 'fa-user-tie',
            title: 'Pos 12 Pembayaran Honor',
            value: `${fmtPctId(pos12.pctRkas)} (${fmtRp(pos12.jumlahRkas)})`,
            desc: isPos12Ok ? 'Aman dalam batas maksimal 20% sekolah negeri.' : 'Melebihi batas maksimal 20% honorarium sekolah negeri.'
        },
        {
            ok: isPos08Ok,
            icon: 'fa-screwdriver-wrench',
            title: 'Pos 08 Pemeliharaan Sarpras',
            value: `${fmtPctId(pos08.pctRkas)} (${fmtRp(pos08.jumlahRkas)})`,
            desc: isPos08Ok ? 'Aman dalam batas maksimal 20% pemeliharaan.' : 'Melebihi batas maksimal 20% pemeliharaan sarpras.'
        }
    ];

    return cards.map(c => {
        const wrapCls = c.ok ? 'border-slate-200 bg-white text-slate-900' : 'border-rose-200 bg-rose-50/40 text-rose-950';
        const icCls = c.ok ? 'text-[#107c41]' : 'text-rose-600';
        const valCls = c.ok ? 'text-[#107c41]' : 'text-rose-700';
        return `
        <div class="rounded-xl border ${wrapCls} p-3.5 flex items-start gap-2.5 tabular-nums">
            <i class="fa-solid ${c.icon} ${icCls} text-sm mt-0.5 shrink-0"></i>
            <div class="min-w-0">
                <div class="text-xs font-semibold text-slate-700">${esc(c.title)}</div>
                <div class="text-xs font-bold ${valCls} mt-0.5">${esc(c.value)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5 leading-snug">${esc(c.desc)}</div>
            </div>
        </div>`;
    }).join('');
}

function renderRkas12View() {
    const data = getRkas12Analytics();
    const { r, bku, rows, pagu, totalOp, totalMod, totalRkas, totalBku, totalSisa, diff, pctTotal, bkuPct } = data;

    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const setInput = (id, v) => {
        const el = document.getElementById(id);
        if (el && document.activeElement !== el) el.value = v;
    };

    setText('rkas12-source-label', r.sourceLabel || 'RKAS Terverifikasi');
    setInput('rkas12-pagu-input', String(pagu));
    setInput('rkas12-tahun-input', r.tahun || '2026');
    setInput('rkas12-kota-input', r.kotaTtd || '');
    setInput('rkas12-tgl-dok', r.tglDok || '');
    setInput('rkas12-tgl-verif', r.tglVerif || '');
    setInput('rkas12-pengawas-nama', r.pengawasNama || '');
    setInput('rkas12-pengawas-nip', r.pengawasNip || '');

    const btnRkas = document.getElementById('rkas12-mode-rkas');
    const btnBku = document.getElementById('rkas12-mode-bku');
    const actCls = 'px-3 py-1.5 rounded-lg font-bold bg-[#0d5da6] text-white cursor-pointer transition';
    const idleCls = 'px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:text-slate-900 cursor-pointer transition';
    if (btnRkas) btnRkas.className = r.viewMode === 'bku' ? idleCls : actCls;
    if (btnBku) btnBku.className = r.viewMode === 'bku' ? actCls : idleCls;

    const badgeEl = document.getElementById('badge-komponen-pct');
    if (badgeEl) {
        badgeEl.textContent = fmtPctId(pctTotal);
        badgeEl.className = (pagu > 0 && diff === 0)
            ? 'ml-1 px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold'
            : 'ml-1 px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold';
    }

    setText('rkas12-kpi-pagu', fmtRp(pagu));
    setText('rkas12-kpi-pagu-sub', `Total Rencana 12 Komponen: ${fmtRp(totalRkas)}`);

    const statusEl = document.getElementById('rkas12-kpi-status');
    if (statusEl) {
        statusEl.textContent = (pagu > 0 && diff === 0) ? '100,00% KLOP' : `${fmtPctId(pctTotal)} (${diff === 0 ? '0' : (diff > 0 ? '+' : '-') + fmtRp(Math.abs(diff))})`;
        statusEl.className = (pagu > 0 && diff === 0) ? 'text-lg font-extrabold text-emerald-800 mt-1' : 'text-lg font-extrabold text-rose-700 mt-1';
    }
    setText('rkas12-kpi-status-sub', `Selisih terhadap Pagu: ${diff === 0 ? 'Rp 0' : (diff > 0 ? '+' : '-') + fmtRp(Math.abs(diff))}`);

    const opPct = totalRkas > 0 ? (totalOp / totalRkas) * 100 : 0;
    const modPct = totalRkas > 0 ? (totalMod / totalRkas) * 100 : 0;
    setText('rkas12-kpi-opmod', `Operasi ${fmtPctId(opPct)} \u2022 Modal ${fmtPctId(modPct)}`);
    setText('rkas12-kpi-opmod-sub', `Op: ${fmtRp(totalOp)} | Mod: ${fmtRp(totalMod)}`);

    setText('rkas12-kpi-bku', fmtRp(totalBku));
    setText('rkas12-kpi-bku-sub', `${fmtPctId(bkuPct)} terserap dari Pagu (${bku.totalRows} baris BKU)`);

    const checksEl = document.getElementById('rkas12-juknis-checks');
    if (checksEl) checksEl.innerHTML = buildRkas12JuknisCheckHtml(data);

    const tbody = document.getElementById('rkas12-editor-tbody');
    if (tbody) {
        tbody.innerHTML = rows.map(row => {
            const sisaCls = row.sisa < 0 ? 'text-rose-700 font-bold' : 'text-slate-700 font-semibold';
            return `
            <tr class="hover:bg-blue-50/40">
                <td class="py-2 px-2 text-center font-bold text-slate-800">${esc(row.kode)}</td>
                <td class="py-2 px-3">
                    <div class="font-semibold text-slate-900">${esc(row.uraian)}</div>
                    ${row.rincian ? `<div class="text-[10px] text-slate-500 mt-0.5">${esc(row.rincian)}</div>` : ''}
                </td>
                <td class="py-1.5 px-2">
                    <input type="number" min="0" step="1000" value="${row.operasi}" onchange="updateRkas12ItemField('${esc(row.kode)}', 'operasi', this.value)" class="w-full text-right rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-800 outline-none focus:border-[#0d5da6]">
                </td>
                <td class="py-1.5 px-2">
                    <input type="number" min="0" step="1000" value="${row.modal}" onchange="updateRkas12ItemField('${esc(row.kode)}', 'modal', this.value)" class="w-full text-right rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-800 outline-none focus:border-[#0d5da6]">
                </td>
                <td class="py-2 px-2.5 text-right font-bold text-slate-900 whitespace-nowrap">${row.jumlahRkas > 0 ? fmtRp(row.jumlahRkas, false) : '-'}</td>
                <td class="py-2 px-2 text-right font-bold text-[#0d5da6] whitespace-nowrap">${fmtPctId(row.pctRkas)}</td>
                <td class="py-2 px-2.5 text-right whitespace-nowrap">
                    <div class="font-bold text-emerald-800">${row.bkuJumlah > 0 ? fmtRp(row.bkuJumlah, false) : '-'}</div>
                    ${row.bkuCount > 0 ? `<div class="text-[10px] text-slate-500">${row.bkuCount} brs</div>` : ''}
                </td>
                <td class="py-2 px-2 text-right font-semibold text-slate-700 whitespace-nowrap">${fmtPctId(row.pctBku)}</td>
                <td class="py-2 px-2.5 text-right whitespace-nowrap ${sisaCls}">${fmtRp(row.sisa, false)}</td>
            </tr>`;
        }).join('');
    }

    const tfoot = document.getElementById('rkas12-editor-tfoot');
    if (tfoot) {
        const footCls = (pagu > 0 && diff === 0) ? 'bg-emerald-50 text-emerald-900' : 'bg-rose-50 text-rose-900';
        tfoot.innerHTML = `
        <tr class="${footCls} font-extrabold">
            <td colspan="2" class="py-2.5 px-3 text-right uppercase">JUMLAH TOTAL 12 KOMPONEN</td>
            <td class="py-2.5 px-2 text-right whitespace-nowrap">${fmtRp(totalOp, false)}</td>
            <td class="py-2.5 px-2 text-right whitespace-nowrap">${fmtRp(totalMod, false)}</td>
            <td class="py-2.5 px-2.5 text-right whitespace-nowrap">${fmtRp(totalRkas, false)}</td>
            <td class="py-2.5 px-2 text-right whitespace-nowrap">${fmtPctId(pctTotal)}</td>
            <td class="py-2.5 px-2.5 text-right text-emerald-800 whitespace-nowrap">${fmtRp(totalBku, false)}</td>
            <td class="py-2.5 px-2 text-right whitespace-nowrap">${fmtPctId(bkuPct)}</td>
            <td class="py-2.5 px-2.5 text-right whitespace-nowrap">${fmtRp(totalSisa, false)}</td>
        </tr>`;
    }

    renderRkas12PrintPreview();
}

function updateRkas12ItemField(kode, field, val) {
    if (field !== 'operasi' && field !== 'modal') return;
    const r = ensureRkas12State();
    const item = r.items.find(it => it.kode === String(kode).padStart(2, '0'));
    if (!item) return;
    item[field] = Math.max(0, Math.round(Number(val) || 0));
    r.sourceLabel = 'RKAS Disesuaikan Manual';
    saveState();
    renderRkas12View();
}

function updateRkas12Meta(field, val) {
    const allowed = ['pagu', 'tahun', 'kotaTtd', 'tglDok', 'tglVerif', 'pengawasNama', 'pengawasNip'];
    if (!allowed.includes(field)) return;
    const r = ensureRkas12State();
    r[field] = field === 'pagu' ? Math.max(0, Math.round(Number(val) || 0)) : String(val || '');
    saveState();
    renderRkas12View();
}

function setRkas12ViewMode(mode) {
    const r = ensureRkas12State();
    r.viewMode = mode === 'bku' ? 'bku' : 'rkas';
    saveState();
    renderRkas12View();
}

function resetRkas12ToVerified2026() {
    appState.rkas12 = getDefaultRkas12State();
    if (typeof getDefaultRkasRincian2026 === 'function') {
        appState.rkasRincian = getDefaultRkasRincian2026();
    }
    saveState();
    renderRkas12View();
    if (typeof renderDualUploadStatusPills === 'function') renderDualUploadStatusPills();
    if (typeof renderRkasReconcileSummaryBanner === 'function') renderRkasReconcileSummaryBanner();
    if (typeof renderRkasReconcileView === 'function' && !document.getElementById('spj-pane-rekonsiliasi')?.classList.contains('hidden')) {
        renderRkasReconcileView();
    }
    toast('Data RKAS & Kertas Kerja TA 2026 terverifikasi (Rp 162.240.000 / 100,00% Klop) dimuat ulang.', 'success');
}

function buildRkas12DocHtml(extraClass = '') {
    const data = getRkas12Analytics();
    const { r, rows, pagu, totalRkas, totalBku } = data;
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const isBkuMode = r.viewMode === 'bku';
    const denom = pagu > 0 ? pagu : (isBkuMode ? totalBku : totalRkas);
    const grandTotal = isBkuMode ? totalBku : totalRkas;
    const grandPct = denom > 0 ? (grandTotal / denom) * 100 : 0;

    const rawKec = String(sc.kecamatan || '').trim();
    const kecDisp = !rawKec ? '-' : (/^kec\.?\s/i.test(rawKec) ? rawKec : `Kec. ${rawKec}`);
    const kabDisp = String(sc.kota || '').replace(/^kabupaten\s+/i, '').trim().toUpperCase() || '-';
    const kotaTtd = String(r.kotaTtd || sc.kota || 'Bandung Barat').replace(/^kabupaten\s+/i, '').trim();
    const tglTtdStr = fmtDateId(r.tglDok) || fmtDateId(new Date().toISOString().slice(0, 10));
    const tglVerifStr = r.tglVerif ? fmtDateId(r.tglVerif) : '................................';

    const tableRowsHtml = rows.map(row => {
        const nominal = isBkuMode ? row.bkuJumlah : row.jumlahRkas;
        const pct = denom > 0 ? (nominal / denom) * 100 : 0;
        const descStyle = (row.kode === '10' || row.kode === '11') ? 'font-size:7.6pt; line-height:1.25;' : 'font-size:9pt; line-height:1.28;';
        return `
        <tr>
            <td style="border:1px solid #000; padding:3.5px 6px; text-align:center; vertical-align:middle;">${esc(row.kode)}</td>
            <td style="border:1px solid #000; padding:3.5px 7px; text-align:left; vertical-align:middle; ${descStyle}">${esc(row.uraian)}</td>
            <td style="border:1px solid #000; padding:3.5px 7px; text-align:right; vertical-align:middle; white-space:nowrap;">${nominal > 0 ? fmtRp(nominal, false) : '-'}</td>
            <td style="border:1px solid #000; padding:3.5px 7px; text-align:right; vertical-align:middle; white-space:nowrap;">${fmtPctId(pct)}</td>
        </tr>`;
    }).join('');

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; color:#000; font-size:9.2pt; padding:14mm 15mm;">
        <div style="text-align:center; font-weight:bold; font-size:10.5pt; line-height:1.45; margin-bottom:10px;">
            <div>DAYA SERAP ANGGARAN BIAYA BOSP BERDASARKAN KOMPONEN PENGGUNAAN</div>
            <div>TAHUN ANGGARAN ${esc(r.tahun || sc.tahun || '2026')}</div>
            ${isBkuMode ? '<div style="font-size:8.5pt; font-weight:bold; margin-top:2px;">(BERDASARKAN REALISASI BKU TERIMPOR)</div>' : ''}
        </div>

        <table style="width:100%; border-collapse:collapse; border:1px solid #000; margin-bottom:12px; font-size:9pt;">
            <tbody>
                <tr>
                    <td style="width:14%; padding:2.5px 6px;">NPSN</td>
                    <td style="padding:2.5px 6px;">${esc(sc.npsn || '-')}</td>
                </tr>
                <tr>
                    <td style="padding:2.5px 6px;">Sekolah</td>
                    <td style="padding:2.5px 6px;">${esc(sc.sekolah || '-')}</td>
                </tr>
                <tr>
                    <td style="padding:2.5px 6px;">Kecamatan</td>
                    <td style="padding:2.5px 6px;">${esc(kecDisp)}</td>
                </tr>
                <tr>
                    <td style="padding:2.5px 6px;">Kabupaten</td>
                    <td style="padding:2.5px 6px;">${esc(kabDisp)}</td>
                </tr>
            </tbody>
        </table>

        <table style="width:100%; border-collapse:collapse; font-size:9pt; margin-bottom:18px;">
            <thead>
                <tr style="background:#ffff00;">
                    <th style="width:14%; border:1px solid #000; padding:5px 4px; text-align:center; vertical-align:middle; font-weight:bold;">Kode<br>Komponen</th>
                    <th style="width:52%; border:1px solid #000; padding:5px 6px; text-align:center; vertical-align:middle; font-weight:bold;">Uraian</th>
                    <th style="width:19%; border:1px solid #000; padding:5px 6px; text-align:center; vertical-align:middle; font-weight:bold;">Jumlah</th>
                    <th style="width:15%; border:1px solid #000; padding:5px 6px; text-align:center; vertical-align:middle; font-weight:bold;">Persentase</th>
                </tr>
            </thead>
            <tbody>
                ${tableRowsHtml}
                <tr style="background:#00b050; font-weight:bold;">
                    <td style="border:1px solid #000; padding:5px 6px;">&nbsp;</td>
                    <td style="border:1px solid #000; padding:5px 7px; text-align:right; vertical-align:middle;">Jumlah</td>
                    <td style="border:1px solid #000; padding:5px 7px; text-align:right; vertical-align:middle; white-space:nowrap;">${grandTotal > 0 ? fmtRp(grandTotal, false) : '-'}</td>
                    <td style="border:1px solid #000; padding:5px 7px; text-align:center; vertical-align:middle; white-space:nowrap;">${fmtPctId(grandPct)}</td>
                </tr>
            </tbody>
        </table>

        <table style="width:100%; border-collapse:collapse; font-size:9.2pt; margin-top:6px;">
            <tbody>
                <tr>
                    <td style="width:56%; vertical-align:top; padding:0;">
                        <div>&nbsp;</div>
                        <div>Kepala Sekolah,</div>
                        <div style="height:56px;"></div>
                        <div style="font-weight:bold;">${esc(ks.nama)}</div>
                        <div style="font-weight:bold;">${esc(ks.nip)}</div>
                    </td>
                    <td style="width:44%; vertical-align:top; padding:0; padding-left:20px;">
                        <div>${esc(kotaTtd)}, ${esc(tglTtdStr)}</div>
                        <div>Bendahara,</div>
                        <div style="height:56px;"></div>
                        <div style="font-weight:bold;">${esc(bend.nama)}</div>
                        <div style="font-weight:bold;">${esc(bend.nip)}</div>
                    </td>
                </tr>
            </tbody>
        </table>

        <div style="margin-top:20px; font-size:9.2pt; line-height:1.4;">
            <div>Telah diverifikasi</div>
            <div>Tanggal : ${esc(tglVerifStr)}</div>
            <div>Pengawas Bina,</div>
            ${r.pengawasNama ? `<div style="height:46px;"></div><div style="font-weight:bold;">${esc(r.pengawasNama)}</div>${r.pengawasNip ? `<div style="font-weight:bold;">${esc(r.pengawasNip)}</div>` : ''}` : ''}
        </div>
    </div>`;
}

function renderRkas12PrintPreview() {
    const el = document.getElementById('render-rkas12-preview');
    if (!el) return;
    el.innerHTML = buildRkas12DocHtml('doc-screen-card');
}

function printRkas12Doc() {
    const r = ensureRkas12State();
    executePrintDirect(buildRkas12DocHtml(), 'portrait', `Daya Serap 12 Komponen BOSP TA ${r.tahun || '2026'}`);
}

function parseRkasPdfMoneyToken(str) {
    const s = String(str || '').trim();
    if (!s) return null;
    if (s === '-') return 0;
    if (/^0$/.test(s)) return 0;
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) return parseIdNumber(s);
    return null;
}

function splitLevel2OpModNumbers(nums) {
    if (!nums || nums.length === 0) return { total: 0, op: 0, mod: 0 };
    const total = Math.max(0, Math.round(Number(nums[0]) || 0));
    if (nums.length >= 3) {
        let opSum = 0;
        let modSum = 0;
        for (let k = 1; k + 1 < nums.length; k += 2) {
            opSum += Math.max(0, Math.round(Number(nums[k]) || 0));
            modSum += Math.max(0, Math.round(Number(nums[k + 1]) || 0));
        }
        if (opSum + modSum === total) return { total, op: opSum, mod: modSum };
    }
    return { total, op: total, mod: 0 };
}

async function extractRkas12FromPdf(arrayBuffer) {
    if (typeof pdfjsLib === 'undefined') throw new Error('Library PDF.js belum termuat (periksa koneksi internet).');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    const acc = {};
    BOSP_12_KOMPONEN_MASTER.forEach(k => { acc[k.kode] = { op: 0, mod: 0, refs: [] }; });
    let foundLevel2Count = 0;
    let detectedPagu = 0;
    let detectedTahun = '';

    for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        const items = tc.items
            .filter(it => it.str && it.str.trim() !== '')
            .map(it => ({ str: it.str.trim(), x: it.transform[4], y: it.transform[5], w: it.width || 0 }));
        if (!items.length) continue;

        const lines = [];
        items.sort((a, b) => Math.abs(b.y - a.y) > 3.5 ? b.y - a.y : a.x - b.x);
        items.forEach(it => {
            const last = lines[lines.length - 1];
            if (last && Math.abs(last.y - it.y) <= 3.5) last.items.push(it);
            else lines.push({ y: it.y, items: [it] });
        });

        let jumlahColX = vp.width * 0.36;
        lines.forEach(ln => {
            ln.items.sort((a, b) => a.x - b.x);
            const fullText = ln.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
            if (!detectedTahun) {
                const ym = fullText.match(/TAHUN\s+ANGGARAN\s*[:\-]?\s*(20\d{2})/i);
                if (ym) detectedTahun = ym[1];
            }
            const jmlToken = ln.items.find(it => /^Jumlah$/i.test(it.str) && it.x > vp.width * 0.28);
            if (jmlToken && ln.items.some(it => /Operasi|BOSP/i.test(it.str))) {
                jumlahColX = Math.min(jumlahColX, jmlToken.x - 24);
            }
            if (!detectedPagu && p <= 3 && /\bBOSP\s+Reguler\b/i.test(fullText) && !/Komponen/i.test(fullText)) {
                const pNums = ln.items.filter(it => it.x >= jumlahColX - 20).map(it => parseRkasPdfMoneyToken(it.str)).filter(v => v !== null && v > 0);
                if (pNums.length > 0 && pNums[0] >= 1000000) detectedPagu = pNums[0];
            }

            const hasLevel3OrRek = ln.items.some(it => /^\d{1,2}\.\d{2}\.\d{2}\.?$/.test(it.str) || /^5\.\d+\.\d{2}\./.test(it.str));
            if (hasLevel3OrRek) return;

            const lvl2Token = ln.items.find(it => it.x < vp.width * 0.25 && /^\d{2}\.\d{2}\.?$/.test(it.str));
            if (!lvl2Token) return;

            const parts = lvl2Token.str.match(/^(\d{2})\.(\d{2})\.?$/);
            if (!parts) return;
            const kompKode = parts[2];
            if (!acc[kompKode]) return;

            const numTokens = ln.items.filter(it => it.x >= jumlahColX - 18).map(it => parseRkasPdfMoneyToken(it.str)).filter(v => v !== null);
            if (!numTokens.length) return;

            const split = splitLevel2OpModNumbers(numTokens);
            acc[kompKode].op += split.op;
            acc[kompKode].mod += split.mod;
            acc[kompKode].refs.push(`${parts[1]}.${parts[2]}. (${fmtRp(split.total)})`);
            foundLevel2Count++;
        });
    }

    if (foundLevel2Count === 0) {
        throw new Error('Tidak ditemukan baris sub-program Level-2 (format XX.YY.) pada PDF RKAS ini.');
    }
    return { acc, detectedPagu, detectedTahun, matchedRows: foundLevel2Count };
}

function extractRkas12FromMatrix(aoa) {
    const acc = {};
    BOSP_12_KOMPONEN_MASTER.forEach(k => { acc[k.kode] = { op: 0, mod: 0, refs: [] }; });
    let matchedLevel2 = 0;
    let detectedPagu = 0;
    let detectedTahun = '';

    aoa.forEach(row => {
        if (!Array.isArray(row)) return;
        const cells = row.map(c => String(c ?? '').trim());
        const joined = cells.join(' ');
        if (!detectedTahun) {
            const ym = joined.match(/TAHUN\s+ANGGARAN\s*[:\-]?\s*(20\d{2})/i);
            if (ym) detectedTahun = ym[1];
        }
        if (!detectedPagu && /\bBOSP\s+Reguler\b/i.test(joined)) {
            for (let i = 0; i < row.length; i++) {
                const val = parseIdNumber(row[i]);
                if (val >= 1000000) { detectedPagu = val; break; }
            }
        }

        const hasRek = cells.some(c => /^5\.\d+\.\d{2}\./.test(c) || /^\d{1,2}\.\d{2}\.\d{2}\.?$/.test(c));
        if (hasRek) return;

        const codeIdx = cells.findIndex((c, idx) => idx <= 4 && /^\d{2}\.\d{2}\.?$/.test(c));
        if (codeIdx >= 0) {
            const m = cells[codeIdx].match(/^(\d{2})\.(\d{2})\.?$/);
            const kompKode = m ? m[2] : '';
            if (!acc[kompKode]) return;
            const nums = [];
            for (let i = codeIdx + 1; i < row.length; i++) {
                const raw = row[i];
                if (raw === '' || raw === null || typeof raw === 'undefined') continue;
                if (typeof raw === 'number') nums.push(Math.max(0, Math.round(raw)));
                else if (/^(?:-|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+)$/.test(String(raw).trim())) nums.push(parseIdNumber(raw));
            }
            if (!nums.length) return;
            const split = splitLevel2OpModNumbers(nums);
            acc[kompKode].op += split.op;
            acc[kompKode].mod += split.mod;
            acc[kompKode].refs.push(`${m[1]}.${m[2]}. (${fmtRp(split.total)})`);
            matchedLevel2++;
        }
    });

    if (matchedLevel2 > 0) return { acc, detectedPagu, detectedTahun, matchedRows: matchedLevel2 };

    let matchedSummary = 0;
    aoa.forEach(row => {
        if (!Array.isArray(row)) return;
        const cells = row.map(c => String(c ?? '').trim());
        const codeIdx = cells.findIndex((c, idx) => idx <= 2 && /^(0?[1-9]|1[0-2])$/.test(c));
        if (codeIdx < 0) return;
        const kompKode = cells[codeIdx].padStart(2, '0');
        const nums = [];
        for (let i = codeIdx + 1; i < row.length; i++) {
            const raw = row[i];
            if (typeof raw === 'number' && raw >= 100) nums.push(Math.round(raw));
            else if (typeof raw === 'string' && /^\d{1,3}(\.\d{3})+$/.test(raw.trim())) nums.push(parseIdNumber(raw));
        }
        if (!nums.length) return;
        const val = nums[0];
        acc[kompKode].op += val;
        acc[kompKode].refs.push(`Ringkasan Tabel (${fmtRp(val)})`);
        matchedSummary++;
    });

    if (matchedSummary === 0) {
        throw new Error('Tidak ditemukan data RKAS Level-2 (XX.YY.) maupun tabel 12 Komponen (01-12) pada file Excel/CSV.');
    }
    return { acc, detectedPagu, detectedTahun, matchedRows: matchedSummary };
}

async function handleRkas12FileUpload(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    try {
        if (typeof routeSmartArkasUpload === 'function') {
            toast(`Memindai file "${file.name}"...`, 'info');
            await routeSmartArkasUpload(file, 'rkas');
            return;
        }
        toast(`Membaca file RKAS "${file.name}"...`, 'info');
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        let res;
        let rincianRes = null;
        const buf = await file.arrayBuffer();
        if (ext === 'pdf') {
            res = await extractRkas12FromPdf(buf.slice(0));
            if (typeof extractRkasRincianFromPdf === 'function') {
                try { rincianRes = await extractRkasRincianFromPdf(buf.slice(0)); } catch (e) {}
            }
        } else if (['xlsx', 'xls', 'csv'].includes(ext)) {
            if (typeof XLSX === 'undefined') throw new Error('Library SheetJS (XLSX) belum termuat.');
            const wb = XLSX.read(buf, { type: 'array' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            res = extractRkas12FromMatrix(aoa);
            if (typeof extractRkasRincianFromMatrix === 'function') {
                try { rincianRes = extractRkasRincianFromMatrix(aoa); } catch (e) {}
            }
        } else {
            throw new Error('Format file harus .pdf, .xlsx, .xls, atau .csv');
        }

        const r = ensureRkas12State();
        let parsedTotal = 0;
        r.items.forEach(it => {
            const d = res.acc[it.kode] || { op: 0, mod: 0, refs: [] };
            it.operasi = d.op;
            it.modal = d.mod;
            it.rincian = d.refs.length ? d.refs.join(' + ') : 'Tidak ada alokasi pada file RKAS';
            parsedTotal += (d.op + d.mod);
        });
        if (res.detectedPagu > 0) r.pagu = res.detectedPagu;
        else if (parsedTotal > 0) r.pagu = parsedTotal;
        if (res.detectedTahun) r.tahun = res.detectedTahun;
        r.sourceLabel = `Impor: ${file.name}`;
        if (rincianRes && Array.isArray(rincianRes.items) && rincianRes.items.length > 0) {
            appState.rkasRincian = {
                tahun: r.tahun,
                pagu: r.pagu,
                sourceLabel: `File: ${file.name}`,
                hasMonthlyColumns: Boolean(rincianRes.hasMonthlyColumns),
                monthlyTargets: appState.rkasRincian?.monthlyTargets || {},
                kegiatan: rincianRes.kegiatan || [],
                items: rincianRes.items
            };
        }
        saveState();
        renderRkas12View();
        if (typeof renderRkasReconcileSummaryBanner === 'function') renderRkasReconcileSummaryBanner();
        if (typeof renderRkasReconcileView === 'function') renderRkasReconcileView();
        toast(`Berhasil memetakan ${res.matchedRows} baris ke 12 Komponen BOSP (Total ${fmtRp(parsedTotal)}).`, 'success');
    } catch (err) {
        toast('Gagal mengimpor RKAS: ' + err.message, 'error');
    } finally {
        if (inputEl) inputEl.value = '';
    }
}

async function exportRkas12ToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat. Pastikan koneksi internet aktif.', 'error');
        return;
    }
    try {
        toast('Menyusun file Excel 12 Komponen BOSP (.xlsx)...', 'info');
        const data = getRkas12Analytics();
        const { r, rows, pagu, totalOp, totalMod, totalRkas, totalBku } = data;
        const sc = appState.school || {};
        const ks = getKepalaSekolahForPrint();
        const bend = getBendaharaForPrint();
        const paperCode = getExcelPaperCode();
        const isBkuMode = r.viewMode === 'bku';
        const grandTotal = isBkuMode ? totalBku : totalRkas;
        const denom = pagu > 0 ? pagu : grandTotal;
        const rawKec = String(sc.kecamatan || '').trim();
        const kecDisp = !rawKec ? '-' : (/^kec\.?\s/i.test(rawKec) ? rawKec : `Kec. ${rawKec}`);
        const kabDisp = String(sc.kota || '').replace(/^kabupaten\s+/i, '').trim().toUpperCase() || '-';
        const kotaTtd = String(r.kotaTtd || sc.kota || 'Bandung Barat').replace(/^kabupaten\s+/i, '').trim();
        const tglTtdStr = fmtDateId(r.tglDok) || fmtDateId(new Date().toISOString().slice(0, 10));
        const tglVerifStr = r.tglVerif ? fmtDateId(r.tglVerif) : '................................';
        const thinBorder = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        const wb = new ExcelJS.Workbook();
        const ws1 = wb.addWorksheet('12_KOMPONEN_BOSP', {
            views: [{ showGridLines: false }],
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        ws1.columns = [{ width: 16 }, { width: 52 }, { width: 18 }, { width: 14 }];

        ws1.mergeCells('A1:D1');
        ws1.getCell('A1').value = 'DAYA SERAP ANGGARAN BIAYA BOSP BERDASARKAN KOMPONEN PENGGUNAAN';
        ws1.getCell('A1').font = { name: 'Arial', size: 11, bold: true };
        ws1.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

        ws1.mergeCells('A2:D2');
        ws1.getCell('A2').value = `TAHUN ANGGARAN ${r.tahun || sc.tahun || '2026'}${isBkuMode ? ' (REALISASI BKU)' : ''}`;
        ws1.getCell('A2').font = { name: 'Arial', size: 11, bold: true };
        ws1.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

        const metaRows = [
            ['NPSN', sc.npsn || '-'],
            ['Sekolah', sc.sekolah || '-'],
            ['Kecamatan', kecDisp],
            ['Kabupaten', kabDisp]
        ];
        metaRows.forEach((mr, idx) => {
            const rowNum = 3 + idx;
            ws1.mergeCells(`B${rowNum}:D${rowNum}`);
            const cA = ws1.getCell(rowNum, 1);
            const cB = ws1.getCell(rowNum, 2);
            cA.value = mr[0];
            cB.value = mr[1];
            cA.font = { name: 'Arial', size: 10 };
            cB.font = { name: 'Arial', size: 10 };
            for (let col = 1; col <= 4; col++) {
                const cell = ws1.getCell(rowNum, col);
                cell.border = {
                    top: idx === 0 ? { style: 'thin' } : undefined,
                    bottom: idx === metaRows.length - 1 ? { style: 'thin' } : undefined,
                    left: col === 1 ? { style: 'thin' } : undefined,
                    right: col === 4 ? { style: 'thin' } : undefined
                };
            }
        });
        ws1.getRow(7).height = 8;

        const hdrRowNum = 8;
        const yellowFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
        ['Kode Komponen', 'Uraian', 'Jumlah', 'Persentase'].forEach((h, i) => {
            const c = ws1.getCell(hdrRowNum, i + 1);
            c.value = h;
            c.font = { name: 'Arial', size: 10, bold: true };
            c.fill = yellowFill;
            c.border = thinBorder;
            c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        });
        ws1.getRow(hdrRowNum).height = 28;

        rows.forEach((row, idx) => {
            const rNum = 9 + idx;
            const val = isBkuMode ? row.bkuJumlah : row.jumlahRkas;
            const pctDec = denom > 0 ? val / denom : 0;
            ws1.getRow(rNum).height = 22;

            const c1 = ws1.getCell(rNum, 1);
            c1.value = row.kode;
            c1.font = { name: 'Arial', size: 10 };
            c1.border = thinBorder;
            c1.alignment = { horizontal: 'center', vertical: 'middle' };

            const c2 = ws1.getCell(rNum, 2);
            c2.value = row.uraian;
            c2.font = { name: 'Arial', size: (row.kode === '10' || row.kode === '11') ? 8.5 : 10 };
            c2.border = thinBorder;
            c2.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };

            const c3 = ws1.getCell(rNum, 3);
            c3.value = val;
            c3.numFmt = '#,##0;-#,##0;"-"';
            c3.font = { name: 'Arial', size: 10 };
            c3.border = thinBorder;
            c3.alignment = { horizontal: 'right', vertical: 'middle' };

            const c4 = ws1.getCell(rNum, 4);
            const pctFormula = pagu > 0 ? `IF(${pagu}>0,C${rNum}/${pagu},0)` : `IF($C$21>0,C${rNum}/$C$21,0)`;
            c4.value = { formula: pctFormula, result: pctDec };
            c4.numFmt = '0.00%';
            c4.font = { name: 'Arial', size: 10 };
            c4.border = thinBorder;
            c4.alignment = { horizontal: 'right', vertical: 'middle' };
        });

        const totRowNum = 21;
        const greenFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00B050' } };
        ws1.getRow(totRowNum).height = 22;
        [1, 2, 3, 4].forEach(col => {
            const c = ws1.getCell(totRowNum, col);
            c.fill = greenFill;
            c.border = thinBorder;
            c.font = { name: 'Arial', size: 10, bold: true };
        });
        ws1.getCell(totRowNum, 2).value = 'Jumlah';
        ws1.getCell(totRowNum, 2).alignment = { horizontal: 'right', vertical: 'middle' };
        ws1.getCell(totRowNum, 3).value = { formula: 'SUM(C9:C20)', result: grandTotal };
        ws1.getCell(totRowNum, 3).numFmt = '#,##0;-#,##0;"-"';
        ws1.getCell(totRowNum, 3).alignment = { horizontal: 'right', vertical: 'middle' };
        ws1.getCell(totRowNum, 4).value = { formula: 'SUM(D9:D20)', result: denom > 0 ? grandTotal / denom : 0 };
        ws1.getCell(totRowNum, 4).numFmt = '0.00%';
        ws1.getCell(totRowNum, 4).alignment = { horizontal: 'center', vertical: 'middle' };

        const sigStart = 23;
        ws1.getCell(sigStart, 1).value = 'Kepala Sekolah,';
        ws1.getCell(sigStart, 1).font = { name: 'Arial', size: 10 };
        ws1.getCell(sigStart - 1, 3).value = `${kotaTtd}, ${tglTtdStr}`;
        ws1.getCell(sigStart - 1, 3).font = { name: 'Arial', size: 10 };
        ws1.getCell(sigStart, 3).value = 'Bendahara,';
        ws1.getCell(sigStart, 3).font = { name: 'Arial', size: 10 };

        ws1.getCell(sigStart + 4, 1).value = ks.nama;
        ws1.getCell(sigStart + 4, 1).font = { name: 'Arial', size: 10, bold: true };
        ws1.getCell(sigStart + 5, 1).value = ks.nip;
        ws1.getCell(sigStart + 5, 1).font = { name: 'Arial', size: 10, bold: true };

        ws1.getCell(sigStart + 4, 3).value = bend.nama;
        ws1.getCell(sigStart + 4, 3).font = { name: 'Arial', size: 10, bold: true };
        ws1.getCell(sigStart + 5, 3).value = bend.nip;
        ws1.getCell(sigStart + 5, 3).font = { name: 'Arial', size: 10, bold: true };

        ws1.getCell(sigStart + 7, 1).value = 'Telah diverifikasi';
        ws1.getCell(sigStart + 7, 1).font = { name: 'Arial', size: 10 };
        ws1.getCell(sigStart + 8, 1).value = `Tanggal : ${tglVerifStr}`;
        ws1.getCell(sigStart + 8, 1).font = { name: 'Arial', size: 10 };
        ws1.getCell(sigStart + 9, 1).value = 'Pengawas Bina,';
        ws1.getCell(sigStart + 9, 1).font = { name: 'Arial', size: 10 };
        if (r.pengawasNama) {
            ws1.getCell(sigStart + 13, 1).value = r.pengawasNama;
            ws1.getCell(sigStart + 13, 1).font = { name: 'Arial', size: 10, bold: true };
        }
        if (r.pengawasNip) {
            ws1.getCell(sigStart + 14, 1).value = r.pengawasNip;
            ws1.getCell(sigStart + 14, 1).font = { name: 'Arial', size: 10, bold: true };
        }

        const ws2 = wb.addWorksheet('ANALISIS_RKAS_VS_BKU', {
            views: [{ showGridLines: true }],
            pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        ws2.columns = [
            { width: 8 }, { width: 42 }, { width: 16 }, { width: 16 }, { width: 16 },
            { width: 11 }, { width: 16 }, { width: 11 }, { width: 16 }, { width: 46 }
        ];
        ws2.mergeCells('A1:J1');
        ws2.getCell('A1').value = `ANALISIS 12 KOMPONEN BOSP (RKAS VS REALISASI BKU) TA ${r.tahun || '2026'} - ${sc.sekolah || ''}`;
        ws2.getCell('A1').font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
        ws2.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D5DA6' } };
        ws2.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
        ws2.getRow(1).height = 24;

        ws2.mergeCells('A2:J2');
        ws2.getCell('A2').value = `Pagu BOSP Reguler: ${fmtRp(pagu)} | Sumber Data: ${r.sourceLabel || '-'}`;
        ws2.getCell('A2').font = { name: 'Calibri', size: 10, bold: true };
        ws2.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

        const hdrFill2 = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
        ['Kode', 'Komponen Penggunaan BOSP', 'Operasi RKAS', 'Modal RKAS', 'Jumlah RKAS', '% RKAS', 'Realisasi BKU', '% Serap', 'Sisa Anggaran', 'Rincian Kode Kegiatan'].forEach((h, i) => {
            const c = ws2.getCell(4, i + 1);
            c.value = h;
            c.font = { name: 'Calibri', size: 10, bold: true };
            c.fill = hdrFill2;
            c.border = thinBorder;
            c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        });
        ws2.getRow(4).height = 24;

        rows.forEach((row, idx) => {
            const rn = 5 + idx;
            const vals = [row.kode, row.uraian, row.operasi, row.modal, null, null, row.bkuJumlah, null, null, row.rincian];
            vals.forEach((v, i) => {
                const cell = ws2.getCell(rn, i + 1);
                cell.font = { name: 'Calibri', size: 10 };
                cell.border = thinBorder;
                if (i === 4) {
                    cell.value = { formula: `C${rn}+D${rn}`, result: row.jumlahRkas };
                    cell.numFmt = '#,##0';
                } else if (i === 5) {
                    cell.value = { formula: pagu > 0 ? `E${rn}/${pagu}` : `IF($E$17>0,E${rn}/$E$17,0)`, result: pagu > 0 ? row.jumlahRkas / pagu : (totalRkas > 0 ? row.jumlahRkas / totalRkas : 0) };
                    cell.numFmt = '0.00%';
                } else if (i === 7) {
                    cell.value = { formula: pagu > 0 ? `G${rn}/${pagu}` : `IF($E$17>0,G${rn}/$E$17,0)`, result: pagu > 0 ? row.bkuJumlah / pagu : 0 };
                    cell.numFmt = '0.00%';
                } else if (i === 8) {
                    cell.value = { formula: `E${rn}-G${rn}`, result: row.sisa };
                    cell.numFmt = '#,##0';
                } else {
                    cell.value = v;
                    if ([2, 3, 6].includes(i)) cell.numFmt = '#,##0';
                    if (i === 0) cell.alignment = { horizontal: 'center', vertical: 'middle' };
                    else if (i === 1 || i === 9) cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                }
            });
        });

        const tRow2 = 17;
        ws2.mergeCells(`A${tRow2}:B${tRow2}`);
        ws2.getCell(tRow2, 1).value = 'JUMLAH TOTAL';
        ws2.getCell(tRow2, 1).alignment = { horizontal: 'right', vertical: 'middle' };
        const tMap2 = {
            3: { formula: 'SUM(C5:C16)', result: totalOp, fmt: '#,##0' },
            4: { formula: 'SUM(D5:D16)', result: totalMod, fmt: '#,##0' },
            5: { formula: 'SUM(E5:E16)', result: totalRkas, fmt: '#,##0' },
            6: { formula: 'SUM(F5:F16)', result: pagu > 0 ? totalRkas / pagu : 1, fmt: '0.00%' },
            7: { formula: 'SUM(G5:G16)', result: totalBku, fmt: '#,##0' },
            8: { formula: 'SUM(H5:H16)', result: pagu > 0 ? totalBku / pagu : 0, fmt: '0.00%' },
            9: { formula: 'SUM(I5:I16)', result: totalRkas - totalBku, fmt: '#,##0' }
        };
        for (let col = 1; col <= 10; col++) {
            const c = ws2.getCell(tRow2, col);
            c.font = { name: 'Calibri', size: 10, bold: true };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
            c.border = thinBorder;
            if (tMap2[col]) {
                c.value = { formula: tMap2[col].formula, result: tMap2[col].result };
                c.numFmt = tMap2[col].fmt;
            }
        }

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const cleanSek = (sc.sekolah || 'Sekolah').replace(/[^a-zA-Z0-9_-]/g, '_');
        a.download = `Daya_Serap_12_Komponen_BOSP_${r.tahun || '2026'}_${cleanSek}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('File Excel 12 Komponen BOSP (.xlsx) berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel 12 Komponen: ' + err.message, 'error');
    }
}
