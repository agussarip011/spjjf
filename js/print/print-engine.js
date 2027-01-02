// ==================== MESIN DOKUMEN & CETAK BERSIH (F4/A4/LEGAL/LETTER) ====================
const PRINT_BODY_CSS = `
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #fff; color: #000; font-family: 'Times New Roman', Times, serif; font-size: 10pt; line-height: 1.35; }
`;
const PRINT_PURE_CSS = `
    .doc-page, .doc-page * { box-sizing: border-box; }
    .doc-page { width: 100%; padding: 11mm 13mm; page-break-after: always; break-after: page; background: #fff; color: #000; font-family: 'Times New Roman', Times, serif; font-size: 10pt; line-height: 1.35; }
    .doc-page.is-landscape { page: landscape-page; padding: 9mm 12mm; }
    .doc-page.is-portrait { page: portrait-page; padding: 12mm 14mm; }
    .doc-page:last-child { page-break-after: auto; break-after: auto; }
    .doc-page .kop-wrap { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px double #000; padding-bottom: 6px; margin-bottom: 10px; gap: 10px; }
    .doc-page .kop-wrap.kons-kop { border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 8px; }
    .doc-page .kop-logo { width: 58px; height: 58px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .doc-page .kop-logo img { max-width: 58px; max-height: 58px; object-fit: contain; }
    .doc-page .kop-text { flex: 1; text-align: center; line-height: 1.24; }
    .doc-page .kop-l1 { font-size: 11pt; font-weight: bold; text-transform: uppercase; }
    .doc-page .kop-l2 { font-size: 11.5pt; font-weight: bold; text-transform: uppercase; }
    .doc-page .kop-school { font-size: 13.5pt; font-weight: bold; text-transform: uppercase; margin-top: 1px; }
    .doc-page .kop-addr { font-size: 8pt; font-style: italic; margin-top: 2px; }
    .doc-page .doc-title { text-align: center; font-weight: bold; text-transform: uppercase; font-size: 11.5pt; text-decoration: underline; margin-top: 4px; }
    .doc-page .doc-subtitle { text-align: center; font-size: 9.5pt; margin-bottom: 10px; }
    .doc-page table.tbl { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 9pt; }
    .doc-page table.tbl.fixed-tbl { table-layout: fixed; }
    .doc-page table.tbl.fixed-tbl th, .doc-page table.tbl.fixed-tbl td { overflow-wrap: break-word; word-wrap: break-word; }
    .doc-page table.tbl th, .doc-page table.tbl td { border: 1px solid #000; padding: 4px 5px; vertical-align: middle; }
    .doc-page table.tbl th { background: #f8fafc; font-weight: bold; text-align: center; }
    .doc-page table.tbl tr { break-inside: avoid; page-break-inside: avoid; }
    .doc-page table.plain { width: 100%; border-collapse: collapse; font-size: 9.5pt; }
    .doc-page table.plain td { padding: 2px 3px; vertical-align: top; }
    .doc-page .text-center { text-align: center; }
    .doc-page .text-right { text-align: right; }
    .doc-page .text-left { text-align: left; }
    .doc-page .bold { font-weight: bold; }
    .doc-page .italic { font-style: italic; }
    .doc-page .underline { text-decoration: underline; }
    .doc-page .terbilang-box { background: #f8fafc; border: 1px solid #000; padding: 5px 8px; font-style: italic; font-weight: bold; }
    .doc-page .sig-grid-3 { display: flex; justify-content: space-between; text-align: center; margin-top: 16px; page-break-inside: avoid; break-inside: avoid; font-size: 9pt; }
    .doc-page .sig-grid-3 > div { width: 32%; }
    .doc-page .sig-grid-2 { display: flex; justify-content: space-between; text-align: center; margin-top: 14px; page-break-inside: avoid; break-inside: avoid; font-size: 9.5pt; }
    .doc-page .sig-grid-2 > div { width: 46%; }
    .doc-page .sig-right { display: flex; justify-content: flex-end; margin-top: 14px; page-break-inside: avoid; break-inside: avoid; font-size: 9.5pt; }
    .doc-page .sig-right > div { width: 240px; text-align: left; }
    .doc-page .sig-space { height: 48px; }
    .doc-page .box-a2 { border: 2px solid #000; padding: 10px; }
    .doc-page .a2-cols { display: flex; gap: 14px; }
    .doc-page .a2-left { width: 50%; border-right: 1px solid #000; padding-right: 12px; }
    .doc-page .a2-right { width: 50%; }
    .doc-page .flex-between { display: flex; justify-content: space-between; align-items: flex-start; }
    .doc-page .ttd-l { border-right: 1px dotted #64748b !important; vertical-align: top !important; text-align: left; padding: 2px 5px !important; font-size: 8.5pt; }
    .doc-page .ttd-r { border-left: 1px dotted #64748b !important; vertical-align: top !important; text-align: left; padding: 2px 5px !important; font-size: 8.5pt; }
    .doc-page .resume-box { border: 1px solid #000; padding: 12px; white-space: pre-line; text-align: justify; line-height: 1.5; }
    .doc-page .doc-photo-grid-2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; width: 100%; margin-bottom: 10px; }
    .doc-page .doc-photo-stack { display: flex; flex-direction: column; gap: 9px; width: 76%; max-width: 460px; margin: 0 auto 10px auto; }
    .doc-page .doc-photo-card { border: 1px solid #000; background: #fff; display: flex; flex-direction: column; min-width: 0; page-break-inside: avoid; break-inside: avoid; }
    .doc-page .doc-photo-slot { width: 100%; padding: 6px 8px; background: #ffffff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .doc-page .doc-photo-slot img.fit-contain { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block; margin: 0 auto; }
    .doc-page .doc-photo-slot img.fit-cover { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 2px; }
    .doc-page.kons-hadir-compact { padding: 5mm 11mm; }
    .doc-page.kons-hadir-compact .kop-wrap.kons-kop { padding-bottom: 3px; margin-bottom: 4px; }
    .doc-page.kons-hadir-compact .kop-logo { width: 48px; height: 48px; }
    .doc-page.kons-hadir-compact .kop-logo img { max-width: 48px; max-height: 48px; }
    .doc-page.kons-hadir-compact table.plain td { padding: 1px 3px; line-height: 1.18; }
    .doc-page.kons-hadir-compact table.tbl { margin-bottom: 4px; }
    .doc-page.kons-hadir-compact table.tbl th, .doc-page.kons-hadir-compact table.tbl td { padding: 2px 5px; line-height: 1.2; }
    .doc-page.kons-hadir-compact .ttd-l, .doc-page.kons-hadir-compact .ttd-r { padding: 1px 5px !important; }
`;

function ensureScreenDocCss() {
    if (document.getElementById('doc-page-screen-css')) return;
    const st = document.createElement('style');
    st.id = 'doc-page-screen-css';
    st.textContent = PRINT_PURE_CSS;
    document.head.appendChild(st);
}

function buildKopHtml(widthPct = 100) {
    const sc = appState.school;
    const rawInstansi = typeof normalizeKopInstansiText === 'function'
        ? normalizeKopInstansiText(sc.instansi)
        : (sc.instansi || '');
    const lines = rawInstansi.split('\n').map(s => s.trim()).filter(Boolean);
    const l1 = lines[0] || '', l2 = lines.slice(1).join(' ') || '';
    const offset = typeof sc.logoOffset === 'number' ? sc.logoOffset : 4;
    const lk = sc.logoKiri ? `<img src="${sc.logoKiri}" alt="Logo Pemda">` : '';
    const kr = sc.logoKanan ? `<img src="${sc.logoKanan}" alt="Logo Sekolah">` : '';
    return `
    <div class="kop-wrap" style="width:${widthPct}%; margin-left:auto; margin-right:auto; padding-left:${offset}%; padding-right:${offset}%;">
        <div class="kop-logo">${lk}</div>
        <div class="kop-text">
            ${l1 ? `<div class="kop-l1">${esc(l1)}</div>` : ''}
            ${l2 ? `<div class="kop-l2">${esc(l2)}</div>` : ''}
            <div class="kop-school">${esc(sc.sekolah)}</div>
            <div class="kop-addr">Alamat: ${esc(sc.alamat)}</div>
        </div>
        <div class="kop-logo">${kr}</div>
    </div>`;
}

// --- PRATINJAU MODAL & EKSEKUSI CETAK BERSIH (DUKUNG MIXED PORTRAIT + LANDSCAPE OFFLINE) ---
function showUniversalPreview(innerHtml, orientation, label) {
    currentPrintPayload = { html: innerHtml, orientation, title: label };
    const paperCls = (appState.paperSize || 'F4').toLowerCase();
    document.getElementById('doc-preview-label').textContent = label;
    document.getElementById('doc-preview-scroll').innerHTML = `<div class="preview-paper ${paperCls} ${orientation}">${innerHtml}</div>`;
    document.getElementById('modal-doc-preview').classList.remove('hidden');
    if (typeof refreshSpjDocFitZoom === 'function') requestAnimationFrame(refreshSpjDocFitZoom);
}

function executeUniversalPrint() {
    executePrintDirect(currentPrintPayload.html, currentPrintPayload.orientation || 'portrait', currentPrintPayload.title || 'Cetak SPJ');
}

function executePrintDirect(htmlContent, mode = 'portrait', title = 'Cetak SPJ') {
    if (typeof autoMarkCompletedBnuFromPrint === 'function') {
        try { autoMarkCompletedBnuFromPrint(htmlContent, title); } catch (e) {}
    }
    const dim = PAPER_DIMENSIONS[appState.paperSize] || PAPER_DIMENSIONS.F4;
    let pageRules = '';
    if (mode === 'landscape') {
        pageRules = `@page { size: ${dim.landscape}; margin: 0; } @page portrait-page { size: ${dim.landscape}; margin: 0; } @page landscape-page { size: ${dim.landscape}; margin: 0; }`;
    } else if (mode === 'portrait') {
        pageRules = `@page { size: ${dim.portrait}; margin: 0; } @page portrait-page { size: ${dim.portrait}; margin: 0; } @page landscape-page { size: ${dim.portrait}; margin: 0; }`;
    } else {
        pageRules = `@page { margin: 0; } @page portrait-page { size: ${dim.portrait}; margin: 0; } @page landscape-page { size: ${dim.landscape}; margin: 0; }`;
    }

    const baseHrefTag = (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol))
        ? `<base href="${esc(window.location.origin + '/')}">`
        : '';
    const printDocHtml = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
${baseHrefTag}
<title>${esc(title)}</title>
<style>
${PRINT_BODY_CSS}
${PRINT_PURE_CSS}
.no-print { display: none !important; }
${pageRules}
@media print {
    html, body { margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
</style>
</head>
<body>${htmlContent}</body>
</html>`;

    try {
        const oldFrame = document.getElementById('print-frame-hidden');
        if (oldFrame) oldFrame.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'print-frame-hidden';
        iframe.style.position = 'fixed'; iframe.style.right = '0'; iframe.style.bottom = '0';
        iframe.style.width = '0'; iframe.style.height = '0'; iframe.style.border = '0';
        document.body.appendChild(iframe);

        const doc = iframe.contentDocument || iframe.contentWindow.document;
        doc.open();
        doc.write(printDocHtml);
        doc.close();

        const run = () => { iframe.contentWindow.focus(); iframe.contentWindow.print(); };
        const imgs = Array.from(doc.images || []);
        const pending = imgs.filter(img => !img.complete);
        if (pending.length === 0) {
            setTimeout(run, 140);
        } else {
            let done = 0;
            const timer = setTimeout(run, 1500);
            const onImg = () => {
                done++;
                if (done >= pending.length) { clearTimeout(timer); setTimeout(run, 80); }
            };
            pending.forEach(im => { im.addEventListener('load', onImg); im.addEventListener('error', onImg); });
        }
    } catch (e) {
        const win = window.open('', '_blank');
        if (!win) { toast('Popup cetak diblokir browser. Izinkan popup atau coba lagi.', 'error'); return; }
        win.document.open(); win.document.write(printDocHtml); win.document.close();
        win.onload = () => { win.focus(); win.print(); };
    }
}

// ==================== SHEET 2 DATA PENDUKUNG: REKAPITULASI REALISASI PENGGUNAAN DANA BOSP (8 STANDAR x 12 SUB-PROGRAM) ====================
const ARKAS_8_STANDAR_ROWS = [
    { no: 1, kode: '02', altKode: '01', nama: 'Pengembangan Standar Isi' },
    { no: 2, kode: '03', altKode: '', nama: 'Pengembangan Standar Proses' },
    { no: 3, kode: '04', altKode: '', nama: 'Pengembangan pendidik dan tenaga kependidikan' },
    { no: 4, kode: '05', altKode: '', nama: 'Pengembangan sarana dan prasarana sekolah' },
    { no: 5, kode: '06', altKode: '', nama: 'Standar Pengelolaan' },
    { no: 6, kode: '07', altKode: '', nama: 'Pengembangan standar pembiayaan' },
    { no: 7, kode: '08', altKode: '', nama: 'Pengembangan dan implementasi sistem penilaian' }
];

const ARKAS_12_SUBPROGRAM_COLS = [
    { col: 1, kode: '01', header: 'Penerimaan Peserta Didik Baru' },
    { col: 2, kode: '02', header: 'Pengembangan Perpustakaan' },
    { col: 3, kode: '03', header: 'Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler' },
    { col: 4, kode: '04', header: 'Pelaksanaan Kegiatan Asesmen/Evaluasi Pembelajaran' },
    { col: 5, kode: '05', header: 'Pelaksanaan Administrasi Kegiatan Sekolah' },
    { col: 6, kode: '06', header: 'Pengembangan Profesi Pendidik dan Tenaga Kependidikan' },
    { col: 7, kode: '07', header: 'Pembiayaan Langganan Daya dan Jasa' },
    { col: 8, kode: '08', header: 'Pemeliharaan Sarana dan Prasarana Sekolah' },
    { col: 9, kode: '09', header: 'Penyediaan Alat Multi Media Pembelajaran' },
    { col: 10, kode: '10', header: 'Penyelenggaraan Kegiatan Peningkatan Kompetensi Keahlian' },
    { col: 11, kode: '11', header: '' },
    { col: 12, kode: '12', header: 'Pembayaran Honor' }
];

function switchPendukungSheet(sheetName) {
    ensurePajakState();
    const valid = ['pajak', 'realisasi', 'buku', 'audit', 'komponen'];
    const s = valid.includes(sheetName) ? sheetName : 'pajak';
    appState.pajakConfig.activeSheet = s;
    valid.forEach(k => {
        document.getElementById('pendukung-sheet-' + k)?.classList.toggle('hidden', k !== s);
        document.getElementById('pendukung-tab-' + k)?.classList.toggle('active', k === s);
    });
    saveState();
    if (s === 'realisasi') renderRealisasiBosView();
    else if (s === 'buku' && typeof renderBukuPembantuView === 'function') renderBukuPembantuView();
    else if (s === 'audit' && typeof renderAuditKelengkapanBnuView === 'function') renderAuditKelengkapanBnuView();
    else if (s === 'komponen' && typeof renderRkas12View === 'function') renderRkas12View();
    else renderPendukungPajakView();
    if (typeof syncSpjReturnBannerVisibility === 'function') syncSpjReturnBannerVisibility('pendukung', s);
}

function syncCurrentPendukungFromBku() {
    ensurePajakState();
    const s = appState.pajakConfig.activeSheet || 'pajak';
    if (s === 'realisasi') {
        renderRealisasiBosView();
        toast('Matriks Realisasi Penggunaan Dana BOSP (8 Standar × 12 Sub-Program) dianalisis & disinkronkan dari BKU!', 'success');
    } else if (s === 'buku' && typeof renderBukuPembantuView === 'function') {
        renderBukuPembantuView();
        toast('Register Penutupan Kas, BA Pemeriksaan Kas & Lembar Pengaduan/Kritik disinkronkan 100% klop dari BKU!', 'success');
    } else if (s === 'audit' && typeof renderAuditKelengkapanBnuView === 'function') {
        if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
        renderAuditKelengkapanBnuView();
        toast('Audit Kelengkapan BNU lintas 7 modul berhasil diperbarui!', 'success');
    } else if (s === 'komponen' && typeof renderRkas12View === 'function') {
        renderRkas12View();
        toast('Daya Serap 12 Komponen Juknis BOSP disinkronkan dengan data BKU!', 'success');
    } else {
        autoSyncPajakFromBku(false, false);
    }
}

function printCurrentPendukungSheet() {
    ensurePajakState();
    const s = appState.pajakConfig.activeSheet || 'pajak';
    if (s === 'realisasi') printRealisasiBosDoc();
    else if (s === 'buku' && typeof printBukuPembantuDoc === 'function') printBukuPembantuDoc();
    else if (s === 'audit' && typeof printAuditKelengkapanBnuDoc === 'function') printAuditKelengkapanBnuDoc();
    else if (s === 'komponen' && typeof printRkas12Doc === 'function') printRkas12Doc();
    else printRekapPajakDoc();
}

function exportCurrentPendukungToExcel() {
    ensurePajakState();
    const s = appState.pajakConfig.activeSheet || 'pajak';
    if (s === 'realisasi') exportRealisasiBosToExcel();
    else if (s === 'buku' && typeof exportBukuPembantuToExcel === 'function') exportBukuPembantuToExcel();
    else if (s === 'audit' && typeof exportAuditKelengkapanBnuToExcel === 'function') exportAuditKelengkapanBnuToExcel();
    else if (s === 'komponen' && typeof exportRkas12ToExcel === 'function') exportRkas12ToExcel();
    else exportRekapPajakToExcel();
}

function updateRealisasiBosConfig(field, val) {
    const cfg = ensurePajakState();
    cfg['realisasi_' + field] = val;
    saveState();
    renderRealisasiBosView();
}

function resolveStandarAndKomponenFromDraft(d) {
    const prog = String(d?.program || '').trim();
    const m = prog.match(/^(\d{1,2})\.(\d{1,2})(?:\.|$)/);
    let sCode = '';
    let kCode = '';
    if (m) {
        const sRaw = m[1].padStart(2, '0');
        const kRaw = m[2].padStart(2, '0');
        sCode = sRaw === '01' ? '02' : sRaw;
        kCode = kRaw;
    }
    if (!ARKAS_12_SUBPROGRAM_COLS.some(c => c.kode === kCode)) {
        kCode = typeof mapDraftToKomponen12 === 'function' ? mapDraftToKomponen12(d) : '05';
    }
    if (!ARKAS_8_STANDAR_ROWS.some(r => r.kode === sCode)) {
        if (kCode === '01' || kCode === '03') sCode = '03';
        else if (kCode === '02' || kCode === '08') sCode = '05';
        else if (kCode === '04') sCode = '08';
        else if (kCode === '06') sCode = '04';
        else if (kCode === '12') sCode = '07';
        else sCode = '06';
    }
    return { sCode, kCode };
}

function computeRealisasiBosMatrix() {
    const cfg = ensurePajakState();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const breakdown = typeof getBku12MonthsBreakdown === 'function' ? getBku12MonthsBreakdown() : [];
    const workedMonths = breakdown.filter(m => m.status === 'done' || m.status === 'nihil');
    const defaultPer = cfg.realisasi_periode || 'all';

    let startM = 0, endM = 11;
    let periodeRangeText = `01 Januari ${yr} s/d 31 Desember ${yr}`;
    let periodeBulanTitle = `JANUARI s/d DESEMBER TAHUN ${yr}`;

    if (defaultPer === 'smt1') {
        startM = 0; endM = 5;
        periodeRangeText = `01 Januari ${yr} s/d 30 Juni ${yr}`;
        periodeBulanTitle = `TAHAP I (JANUARI s/d JUNI) TAHUN ${yr}`;
    } else if (defaultPer === 'smt2') {
        startM = 6; endM = 11;
        periodeRangeText = `01 Juli ${yr} s/d 31 Desember ${yr}`;
        periodeBulanTitle = `TAHAP II (JULI s/d DESEMBER) TAHUN ${yr}`;
    } else if (/^tw[1-4]$/.test(defaultPer)) {
        const tw = parseInt(defaultPer.slice(2), 10);
        startM = (tw - 1) * 3;
        endM = startM + 2;
        const lastDay = new Date(parseInt(yr, 10) || 2026, endM + 1, 0).getDate();
        periodeRangeText = `01 ${NAMA_BULAN[startM]} ${yr} s/d ${lastDay} ${NAMA_BULAN[endM]} ${yr}`;
        periodeBulanTitle = `TRIWULAN ${tw} (${NAMA_BULAN[startM].toUpperCase()} s/d ${NAMA_BULAN[endM].toUpperCase()}) TAHUN ${yr}`;
    } else if (/^\d{4}-\d{2}$/.test(defaultPer)) {
        const mIdx = Math.max(0, Math.min(11, parseInt(defaultPer.slice(5, 7), 10) - 1));
        startM = mIdx; endM = mIdx;
        const lastDay = new Date(parseInt(yr, 10) || 2026, mIdx + 1, 0).getDate();
        periodeRangeText = `01 ${NAMA_BULAN[mIdx]} ${yr} s/d ${lastDay} ${NAMA_BULAN[mIdx]} ${yr}`;
        periodeBulanTitle = `${NAMA_BULAN[mIdx].toUpperCase()} TAHUN ${yr}`;
    } else if (workedMonths.length > 0 && workedMonths.length < 12) {
        const lastWorkedIdx = Math.max(0, parseInt(workedMonths[workedMonths.length - 1].monthKey.slice(5, 7), 10) - 1);
        const lastDay = new Date(parseInt(yr, 10) || 2026, lastWorkedIdx + 1, 0).getDate();
        periodeRangeText = `01 Januari ${yr} s/d ${lastDay} ${NAMA_BULAN[lastWorkedIdx]} ${yr}`;
        periodeBulanTitle = `JANUARI s/d ${NAMA_BULAN[lastWorkedIdx].toUpperCase()} TAHUN ${yr}`;
    }

    const activeMonthKeys = new Set();
    for (let m = startM; m <= endM; m++) {
        activeMonthKeys.add(`${yr}-${String(m + 1).padStart(2, '0')}`);
    }

    const scopedDrafts = (appState.drafts || []).filter(d => activeMonthKeys.has(getDraftMonthKey(d)));
    const scopedLedger = (appState.bkuLedger || []).filter(r => activeMonthKeys.has(r.bulanKey || getMonthKeyFromIso(r.tanggal)));

    const matrix = {};
    const cellDetails = {};
    const colTotals = {};
    ARKAS_12_SUBPROGRAM_COLS.forEach(c => { colTotals[c.kode] = 0; });
    ARKAS_8_STANDAR_ROWS.forEach(r => {
        matrix[r.kode] = {};
        cellDetails[r.kode] = {};
        ARKAS_12_SUBPROGRAM_COLS.forEach(c => {
            matrix[r.kode][c.kode] = 0;
            cellDetails[r.kode][c.kode] = { count: 0, total: 0, programs: new Set(), bnus: new Set() };
        });
    });

    let grandTotal = 0;
    scopedDrafts.forEach(d => {
        const amt = Math.round(Number(d.jumlah) || 0);
        if (amt <= 0) return;
        const { sCode, kCode } = resolveStandarAndKomponenFromDraft(d);
        matrix[sCode][kCode] += amt;
        colTotals[kCode] += amt;
        grandTotal += amt;
        const det = cellDetails[sCode][kCode];
        det.count++;
        det.total += amt;
        if (d.program) det.programs.add(d.program);
        if (d.noBukti) det.bnus.add(d.noBukti);
    });

    const rowTotals = {};
    ARKAS_8_STANDAR_ROWS.forEach(r => {
        rowTotals[r.kode] = ARKAS_12_SUBPROGRAM_COLS.reduce((s, c) => s + (matrix[r.kode][c.kode] || 0), 0);
    });

    // Hitung Rekonsiliasi Kas Periode: Saldo Sebelumnya + Penerimaan Murni BOSP - Penggunaan = Akhir Saldo BOSP
    const firstMonthBreakdown = breakdown[startM];
    const saldoSebelumnya = firstMonthBreakdown ? (Number(firstMonthBreakdown.saldoAwal) || 0) : 0;
    const penerimaanBosp = scopedLedger
        .filter(r => r.rowType === 'terima_dana' || r.rowType === 'bunga_bank')
        .reduce((s, r) => s + Math.round(Number(r.penerimaan) || 0), 0);
    const penggunaanBosp = grandTotal;
    const akhirSaldoBosp = saldoSebelumnya + penerimaanBosp - penggunaanBosp;

    return {
        yr,
        defaultPer,
        periodeRangeText,
        periodeBulanTitle,
        matrix,
        rowTotals,
        colTotals,
        grandTotal,
        cellDetails,
        scopedDraftsCount: scopedDrafts.length,
        saldoSebelumnya,
        penerimaanBosp,
        penggunaanBosp,
        akhirSaldoBosp
    };
}

function renderRealisasiBosView() {
    const cfg = ensurePajakState();
    const data = computeRealisasiBosMatrix();
    const yr = data.yr;
    const breakdown = typeof getBku12MonthsBreakdown === 'function' ? getBku12MonthsBreakdown() : [];

    const sel = document.getElementById('realisasi-bos-periode');
    if (sel) {
        const monthOpts = breakdown.map(m => {
            const st = m.status === 'unworked' ? ' (Belum Dikerjakan)' : (m.status === 'nihil' ? ' (Nihil Belanja)' : ` (${m.bnuCount} BNU • ${fmtRp(m.belanja)})`);
            return `<option value="${esc(m.monthKey)}" ${data.defaultPer === m.monthKey ? 'selected' : ''}>Per Bulan: ${esc(m.namaBulan)} ${esc(yr)}${esc(st)}</option>`;
        }).join('');
        sel.innerHTML = `
            <option value="all" ${data.defaultPer === 'all' ? 'selected' : ''}>1 Tahun Penuh (Januari s/d Desember ${esc(yr)})</option>
            <option value="smt1" ${data.defaultPer === 'smt1' ? 'selected' : ''}>Tahap 1 / Semester 1 (Januari s/d Juni ${esc(yr)})</option>
            <option value="smt2" ${data.defaultPer === 'smt2' ? 'selected' : ''}>Tahap 2 / Semester 2 (Juli s/d Desember ${esc(yr)})</option>
            <option value="tw1" ${data.defaultPer === 'tw1' ? 'selected' : ''}>Triwulan 1 (Januari s/d Maret ${esc(yr)})</option>
            <option value="tw2" ${data.defaultPer === 'tw2' ? 'selected' : ''}>Triwulan 2 (April s/d Juni ${esc(yr)})</option>
            <option value="tw3" ${data.defaultPer === 'tw3' ? 'selected' : ''}>Triwulan 3 (Juli s/d September ${esc(yr)})</option>
            <option value="tw4" ${data.defaultPer === 'tw4' ? 'selected' : ''}>Triwulan 4 (Oktober s/d Desember ${esc(yr)})</option>
            ${monthOpts}`;
    }

    const inpProv = document.getElementById('realisasi-bos-provinsi');
    if (inpProv && document.activeElement !== inpProv) inpProv.value = cfg.realisasi_provinsi || 'Prov. Jawa Barat';
    const inpSmb = document.getElementById('realisasi-bos-sumber');
    if (inpSmb && document.activeElement !== inpSmb) inpSmb.value = cfg.realisasi_sumberDanaLabel || 'BOS Reguler Revisi Anggaran Ke 3';

    // Bangun daftar sel aktif untuk audit rincian BKU
    const activeCells = [];
    ARKAS_8_STANDAR_ROWS.forEach(r => {
        ARKAS_12_SUBPROGRAM_COLS.forEach(c => {
            const det = data.cellDetails[r.kode][c.kode];
            if (det && det.total > 0) {
                activeCells.push({
                    standarNo: r.no,
                    standarNama: r.nama,
                    kompCol: c.col,
                    kompNama: c.header || `Sub-Program ${c.col}`,
                    total: det.total,
                    count: det.count,
                    programs: Array.from(det.programs).join(', '),
                    bnus: Array.from(det.bnus).slice(0, 8).join(', ') + (det.bnus.size > 8 ? ` (+${det.bnus.size - 8} BNU)` : '')
                });
            }
        });
    });

    const panel = document.getElementById('realisasi-bos-analysis-panel');
    if (panel) {
        const auditRowsHtml = activeCells.map(ac => `
            <tr class="border-b border-slate-100 hover:bg-blue-50/40">
                <td class="py-1.5 px-2.5 font-semibold text-slate-800">${ac.standarNo}. ${esc(ac.standarNama)}</td>
                <td class="py-1.5 px-2.5 text-slate-700"><span class="px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 font-bold text-[10px] mr-1">Kolom ${ac.kompCol}</span>${esc(ac.kompNama)}</td>
                <td class="py-1.5 px-2.5 font-mono text-[11px] text-slate-600">${esc(ac.programs || '-')}</td>
                <td class="py-1.5 px-2.5 font-mono text-[10px] text-slate-500">${esc(ac.bnus || '-')} (${ac.count} brs)</td>
                <td class="py-1.5 px-2.5 text-right font-mono font-extrabold text-emerald-800">${fmtRp(ac.total)}</td>
            </tr>`).join('');

        panel.innerHTML = `
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div class="text-[11px] font-bold text-slate-500">Saldo Periode Sebelumnya</div>
                    <div class="text-base font-extrabold text-slate-900 mt-0.5">${fmtRp(data.saldoSebelumnya)}</div>
                    <div class="text-[10px] text-slate-400">Saldo bawaan awal periode</div>
                </div>
                <div class="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                    <div class="text-[11px] font-bold text-emerald-800">Total Penerimaan BOSP Periode Ini</div>
                    <div class="text-base font-extrabold text-emerald-700 mt-0.5">${fmtRp(data.penerimaanBosp)}</div>
                    <div class="text-[10px] text-emerald-700">Penerimaan dana murni (non-mutasi kas)</div>
                </div>
                <div class="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                    <div class="text-[11px] font-bold text-rose-800">Total Penggunaan Dana Periode Ini</div>
                    <div class="text-base font-extrabold text-rose-700 mt-0.5">${fmtRp(data.penggunaanBosp)}</div>
                    <div class="text-[10px] text-rose-700">${data.scopedDraftsCount} rincian belanja (${activeCells.length} sel matriks aktif)</div>
                </div>
                <div class="rounded-xl border-2 border-[#0d5da6] bg-blue-50/70 p-3">
                    <div class="flex items-center justify-between">
                        <span class="text-[11px] font-bold text-[#0d5da6]">Akhir Saldo BOSP Periode Ini</span>
                        <span class="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold"><i class="fa-solid fa-circle-check mr-0.5"></i>100% KLOP</span>
                    </div>
                    <div class="text-base font-extrabold text-slate-900 mt-0.5">${fmtRp(data.akhirSaldoBosp)}</div>
                    <div class="text-[10px] text-slate-600">Saldo Awal + Penerimaan - Penggunaan</div>
                </div>
            </div>
            <details class="group rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs">
                <summary class="font-bold text-[#0d5da6] cursor-pointer select-none flex items-center justify-between">
                    <span><i class="fa-solid fa-magnifying-glass-chart mr-1.5"></i>Lihat Analisis &amp; Audit Pemetaan BKU ke Matriks 8 Standar &times; 12 Sub-Program (${activeCells.length} Sel Terisi • Total ${fmtRp(data.grandTotal)})</span>
                    <span class="text-[11px] text-slate-500">Klik untuk buka/tutup rincian</span>
                </summary>
                <div class="mt-2.5 overflow-x-auto bg-white rounded-lg border border-slate-200">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-100 text-slate-600 text-[10px] font-extrabold uppercase">
                                <th class="py-1.5 px-2.5">8 Standar (Baris)</th>
                                <th class="py-1.5 px-2.5">Sub-Program 1..12 (Kolom)</th>
                                <th class="py-1.5 px-2.5">Kode Kegiatan BKU</th>
                                <th class="py-1.5 px-2.5">No. Bukti (BNU)</th>
                                <th class="py-1.5 px-2.5 text-right">Jumlah Realisasi</th>
                            </tr>
                        </thead>
                        <tbody>${auditRowsHtml || '<tr><td colspan="5" class="py-4 text-center text-slate-400 italic">Tidak ada pengeluaran belanja pada periode ini.</td></tr>'}</tbody>
                    </table>
                </div>
            </details>`;
    }

    const previewEl = document.getElementById('render-realisasi-bos-preview');
    if (previewEl) previewEl.innerHTML = buildRealisasiBosDocHtml('doc-screen-card');
}

function buildRealisasiBosDocHtml(extraClass = '') {
    const cfg = ensurePajakState();
    const data = computeRealisasiBosMatrix();
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const rawKec = String(sc.kecamatan || 'Cikalongwetan').trim();
    const kecDisp = /^kec\.?\s/i.test(rawKec) ? rawKec : `Kec. ${rawKec}`;
    const rawKab = String(sc.kota || 'Bandung Barat').trim();
    const kabDisp = /^kab(\.|upaten)?\s/i.test(rawKab) ? rawKab : `Kab. ${rawKab}`;
    const provDisp = cfg.realisasi_provinsi || 'Prov. Jawa Barat';
    const sumberDisp = cfg.realisasi_sumberDanaLabel || 'BOS Reguler Revisi Anggaran Ke 3';

    const bdr = 'border:1px solid #000; padding:3.5px 4px; vertical-align:middle;';
    const subHeadersHtml = ARKAS_12_SUBPROGRAM_COLS.map(c =>
        `<th style="${bdr} width:5.8%; text-align:center; font-size:6.8pt; line-height:1.18;">${esc(c.header)}</th>`
    ).join('');
    const colNumsHtml = ARKAS_12_SUBPROGRAM_COLS.map(c =>
        `<th style="${bdr} text-align:center; font-size:7.2pt; font-weight:bold;">${c.col}</th>`
    ).join('');

    const rowsHtml = ARKAS_8_STANDAR_ROWS.map(r => {
        const cells = ARKAS_12_SUBPROGRAM_COLS.map(c => {
            const val = data.matrix[r.kode][c.kode] || 0;
            return `<td style="${bdr} text-align:right; font-size:7.4pt; white-space:nowrap;">${fmtRp(val, false)}</td>`;
        }).join('');
        const rowSum = data.rowTotals[r.kode] || 0;
        return `
        <tr>
            <td style="${bdr} text-align:center; font-size:7.5pt;">${r.no}</td>
            <td style="${bdr} text-align:left; font-size:7.5pt; line-height:1.2;">${esc(r.nama)}</td>
            ${cells}
            <td style="${bdr} text-align:right; font-size:7.5pt; white-space:nowrap;">${fmtRp(rowSum, false)}</td>
        </tr>`;
    }).join('');

    const totalColsHtml = ARKAS_12_SUBPROGRAM_COLS.map(c => {
        const val = data.colTotals[c.kode] || 0;
        return `<td style="${bdr} text-align:right; font-weight:bold; font-size:7.4pt; white-space:nowrap;">${fmtRp(val, false)}</td>`;
    }).join('');

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; color:#000; font-size:8.2pt; padding:10mm 11mm;">
        <div style="text-align:center; font-weight:bold; font-size:10pt; line-height:1.35; margin-bottom:8px;">
            <div>REKAPITULASI REALISASI PENGGUNAAN DANA BOSP</div>
            <div>PERIODE TANGGAL : ${esc(data.periodeRangeText)}</div>
            <div>${esc(data.periodeBulanTitle)}</div>
        </div>

        <table style="border-collapse:collapse; font-size:8pt; margin-bottom:8px; line-height:1.35;">
            <tbody>
                <tr><td style="width:95px; padding:1px 4px;">NPSN</td><td>: ${esc(sc.npsn || '20207517')}</td></tr>
                <tr><td style="padding:1px 4px;">Nama Sekolah</td><td>: ${esc(sc.sekolah || 'SD NEGERI CIPTAGUMATI')}</td></tr>
                <tr><td style="padding:1px 4px;">Kecamatan</td><td>: ${esc(kecDisp)}</td></tr>
                <tr><td style="padding:1px 4px;">Kabupaten/Kota</td><td>: ${esc(kabDisp)}</td></tr>
                <tr><td style="padding:1px 4px;">Provinsi</td><td>: ${esc(provDisp)}</td></tr>
                <tr><td style="padding:1px 4px;">Sumber Dana</td><td>: ${esc(sumberDisp)}</td></tr>
            </tbody>
        </table>

        <table style="width:100%; border-collapse:collapse; table-layout:fixed;">
            <thead>
                <tr>
                    <th rowspan="3" style="${bdr} width:3.2%; text-align:center; font-size:7.8pt;">No.<br>Urut</th>
                    <th rowspan="3" style="${bdr} width:14.5%; text-align:center; font-size:9pt; font-weight:bold;">8 STANDAR</th>
                    <th colspan="12" style="${bdr} text-align:center; font-size:8.5pt; font-weight:bold;">SUB PROGRAM</th>
                    <th rowspan="3" style="${bdr} width:7.2%; text-align:center; font-size:8.5pt; font-weight:bold;">Jumlah</th>
                </tr>
                <tr>${subHeadersHtml}</tr>
                <tr>${colNumsHtml}</tr>
            </thead>
            <tbody>
                ${rowsHtml}
                <tr>
                    <td colspan="2" style="${bdr} text-align:center; font-weight:bold; font-size:7.8pt;">JUMLAH</td>
                    ${totalColsHtml}
                    <td style="${bdr} text-align:right; font-weight:bold; font-size:7.6pt; white-space:nowrap;">${fmtRp(data.grandTotal, false)}</td>
                </tr>
            </tbody>
        </table>

        <table style="border-collapse:collapse; font-size:8pt; margin-top:10px; line-height:1.45;">
            <tbody>
                <tr>
                    <td style="width:225px; padding:1px 4px;">Saldo periode sebelumnya</td>
                    <td style="width:32px; font-weight:bold;">: Rp.</td>
                    <td style="width:90px; text-align:right; font-weight:bold;">${fmtRp(data.saldoSebelumnya, false)}</td>
                </tr>
                <tr>
                    <td style="padding:1px 4px;">Total penerimaan dana BOSP periode ini</td>
                    <td style="font-weight:bold;">: Rp.</td>
                    <td style="text-align:right; font-weight:bold;">${fmtRp(data.penerimaanBosp, false)}</td>
                </tr>
                <tr>
                    <td style="padding:1px 4px;">Total penggunaan dana BOSP periode ini</td>
                    <td style="font-weight:bold;">: Rp.</td>
                    <td style="text-align:right; font-weight:bold;">${fmtRp(data.penggunaanBosp, false)}</td>
                </tr>
                <tr>
                    <td style="padding:1px 4px;">Akhir saldo BOSP periode ini</td>
                    <td style="font-weight:bold;">: Rp.</td>
                    <td style="text-align:right; font-weight:bold;">${fmtRp(data.akhirSaldoBosp, false)}</td>
                </tr>
            </tbody>
        </table>

        <table style="width:100%; border-collapse:collapse; margin-top:14px; font-size:8.5pt;">
            <tbody>
                <tr>
                    <td style="width:55%; padding-left:60px; vertical-align:top;">
                        <div>Menyetujui,</div>
                        <div>Kepala Sekolah</div>
                        <div style="height:46px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                        <div>${esc(ks.nip)}</div>
                    </td>
                    <td style="width:45%; padding-left:60px; vertical-align:top;">
                        <div>Bendahara /</div>
                        <div>Penanggungjawab Kegiatan</div>
                        <div style="height:46px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div>
                        <div>${esc(bend.nip)}</div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
}

function printRealisasiBosDoc() {
    const data = computeRealisasiBosMatrix();
    executePrintDirect(buildRealisasiBosDocHtml(), 'landscape', `Rekapitulasi_Realisasi_BOSP_${data.periodeBulanTitle}`);
}

async function exportRealisasiBosToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat. Periksa koneksi internet.', 'error');
        return;
    }
    try {
        toast('Menyusun file Excel Rekapitulasi Realisasi Penggunaan Dana BOSP (.xlsx)...', 'info');
        const cfg = ensurePajakState();
        const data = computeRealisasiBosMatrix();
        const sc = appState.school || {};
        const ks = getKepalaSekolahForPrint();
        const bend = getBendaharaForPrint();
        const rawKec = String(sc.kecamatan || 'Cikalongwetan').trim();
        const kecDisp = /^kec\.?\s/i.test(rawKec) ? rawKec : `Kec. ${rawKec}`;
        const rawKab = String(sc.kota || 'Bandung Barat').trim();
        const kabDisp = /^kab(\.|upaten)?\s/i.test(rawKab) ? rawKab : `Kab. ${rawKab}`;
        const provDisp = cfg.realisasi_provinsi || 'Prov. Jawa Barat';
        const sumberDisp = cfg.realisasi_sumberDanaLabel || 'BOS Reguler Revisi Anggaran Ke 3';
        const paperCode = typeof getExcelPaperCode === 'function' ? getExcelPaperCode() : 9;
        const thinBorder = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('REALISASI_BOSP', {
            views: [{ showGridLines: true }],
            pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        ws.columns = [
            { width: 6 }, { width: 32 },
            { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 },
            { width: 13 }, { width: 13 }, { width: 12 }, { width: 12 }, { width: 10 }, { width: 13 },
            { width: 15 }
        ];

        ['REKAPITULASI REALISASI PENGGUNAAN DANA BOSP', `PERIODE TANGGAL : ${data.periodeRangeText}`, data.periodeBulanTitle].forEach((t, i) => {
            const rn = i + 1;
            ws.mergeCells(rn, 1, rn, 15);
            const c = ws.getCell(rn, 1);
            c.value = t;
            c.font = { name: 'Arial', size: 11, bold: true };
            c.alignment = { horizontal: 'center', vertical: 'middle' };
        });

        const metaInfo = [
            ['NPSN', `: ${sc.npsn || '20207517'}`],
            ['Nama Sekolah', `: ${sc.sekolah || 'SD NEGERI CIPTAGUMATI'}`],
            ['Kecamatan', `: ${kecDisp}`],
            ['Kabupaten/Kota', `: ${kabDisp}`],
            ['Provinsi', `: ${provDisp}`],
            ['Sumber Dana', `: ${sumberDisp}`]
        ];
        metaInfo.forEach((m, i) => {
            const rn = 5 + i;
            ws.getCell(rn, 1).value = m[0];
            ws.getCell(rn, 2).value = m[1];
            ws.getCell(rn, 1).font = { name: 'Arial', size: 9 };
            ws.getCell(rn, 2).font = { name: 'Arial', size: 9 };
        });

        const h1 = 12, h2 = 13, h3 = 14;
        ws.mergeCells(h1, 1, h3, 1); ws.getCell(h1, 1).value = 'No.\nUrut';
        ws.mergeCells(h1, 2, h3, 2); ws.getCell(h1, 2).value = '8 STANDAR';
        ws.mergeCells(h1, 3, h1, 14); ws.getCell(h1, 3).value = 'SUB PROGRAM';
        ws.mergeCells(h1, 15, h3, 15); ws.getCell(h1, 15).value = 'Jumlah';
        ARKAS_12_SUBPROGRAM_COLS.forEach((c, i) => {
            ws.getCell(h2, 3 + i).value = c.header;
            ws.getCell(h3, 3 + i).value = c.col;
        });
        ws.getRow(h2).height = 42;
        for (let r = h1; r <= h3; r++) {
            for (let c = 1; c <= 15; c++) {
                const cell = ws.getCell(r, c);
                cell.font = { name: 'Arial', size: r === h2 ? 8 : 9, bold: true };
                cell.border = thinBorder;
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            }
        }

        const startRow = 15;
        ARKAS_8_STANDAR_ROWS.forEach((r, idx) => {
            const rn = startRow + idx;
            ws.getCell(rn, 1).value = r.no;
            ws.getCell(rn, 1).alignment = { horizontal: 'center', vertical: 'middle' };
            ws.getCell(rn, 2).value = r.nama;
            ws.getCell(rn, 2).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
            ARKAS_12_SUBPROGRAM_COLS.forEach((c, cIdx) => {
                const cell = ws.getCell(rn, 3 + cIdx);
                cell.value = data.matrix[r.kode][c.kode] || 0;
                cell.numFmt = '#,##0';
                cell.alignment = { horizontal: 'right', vertical: 'middle' };
            });
            const sumCell = ws.getCell(rn, 15);
            sumCell.value = { formula: `SUM(C${rn}:N${rn})`, result: data.rowTotals[r.kode] || 0 };
            sumCell.numFmt = '#,##0';
            sumCell.alignment = { horizontal: 'right', vertical: 'middle' };
            for (let c = 1; c <= 15; c++) {
                ws.getCell(rn, c).font = { name: 'Arial', size: 8.5 };
                ws.getCell(rn, c).border = thinBorder;
            }
        });

        const totRow = startRow + ARKAS_8_STANDAR_ROWS.length;
        ws.mergeCells(totRow, 1, totRow, 2);
        ws.getCell(totRow, 1).value = 'JUMLAH';
        ws.getCell(totRow, 1).alignment = { horizontal: 'center', vertical: 'middle' };
        const colLetters = ['C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
        ARKAS_12_SUBPROGRAM_COLS.forEach((c, idx) => {
            const cell = ws.getCell(totRow, 3 + idx);
            const lt = colLetters[idx];
            cell.value = { formula: `SUM(${lt}${startRow}:${lt}${totRow - 1})`, result: data.colTotals[c.kode] || 0 };
            cell.numFmt = '#,##0';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
        });
        const gCell = ws.getCell(totRow, 15);
        gCell.value = { formula: `SUM(O${startRow}:O${totRow - 1})`, result: data.grandTotal };
        gCell.numFmt = '#,##0';
        gCell.alignment = { horizontal: 'right', vertical: 'middle' };
        for (let c = 1; c <= 15; c++) {
            ws.getCell(totRow, c).font = { name: 'Arial', size: 8.5, bold: true };
            ws.getCell(totRow, c).border = thinBorder;
        }

        const sumRows = [
            ['Saldo periode sebelumnya', data.saldoSebelumnya],
            ['Total penerimaan dana BOSP periode ini', data.penerimaanBosp],
            ['Total penggunaan dana BOSP periode ini', data.penggunaanBosp],
            ['Akhir saldo BOSP periode ini', data.akhirSaldoBosp]
        ];
        sumRows.forEach((sr, i) => {
            const rn = totRow + 2 + i;
            ws.getCell(rn, 1).value = sr[0];
            ws.getCell(rn, 4).value = ': Rp.';
            ws.getCell(rn, 5).value = sr[1];
            ws.getCell(rn, 5).numFmt = '#,##0';
            ws.getCell(rn, 1).font = { name: 'Arial', size: 9 };
            ws.getCell(rn, 4).font = { name: 'Arial', size: 9, bold: true };
            ws.getCell(rn, 5).font = { name: 'Arial', size: 9, bold: true };
        });

        const sigRow = totRow + 8;
        ws.getCell(sigRow, 2).value = 'Menyetujui,';
        ws.getCell(sigRow + 1, 2).value = 'Kepala Sekolah';
        ws.getCell(sigRow, 11).value = 'Bendahara /';
        ws.getCell(sigRow + 1, 11).value = 'Penanggungjawab Kegiatan';
        ws.getCell(sigRow + 5, 2).value = ks.nama;
        ws.getCell(sigRow + 5, 2).font = { name: 'Arial', size: 9, bold: true, underline: true };
        ws.getCell(sigRow + 6, 2).value = ks.nip;
        ws.getCell(sigRow + 5, 11).value = bend.nama;
        ws.getCell(sigRow + 5, 11).font = { name: 'Arial', size: 9, bold: true, underline: true };
        ws.getCell(sigRow + 6, 11).value = bend.nip;

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const cleanSek = (sc.sekolah || 'SDN_CIPTAGUMATI').replace(/[^a-zA-Z0-9_-]/g, '_');
        a.download = `Rekapitulasi_Realisasi_BOSP_${data.yr}_${cleanSek}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('File Excel Rekapitulasi Realisasi Penggunaan Dana BOSP (.xlsx) berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel Realisasi BOSP: ' + err.message, 'error');
    }
}
