// --- NOTULEN OTOMATIS (OFFLINE CERDAS + GEMINI OPSIONAL) ---
function buildOfflineSmartResume(mtg, customHint = '') {
    const agenda = mtg?.agenda || 'Rapat Koordinasi Sekolah';
    const lower = agenda.toLowerCase();
    const ks = getKepalaSekolahForPrint().nama;
    const tgl = fmtDateId(mtg?.tanggal, false);
    const cnt = getMeetingParticipants(mtg).length;
    let poin = [];

    if (lower.includes('komunitas belajar') || lower.includes('kombel')) {
        poin = [
            `2. Pemaparan refleksi pelaksanaan pembelajaran di kelas oleh perwakilan guru kelas rendah dan kelas tinggi.`,
            `3. Diskusi berbagi praktik baik penerapan pembelajaran berdiferensiasi dan pemanfaatan media ajar interaktif.`,
            `4. Penyusunan rencana tindak lanjut (RTL) dan jadwal pertemuan Komunitas Belajar berikutnya yang disepakati seluruh peserta (${cnt} orang).`
        ];
    } else if (lower.includes('kurikulum') || lower.includes('kompetensi') || lower.includes('pembelajaran') || lower.includes('workshop')) {
        poin = [
            `2. Penyampaian materi penguatan pemahaman Capaian Pembelajaran (CP), Alur Tujuan Pembelajaran (ATP), serta penyusunan Modul Ajar.`,
            `3. Diskusi penyelarasan asesmen diagnostik, formatif, dan sumatif yang berorientasi pada peserta didik.`,
            `4. Kesepakatan seluruh pendidik untuk mengimplementasikan perangkat ajar hasil pembaruan mulai minggu berjalan.`
        ];
    } else if (lower.includes('pramuka') || lower.includes('phbn') || lower.includes('mpls')) {
        poin = [
            `2. Pembahasan teknis pelaksanaan kegiatan, susunan acara, serta pembagian tugas panitia dan pendamping peserta didik.`,
            `3. Koordinasi kebutuhan sarana prasarana, keamanan, dan konsumsi selama kegiatan berlangsung.`,
            `4. Kesepakatan jadwal pelaksanaan dan evaluasi bersama agar kegiatan berjalan tertib, aman, dan tepat sasaran.`
        ];
    } else if (lower.includes('bos') || lower.includes('rkas') || lower.includes('anggaran')) {
        poin = [
            `2. Pemaparan rencana alokasi dan realisasi penggunaan dana BOSP sesuai prioritas pembelajaran & operasional sekolah.`,
            `3. Verifikasi kelengkapan administrasi SPJ, bukti pengeluaran, serta kesesuaian kode rekening kegiatan.`,
            `4. Persetujuan bersama tim manajemen sekolah atas penyesuaian anggaran & ketertiban pelaporan.`
        ];
    } else {
        poin = [
            `2. Pembahasan pokok-pokok teknis pelaksanaan "${agenda}" beserta pembagian tugas seluruh unsur sekolah.`,
            `3. Diskusi dan inventarisasi kendala di lapangan serta perumusan langkah solusi bersama (${cnt} peserta).`,
            `4. Kesepakatan jadwal pelaksanaan dan tindak lanjut hasil rapat agar berjalan tertib dan efektif.`
        ];
    }
    const lines = [`1. Pembukaan dan arahan awal oleh ${ks} (Kepala Sekolah) terkait pelaksanaan "${agenda}" pada tanggal ${tgl}.`, ...poin];
    if (customHint && customHint.trim()) lines.push(`${lines.length + 1}. Catatan & penekanan khusus rapat: ${customHint.trim()}.`);
    return lines.join('\n');
}

async function generateResumeText(mtg, customHint = '') {
    if (aiConfig.mode === 'auto' && aiConfig.apiKey && navigator.onLine) {
        try {
            const prompt = `Buatkan poin notulen rapat sekolah bahasa Indonesia yang formal & ringkas (4-5 poin bernomor 1, 2, 3...) berdasarkan:\nSekolah: ${appState.school.sekolah}\nAcara: ${mtg.agenda}\nTanggal: ${fmtDateId(mtg.tanggal, true)}\n${customHint ? 'Catatan: ' + customHint + '\n' : ''}Langsung tuliskan poin bernomor.`;
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(aiConfig.apiKey)}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
            });
            if (res.ok) {
                const data = await res.json();
                const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text && text.trim()) return { text: text.trim(), source: 'online' };
            }
        } catch (e) {}
    }
    return { text: buildOfflineSmartResume(mtg, customHint), source: 'offline' };
}

async function generateAiResumeForActiveKonsumsi() {
    const mtg = getActiveMeeting();
    if (!mtg) return;
    const btn = document.getElementById('btn-sheet-ai-resume');
    const old = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Menyusun...</span>'; }
    try {
        const res = await generateResumeText(mtg, '');
        mtg.resume = res.text;
        saveState();
        renderKonsumsiActivePrintSheets();
        toast(`Resume dibuat otomatis (${res.source === 'online' ? 'Gemini AI' : 'Mode Offline'})!`, 'success');
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = old; }
    }
}

function openResumeEditor(id) {
    const m = appState.meetings.find(x => x.id === id);
    if (!m) return;
    editingResumeMtgId = id;
    document.getElementById('res-ed-agenda').textContent = m.agenda;
    const selNot = document.getElementById('res-ed-notulis');
    const defNot = m.notulisId || appState.employees[2]?.id || appState.employees[0]?.id || '';
    selNot.innerHTML = appState.employees.map(e => `<option value="${esc(e.id)}" ${e.id === defNot ? 'selected' : ''}>${esc(e.nama)} (${esc(e.jabatan)})</option>`).join('');
    document.getElementById('res-ed-tempat').value = m.tempat || ('Ruang Guru ' + (appState.school.sekolah || 'Sekolah'));
    document.getElementById('res-ed-hint').value = '';
    document.getElementById('res-ed-text').value = m.resume || '';
    document.getElementById('modal-resume-editor').classList.remove('hidden');
}

function openActiveResumeModal() {
    const m = getActiveMeeting();
    if (m) openResumeEditor(m.id);
}

async function autoGenerateResumeInEditor() {
    const m = appState.meetings.find(x => x.id === editingResumeMtgId);
    if (!m) return;
    const hint = document.getElementById('res-ed-hint').value;
    const res = await generateResumeText(m, hint);
    document.getElementById('res-ed-text').value = res.text;
    toast(`Draf notulen otomatis disusun (${res.source === 'online' ? 'Gemini AI' : 'Mode Offline'})!`, 'success');
}

function saveResumeEditor() {
    const m = appState.meetings.find(x => x.id === editingResumeMtgId);
    if (m) {
        m.resume = document.getElementById('res-ed-text').value;
        m.notulisId = document.getElementById('res-ed-notulis').value;
        m.tempat = document.getElementById('res-ed-tempat').value.trim() || ('Ruang Guru ' + (appState.school.sekolah || 'Sekolah'));
        findPairedConsumptionMeetings(m).forEach(other => {
            other.notulisId = m.notulisId;
            other.tempat = m.tempat;
        });
        saveState();
        renderKonsumsiTable();
        renderKonsumsiActivePrintSheets();
        toast('Notulen rapat tersimpan!', 'success');
    }
    closeModal('modal-resume-editor');
}

function updateAiModeBadge() {
    const badge = document.getElementById('ai-mode-badge');
    if (!badge) return;
    if (aiConfig.mode === 'auto' && aiConfig.apiKey && navigator.onLine) {
        badge.textContent = 'Mode Online (Gemini AI Aktif)';
        badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-100 text-sky-800';
    } else {
        badge.textContent = 'Mode Offline (Tanpa Internet)';
        badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800';
    }
}

function openAiSettingsModal() {
    document.getElementById('ai-setting-mode').value = aiConfig.mode || 'offline';
    document.getElementById('ai-setting-key').value = aiConfig.apiKey || '';
    document.getElementById('modal-ai-settings').classList.remove('hidden');
}

function saveAiSettingsModal() {
    aiConfig.mode = document.getElementById('ai-setting-mode').value;
    aiConfig.apiKey = document.getElementById('ai-setting-key').value.trim();
    saveAiConfig();
    updateAiModeBadge();
    closeModal('modal-ai-settings');
    toast('Pengaturan mode pembuat resume disimpan.', 'success');
}

// --- TATA LETAK KONSUMSI & PRATINJAU LANGSUNG ---
function toggleKonsumsiLayoutPanel(key) {
    document.getElementById('konsumsi-layout-panel-' + key)?.classList.toggle('hidden');
}

function syncKonsumsiLayoutSliders() {
    const lk = appState.layout?.konsumsi || getDefaultLayout().konsumsi;
    const prefixMap = { hadir: 'khadir', kegiatan: 'kkeg', resume: 'kres' };
    Object.keys(prefixMap).forEach(key => {
        const panel = document.getElementById('konsumsi-layout-panel-' + key);
        const cfg = lk[key];
        if (!panel || !cfg) return;
        Object.keys(cfg).forEach(prop => {
            const lbl = document.getElementById(`lbl-${prefixMap[key]}-${prop}`);
            const unit = prop === 'font' ? 'pt' : ((prop === 'rowH' || prop === 'boxH') ? 'px' : '%');
            if (lbl) lbl.textContent = cfg[prop] + unit;
            const inp = panel.querySelector(`input[oninput*="'${prop}'"]`);
            if (inp) inp.value = cfg[prop];
        });
    });
}

function updateKonsumsiLayoutSetting(key, prop, val) {
    if (!appState.layout) appState.layout = getDefaultLayout();
    appState.layout.konsumsi[key][prop] = parseFloat(val);
    saveState();
    const prefixMap = { hadir: 'khadir', kegiatan: 'kkeg', resume: 'kres' };
    const lbl = document.getElementById(`lbl-${prefixMap[key]}-${prop}`);
    const unit = prop === 'font' ? 'pt' : ((prop === 'rowH' || prop === 'boxH') ? 'px' : '%');
    if (lbl) lbl.textContent = val + unit;
    renderKonsumsiActivePrintSheets();
}

function resetKonsumsiLayout(key) {
    if (!appState.layout) appState.layout = getDefaultLayout();
    appState.layout.konsumsi[key] = getDefaultLayout().konsumsi[key];
    saveState();
    syncKonsumsiLayoutSliders();
    renderKonsumsiActivePrintSheets();
    toast('Tata letak lembar konsumsi dikembalikan ke awal.', 'info');
}

function renderKonsumsiActivePrintSheets() {
    const m = getActiveMeeting();
    const elH = document.getElementById('render-konsumsi-hadir-single');
    const elK = document.getElementById('render-konsumsi-kegiatan-single');
    const elR = document.getElementById('render-konsumsi-resume-single');
    const elF = document.getElementById('render-konsumsi-foto-single');
    if (elH) elH.innerHTML = m ? buildPenerimaKonsumsiHtml(m, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada data rapat.</div>';
    if (elK) elK.innerHTML = m ? buildDaftarHadirKegiatanHtml(m, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada data rapat.</div>';
    if (elR) elR.innerHTML = m ? buildResumeRapatHtml(m, 'paper-sheet', true) : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada data rapat.</div>';
    if (typeof renderKonsumsiPhotoGridEditor === 'function') renderKonsumsiPhotoGridEditor();
    if (elF && typeof buildDokumentasiKonsumsiHtml === 'function') {
        elF.innerHTML = m ? buildDokumentasiKonsumsiHtml(m, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada data rapat.</div>';
    }
}

function printCurrentKonsumsiSheet() {
    const m = getActiveMeeting();
    if (!m) { toast('Belum ada data rapat.', 'error'); return; }
    if (appState.activeKonsumsiSheet === 'master') switchKonsumsiSheet('hadir');
    const sheet = appState.activeKonsumsiSheet;
    if (sheet === 'hadir') executePrintDirect(buildPenerimaKonsumsiHtml(m), 'landscape', `Bukti Penerima Konsumsi - ${m.nomorBnu}`);
    else if (sheet === 'konsumsi') executePrintDirect(buildDaftarHadirKegiatanHtml(m), 'portrait', `Daftar Hadir Kegiatan - ${m.nomorBnu}`);
    else if (sheet === 'foto' && typeof buildDokumentasiKonsumsiHtml === 'function') executePrintDirect(buildDokumentasiKonsumsiHtml(m), 'portrait', `Dokumentasi Kegiatan - ${m.nomorBnu}`);
    else executePrintDirect(buildResumeRapatHtml(m), 'portrait', `Notulen Rapat - ${m.nomorBnu}`);
}

function openKonsumsiBatchModal() {
    const fromSel = document.getElementById('kbatch-from');
    const toSel = document.getElementById('kbatch-to');
    const pSel = document.getElementById('kbatch-paper-size');
    if (pSel) pSel.value = appState.paperSize || 'F4';

    const filtered = getFilteredMeetings();
    const opts = filtered.map((m, idx) => `<option value="${idx}">#${idx + 1} (${esc(m.nomorBnu || '-')}) - ${esc(fmtTanggalSlash(m.tanggal))}</option>`).join('');
    fromSel.innerHTML = opts || '<option value="0">(Kosong)</option>';
    toSel.innerHTML = opts || '<option value="0">(Kosong)</option>';
    fromSel.value = '0';
    toSel.value = String(Math.max(0, filtered.length - 1));
    document.getElementById('modal-konsumsi-batch').classList.remove('hidden');
    refreshKonsumsiBatchPreview();
}

function refreshKonsumsiBatchPreview() {
    let fromIdx = parseInt(document.getElementById('kbatch-from').value, 10) || 0;
    let toIdx = parseInt(document.getElementById('kbatch-to').value, 10) || 0;
    if (fromIdx > toIdx) [fromIdx, toIdx] = [toIdx, fromIdx];

    const filtered = getFilteredMeetings();
    const incHadir = document.getElementById('kbatch-inc-hadir').checked;
    const incKeg = document.getElementById('kbatch-inc-kegiatan').checked;
    const incRes = document.getElementById('kbatch-inc-resume').checked;
    const incFoto = document.getElementById('kbatch-inc-foto')?.checked === true;
    const paperLabel = (PAPER_DIMENSIONS[appState.paperSize] || PAPER_DIMENSIONS.F4).label;
    const mode = typeof getKonsumsiPrintMode === 'function' ? getKonsumsiPrintMode() : 'gabung';
    const pages = [];
    const seenCombinedHadirIds = new Set();
    const seenKegiatanIds = new Set();
    const seenFotoIds = new Set();

    for (let i = fromIdx; i <= toIdx; i++) {
        const m = filtered[i];
        if (!m) continue;
        const paired = (typeof findPairedConsumptionMeetings === 'function' ? findPairedConsumptionMeetings(m)[0] : null) || null;
        if (incHadir) {
            if (mode === 'gabung' && paired) {
                if (!seenCombinedHadirIds.has(m.id)) {
                    seenCombinedHadirIds.add(m.id);
                    seenCombinedHadirIds.add(paired.id);
                    pages.push({ orientation: 'landscape', maxW: 'max-w-[297mm]', badgeCls: 'bg-amber-400 text-slate-950', label: `Rapat #${i + 1} (${m.nomorBnu}) — Bukti Penerima Konsumsi Gabungan Makan+Snack (${paperLabel} Landscape)`, html: buildPenerimaKonsumsiHtml(m, 'paper-sheet print-page-break mx-auto') });
                }
            } else {
                pages.push({ orientation: 'landscape', maxW: 'max-w-[297mm]', badgeCls: 'bg-amber-400 text-slate-950', label: `Rapat #${i + 1} (${m.nomorBnu}) — Bukti Konsumsi (${paperLabel} Landscape)`, html: buildPenerimaKonsumsiHtml(m, 'paper-sheet print-page-break mx-auto') });
            }
        }
        if (incKeg && !seenKegiatanIds.has(m.id) && m.cetakDaftarHadir !== false) {
            seenKegiatanIds.add(m.id);
            if (paired) seenKegiatanIds.add(paired.id);
            pages.push({ orientation: 'portrait', maxW: 'max-w-[210mm]', badgeCls: 'bg-sky-400 text-slate-950', label: `Rapat #${i + 1} (${m.nomorBnu}) — Daftar Hadir Kegiatan (${paperLabel} Portrait)`, html: buildDaftarHadirKegiatanHtml(m, 'paper-sheet print-page-break mx-auto') });
        }
        if (incRes && m.cetakResume !== false) {
            pages.push({ orientation: 'portrait', maxW: 'max-w-[210mm]', badgeCls: 'bg-emerald-400 text-slate-950', label: `Rapat #${i + 1} (${m.nomorBnu}) — Notulen Rapat (${paperLabel} Portrait)`, html: buildResumeRapatHtml(m, 'paper-sheet print-page-break mx-auto') });
        }
        if (incFoto && !seenFotoIds.has(m.id) && typeof buildDokumentasiKonsumsiHtml === 'function') {
            seenFotoIds.add(m.id);
            if (paired) seenFotoIds.add(paired.id);
            pages.push({ orientation: 'portrait', maxW: 'max-w-[210mm]', badgeCls: 'bg-rose-400 text-slate-950', label: `Rapat #${i + 1} (${m.nomorBnu}) — Dokumentasi Kegiatan 4 Grid (${paperLabel} Portrait)`, html: buildDokumentasiKonsumsiHtml(m, 'paper-sheet print-page-break mx-auto') });
        }
    }
    currentKonsumsiBatchPages = pages;
    document.getElementById('konsumsi-batch-count').textContent = `${pages.length} Halaman Siap Cetak`;
    const scrollEl = document.getElementById('kbatch-preview-scroll');
    if (pages.length === 0) {
        scrollEl.innerHTML = '<div class="bg-white rounded-xl p-8 text-center text-sm text-slate-600 max-w-lg mx-auto">Tidak ada lembar dipilih. Centang minimal satu jenis dokumen di atas.</div>';
        return;
    }
    scrollEl.innerHTML = pages.map((p, idx) => `
        <div class="space-y-1.5">
            <div class="${p.maxW} mx-auto text-xs font-semibold text-white flex items-center justify-between gap-2 px-1">
                <span>Halaman ${idx + 1}: ${esc(p.label)}</span>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.badgeCls}">${p.orientation}</span>
            </div>
            <div class="overflow-x-auto pb-2">${p.html}</div>
        </div>`).join('');
}

function executeKonsumsiBatchPrint(filterOrientation = 'all') {
    const list = filterOrientation === 'all' ? currentKonsumsiBatchPages : currentKonsumsiBatchPages.filter(p => p.orientation === filterOrientation);
    if (!list.length) { toast('Tidak ada halaman sesuai filter untuk dicetak.', 'error'); return; }
    const mode = filterOrientation === 'landscape' ? 'landscape' : (filterOrientation === 'portrait' ? 'portrait' : 'mixed');
    executePrintDirect(list.map(p => p.html).join(''), mode, `Cetak Banyak Konsumsi Rapat (${list.length} Hal)`);
}

function sendKonsumsiToSpjTx() {
    const filteredMtgs = getFilteredMeetings();
    if (filteredMtgs.length === 0) { toast(`Belum ada data rapat/konsumsi untuk ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`, 'error'); return; }
    const groups = {};
    filteredMtgs.forEach((m, i) => {
        const mKey = getMeetingMonthKey(m);
        const bnu = (m.nomorBnu || m.id || ('KONS-' + i)).trim().toUpperCase();
        const key = `${mKey}||${bnu}`;
        if (!groups[key]) groups[key] = { mKey, bnu, rows: [] };
        groups[key].rows.push(m);
    });

    let addedCount = 0;
    const defaultVendorId = appState.vendors[0]?.id || '';
    Object.values(groups).forEach(g => {
        const { mKey, bnu, rows } = g;
        if (appState.transactions.some(t => getTxMonthKey(t) === mKey && (t.noBukti || '').trim().toUpperCase() === bnu)) return;
        const first = rows[0];
        const tglBayar = first.tanggalLunas || first.tanggal || new Date().toISOString().slice(0, 10);
        const tglKeg = first.tanggal || tglBayar;
        const idxStr = String(appState.transactions.length + 1).padStart(2, '0');
        const yr = tglBayar.slice(0, 4) || appState.school.tahun || '2026';

        const matchingDrafts = appState.drafts.filter(d => getDraftMonthKey(d) === mKey && (d.noBukti || '').trim().toUpperCase() === bnu);
        const usedDraftIds = new Set();
        const items = rows.map(m => {
            const mAgenda = (m.agenda || '').trim().toLowerCase();
            let matched = matchingDrafts.find(d => d.id === m.sourceDraftId);
            if (!matched) matched = matchingDrafts.find(d => !usedDraftIds.has(d.id) && (d.uraian || '').trim().toLowerCase() === mAgenda);
            if (!matched) matched = matchingDrafts.find(d => !usedDraftIds.has(d.id) && getConsumptionType(d.uraian) === getConsumptionType(m.agenda));
            if (!matched) matched = matchingDrafts.find(d => !usedDraftIds.has(d.id));
            if (matched) usedDraftIds.add(matched.id);
            const price = matched ? (Number(matched.jumlah) || 0) : (Number(m.nominal) || 0);
            const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta({ ...m, nominal: price }) : null;
            const isExactRkas = meta && price > 0 && (meta.totalPorsi * meta.hargaSatuan === price);
            return {
                nama: m.agenda || 'Konsumsi Rapat Sekolah',
                vol: isExactRkas ? meta.totalPorsi : 1,
                satuan: isExactRkas ? 'Porsi / Box' : 'paket',
                harga: isExactRkas ? meta.hargaSatuan : price
            };
        });

        const uraianGabung = rows.length === 1
            ? (first.agenda || 'Konsumsi Rapat')
            : rows.map(r => r.agenda).slice(0, 2).join(' & ') + (rows.length > 2 ? ` (+${rows.length - 2} lainnya)` : '');

        appState.transactions.push({
            id: 'tx-kons-' + Date.now() + '-' + addedCount,
            bulanKey: mKey,
            jenis: 'Belanja Barang',
            noBukti: first.nomorBnu || bnu,
            tanggal: tglBayar,
            sumberDana: appState.school.sumberDana || 'BOSP Reguler',
            rekening: first.kodeKegiatan || '5.1.02.01.01.0055',
            vendorId: defaultVendorId,
            uraian: uraianGabung,
            tglPesanan: tglKeg,
            noPesanan: `${idxStr}/NP/BOS/${yr}`,
            tglBast: tglKeg,
            noBast: `${idxStr}/BAST/BOS/${yr}`,
            tglKwitansi: tglBayar,
            noKwitansi: `${idxStr}/KW/BOS/${yr}`,
            items,
            taxes: []
        });
        addedCount++;
    });

    if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
    saveState();
    renderAllMonthBars();
    renderTransactionsTable();
    switchMainModule('spj');
    switchSpjTab('transaksi');
    toast(addedCount > 0
        ? `${addedCount} transaksi SPJ Konsumsi dibuat! Lengkapi penyedia/harga bila perlu lalu cetak 5 SPJ.`
        : 'Semua No. BNU dari Konsumsi & Rapat pada bulan ini sudah ada di Daftar Transaksi SPJ.',
        addedCount > 0 ? 'success' : 'info');
}

// --- EKSPOR EXCEL KONSUMSI BERFORMAT (4 SHEET: MASTER, DAFTAR_HADIR, KONSUMSI, RESUME) ---
async function exportKonsumsiToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat. Pastikan koneksi internet aktif.', 'error');
        return;
    }
    try {
        toast('Menyusun file Excel (.xlsx) 4 sheet berformat cetak...', 'info');
        const wb = new ExcelJS.Workbook();
        wb.creator = 'SPJ BOS Terpadu';
        wb.created = new Date();

        const exportMtgs = getFilteredMeetings();
        if (exportMtgs.length === 0) {
            toast(`Belum ada data rapat/konsumsi untuk ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`, 'error');
            return;
        }
        const activeMtg = getActiveMeeting();
        const activeRelNum = Math.max(1, exportMtgs.findIndex(m => m.id === activeMtg?.id) + 1);
        const pesertaHadir = getMeetingParticipants(activeMtg);
        const ks = getKepalaSekolahForPrint();
        const bendahara = getBendaharaForPrint();
        const notulisActive = getNotulisForPrint(activeMtg);
        const paperCode = getExcelPaperCode();

        const lkInfo = parseDataUrlImageInfo(appState.school.logoKiri);
        const krInfo = parseDataUrlImageInfo(appState.school.logoKanan);
        const lkId = lkInfo ? wb.addImage({ base64: lkInfo.base64, extension: lkInfo.extension }) : null;
        const krId = krInfo ? wb.addImage({ base64: krInfo.base64, extension: krInfo.extension }) : null;

        const mtgStartRow = 11;
        const mtgEndRow = mtgStartRow + Math.max(1, exportMtgs.length) - 1;
        const empStartRow = mtgEndRow + 4;
        const empEndRow = empStartRow + Math.max(1, appState.employees.length) - 1;

        const thinBorder = {
            top: { style: 'thin', color: { argb: 'FF000000' } }, left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } }, right: { style: 'thin', color: { argb: 'FF000000' } }
        };
        const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        const greenFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF107C41' } };
        const subGreenFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2F0D9' } };

        // 1. SHEET MASTER
        const wsM = wb.addWorksheet('MASTER', {
            views: [{ showGridLines: true }],
            pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
        });
        wsM.columns = [
            { width: 6 }, { width: 14 }, { width: 14 }, { width: 20 }, { width: 15 }, { width: 15 },
            { width: 18 }, { width: 26 }, { width: 42 }, { width: 11 }, { width: 24 }, { width: 46 }
        ];
        wsM.mergeCells('A1:L1');
        wsM.getCell('A1').value = 'APLIKASI ADMINISTRASI RAPAT & KONSUMSI SEKOLAH (DATA MASTER)';
        wsM.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
        wsM.getCell('A1').fill = greenFill;
        wsM.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
        wsM.getRow(1).height = 26;

        const infoRows = [
            [2, 'KOP INSTANSI', (appState.school.instansi || '').replace(/\n/g, ' - '), 'NOMOR RAPAT AKTIF', activeRelNum],
            [3, 'NAMA SEKOLAH', appState.school.sekolah || '', 'KABUPATEN / KOTA', appState.school.kota || ''],
            [4, 'ALAMAT SEKOLAH', appState.school.alamat || '', 'KECAMATAN', appState.school.kecamatan || ''],
            [5, 'KEPALA SEKOLAH', ks.nama, 'NIP KEPALA SEKOLAH', ks.nip.replace(/^NIP\.\s*/, '')],
            [6, 'BENDAHARA BOS', bendahara.nama, 'NIP BENDAHARA', bendahara.nip.replace(/^NIP\.\s*/, '')]
        ];
        infoRows.forEach(([r, l1, v1, l2, v2]) => {
            wsM.mergeCells(r, 1, r, 2); wsM.mergeCells(r, 3, r, 6); wsM.mergeCells(r, 8, r, 9); wsM.mergeCells(r, 10, r, 12);
            wsM.getCell(r, 1).value = l1; wsM.getCell(r, 1).font = { bold: true }; wsM.getCell(r, 1).fill = headerFill;
            wsM.getCell(r, 3).value = v1; wsM.getCell(r, 3).font = { bold: r === 3 };
            wsM.getCell(r, 8).value = l2; wsM.getCell(r, 8).font = { bold: true }; wsM.getCell(r, 8).fill = headerFill;
            wsM.getCell(r, 10).value = v2; wsM.getCell(r, 10).font = { bold: r === 2 };
            if (r === 2) { wsM.getCell(r, 10).fill = subGreenFill; wsM.getCell(r, 10).alignment = { horizontal: 'center' }; }
            setRangeBorder(wsM, r, r, 1, 6, 'thin');
            setRangeBorder(wsM, r, r, 8, 12, 'thin');
        });

        wsM.mergeCells('A9:L9');
        wsM.getCell('A9').value = `DAFTAR RAPAT MULTI-TANGGAL (${formatMonthKeyLabel(appState.activeMonth || 'all').toUpperCase()})`;
        wsM.getCell('A9').font = { size: 11, bold: true, color: { argb: 'FF107C41' } };

        ['No', 'Nomor (BNU)', 'Program', 'Kode Rekening', 'Tgl. Kegiatan', 'Tgl. Lunas Bayar', 'Waktu', 'Tempat', 'Jenis Kegiatan / Acara', 'Jml. Guru', 'Notulis Rapat', 'Isi Resume'].forEach((h, i) => {
            const c = wsM.getCell(10, i + 1);
            c.value = h; c.font = { bold: true }; c.fill = subGreenFill; c.border = thinBorder;
            c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        });

        exportMtgs.forEach((m, idx) => {
            const r = mtgStartRow + idx;
            const dtKeg = parseIsoDateLocal(m.tanggal);
            const dtLunas = parseIsoDateLocal(m.tanggalLunas || m.tanggal);
            const vals = [idx + 1, m.nomorBnu || '', m.program || '', m.kodeKegiatan || '', dtKeg || m.tanggal, dtLunas || (m.tanggalLunas || m.tanggal), m.waktu || '', m.tempat || '', m.agenda || '', getMeetingParticipants(m).length, getNotulisForPrint(m).nama, m.resume || ''];
            vals.forEach((v, i) => {
                const cell = wsM.getCell(r, i + 1);
                cell.value = v; cell.border = thinBorder;
                cell.alignment = { vertical: 'top', horizontal: [0, 1, 2, 3, 4, 5, 9].includes(i) ? 'center' : 'left', wrapText: true };
                if ((i === 4 || i === 5) && v instanceof Date) cell.numFmt = 'dd/mm/yyyy';
            });
        });

        wsM.mergeCells(empStartRow - 2, 1, empStartRow - 2, 6);
        wsM.getCell(empStartRow - 2, 1).value = 'DATABASE PEGAWAI & PESERTA RAPAT';
        wsM.getCell(empStartRow - 2, 1).font = { size: 11, bold: true, color: { argb: 'FF107C41' } };
        ['No', 'Hadir', 'Nama Lengkap', 'NIP / NUPTK', 'Jabatan', 'Gol. / Ruang'].forEach((h, i) => {
            const c = wsM.getCell(empStartRow - 1, i + 1);
            c.value = h; c.font = { bold: true }; c.fill = subGreenFill; c.border = thinBorder; c.alignment = { horizontal: 'center' };
        });
        appState.employees.forEach((e, idx) => {
            const r = empStartRow + idx;
            [idx + 1, e.hadir ? 'YA' : 'TIDAK', e.nama || '', e.nip || '-', e.jabatan || '', e.golongan || '-'].forEach((v, i) => {
                const c = wsM.getCell(r, i + 1); c.value = v; c.border = thinBorder;
                c.alignment = { horizontal: [0, 1, 3, 5].includes(i) ? 'center' : 'left' };
            });
        });

        // 2. SHEET DAFTAR_HADIR (LANDSCAPE - PENERIMA KONSUMSI)
        const cfgH = appState.layout?.konsumsi?.hadir || getDefaultLayout().konsumsi.hadir;
        const wsH = wb.addWorksheet('DAFTAR_HADIR', {
            views: [{ showGridLines: false }],
            pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        const totH = 128;
        wsH.columns = [
            { width: Math.max(5, Math.round(totH * (cfgH.no / 100))) },
            { width: Math.max(22, Math.round(totH * (cfgH.nama / 100))) },
            { width: Math.max(15, Math.round(totH * (cfgH.jabatan / 100))) },
            { width: Math.max(11, Math.round(totH * (cfgH.gol / 100))) },
            { width: Math.max(8, Math.round(totH * (cfgH.vol / 100))) },
            { width: Math.max(9, Math.round(totH * (cfgH.sat / 100))) },
            { width: Math.max(13, Math.round(totH * (cfgH.ttd / 200))) },
            { width: Math.max(13, Math.round(totH * (cfgH.ttd / 200))) }
        ];
        const activeMeta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(activeMtg) : { volumePerOrang: 1 };
        const activeDays = Math.max(1, Number(activeMeta.volumePerOrang) || 1);
        const activeTitleExcel = activeDays > 1 ? `${activeMtg?.agenda || '-'} HARI PERTAMA` : (activeMtg?.agenda || '-');
        wsH.mergeCells('A1:H1'); wsH.getCell('A1').value = 'DAFTAR BUKTI PENERIMA KONSUMSI KEGIATAN';
        wsH.getCell('A1').font = { name: 'Times New Roman', size: 12, bold: true }; wsH.getCell('A1').alignment = { horizontal: 'center' };
        wsH.mergeCells('A2:H2'); wsH.getCell('A2').value = activeDays > 1 ? activeTitleExcel.toUpperCase() : { formula: `UPPER(INDEX(MASTER!I${mtgStartRow}:I${mtgEndRow},MASTER!J2))`, result: (activeMtg?.agenda || '-').toUpperCase() };
        wsH.getCell('A2').font = { name: 'Times New Roman', size: 11, bold: true }; wsH.getCell('A2').alignment = { horizontal: 'center', wrapText: true };
        wsH.mergeCells('A3:H3'); wsH.getCell('A3').value = { formula: `"BULAN "&UPPER(TEXT(INDEX(MASTER!E${mtgStartRow}:E${mtgEndRow},MASTER!J2),"[$-id-ID]mmmm yyyy"))`, result: fmtBulanTahun(activeMtg?.tanggal) };
        wsH.getCell('A3').font = { name: 'Times New Roman', size: 11, bold: true }; wsH.getCell('A3').alignment = { horizontal: 'center' };
        for (let c = 1; c <= 8; c++) wsH.getCell(3, c).border = { bottom: { style: 'medium', color: { argb: 'FF000000' } } };
        if (lkId !== null) wsH.addImage(lkId, { tl: { col: 0.25, row: 0.1 }, ext: { width: 52, height: 52 } });
        if (krId !== null) wsH.addImage(krId, { tl: { col: 7.15, row: 0.1 }, ext: { width: 52, height: 52 } });

        const mFont = { name: 'Times New Roman', size: cfgH.font || 9.5 };
        const mBold = { name: 'Times New Roman', size: cfgH.font || 9.5, bold: true };
        wsH.getCell('A5').value = 'Nomor'; wsH.getCell('B5').value = `: ${activeMtg?.nomorBnu || '-'}`; wsH.getCell('B5').font = mBold;
        wsH.getCell('F5').value = 'Program'; wsH.mergeCells('G5:H5'); wsH.getCell('G5').value = `: ${activeMtg?.program || '-'}`;
        wsH.getCell('A6').value = 'Nama Sekolah'; wsH.getCell('B6').value = `: ${appState.school.sekolah || '-'}`;
        wsH.getCell('F6').value = 'Kode Rekening'; wsH.mergeCells('G6:H6'); wsH.getCell('G6').value = `: ${activeMtg?.kodeKegiatan || '-'}`;
        wsH.getCell('A7').value = 'Kecamatan'; wsH.getCell('B7').value = `: ${appState.school.kecamatan || '-'}`;
        wsH.getCell('A8').value = 'Kabupaten'; wsH.getCell('B8').value = `: ${appState.school.kota || '-'}`;
        for (let r = 5; r <= 8; r++) [1, 2, 6, 7].forEach(c => { if (!(r === 5 && c === 2)) wsH.getCell(r, c).font = mFont; });

        wsH.mergeCells('G10:H10');
        ['No', 'Nama', 'Jabatan', 'Gol. / Ruang', 'Volume', 'Satuan', 'Tanda Tangan'].forEach((t, idx) => {
            const c = wsH.getCell(10, idx + 1); c.value = t; c.font = mBold; c.fill = headerFill; c.alignment = { horizontal: 'center', vertical: 'middle' }; c.border = thinBorder;
        });
        wsH.getCell(10, 8).border = thinBorder; wsH.getCell(10, 8).fill = headerFill;
        wsH.mergeCells('G11:H11');
        ['1', '2', '3', '', '4', '5', '8'].forEach((sub, idx) => {
            const c = wsH.getCell(11, idx + 1); c.value = sub; c.font = { name: 'Times New Roman', size: 8, italic: true }; c.fill = headerFill; c.alignment = { horizontal: 'center' }; c.border = thinBorder;
        });
        wsH.getCell(11, 8).border = thinBorder; wsH.getCell(11, 8).fill = headerFill;

        const hdStart = 12;
        const rowHeightH = Math.max(20, Math.round((cfgH.rowH || 32) * 0.78));
        pesertaHadir.forEach((p, idx) => {
            const r = hdStart + idx, no = idx + 1, odd = no % 2 === 1;
            wsH.getRow(r).height = rowHeightH;
            const namaExcel = p.nama || `........................ (${p.statusLabel || 'Tamu'})`;
            const jabExcel = p.isGuest ? `${p.jabatan || 'Tamu'} (${p.statusLabel || 'Tamu'})` : (p.jabatan || '-');
            [no, namaExcel, jabExcel, p.golongan || '-', 1, p.satuan || 'Porsi', odd ? no : '', !odd ? no : ''].forEach((v, i) => {
                const cell = wsH.getCell(r, i + 1); cell.value = v; cell.font = mFont;
                if (i === 6) {
                    cell.alignment = { vertical: 'top', horizontal: 'left' };
                    cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'dotted', color: { argb: 'FF64748B' } } };
                } else if (i === 7) {
                    cell.alignment = { vertical: 'top', horizontal: 'left' };
                    cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }, left: { style: 'dotted', color: { argb: 'FF64748B' } } };
                } else {
                    cell.alignment = { vertical: 'middle', horizontal: [0, 3, 4, 5].includes(i) ? 'center' : 'left', wrapText: true };
                    cell.border = thinBorder;
                }
            });
        });

        const htRow = hdStart + Math.max(1, pesertaHadir.length);
        wsH.mergeCells(htRow, 1, htRow, 4); wsH.mergeCells(htRow, 7, htRow, 8);
        wsH.getCell(htRow, 1).value = 'JUMLAH';
        wsH.getCell(htRow, 5).value = pesertaHadir.length > 0 ? { formula: `SUM(E${hdStart}:E${htRow - 1})`, result: pesertaHadir.length } : 0;
        wsH.getCell(htRow, 5).alignment = { horizontal: 'center' };
        wsH.getCell(htRow, 6).value = 'Porsi'; wsH.getCell(htRow, 6).alignment = { horizontal: 'center' };
        for (let c = 1; c <= 8; c++) { wsH.getCell(htRow, c).font = mBold; wsH.getCell(htRow, c).border = thinBorder; }

        const sigH = htRow + 2;
        wsH.mergeCells(sigH, 2, sigH, 3); wsH.getCell(sigH, 2).value = 'Mengetahui/Menyetujui'; wsH.getCell(sigH, 2).font = mFont; wsH.getCell(sigH, 2).alignment = { horizontal: 'center' };
        wsH.mergeCells(sigH + 1, 2, sigH + 1, 3); wsH.getCell(sigH + 1, 2).value = 'Kepala Sekolah,'; wsH.getCell(sigH + 1, 2).font = mFont; wsH.getCell(sigH + 1, 2).alignment = { horizontal: 'center' };
        wsH.getCell(sigH, 6).value = `${appState.school.kecamatan || '-'},`; wsH.getCell(sigH, 6).font = mFont;
        wsH.mergeCells(sigH, 7, sigH, 8); wsH.getCell(sigH, 7).value = fmtDateId(activeMtg?.tanggal, true); wsH.getCell(sigH, 7).font = mFont;
        wsH.getCell(sigH + 1, 6).value = 'Dibayar Lunas Tgl.'; wsH.getCell(sigH + 1, 6).font = mFont;
        wsH.mergeCells(sigH + 1, 7, sigH + 1, 8); wsH.getCell(sigH + 1, 7).value = fmtDateId(activeMtg?.tanggalLunas || activeMtg?.tanggal, true); wsH.getCell(sigH + 1, 7).font = mFont;
        wsH.mergeCells(sigH + 2, 6, sigH + 2, 8); wsH.getCell(sigH + 2, 6).value = 'Bendahara BOS,'; wsH.getCell(sigH + 2, 6).font = mFont;
        wsH.getRow(sigH + 3).height = 20; wsH.getRow(sigH + 4).height = 20;
        wsH.mergeCells(sigH + 5, 2, sigH + 5, 3); wsH.getCell(sigH + 5, 2).value = ks.nama; wsH.getCell(sigH + 5, 2).font = { name: 'Times New Roman', size: cfgH.font || 9.5, bold: true, underline: true }; wsH.getCell(sigH + 5, 2).alignment = { horizontal: 'center' };
        wsH.mergeCells(sigH + 5, 6, sigH + 5, 8); wsH.getCell(sigH + 5, 6).value = bendahara.nama; wsH.getCell(sigH + 5, 6).font = { name: 'Times New Roman', size: cfgH.font || 9.5, bold: true, underline: true };
        wsH.mergeCells(sigH + 6, 2, sigH + 6, 3); wsH.getCell(sigH + 6, 2).value = ks.nip; wsH.getCell(sigH + 6, 2).font = mBold; wsH.getCell(sigH + 6, 2).alignment = { horizontal: 'center' };
        wsH.mergeCells(sigH + 6, 6, sigH + 6, 8); wsH.getCell(sigH + 6, 6).value = bendahara.nip; wsH.getCell(sigH + 6, 6).font = mBold;

        // 3. SHEET KONSUMSI (PORTRAIT - DAFTAR HADIR KEGIATAN)
        const cfgK = appState.layout?.konsumsi?.kegiatan || getDefaultLayout().konsumsi.kegiatan;
        const wsK = wb.addWorksheet('KONSUMSI', {
            views: [{ showGridLines: false }],
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        const totK = 92;
        wsK.columns = [
            { width: 6 },
            { width: Math.max(22, Math.round(totK * (cfgK.nama / 100))) },
            { width: Math.max(20, Math.round(totK * (cfgK.nip / 100))) },
            { width: Math.max(15, Math.round(totK * (cfgK.jabatan / 100))) },
            { width: Math.max(12, Math.round(totK * (cfgK.ttd / 200))) },
            { width: Math.max(12, Math.round(totK * (cfgK.ttd / 200))) }
        ];
        const kopLines = (appState.school.instansi || '').split('\n').filter(Boolean);
        wsK.mergeCells('A1:F1'); wsK.getCell('A1').value = (kopLines[0] || '').toUpperCase(); wsK.getCell('A1').font = { name: 'Times New Roman', size: 11, bold: true }; wsK.getCell('A1').alignment = { horizontal: 'center' };
        wsK.mergeCells('A2:F2'); wsK.getCell('A2').value = (kopLines.slice(1).join(' ') || '').toUpperCase(); wsK.getCell('A2').font = { name: 'Times New Roman', size: 11.5, bold: true }; wsK.getCell('A2').alignment = { horizontal: 'center' };
        wsK.mergeCells('A3:F3'); wsK.getCell('A3').value = (appState.school.sekolah || '').toUpperCase(); wsK.getCell('A3').font = { name: 'Times New Roman', size: 13.5, bold: true }; wsK.getCell('A3').alignment = { horizontal: 'center' };
        wsK.mergeCells('A4:F4'); wsK.getCell('A4').value = `Alamat: ${appState.school.alamat || ''}`; wsK.getCell('A4').font = { name: 'Times New Roman', size: 8, italic: true }; wsK.getCell('A4').alignment = { horizontal: 'center', wrapText: true };
        for (let c = 1; c <= 6; c++) wsK.getCell(4, c).border = { bottom: { style: 'double', color: { argb: 'FF000000' } } };
        if (lkId !== null) wsK.addImage(lkId, { tl: { col: 0.15, row: 0.15 }, ext: { width: 58, height: 58 } });
        if (krId !== null) wsK.addImage(krId, { tl: { col: 5.1, row: 0.15 }, ext: { width: 58, height: 58 } });

        wsK.mergeCells('A6:F6'); wsK.getCell('A6').value = 'DAFTAR HADIR KEGIATAN'; wsK.getCell('A6').font = { name: 'Times New Roman', size: 12, bold: true }; wsK.getCell('A6').alignment = { horizontal: 'center' };
        const kFont = { name: 'Times New Roman', size: cfgK.font || 9.5 };
        const kBold = { name: 'Times New Roman', size: cfgK.font || 9.5, bold: true };
        [[8, 'Jenis Kegiatan', activeMtg?.agenda || '-', true], [9, 'Hari', fmtHariId(activeMtg?.tanggal), false], [10, 'Tanggal', fmtDateId(activeMtg?.tanggal, false), false], [11, 'Waktu', activeMtg?.waktu || '-', false], [12, 'Acara', activeMtg?.agenda || '-', false]].forEach(([r, lbl, val, bld]) => {
            wsK.mergeCells(r, 1, r, 2); wsK.mergeCells(r, 3, r, 6);
            wsK.getCell(r, 1).value = lbl; wsK.getCell(r, 1).font = kFont;
            wsK.getCell(r, 3).value = val; wsK.getCell(r, 3).font = bld ? kBold : kFont; wsK.getCell(r, 3).alignment = { wrapText: true };
            for (let c = 1; c <= 6; c++) wsK.getCell(r, c).border = thinBorder;
        });
        wsK.mergeCells('E14:F14');
        ['No', 'Nama', 'NIP/NUPTK', 'Jabatan', 'Tanda Tangan'].forEach((h, i) => {
            const c = wsK.getCell(14, i + 1); c.value = h; c.font = kBold; c.fill = headerFill; c.alignment = { horizontal: 'center' }; c.border = thinBorder;
        });
        wsK.getCell(14, 6).border = thinBorder; wsK.getCell(14, 6).fill = headerFill;
        const kStart = 15, rowHeightK = Math.max(22, Math.round((cfgK.rowH || 36) * 0.78));
        pesertaHadir.forEach((p, idx) => {
            const r = kStart + idx, no = idx + 1, odd = no % 2 === 1;
            wsK.getRow(r).height = rowHeightK;
            const namaExcel = p.nama || `........................ (${p.statusLabel || 'Tamu'})`;
            const jabExcel = p.isGuest ? `${p.jabatan || 'Tamu'} (${p.statusLabel || 'Tamu'})` : (p.jabatan || '-');
            [no, namaExcel, p.nip || '-', jabExcel, odd ? no : '', !odd ? no : ''].forEach((v, i) => {
                const cell = wsK.getCell(r, i + 1); cell.value = v; cell.font = kFont;
                if (i === 4) {
                    cell.alignment = { vertical: 'top', horizontal: 'left' };
                    cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'dotted', color: { argb: 'FF64748B' } } };
                } else if (i === 5) {
                    cell.alignment = { vertical: 'top', horizontal: 'left' };
                    cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' }, left: { style: 'dotted', color: { argb: 'FF64748B' } } };
                } else {
                    cell.alignment = { vertical: 'middle', horizontal: [0, 2, 3].includes(i) ? 'center' : 'left', wrapText: true };
                    cell.border = thinBorder;
                }
            });
        });
        const sigK = kStart + Math.max(1, pesertaHadir.length) + 2;
        wsK.mergeCells(sigK, 5, sigK, 6); wsK.getCell(sigK, 5).value = 'Kepala Sekolah,'; wsK.getCell(sigK, 5).font = kFont;
        wsK.getRow(sigK + 1).height = 20; wsK.getRow(sigK + 2).height = 20;
        wsK.mergeCells(sigK + 3, 5, sigK + 3, 6); wsK.getCell(sigK + 3, 5).value = ks.nama; wsK.getCell(sigK + 3, 5).font = { name: 'Times New Roman', size: cfgK.font || 9.5, bold: true, underline: true };
        wsK.mergeCells(sigK + 4, 5, sigK + 4, 6); wsK.getCell(sigK + 4, 5).value = ks.nip; wsK.getCell(sigK + 4, 5).font = kFont;

        // 4. SHEET RESUME (PORTRAIT - NOTULEN)
        const cfgR = appState.layout?.konsumsi?.resume || getDefaultLayout().konsumsi.resume;
        const wsR = wb.addWorksheet('RESUME', {
            views: [{ showGridLines: false }],
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        wsR.columns = [{ width: 22 }, { width: 3 }, { width: 34 }, { width: 34 }];
        wsR.mergeCells('A1:D1'); wsR.getCell('A1').value = (kopLines[0] || '').toUpperCase(); wsR.getCell('A1').font = { name: 'Times New Roman', size: 11, bold: true }; wsR.getCell('A1').alignment = { horizontal: 'center' };
        wsR.mergeCells('A2:D2'); wsR.getCell('A2').value = (kopLines.slice(1).join(' ') || '').toUpperCase(); wsR.getCell('A2').font = { name: 'Times New Roman', size: 11.5, bold: true }; wsR.getCell('A2').alignment = { horizontal: 'center' };
        wsR.mergeCells('A3:D3'); wsR.getCell('A3').value = (appState.school.sekolah || '').toUpperCase(); wsR.getCell('A3').font = { name: 'Times New Roman', size: 13.5, bold: true }; wsR.getCell('A3').alignment = { horizontal: 'center' };
        wsR.mergeCells('A4:D4'); wsR.getCell('A4').value = `Alamat: ${appState.school.alamat || ''}`; wsR.getCell('A4').font = { name: 'Times New Roman', size: 8, italic: true }; wsR.getCell('A4').alignment = { horizontal: 'center', wrapText: true };
        for (let c = 1; c <= 4; c++) wsR.getCell(4, c).border = { bottom: { style: 'double', color: { argb: 'FF000000' } } };
        if (lkId !== null) wsR.addImage(lkId, { tl: { col: 0.1, row: 0.15 }, ext: { width: 58, height: 58 } });
        if (krId !== null) wsR.addImage(krId, { tl: { col: 3.65, row: 0.15 }, ext: { width: 58, height: 58 } });

        wsR.mergeCells('A6:D6'); wsR.getCell('A6').value = 'NOTULEN / RESUME RAPAT'; wsR.getCell('A6').font = { name: 'Times New Roman', size: 12.5, bold: true, underline: true }; wsR.getCell('A6').alignment = { horizontal: 'center' };
        const rFont = { name: 'Times New Roman', size: cfgR.font || 10.5 };
        const rBold = { name: 'Times New Roman', size: cfgR.font || 10.5, bold: true };
        [
            [8, 'Hari / Tanggal', fmtDateId(activeMtg?.tanggal, true), true],
            [9, 'Waktu', activeMtg?.waktu || '-', false],
            [10, 'Tempat', activeMtg?.tempat || '-', false],
            [11, 'Pimpinan Rapat', `${ks.nama} (Kepala Sekolah)`, false],
            [12, 'Notulis Rapat', notulisActive.nama, false],
            [13, 'Jumlah Peserta', `${pesertaHadir.length} Orang`, false],
            [14, 'Acara / Kegiatan', activeMtg?.agenda || '-', true]
        ].forEach(([r, lbl, val, bld]) => {
            wsR.mergeCells(r, 3, r, 4);
            wsR.getCell(r, 1).value = lbl; wsR.getCell(r, 1).font = rFont;
            wsR.getCell(r, 2).value = ':'; wsR.getCell(r, 2).font = rFont;
            wsR.getCell(r, 3).value = val; wsR.getCell(r, 3).font = bld ? rBold : rFont; wsR.getCell(r, 3).alignment = { wrapText: true };
        });

        wsR.mergeCells('A16:D16'); wsR.getCell('A16').value = 'Jalannya Rapat / Pembahasan & Keputusan:'; wsR.getCell('A16').font = rBold;
        for (let c = 1; c <= 4; c++) wsR.getCell(16, c).border = { top: { style: 'thin', color: { argb: 'FF000000' } } };
        wsR.mergeCells('A17:D24');
        wsR.getCell('A17').value = { formula: `INDEX(MASTER!L${mtgStartRow}:L${mtgEndRow},MASTER!J2)`, result: activeMtg?.resume || '' };
        wsR.getCell('A17').font = rFont; wsR.getCell('A17').alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
        for (let r = 17; r <= 24; r++) wsR.getRow(r).height = 24;
        setRangeBorder(wsR, 17, 24, 1, 4, 'thin');

        const sigR = 26;
        wsR.mergeCells(sigR, 1, sigR, 2); wsR.getCell(sigR, 1).value = 'Mengetahui,'; wsR.getCell(sigR, 1).font = rFont; wsR.getCell(sigR, 1).alignment = { horizontal: 'center' };
        wsR.getCell(sigR, 4).value = `${appState.school.kecamatan || '-'}, ${fmtDateId(activeMtg?.tanggal, false)}`; wsR.getCell(sigR, 4).font = rFont; wsR.getCell(sigR, 4).alignment = { horizontal: 'center' };
        wsR.mergeCells(sigR + 1, 1, sigR + 1, 2); wsR.getCell(sigR + 1, 1).value = 'Kepala Sekolah,'; wsR.getCell(sigR + 1, 1).font = rFont; wsR.getCell(sigR + 1, 1).alignment = { horizontal: 'center' };
        wsR.getCell(sigR + 1, 4).value = 'Notulis Rapat,'; wsR.getCell(sigR + 1, 4).font = rFont; wsR.getCell(sigR + 1, 4).alignment = { horizontal: 'center' };
        wsR.getRow(sigR + 2).height = 22; wsR.getRow(sigR + 3).height = 22;
        wsR.mergeCells(sigR + 4, 1, sigR + 4, 2); wsR.getCell(sigR + 4, 1).value = ks.nama; wsR.getCell(sigR + 4, 1).font = { name: 'Times New Roman', size: cfgR.font || 10.5, bold: true, underline: true }; wsR.getCell(sigR + 4, 1).alignment = { horizontal: 'center' };
        wsR.getCell(sigR + 4, 4).value = notulisActive.nama; wsR.getCell(sigR + 4, 4).font = { name: 'Times New Roman', size: cfgR.font || 10.5, bold: true, underline: true }; wsR.getCell(sigR + 4, 4).alignment = { horizontal: 'center' };
        wsR.mergeCells(sigR + 5, 1, sigR + 5, 2); wsR.getCell(sigR + 5, 1).value = ks.nip; wsR.getCell(sigR + 5, 1).font = rFont; wsR.getCell(sigR + 5, 1).alignment = { horizontal: 'center' };
        wsR.getCell(sigR + 5, 4).value = notulisActive.nip; wsR.getCell(sigR + 5, 4).font = rFont; wsR.getCell(sigR + 5, 4).alignment = { horizontal: 'center' };

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const mSuffix = appState.activeMonth && appState.activeMonth !== 'all' ? '_' + formatMonthKeyLabel(appState.activeMonth).replace(/\s+/g, '_') : '';
        a.download = `Administrasi_Rapat_${(activeMtg?.nomorBnu || 'SPJ').replace(/[^a-zA-Z0-9_-]/g, '_')}${mSuffix}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('File Excel Konsumsi 4 sheet lengkap berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel Konsumsi: ' + err.message, 'error');
    }
}
