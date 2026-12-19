// ==================== PARSER BKU ARKAS BERBASIS ANCHOR TANGGAL (PDF / EXCEL / PASTE) ====================
function parseIdNumber(val) {
    if (typeof val === 'number') return Math.round(val); if (!val) return 0;
    let s = String(val).trim().replace(/Rp\.?\s*/gi, '').replace(/\s+/g, ''); if (!s || s === '-' || s === '0') return 0;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else if (/^\d+(,\d{1,2})?$/.test(s)) s = s.replace(',', '.');
    else s = s.replace(/[^\d.-]/g, ''); const num = parseFloat(s);
    return isNaN(num) ? 0 : Math.round(num); }
function normDateIso(val) {
    if (typeof val === 'number' && val > 30000 && val < 90000) {
        return new Date(Math.round((val - 25569) * 86400 * 1000)).toISOString().slice(0, 10); }
    const s = String(val || '').trim(); if (!s) return new Date().toISOString().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; const dmy = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (dmy) {
        const yr = dmy[3].length === 2 ? '20' + dmy[3] : dmy[3]; return `${yr}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`; }
    const bulanMap = { januari: '01', februari: '02', maret: '03', april: '04', mei: '05', juni: '06', juli: '07', agustus: '08', september: '09', oktober: '10', november: '11', desember: '12' };
    const txtM = s.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
    if (txtM && bulanMap[txtM[2]]) return `${txtM[3]}-${bulanMap[txtM[2]]}-${txtM[1].padStart(2, '0')}`;
    return new Date().toISOString().slice(0, 10); }
function isPureDateStr(s) {
    const str = String(s || '').trim(); return /^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/.test(str) || /^\d{4}-\d{2}-\d{2}$/.test(str); }
function classifyBkuItem(rekening, uraian, program = '') {
    if (typeof smartClassifyArkas2027 === 'function') {
        return smartClassifyArkas2027(rekening, uraian, program);
    }
    const rek = String(rekening || '').replace(/\s+/g, ''); const u = String(uraian || '').toLowerCase();
    let kategori = 'spj'; let jenis = 'Belanja Barang';
    const isGoodsOrAssetRek = /^(5\.1\.02\.01\.|5\.2\.)/.test(rek);
    const hasEkskulKw = /\b(ekskul|ekstra\s*kurikuler|extra\s*kurikuler|ekstra\s*kulikuler|extra\s*kulikuler|ekstrakurikuler|extrakulikurer|ekstrakulikuler)\b/i.test(u);
    const hasPembinaKw = /\b(pembina|pelatih)\s+(ekstra|ekskul|pramuka|olahraga|seni|tari|silat|karate|futsal|drumband|paskibra|hadroh|marawis|btq|tahfidz)\b/i.test(u);
    const hasHonorCue = /\b(honor|honorarium|jasa|insentif|imbalan|pembina|pelatih)\b/i.test(u);
    if (/^5\.1\.02\.01\.01\.005[2-8]$/.test(rek) || /\b(konsumsi|makan|makanan|snack|kudapan|mamin|nasi\s*box|nasi\s*kotak|jamuan|catering|katering)\b/i.test(u)) {
        kategori = 'konsumsi'; jenis = 'Belanja Barang';
    } else if (/^5\.1\.02\.02\.01\.0016$/.test(rek) || /\b(tukang|upah|honor\s+tukang|ongkos\s+tukang|jasa\s+tukang|pekerja\s+bangunan|pekerja\s+pemeliharaan|kuli|kenek|laden|hok)\b/i.test(u)) {
        kategori = 'tukang'; jenis = rek.startsWith('5.1.02.03.') ? 'Belanja Pemeliharaan' : 'Belanja Jasa';
    } else if (/^5\.1\.02\.02\.01\.0029$/.test(rek) || /\b(pemutakhiran\s+data\s+wilayah|beban\s+jasa\s+tenaga\s+ahli)\b/i.test(u) || ((hasPembinaKw || (hasEkskulKw && (!isGoodsOrAssetRek || hasHonorCue))) && !/\bpendaftaran\b/i.test(u))) {
        kategori = 'ekskul'; jenis = 'Honor Pembina Ekskul';
    } else if (/\b(pulsa|kuota|paket\s*data|isi\s*ulang\s*(internet|kuota|pulsa)|kuota\s*internet|pulsa\s*internet)\b/i.test(u)) {
        kategori = 'kuota'; jenis = 'Belanja Jasa';
    } else if (/^5\.1\.02\.02\.01\.0013$/.test(rek) || /\bhonor(arium)?\b/i.test(u)) {
        kategori = 'honor'; jenis = 'Belanja Jasa';
    } else if (/^5\.1\.02\.04\./.test(rek) || /\b(transpor|transport|transportasi|perjalanan\s+dinas|sppd)\b/i.test(u)) {
        kategori = 'transpor'; jenis = 'Perjalanan Dinas';
    } else if (rek.startsWith('5.2.')) {
        jenis = 'Belanja Modal'; } else if (rek.startsWith('5.1.02.03.')) {
        jenis = 'Belanja Pemeliharaan'; } else if (rek.startsWith('5.1.02.02.')) {
        jenis = 'Belanja Jasa'; }
    return { kategori, jenis }; }
async function extractRowsFromArkasPdf(arrayBuffer) {
    if (typeof pdfjsLib === 'undefined') throw new Error('Library PDF.js belum termuat (periksa koneksi internet atau jalankan Siapkan_Mode_Offline.bat).');
    pdfjsLib.GlobalWorkerOptions.workerSrc = window.__OFFLINE_VENDOR_READY ? 'vendor/pdf.worker.min.js' : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const structuredRows = [['Tanggal', 'Kode Kegiatan', 'Kode Rekening', 'No. Bukti', 'Uraian', 'Penerimaan', 'Pengeluaran', 'Saldo']];
    let pageW = 842; let cachedRekBounds = null;
    let cachedAmountMinX = null; let cachedAnchorMaxX = 140;
    for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p); const vp = page.getViewport({ scale: 1 });
        pageW = vp.width || pageW; const tc = await page.getTextContent();
        const items = tc.items
            .filter(it => it.str && it.str.trim() !== '')
            .map(it => ({
                str: it.str.trim(),
                x: it.transform[4],
                y: it.transform[5],
                w: it.width || 0
            })); if (items.length === 0) continue;
        // Ekstrak metadata sekolah & batas atas/bawah tabel dari baris teks
        const rawLines = []; const sortedForLines = [...items].sort((a, b) => Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x);
        sortedForLines.forEach(it => {
            const last = rawLines[rawLines.length - 1]; if (last && Math.abs(last.y - it.y) <= 4) last.items.push(it);
            else rawLines.push({ y: it.y, items: [it] }); }); let tableTopY = vp.height + 50;
        let tableBottomY = -10; rawLines.forEach(ln => {
            ln.items.sort((a, b) => a.x - b.x); const text = ln.items.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
            // Baca metadata header BKU halaman 1
            const npsnM = text.match(/NPSN\s*:\s*(\d+)/i); if (npsnM) appState.school.npsn = npsnM[1].trim();
            const sekM = text.match(/Nama\s+Sekolah\s*:\s*(.+?)(?=$|\s+NPSN\b|\s+BKU\b|\s+Halaman\b)/i);
            if (sekM && !/NPSN/i.test(sekM[1])) appState.school.sekolah = sekM[1].trim();
            const sdM = text.match(/Sumber\s+Dana\s*:\s*(.+)$/i); if (sdM) appState.school.sumberDana = sdM[1].trim();
            const isColNums = /^1\s+2\s+3\s+4\s+5\s+6\s+7\s+8$/.test(text);
            const isTableHdr = /TANGGAL/i.test(text) && /URAIAN/i.test(text) && /PENGELUARAN/i.test(text); if (isColNums || isTableHdr) {
                tableTopY = Math.min(tableTopY, ln.y - 3); }
            if (/^(Jumlah|Pada hari ini|Saldo\s+Buku\s+Kas\s+Umum)/i.test(text) && ln.y < tableTopY) {
                tableBottomY = Math.max(tableBottomY, ln.y + 3); }
            if (/^(BKU\s+[A-Za-z]+\s+\d{4}|Halaman\s+\d+\s+dari\s+\d+)/i.test(text) && ln.y < vp.height * 0.35 && ln.y < tableTopY) {
                tableBottomY = Math.max(tableBottomY, ln.y + 3); } });
        const tableItems = items.filter(it => it.y < tableTopY && it.y > tableBottomY);
        // Deteksi zona kolom X Kode Rekening & kolom nominal kanan pada halaman ini
        const rekPrefixItems = tableItems.filter(it => /^5\.[12]\.\d{2}\.\d{2}\.\d{2}/.test(it.str.replace(/\s+/g, '')));
        if (rekPrefixItems.length > 0) {
            const minRx = Math.min(...rekPrefixItems.map(i => i.x)); const maxRx = Math.max(...rekPrefixItems.map(i => i.x + (i.w || 65)));
            cachedRekBounds = { min: minRx - 10, max: maxRx + 28 }; }
        // Anchor tanggal di kolom paling kiri
        const rawDates = tableItems.filter(it => isPureDateStr(it.str));
        const minDateX = rawDates.length ? Math.min(...rawDates.map(d => d.x)) : pageW * 0.05;
        cachedAnchorMaxX = Math.max(cachedAnchorMaxX, minDateX + 55); const anchors = rawDates
            .filter(it => it.x <= minDateX + 45)
            .sort((a, b) => b.y - a.y); if (anchors.length === 0) continue;
        // Deteksi batas X minimum kolom nominal (Penerimaan | Pengeluaran | Saldo)
        const rightNumCandidates = tableItems.filter(it =>
            it.x > pageW * 0.58 && /^(0|\d{1,3}(\.\d{3})+(,\d+)?)$/.test(it.str)
        ); if (rightNumCandidates.length >= 3) {
            // Kelompokkan berdasarkan Y terdekat anchor dan ambil angka paling kiri dari triplet kanan
            const tripletMinXs = []; anchors.forEach(anc => {
                const rowNums = rightNumCandidates
                    .filter(it => Math.abs(it.y - anc.y) <= 8)
                    .sort((a, b) => a.x - b.x); if (rowNums.length === 3) tripletMinXs.push(rowNums[0].x); });
            if (tripletMinXs.length > 0) {
                cachedAmountMinX = Math.min(...tripletMinXs) - 18; } }
        const amountMinX = cachedAmountMinX || (pageW * 0.66);
        // Siapkan wadah tiap baris anchor
        const rows = anchors.map((anc, idx) => ({
            idx,
            y: anc.y,
            dateStr: anc.str,
            items: []
        }));
        // Kelompokkan item Uraian terlebih dahulu secara vertikal bila jarak antar baris uraian rapat (<= 11.5pt)
        // supaya multi-line Uraian 2-3 baris selalu ditetapkan utuh ke anchor Y terdekatnya!
        const rekBounds = cachedRekBounds || { min: pageW * 0.14, max: pageW * 0.28 }; const uraianItems = [];
        const otherItems = []; tableItems.forEach(it => {
            if (isPureDateStr(it.str) && it.x <= minDateX + 45) return; // anchor sendiri
            const isLikelyUraian = it.x > (rekBounds.max + 15) && it.x < amountMinX &&
                !/^(BNU|BPU|BBU|KKP|STS)[-\s]?\d+[A-Z0-9]*$/i.test(it.str.replace(/\s+/g, '')) &&
                !/^\d{2}\.\d{2}(\.\d{2})?\.?$/.test(it.str.replace(/\s+/g, '')); if (isLikelyUraian) uraianItems.push(it);
            else otherItems.push(it); }); const findBestAnchor = (targetY) => {
            let bestIdx = -1; let bestDist = Infinity;
            rows.forEach((rw, idx) => {
                const dist = Math.abs(targetY - rw.y); if (dist < bestDist) { bestDist = dist; bestIdx = idx; } });
            return bestDist <= 38 ? bestIdx : -1; };
        // Assign item kolom kiri, rekening, no bukti, dan nominal ke anchor terdekat
        otherItems.forEach(it => {
            const idx = findBestAnchor(it.y); if (idx >= 0) rows[idx].items.push({ ...it, roleHint: 'meta' }); });
        // Gabungkan line-line Uraian menjadi blok multi-baris berdasarkan jeda vertikal antar baris tabel vs antar baris wrap
        const uLines = []; [...uraianItems].sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x).forEach(it => {
            const last = uLines[uLines.length - 1]; if (last && Math.abs(last.y - it.y) <= 3.5) last.items.push(it);
            else uLines.push({ y: it.y, items: [it] }); }); const uBlocks = [];
        uLines.forEach(ln => {
            const lastBlk = uBlocks[uBlocks.length - 1];
            // Jarak baris wrap di dalam sel yang sama umumnya 7.5 - 11.5pt, sedangkan pindah sel > 13.5pt
            if (lastBlk && (lastBlk.lastY - ln.y) <= 12.2) {
                // Pastikan tidak melompati dua anchor yang sangat berbeda jika sel 1-baris sangat mepet
                const blkAnchorIdx = findBestAnchor(lastBlk.centerY); const lnAnchorIdx = findBestAnchor(ln.y);
                if (blkAnchorIdx === lnAnchorIdx || (lastBlk.lastY - ln.y) <= 11.2) {
                    lastBlk.lines.push(ln); lastBlk.lastY = ln.y;
                    lastBlk.centerY = lastBlk.lines.reduce((s, l) => s + l.y, 0) / lastBlk.lines.length; return; } }
            uBlocks.push({ lines: [ln], lastY: ln.y, centerY: ln.y }); }); uBlocks.forEach(blk => {
            const idx = findBestAnchor(blk.centerY); if (idx >= 0) {
                blk.lines.forEach(ln => {
                    ln.items.forEach(it => rows[idx].items.push({ ...it, roleHint: 'uraian' })); }); } });
        // Susun hasil terstruktur tiap baris anchor
        rows.forEach(rw => {
            let program = ''; let noBukti = '';
            const rekParts = []; const amtNums = [];
            const urItems = []; rw.items.forEach(it => {
                const s = it.str; const compact = s.replace(/\s+/g, '');
                if (it.roleHint === 'uraian') {
                    urItems.push(it); return; }
                if (/^\d{2}\.\d{2}(\.\d{2})?\.?$/.test(compact)) {
                    if (!program) program = compact; return; }
                if (/^5\.[12]\.\d{2}\.\d{2}\.\d{2}(\.\d{2})?$/.test(compact) || (/^\d{2}$/.test(compact) && it.x >= rekBounds.min && it.x <= rekBounds.max)) {
                    rekParts.push(it); return; }
                if (/^(BNU|BPU|BBU|KKP|STS)[-\s]?\d+[A-Z0-9]*$/i.test(s)) {
                    if (!noBukti) noBukti = compact.toUpperCase(); return; }
                if (it.x >= amountMinX && /^(0|\d{1,3}(\.\d{3})*(,\d+)?)$/.test(s)) {
                    amtNums.push(it); return; }
                // Sisanya di kolom Uraian (misal BNU/Kode tidak match exact atau teks pendek di x antara noBukti & amount)
                if (it.x > (rekBounds.max + 10) && it.x < amountMinX) {
                    urItems.push(it); } }); rekParts.sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x);
            const rekening = rekParts.map(x => x.str.replace(/\s+/g, '')).join('');
            urItems.sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x);
            const uraian = urItems.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim(); amtNums.sort((a, b) => a.x - b.x);
            let pen = 0, peng = 0, saldo = 0; if (amtNums.length >= 3) {
                pen = parseIdNumber(amtNums[amtNums.length - 3].str); peng = parseIdNumber(amtNums[amtNums.length - 2].str);
                saldo = parseIdNumber(amtNums[amtNums.length - 1].str); } else if (amtNums.length === 2) {
                peng = parseIdNumber(amtNums[0].str); saldo = parseIdNumber(amtNums[1].str);
            } else if (amtNums.length === 1) {
                peng = parseIdNumber(amtNums[0].str); }
            if (uraian) {
                structuredRows.push([normDateIso(rw.dateStr), program, rekening, noBukti, uraian, pen, peng, saldo]); }
        }); }
    return structuredRows; }
function parsePastedBkuToMatrix(rawText) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean); const matrix = [];
    // Cek apakah format Tab-separated (dari Excel)
    const tabCount = lines.filter(l => l.includes('\t') || l.includes(';')).length; if (tabCount >= Math.max(1, lines.length * 0.5)) {
        return lines.map(l => l.includes('\t') ? l.split('\t').map(c => c.trim()) : l.split(';').map(c => c.trim())); }
    // Format copy-paste langsung dari PDF ARKAS (spasi, sering terpecah 2-3 baris)
    const ignoreLine = /^(BKU\s|Halaman\s\d|Jumlah\b|Pada hari ini|Saldo\s+Buku|Menyetujui|Kepala\s+Sekolah|Bendahara|Terdiri\s+Dari|NIP\.|TANGGAL|KODE\s+KEGIATAN|KODE\s+REKENING|NO\.\s*BUKTI|URAIAN|1\s+2\s+3\s+4|NPSN|Nama\s+Sekolah|Desa\/Kecamatan|Kabupaten|Provinsi|Sumber\s+Dana|B\s+U\s+K\s+U)/i;
    const mergedLogicalLines = []; lines.forEach(line => {
        if (ignoreLine.test(line)) return; if (/^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}\b/.test(line)) {
            mergedLogicalLines.push(line); } else if (mergedLogicalLines.length > 0) {
            mergedLogicalLines[mergedLogicalLines.length - 1] += ' ' + line; } });
    matrix.push(['Tanggal', 'Kode Kegiatan', 'Kode Rekening', 'No. Bukti', 'Uraian', 'Penerimaan', 'Pengeluaran', 'Saldo']);
    mergedLogicalLines.forEach(line => {
        let rest = line; const dMatch = rest.match(/^(\d{1,2}[-\/]\d{1,2}[-\/]\d{4})\b/);
        if (!dMatch) return; const tgl = normDateIso(dMatch[1]);
        rest = rest.slice(dMatch[0].length); let program = '';
        rest = rest.replace(/\b(\d{2}\.\d{2}\.\d{2}\.?)\b/, (_m, g1) => { program = g1; return ' '; }); let rekening = '';
        rest = rest.replace(/\b(5\.[12]\.\d{2}\.\d{2}\.\d{2})\s*(\d{2})?\b/, (_m, g1, g2) => {
            rekening = g1 + (g2 || ''); return ' '; });
        let noBukti = ''; rest = rest.replace(/\b((?:BNU|BPU|BBU|KKP|STS)[-\s]?\d+[A-Z0-9]*)\b/i, (_m, g1) => {
            noBukti = g1.replace(/\s+/g, '').toUpperCase(); return ' '; });
        let pen = 0, peng = 0, saldo = 0;
        const tripletRegex = /(?:^|\s)(0|\d{1,3}(?:\.\d{3})+)\s+(0|\d{1,3}(?:\.\d{3})+)\s+(\d{1,3}(?:\.\d{3})+)(?=\s|$)/;
        const tMatch = rest.match(tripletRegex); if (tMatch) {
            pen = parseIdNumber(tMatch[1]); peng = parseIdNumber(tMatch[2]);
            saldo = parseIdNumber(tMatch[3]); rest = rest.replace(tripletRegex, ' '); }
        const uraian = rest.replace(/\s+/g, ' ').trim(); if (uraian) {
            matrix.push([tgl, program, rekening, noBukti, uraian, pen, peng, saldo]); } }); return matrix; }
let bkuActiveLedgerTab = 'belanja'; let bkuSmartGrouping = true;
const bkuExpandedGroups = new Set(); let lastParsedBkuLedgerRows = [];
function classifyBkuRowType(uraian, noBukti, pen, peng) {
    const u = String(uraian || '').trim(); const nb = String(noBukti || '').trim();
    if (/^saldo\s+(bank|tunai|awal|kas|buku)/i.test(u)) return 'saldo_awal';
    if (/^(terima|penerimaan)\s+dana\b/i.test(u) || /^BBU/i.test(nb)) return 'terima_dana';
    if (/^(tarik\s+tunai|setor\s+tunai|pergeseran\s+uang)/i.test(u)) return 'mutasi_kas';
    if (/^pajak\s+bunga/i.test(u)) return 'pajak';
    if (/^(bunga\s+bank|biaya\s+admin)/i.test(u)) return 'bunga_bank';
    if (/^(terima|setor|pungut|potong)\s+(pph|ppn|pajak\b)/i.test(u)) return 'pajak'; if ((Number(peng) || 0) > 0) return 'belanja';
    if ((Number(pen) || 0) > 0) return 'terima_dana'; return 'lainnya'; }
function parseMatrixToBkuData(aoa) {
    const drafts = []; const ledgerRows = [];
    if (typeof detectArkasDocumentKindFromMatrix === 'function' && detectArkasDocumentKindFromMatrix(aoa) === 'rkas') {
        lastParsedBkuLedgerRows = [];
        return { drafts, ledgerRows };
    }
    let colMap = null; let lastDate = new Date().toISOString().slice(0, 10);
    let sawExplicitDateOrBukti = false;
    const ignoreMetaRegex = /(^jumlah\b|^menyetujui\b|^kepala\s*sekolah\b|^bendahara\b|^halaman\s*\d+|^pada\s+hari\s+ini\b|^saldo\s+buku\s+kas\s+umum\b|^1\s+2\s+3\s+4)/i;
    const batchTs = Date.now(); for (let r = 0; r < aoa.length; r++) {
        const row = aoa[r]; if (!Array.isArray(row) || row.every(c => !String(c || '').trim())) continue;
        const rowLower = row.map(c => String(c || '').toLowerCase().trim());
        if (!colMap && rowLower.some(c => c.includes('uraian')) && (rowLower.some(c => c.includes('bukti')) || rowLower.some(c => c.includes('pengeluaran')))) {
            colMap = {
                tgl: rowLower.findIndex(c => c.includes('tanggal') || c === 'tgl'),
                prog: rowLower.findIndex(c => c.includes('kegiatan') || c.includes('program')),
                rek: rowLower.findIndex(c => c.includes('rekening')),
                bukti: rowLower.findIndex(c => c.includes('bukti') || c.includes('bnu')),
                uraian: rowLower.findIndex(c => c.includes('uraian') || c.includes('keterangan')),
                masuk: rowLower.findIndex(c => c.includes('penerimaan') || c.includes('debit')),
                keluar: rowLower.findIndex(c => c.includes('pengeluaran') || c.includes('kredit')),
                saldo: rowLower.findIndex(c => c.includes('saldo')) }; continue; }
        const joined = row.map(c => String(c || '').trim()).filter(Boolean).join(' ');
        if (!joined || ignoreMetaRegex.test(joined)) continue; let tanggal = lastDate;
        let program = ''; let rekening = '';
        let noBukti = ''; let uraian = '';
        let penerimaan = 0; let pengeluaran = 0;
        let saldo = 0; let hasExplicitSaldo = false;
        if (colMap && colMap.uraian >= 0 && colMap.keluar >= 0) {
            if (colMap.tgl >= 0 && row[colMap.tgl]) { tanggal = normDateIso(row[colMap.tgl]); lastDate = tanggal; sawExplicitDateOrBukti = true; }
            program = colMap.prog >= 0 ? String(row[colMap.prog] || '').trim() : '';
            rekening = colMap.rek >= 0 ? String(row[colMap.rek] || '').replace(/\s+/g, '') : '';
            noBukti = colMap.bukti >= 0 ? String(row[colMap.bukti] || '').trim().toUpperCase() : '';
            if (noBukti) sawExplicitDateOrBukti = true;
            uraian = String(row[colMap.uraian] || '').trim(); penerimaan = colMap.masuk >= 0 ? parseIdNumber(row[colMap.masuk]) : 0;
            pengeluaran = parseIdNumber(row[colMap.keluar]); if (colMap.saldo >= 0 && String(row[colMap.saldo] ?? '').trim() !== '') {
                saldo = parseIdNumber(row[colMap.saldo]); hasExplicitSaldo = true; }
        } else {
            const uraianParts = []; const numCandidates = [];
            row.forEach(cell => {
                const s = String(cell || '').trim(); if (!s) return;
                const compact = s.replace(/\s+/g, ''); if (isPureDateStr(s)) { tanggal = normDateIso(s); lastDate = tanggal; sawExplicitDateOrBukti = true; return; }
                if (/^\d{2}\.\d{2}(\.\d{2})?\.?$/.test(compact)) { if (!program) program = compact; return; }
                if (/^5\.[12]\.\d{2}\.\d{2}\.\d{2}(\.\d{2,4})?$/.test(compact)) {
                    if (!rekening || compact.length > rekening.length) rekening = compact; return; }
                if (/^(BNU|BPU|BBU|KKP|STS)[-\s]?\d+[A-Z0-9]*$/i.test(s)) { if (!noBukti) noBukti = compact.toUpperCase(); sawExplicitDateOrBukti = true; return; }
                if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /^-?\d+$/.test(s)) {
                    numCandidates.push(parseIdNumber(s)); return; }
                uraianParts.push(s); }); if (numCandidates.length >= 3) {
                penerimaan = numCandidates[numCandidates.length - 3]; pengeluaran = numCandidates[numCandidates.length - 2];
                saldo = numCandidates[numCandidates.length - 1]; hasExplicitSaldo = true;
            } else if (numCandidates.length === 2) {
                pengeluaran = numCandidates[0]; saldo = numCandidates[1];
                hasExplicitSaldo = true; } else if (numCandidates.length === 1) {
                pengeluaran = numCandidates[0]; }
            uraian = uraianParts.join(' ')
                .replace(/5\.[12]\.\d{2}\.\d{2}\.\d{2}\s*\d{0,2}/g, '')
                .replace(/\b(BNU|BPU|BBU)[-\s]?\d+\b/gi, '')
                .replace(/\s+/g, ' ').trim(); }
        if (!uraian) continue; const rowType = classifyBkuRowType(uraian, noBukti, penerimaan, pengeluaran);
        if (rowType === 'lainnya' && penerimaan === 0 && pengeluaran === 0 && !/^saldo\b/i.test(uraian)) continue;
        const bulanKey = getMonthKeyFromIso(tanggal); let kategori = '';
        let jenis = ''; let draftId = '';
        if (rowType === 'belanja' && pengeluaran > 0 && (noBukti || rekening)) {
            const cl = classifyBkuItem(rekening, uraian, program); kategori = cl.kategori;
            jenis = cl.jenis; draftId = `dr-${batchTs}-${r}-${drafts.length + 1}`;
            const finalBukti = noBukti || ('BNU' + (80 + drafts.length + 1)); noBukti = finalBukti;
            drafts.push({
                id: draftId,
                tanggal,
                bulanKey,
                program: program || '03.03.06.',
                rekening: rekening || '5.1.02.01.01.0001',
                noBukti: finalBukti,
                uraian,
                kategori,
                jenis,
                jumlah: pengeluaran
            }); }
        const prevSaldo = ledgerRows.length > 0 ? (Number(ledgerRows[ledgerRows.length - 1].saldo) || 0) : 0;
        const finalSaldo = hasExplicitSaldo ? saldo : (prevSaldo + penerimaan - pengeluaran); ledgerRows.push({
            id: `led-${batchTs}-${ledgerRows.length + 1}`,
            draftId,
            no: ledgerRows.length + 1,
            tanggal,
            bulanKey,
            program,
            rekening,
            noBukti,
            uraian,
            penerimaan,
            pengeluaran,
            saldo: finalSaldo,
            rowType,
            kategori,
            jenis
        }); }
    if (!colMap && !sawExplicitDateOrBukti) {
        lastParsedBkuLedgerRows = [];
        return { drafts: [], ledgerRows: [] };
    }
    lastParsedBkuLedgerRows = ledgerRows; return { drafts, ledgerRows }; }
function parseMatrixToDrafts(aoa) {
    return parseMatrixToBkuData(aoa).drafts; }
function mergeImportedDraftsByMonth(extracted, customLedgerRows = null) {
    const hasDrafts = Array.isArray(extracted) && extracted.length > 0;
    const ledgerSource = Array.isArray(customLedgerRows) && customLedgerRows.length > 0
        ? customLedgerRows
        : (Array.isArray(lastParsedBkuLedgerRows) && lastParsedBkuLedgerRows.length > 0 ? lastParsedBkuLedgerRows : []);
    lastParsedBkuLedgerRows = []; if (!hasDrafts && ledgerSource.length === 0) return;
    const norm = (extracted || []).map(d => ({ ...d, bulanKey: getDraftMonthKey(d) })); const normLedger = ledgerSource.length > 0
        ? ledgerSource.map((r, i) => ({ ...r, bulanKey: r?.bulanKey || getMonthKeyFromIso(r?.tanggal), no: r?.no || (i + 1) }))
        : norm.map((d, i) => ({
            id: 'led-syn-' + d.id,
            draftId: d.id,
            no: i + 1,
            tanggal: d.tanggal,
            bulanKey: d.bulanKey,
            program: d.program || '',
            rekening: d.rekening || '',
            noBukti: d.noBukti || '',
            uraian: d.uraian || '',
            penerimaan: 0,
            pengeluaran: Number(d.jumlah) || 0,
            saldo: 0,
            rowType: 'belanja',
            kategori: d.kategori || 'spj',
            jenis: d.jenis || 'Belanja Barang'
        })); const importedMonths = Array.from(new Set([
        ...norm.map(d => getDraftMonthKey(d)),
        ...normLedger.map(r => r.bulanKey)
    ])).filter(Boolean).sort();
    // Jika BKU yang diunggah berasal dari Tahun Anggaran berbeda (misal 2027), amankan tahun aktif (2026) & pindah otomatis ke kantong tahun tersebut
    const impYears = Array.from(new Set(importedMonths.map(m => String(m || '').slice(0, 4)).filter(y => /^20\d{2}$/.test(y))));
    if (impYears.length === 1 && impYears[0] !== String(appState.school?.tahun || '2026') && typeof switchFiscalYearWorkspace === 'function') {
        switchFiscalYearWorkspace(impYears[0], true);
    }
    runBkuDistributorPreSyncs();
    const keptDrafts = (appState.drafts || []).filter(d => !importedMonths.includes(getDraftMonthKey(d)));
    appState.drafts = keptDrafts.concat(norm);
    const keptLedger = (appState.bkuLedger || []).filter(r => !importedMonths.includes(r?.bulanKey || getMonthKeyFromIso(r?.tanggal)));
    appState.bkuLedger = keptLedger.concat(normLedger).sort((a, b) => {
        const ma = a.bulanKey || ''; const mb = b.bulanKey || '';
        if (ma !== mb) return ma.localeCompare(mb); return (Number(a.no) || 0) - (Number(b.no) || 0);
    }).map((r, idx) => ({ ...r, no: idx + 1 }));
    // Amankan snapshot titik pulih otomatis & rekam editan manual (foto, vendor, resume AI, nomor surat, visum) per BNU sebelum pembaruan
    if (typeof createAutoDiskSnapshot === 'function') {
        createAutoDiskSnapshot('Sebelum Impor / Re-Impor BKU').catch(() => {});
    }
    const manualSnapshot = typeof captureManualEditsSnapshotByBnu === 'function'
        ? captureManualEditsSnapshotByBnu(importedMonths)
        : null;
    // Bersihkan item modul pada bulan yang diimpor agar distribusi ulang 100% bersih tanpa duplikat/data lama
    const impSet = new Set(importedMonths);
    appState.transactions = (appState.transactions || []).filter(t => !impSet.has(getTxMonthKey(t)));
    appState.meetings = (appState.meetings || []).filter(m => !impSet.has(getMeetingMonthKey(m)));
    appState.transporItems = (appState.transporItems || []).filter(tr => !impSet.has(getTransporMonthKey(tr)));
    ['honorPeriods', 'tukangPeriods', 'ekskulPeriods', 'kuotaPeriods'].forEach(pk => {
        appState[pk] = (appState[pk] || []).filter(p => !impSet.has(getHonorPeriodMonthKey(p)));
    });
    appState.activeMonth = importedMonths.length > 1 ? 'all' : (importedMonths[0] || appState.activeMonth || 'all');
    const distRes = autoDistributeAllDrafts(true, importedMonths);
    const restoredStats = (manualSnapshot && typeof restoreManualEditsSnapshotByBnu === 'function')
        ? restoreManualEditsSnapshotByBnu(manualSnapshot, importedMonths)
        : null;
    if (typeof autoSyncPajakFromBku === 'function') autoSyncPajakFromBku(true, true);
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState();
    initAllViews();
    if (typeof renderDualUploadStatusPills === 'function') renderDualUploadStatusPills();
    const total = norm.reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
    const monthLabels = importedMonths.length > 3
        ? `${formatMonthKeyLabel(importedMonths[0])} s.d. ${formatMonthKeyLabel(importedMonths[importedMonths.length - 1])} (${importedMonths.length} Bulan)`
        : importedMonths.map(formatMonthKeyLabel).join(', '); const totalMonths = getAvailableMonths().length;
    const syncedMods = distRes.results.map(r => r.shortLabel).join(', ') || 'semua modul aktif';
    const keptNote = (restoredStats && restoredStats.photosRestored > 0)
        ? ` • ${restoredStats.photosRestored} foto & editan manual tetap aman`
        : ((restoredStats && (restoredStats.txRestored + restoredStats.mtgRestored + restoredStats.trRestored) > 0) ? ' • Editan manual sebelumnya tetap aman' : '');
    toast(`${normLedger.length} transaksi BKU (${norm.length} belanja • ${fmtRp(total)}) periode ${monthLabels} tersimpan & disinkronkan ke ${syncedMods}${keptNote}! (${totalMonths} bulan aktif)`, 'success');
}
function setSelectedBkuFile(file) {
    if (!file) return; selectedBkuFile = file;
    const lbl = document.getElementById('lbl-file-bku'); if (!lbl) return;
    lbl.textContent = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    lbl.className = 'mt-3 px-3 py-1 rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800'; }
function handleArkasFileSelect(inputEl) {
    const file = inputEl.files && inputEl.files[0]; if (file) setSelectedBkuFile(file); }
function setupBkuDropzone() {
    const dz = document.getElementById('bku-dropzone'); if (!dz) return;
    ['dragenter', 'dragover'].forEach(evName => {
        dz.addEventListener(evName, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.add('dragover'); }); });
    ['dragleave', 'drop'].forEach(evName => {
        dz.addEventListener(evName, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.remove('dragover'); }); });
    dz.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0]; if (!file) return;
        if (!/\.(pdf|xlsx|xls|csv)$/i.test(file.name)) {
            toast('Format file harus .pdf, .xlsx, .xls, atau .csv.', 'error'); return; }
        setSelectedBkuFile(file); toast(`File "${file.name}" siap diproses. Klik "Proses File BKU".`, 'info');
    }); }
async function processUploadedArkasFile() {
    if (!selectedBkuFile) { toast('Pilih atau seret file PDF/Excel BKU ARKAS terlebih dahulu pada Kotak A.', 'error'); return; }
    const btn = document.getElementById('btn-process-file'); if (btn) {
        btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memindai BKU...'; }
    try {
        if (typeof routeSmartArkasUpload === 'function') {
            await routeSmartArkasUpload(selectedBkuFile, 'bku');
            selectedBkuFile = null;
            const lbl = document.getElementById('lbl-file-bku');
            if (lbl) {
                lbl.textContent = 'Belum ada file BKU dipilih';
                lbl.className = 'mt-3 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600';
            }
        } else {
            const buf = await selectedBkuFile.arrayBuffer(); let aoa = [];
            if (selectedBkuFile.name.toLowerCase().endsWith('.pdf')) {
                aoa = await extractRowsFromArkasPdf(buf); } else {
                if (typeof XLSX === 'undefined') throw new Error('Library SheetJS belum termuat (periksa koneksi internet).');
                const wb = XLSX.read(new Uint8Array(buf), { type: 'array' }); wb.SheetNames.forEach(sn => {
                    aoa = aoa.concat(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' })); }); }
            const { drafts, ledgerRows } = parseMatrixToBkuData(aoa); if (drafts.length === 0 && ledgerRows.length === 0) {
                toast('Tidak ditemukan baris transaksi BKU. Coba gunakan fitur Paste atau cek format file.', 'error'); } else {
                mergeImportedDraftsByMonth(drafts, ledgerRows); }
        }
    } catch (err) {
        toast('Gagal memproses file: ' + (err?.message || err), 'error'); } finally {
        const inpEl = document.getElementById('inp-file-bku'); if (inpEl) inpEl.value = '';
        if (btn) {
            btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Proses File BKU'; }
    } }
function processPastedBkuText() {
    const raw = (document.getElementById('inp-paste-bku')?.value || '').trim();
    if (!raw) { toast('Tempelkan baris tabel BKU terlebih dahulu.', 'error'); return; }
    const aoa = parsePastedBkuToMatrix(raw); const { drafts, ledgerRows } = parseMatrixToBkuData(aoa);
    if (drafts.length === 0 && ledgerRows.length === 0) {
        toast('Format teks tidak dikenali. Pastikan menyertakan No. Bukti/Rekening & Pengeluaran.', 'error'); } else {
        mergeImportedDraftsByMonth(drafts, ledgerRows); } }
function loadSampleBkuTahunan2026() {
    if (typeof getSampleBkuTahunan2026Drafts !== 'function' || typeof getSampleBkuTahunan2026Ledger !== 'function') return;
    mergeImportedDraftsByMonth(getSampleBkuTahunan2026Drafts(), getSampleBkuTahunan2026Ledger()); }
function loadSampleArkasDrafts() {
    const agtLedger = typeof getSampleBkuTahunan2026Ledger === 'function'
        ? getSampleBkuTahunan2026Ledger().filter(r => r.bulanKey === '2026-08')
        : null; mergeImportedDraftsByMonth(getSampleBkuAgustus2026(), agtLedger); }
function loadSampleArkasSeptember2026() {
    mergeImportedDraftsByMonth(getSampleBkuSeptember2026()); }
function clearDrafts() {
    if (typeof confirm === 'function' && !confirm('Hapus dan bersihkan SELURUH data Impor BKU, Transaksi SPJ, Konsumsi & Rapat, Honor Guru/Tendik, Upah Tukang, Pembina Ekskul, Pulsa/Kuota, serta Transpor & SPPD?\n\n(Data Profil Sekolah, Logo & Master Pegawai/PTK tetap aman tersimpan)')) return;
    appState.drafts = []; appState.bkuLedger = [];
    appState.transactions = []; appState.meetings = [];
    appState.honorPeriods = []; appState.honorRecipients = [];
    appState.tukangPeriods = []; appState.tukangRecipients = [];
    appState.ekskulPeriods = []; appState.ekskulRecipients = [];
    appState.kuotaPeriods = []; appState.kuotaRecipients = [];
    appState.transporItems = []; appState.pajakItems = []; appState.activeMonth = 'all';
    appState.activeTxIndex = 0; appState.activeMeetingIndex = 0;
    appState.activeHonorPeriodIndex = 0; appState.activeTukangPeriodIndex = 0;
    appState.activeEkskulPeriodIndex = 0; appState.activeKuotaPeriodIndex = 0;
    appState.activeTransporIndex = 0; bkuExpandedGroups.clear();
    selectedBkuFile = null;
    const lbl = document.getElementById('lbl-file-bku');
    if (lbl) { lbl.textContent = 'Belum ada file dipilih'; lbl.className = 'mt-3 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600'; }
    const inp = document.getElementById('inp-file-bku'); if (inp) inp.value = '';
    const pasteEl = document.getElementById('inp-paste-bku'); if (pasteEl) pasteEl.value = '';
    if (typeof hideBkuDistributeAllStatus === 'function') hideBkuDistributeAllStatus();
    saveState(); initAllViews();
    toast('Seluruh data Impor BKU, SPJ, Konsumsi, Honor, Tukang, Ekskul, Kuota & Transpor/SPPD berhasil dibersihkan!', 'info'); }
function applyCategoryToDraftObj(d, cat) {
    d.kategori = cat; if (cat === 'ekskul') d.jenis = 'Honor Pembina Ekskul';
    else if (cat === 'honor' || cat === 'kuota') d.jenis = 'Belanja Jasa';
    else if (cat === 'tukang') d.jenis = 'Belanja Pemeliharaan'; else if (cat === 'transpor') d.jenis = 'Perjalanan Dinas';
    else if (cat === 'konsumsi') d.jenis = 'Belanja Barang'; }
function updateDraftCategory(id, cat) {
    const d = appState.drafts.find(x => x.id === id); if (d) applyCategoryToDraftObj(d, cat);
    const led = (appState.bkuLedger || []).find(r => r.draftId === id || r.id === id || (d && r.bulanKey === getDraftMonthKey(d) && r.noBukti === d.noBukti && r.uraian === d.uraian && Number(r.pengeluaran) === Number(d.jumlah)));
    if (led) applyCategoryToDraftObj(led, cat);
    const learned = (d && typeof learnCustomArkasRule === 'function') ? learnCustomArkasRule(d.rekening, d.uraian, d.program, cat) : null;
    if (typeof autoDistributeAllDrafts === 'function') autoDistributeAllDrafts(true);
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState(); initAllViews();
    const extraMsg = (learned && learned.updatedRows > 0) ? ` (+${learned.updatedRows} baris sejenis lintas bulan ikut disinkronkan & diingat)` : ' (diingat ke Aturan Kode ARKAS)';
    toast(`Kategori diubah ke ${cat.toUpperCase()}${extraMsg}.`, 'success'); }
function updateBkuGroupCategory(noBukti, bulanKey, cat) {
    if (!noBukti) return; let sampleDraft = null; (appState.drafts || []).forEach(d => {
        if (d.noBukti === noBukti && (!bulanKey || bulanKey === 'all' || getDraftMonthKey(d) === bulanKey)) {
            if (!sampleDraft) sampleDraft = d; applyCategoryToDraftObj(d, cat); } }); (appState.bkuLedger || []).forEach(r => {
        if (r.noBukti === noBukti && (!bulanKey || bulanKey === 'all' || r.bulanKey === bulanKey)) {
            applyCategoryToDraftObj(r, cat); } });
    const learned = (sampleDraft && typeof learnCustomArkasRule === 'function') ? learnCustomArkasRule(sampleDraft.rekening, sampleDraft.uraian, sampleDraft.program, cat) : null;
    if (typeof autoDistributeAllDrafts === 'function') autoDistributeAllDrafts(true);
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState(); initAllViews();
    const extraMsg = (learned && learned.updatedRows > 0) ? ` & diterapkan ke +${learned.updatedRows} baris kode ${sampleDraft.rekening} di bulan lain` : ' & disimpan ke memori Aturan Kode ARKAS';
    toast(`Kelompok ${noBukti} diubah ke ${cat.toUpperCase()}${extraMsg}!`, 'success'); }
function deleteDraftRow(id) {
    const targetDraft = appState.drafts.find(x => x.id === id); appState.drafts = appState.drafts.filter(x => x.id !== id);
    appState.bkuLedger = (appState.bkuLedger || []).filter(r => {
        if (r.draftId === id || r.id === id) return false;
        if (targetDraft && r.rowType === 'belanja' && r.bulanKey === getDraftMonthKey(targetDraft) && r.noBukti === targetDraft.noBukti && r.uraian === targetDraft.uraian && Number(r.pengeluaran) === Number(targetDraft.jumlah)) {
            targetDraft._matched = true; return false; }
        return true; }); saveState();
    renderAllMonthBars(); renderDraftsTable(); }
function clearDraftSearch() {
    const inp = document.getElementById('draft-search-input'); if (inp) {
        inp.value = ''; inp.focus(); }
    renderDraftsTable(); }
function setBkuLedgerTab(tab) {
    bkuActiveLedgerTab = tab === 'pajak' ? 'pajak' : 'belanja'; const btnB = document.getElementById('bku-subtab-belanja');
    const btnP = document.getElementById('bku-subtab-pajak');
    const onCls = 'py-2.5 px-4 rounded-full text-xs sm:text-sm font-extrabold bg-[#0b4fd4] text-white shadow-sm cursor-pointer transition flex items-center justify-center gap-1.5';
    const offCls = 'py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 cursor-pointer transition flex items-center justify-center gap-1.5';
    if (btnB) btnB.className = bkuActiveLedgerTab === 'belanja' ? onCls : offCls;
    if (btnP) btnP.className = bkuActiveLedgerTab === 'pajak' ? onCls : offCls; renderDraftsTable(); }
function toggleBkuSmartGrouping() {
    bkuSmartGrouping = !bkuSmartGrouping; const btn = document.getElementById('btn-bku-smart-group');
    if (btn) {
        btn.className = bkuSmartGrouping
            ? 'px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#0d5da6] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition'
            : 'px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-600 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition';
        btn.innerHTML = `<i class="fa-solid fa-layer-group"></i><span>Smart BNU: ${bkuSmartGrouping ? 'ON' : 'OFF'}</span>`; }
    renderDraftsTable(); }
function toggleBkuGroupExpand(groupKey) {
    if (bkuExpandedGroups.has(groupKey)) bkuExpandedGroups.delete(groupKey); else bkuExpandedGroups.add(groupKey);
    renderDraftsTable(); }
function expandCollapseAllBkuGroups() {
    const allGroupKeys = []; const curMonth = appState.activeMonth || 'all';
    const rows = (appState.bkuLedger || []).filter(r => r.rowType === 'belanja' && r.noBukti && (curMonth === 'all' || r.bulanKey === curMonth));
    const counts = {}; rows.forEach(r => {
        const k = `${r.bulanKey}::${r.noBukti}`;
        counts[k] = (counts[k] || 0) + 1; }); Object.keys(counts).forEach(k => { if (counts[k] > 1) allGroupKeys.push(k); });
    const shouldExpand = allGroupKeys.some(k => !bkuExpandedGroups.has(k));
    if (shouldExpand) allGroupKeys.forEach(k => bkuExpandedGroups.add(k)); else allGroupKeys.forEach(k => bkuExpandedGroups.delete(k));
    const btn = document.getElementById('btn-bku-expand-all'); if (btn) {
        btn.innerHTML = `<i class="fa-solid fa-up-right-and-down-left-from-center text-[10px]"></i><span>${shouldExpand ? 'Lipat Semua' : 'Buka Semua'}</span>`;
    }
    renderDraftsTable(); }
function getBkuAnnualYear() {
    const firstLedger = (appState.bkuLedger || [])[0]; const firstDraft = (appState.drafts || [])[0];
    const mk = firstLedger?.bulanKey || (firstDraft ? getDraftMonthKey(firstDraft) : '');
    if (/^\d{4}-\d{2}$/.test(mk)) return mk.slice(0, 4); const yr = String(appState.school?.tahun || '2026').match(/20\d{2}/);
    return yr ? yr[0] : '2026'; }
function getBku12MonthsBreakdown() {
    const year = getBkuAnnualYear(); const ledger = appState.bkuLedger || [];
    const drafts = appState.drafts || []; let runningCarrySaldo = 0;
    return NAMA_BULAN.map((namaBulan, idx) => {
        const mm = String(idx + 1).padStart(2, '0'); const monthKey = `${year}-${mm}`;
        const mLedger = ledger.filter(r => (r.bulanKey || getMonthKeyFromIso(r.tanggal)) === monthKey);
        const mDrafts = drafts.filter(d => getDraftMonthKey(d) === monthKey);
        const bnuSet = new Set(mDrafts.map(d => d.noBukti).filter(Boolean));
        const penerimaan = mLedger.reduce((s, r) => s + (Number(r.penerimaan) || 0), 0);
        const pengeluaran = mLedger.reduce((s, r) => s + (Number(r.pengeluaran) || 0), 0);
        const belanja = mDrafts.reduce((s, d) => s + (Number(d.jumlah) || 0), 0); const saldoAwal = runningCarrySaldo;
        const endSaldo = mLedger.length > 0 ? (Number(mLedger[mLedger.length - 1].saldo) || 0) : runningCarrySaldo;
        if (mLedger.length > 0) runningCarrySaldo = endSaldo; let status = 'unworked'; // 'done' | 'nihil' | 'unworked'
        if (mDrafts.length > 0) status = 'done'; else if (mLedger.length > 0) status = 'nihil';
        return {
            monthKey,
            namaBulan,
            shortBulan: namaBulan.slice(0, 3),
            status,
            ledgerCount: mLedger.length,
            belanjaCount: mDrafts.length,
            bnuCount: bnuSet.size,
            penerimaan,
            pengeluaran,
            belanja,
            saldoAwal,
            endSaldo }; }); }
function renderBku12MonthsTracker() {
    const gridEl = document.getElementById('bku-12months-grid'); const summaryEl = document.getElementById('bku-12months-summary');
    const selectEl = document.getElementById('bku-ref-month-select'); const breakdown = getBku12MonthsBreakdown();
    const curMonth = appState.activeMonth || 'all'; const year = getBkuAnnualYear();
    const doneCount = breakdown.filter(m => m.status === 'done').length;
    const nihilCount = breakdown.filter(m => m.status === 'nihil').length;
    const unworkedList = breakdown.filter(m => m.status === 'unworked'); if (summaryEl) {
        const unworkedNames = unworkedList.map(m => m.namaBulan).join(', '); summaryEl.innerHTML = `
            <span class="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800"><i class="fa-solid fa-circle-check mr-1 text-emerald-600"></i>${doneCount} Bulan Belanja</span>
            ${nihilCount > 0 ? `<span class="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800"><i class="fa-solid fa-circle-minus mr-1 text-sky-600"></i>${nihilCount} Bulan Nihil (${breakdown.filter(m => m.status === 'nihil').map(m => m.shortBulan).join(', ')})</span>` : ''}
            ${unworkedList.length > 0
                ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900"><i class="fa-solid fa-clock mr-1 text-amber-700"></i>${unworkedList.length} Belum Dikerjakan: ${esc(unworkedNames)}</span>`
                : `<span class="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800"><i class="fa-solid fa-award mr-1"></i>Lengkap 12 Bulan</span>`}`;
    }
    if (gridEl) {
        gridEl.innerHTML = breakdown.map(m => {
            const isAct = curMonth === m.monthKey; if (m.status === 'done') {
                return `
                <button type="button" onclick="setActiveMonth('${esc(m.monthKey)}')" class="p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${isAct ? 'bg-[#0b4fd4] text-white border-[#0b4fd4] shadow-md ring-2 ring-blue-200' : 'bg-emerald-50/50 hover:bg-emerald-50 border-emerald-200 text-slate-800'}">
                    <div class="flex items-center justify-between gap-1">
                        <span class="font-extrabold text-xs ${isAct ? 'text-white' : 'text-slate-900'}">${esc(m.shortBulan)}</span>
                        <span class="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold ${isAct ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'}">${m.bnuCount} BNU</span>
                    </div>
                    <div class="mt-1.5 text-[10px] font-bold truncate ${isAct ? 'text-blue-100' : 'text-emerald-700'}">${fmtRp(m.belanja)}</div>
                    <div class="text-[9px] ${isAct ? 'text-blue-200' : 'text-slate-400'}">${m.belanjaCount} rincian</div> </button>`; }
            if (m.status === 'nihil') {
                return `
                <button type="button" onclick="setActiveMonth('${esc(m.monthKey)}')" class="p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${isAct ? 'bg-[#0b4fd4] text-white border-[#0b4fd4] shadow-md ring-2 ring-blue-200' : 'bg-sky-50/50 hover:bg-sky-50 border-sky-200 text-slate-700'}">
                    <div class="flex items-center justify-between gap-1">
                        <span class="font-extrabold text-xs ${isAct ? 'text-white' : 'text-slate-800'}">${esc(m.shortBulan)}</span>
                        <span class="px-1.5 py-0.5 rounded-md text-[9px] font-bold ${isAct ? 'bg-white/20 text-white' : 'bg-sky-100 text-sky-800'}">Nihil</span>
                    </div> <div class="mt-1.5 text-[10px] font-bold truncate ${isAct ? 'text-blue-100' : 'text-sky-700'}">Rp 0</div>
                    <div class="text-[9px] ${isAct ? 'text-blue-200' : 'text-slate-400'}">Mutasi Bank (${m.ledgerCount})</div> </button>`; }
            return `
            <button type="button" onclick="setActiveMonth('${esc(m.monthKey)}')" class="p-2.5 rounded-xl border-2 border-dashed text-left transition cursor-pointer flex flex-col justify-between ${isAct ? 'bg-amber-600 text-white border-amber-700 shadow-md ring-2 ring-amber-200' : 'bg-amber-50/70 hover:bg-amber-100/70 border-amber-300 text-amber-950'}">
                <div class="flex items-center justify-between gap-1"> <span class="font-extrabold text-xs">${esc(m.shortBulan)}</span>
                    <i class="fa-solid fa-clock text-[10px] ${isAct ? 'text-amber-100' : 'text-amber-600'}"></i> </div>
                <div class="mt-1.5 text-[9px] font-extrabold uppercase tracking-tight ${isAct ? 'text-white' : 'text-amber-800'}">Belum Dikerjakan</div>
                <div class="text-[9px] truncate ${isAct ? 'text-amber-100' : 'text-amber-700'}">Sisa: ${fmtRp(m.endSaldo)}</div> </button>`;
        }).join(''); }
    if (selectEl) {
        selectEl.innerHTML = `<option value="all" ${curMonth === 'all' ? 'selected' : ''}>Semua Bulan (${year})</option>` +
            breakdown.map(m => {
                const suffix = m.status === 'unworked'
                    ? ' — Belum Dikerjakan'
                    : (m.status === 'nihil' ? ' (Nihil Belanja)' : ` (${m.bnuCount} BNU)`);
                return `<option value="${esc(m.monthKey)}" ${curMonth === m.monthKey ? 'selected' : ''}>${esc(m.namaBulan)}${esc(suffix)}</option>`;
            }).join(''); }
    return breakdown; }
function renderBkuKasCards(breakdown) {
    const curMonth = appState.activeMonth || 'all'; const allLedger = appState.bkuLedger || [];
    const sc = appState.school || {}; const hdrSek = document.getElementById('bku-hdr-sekolah');
    const hdrMeta = document.getElementById('bku-hdr-meta'); const refSub = document.getElementById('bku-ref-school-sub');
    const sekName = sc.sekolah || 'SD NEGERI CIPTAGUMATI'; const npsn = sc.npsn || '20207517';
    const tahun = sc.tahun || getBkuAnnualYear(); if (hdrSek) hdrSek.textContent = sekName;
    if (hdrMeta) hdrMeta.textContent = `NPSN: ${npsn} | Tahun: ${tahun}`;
    if (refSub) refSub.textContent = `Data dari ${sekName} - Tahun ${tahun}`;
    const scopedLedger = curMonth === 'all'
        ? allLedger
        : allLedger.filter(r => (r.bulanKey || getMonthKeyFromIso(r.tanggal)) === curMonth);
    const monthInfo = curMonth !== 'all' ? breakdown.find(m => m.monthKey === curMonth) : null;
    const totPen = scopedLedger.reduce((s, r) => s + (Number(r.penerimaan) || 0), 0);
    const totPeng = scopedLedger.reduce((s, r) => s + (Number(r.pengeluaran) || 0), 0);
    const penCnt = scopedLedger.filter(r => (Number(r.penerimaan) || 0) > 0).length;
    const pengCnt = scopedLedger.filter(r => (Number(r.pengeluaran) || 0) > 0).length;
    const saldoAwalScope = curMonth === 'all' ? 0 : (monthInfo ? monthInfo.saldoAwal : 0); const saldoAkhirScope = scopedLedger.length > 0
        ? (Number(scopedLedger[scopedLedger.length - 1].saldo) || 0)
        : saldoAwalScope; const isKlop = Math.abs((saldoAwalScope + totPen - totPeng) - saldoAkhirScope) <= 5;
    const txCountEl = document.getElementById('bku-hdr-tx-count'); if (txCountEl) txCountEl.textContent = `${allLedger.length} transaksi`;
    const balBadge = document.getElementById('bku-hdr-balance-badge'); if (balBadge) {
        if (monthInfo && monthInfo.status === 'unworked') {
            balBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-extrabold';
            balBadge.innerHTML = `<i class="fa-solid fa-clock"></i><span>${esc(monthInfo.namaBulan)}: Belum Dikerjakan</span>`;
        } else if (isKlop) {
            balBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold';
            balBadge.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>Balance / Klop</span>`;
        } else {
            balBadge.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-extrabold';
            balBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>Selisih Saldo</span>`;
        } }
    const penValEl = document.getElementById('bku-card-penerimaan-val');
    const penSubEl = document.getElementById('bku-card-penerimaan-sub'); if (penValEl) penValEl.textContent = fmtRp(totPen);
    if (penSubEl) {
        penSubEl.textContent = curMonth === 'all'
            ? `${penCnt} transaksi penerimaan`
            : `${penCnt} penerimaan bulan ini${saldoAwalScope > 0 ? ` • Saldo Awal ${fmtRp(saldoAwalScope)}` : ''}`; }
    const pengValEl = document.getElementById('bku-card-pengeluaran-val');
    const pengSubEl = document.getElementById('bku-card-pengeluaran-sub'); if (pengValEl) pengValEl.textContent = fmtRp(totPeng);
    if (pengSubEl) pengSubEl.textContent = `${pengCnt} transaksi pengeluaran`;
    const sldValEl = document.getElementById('bku-card-saldo-val'); const sldSubEl = document.getElementById('bku-card-saldo-sub');
    if (sldValEl) sldValEl.textContent = fmtRp(saldoAkhirScope); if (sldSubEl) {
        const filterLbl = curMonth === 'all' ? `Semua Bulan (${tahun})` : (monthInfo ? `${monthInfo.namaBulan}${monthInfo.status === 'unworked' ? ' • Belum Dikerjakan' : ''}` : formatMonthKeyLabel(curMonth));
        sldSubEl.textContent = `Filter: ${filterLbl}`; }
    const totalBelanjaTabAll = allLedger.filter(r => r.rowType !== 'pajak').length;
    const totalPajakTabAll = allLedger.filter(r => r.rowType === 'pajak').length;
    const tabBelCntEl = document.getElementById('bku-tab-belanja-count');
    const tabPajCntEl = document.getElementById('bku-tab-pajak-count');
    if (tabBelCntEl) tabBelCntEl.textContent = String(totalBelanjaTabAll);
    if (tabPajCntEl) tabPajCntEl.textContent = String(totalPajakTabAll);
    const unworkedBanner = document.getElementById('bku-unworked-month-banner'); if (unworkedBanner) {
        if (monthInfo && monthInfo.status === 'unworked') {
            const workedMonths = breakdown.filter(m => m.status === 'done' || m.status === 'nihil');
            const lastWorked = workedMonths.length > 0 ? workedMonths[workedMonths.length - 1] : null;
            unworkedBanner.classList.remove('hidden'); unworkedBanner.innerHTML = `
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded-2xl bg-amber-200/80 text-amber-800 flex items-center justify-center text-base shrink-0 mt-0.5">
                            <i class="fa-solid fa-calendar-xmark"></i> </div> <div>
                            <div class="font-extrabold text-xs sm:text-sm text-amber-950">BKU Bulan ${esc(monthInfo.namaBulan)} ${esc(tahun)} Belum Dikerjakan di ARKAS</div>
                            <p class="text-[11px] text-amber-900 mt-0.5">
                                File BKU Pertahun yang diunggah baru mencakup transaksi sampai <strong>${esc(lastWorked ? lastWorked.namaBulan : 'bulan sebelumnya')} ${esc(tahun)}</strong>.
                                Sisa Saldo Kas BOSP yang dibawa ke bulan <strong>${esc(monthInfo.namaBulan)} ${esc(tahun)}</strong> adalah <strong class="underline">${fmtRp(monthInfo.endSaldo)}</strong>.
                            </p> </div> </div> <div class="flex flex-wrap items-center gap-2 shrink-0">
                        ${lastWorked ? `<button type="button" onclick="setActiveMonth('${esc(lastWorked.monthKey)}')" class="px-3 py-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer transition">Lihat ${esc(lastWorked.namaBulan)}</button>` : ''}
                        <button type="button" onclick="setActiveMonth('all')" class="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer transition">Semua Bulan</button>
                    </div> </div>`;
        } else {
            unworkedBanner.classList.add('hidden'); unworkedBanner.innerHTML = ''; } } }
function renderDraftsTable() {
    const filter = document.getElementById('draft-filter-cat')?.value || 'all';
    const searchInputEl = document.getElementById('draft-search-input'); const rawSearch = (searchInputEl?.value || '').trim();
    const searchTokens = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
    document.getElementById('btn-clear-draft-search')?.classList.toggle('hidden', rawSearch.length === 0);
    const breakdown = renderBku12MonthsTracker(); renderBkuKasCards(breakdown);
    if (typeof renderArkasFiscalYearCards === 'function') renderArkasFiscalYearCards();
    if (typeof renderBkuNewCodesReviewBanner === 'function') renderBkuNewCodesReviewBanner();
    if (typeof renderRkasReconcileSummaryBanner === 'function') renderRkasReconcileSummaryBanner();
    if (typeof renderRkasReconcileView === 'function' && !document.getElementById('spj-pane-rekonsiliasi')?.classList.contains('hidden')) renderRkasReconcileView();
    const monthDrafts = getFilteredDrafts(); renderBkuCategoryBadges(monthDrafts);
    const activeModCount = BKU_DISTRIBUTORS.filter(dist => monthDrafts.some(d => d.kategori === dist.key)).length;
    const distAllCountEl = document.getElementById('bku-dist-all-count'); if (distAllCountEl) {
        distAllCountEl.textContent = monthDrafts.length > 0 ? `${monthDrafts.length} Baris • ${activeModCount} Modul` : '0 Baris'; }
    const btnAll = document.getElementById('btn-distribute-all-bku'); if (btnAll) btnAll.disabled = monthDrafts.length === 0;
    if (monthDrafts.length === 0) hideBkuDistributeAllStatus(); const curMonth = appState.activeMonth || 'all';
    const allLedger = appState.bkuLedger || []; const monthLedger = curMonth === 'all'
        ? allLedger
        : allLedger.filter(r => (r.bulanKey || getMonthKeyFromIso(r.tanggal)) === curMonth);
    const tabLedger = bkuActiveLedgerTab === 'pajak'
        ? monthLedger.filter(r => r.rowType === 'pajak')
        : monthLedger.filter(r => r.rowType !== 'pajak');
    const statCountEl = document.getElementById('imp-stat-count');
    if (statCountEl) statCountEl.textContent = String(bkuActiveLedgerTab === 'pajak' ? tabLedger.length : monthDrafts.length);
    const badgeDraftEl = document.getElementById('badge-draft-count');
    if (badgeDraftEl) badgeDraftEl.textContent = String(appState.drafts.length);
    const totalVal = monthDrafts.reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
    const statValEl = document.getElementById('imp-stat-value'); if (statValEl) statValEl.textContent = fmtRp(totalVal);
    const impBadge = document.getElementById('imp-active-month-badge'); if (impBadge) impBadge.textContent = formatMonthKeyLabel(curMonth);
    if (typeof renderRkas12View === 'function') renderRkas12View(); const catClassMap = {};
    const catLabelMap = {}; BKU_DISTRIBUTORS.forEach(dist => {
        catClassMap[dist.key] = dist.selectCls || 'bg-slate-100 text-slate-800 border-slate-200';
        catLabelMap[dist.key] = dist.shortLabel || ''; }); const catFiltered = (bkuActiveLedgerTab === 'pajak' || filter === 'all')
        ? tabLedger
        : tabLedger.filter(r => r.rowType === 'belanja' && r.kategori === filter);
    const list = searchTokens.length === 0 ? catFiltered : catFiltered.filter(r => {
        const actInfo = typeof getArkasActivityInfo === 'function' ? getArkasActivityInfo(r.program, r.rekening) : null; const hay = [
            r.noBukti || '',
            r.uraian || '',
            r.rekening || '',
            r.program || '',
            r.tanggal || '',
            fmtDateId(r.tanggal),
            r.kategori || '',
            catLabelMap[r.kategori] || '',
            actInfo?.kegiatan || '',
            actInfo?.rekeningNama || '',
            String(r.penerimaan || 0),
            String(r.pengeluaran || 0),
            fmtRp(r.pengeluaran)
        ].join(' ').toLowerCase(); return searchTokens.every(tok => hay.includes(tok)); });
    const infoEl = document.getElementById('draft-search-result-info'); if (infoEl) {
        const isFiltered = filter !== 'all' || searchTokens.length > 0; if (isFiltered) {
            infoEl.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] font-bold text-[#0d5da6]';
            infoEl.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i><span>Menampilkan ${list.length} dari ${tabLedger.length} baris</span>`;
        } else {
            infoEl.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600';
            infoEl.innerHTML = `<i class="fa-solid fa-list-ul text-slate-500"></i><span>Menampilkan ${list.length} baris (${bkuActiveLedgerTab === 'pajak' ? 'Tab Pajak' : 'Tab Belanja & Kas'})</span>`;
        } }
    const tbody = document.getElementById('draft-arkas-tbody'); const tfoot = document.getElementById('draft-arkas-tfoot');
    if (!tbody) return; if (list.length === 0) {
        const mInfo = curMonth !== 'all' ? breakdown.find(m => m.monthKey === curMonth) : null; if (rawSearch && tabLedger.length > 0) {
            tbody.innerHTML = `<tr><td colspan="10" class="py-8 text-center text-slate-500">Tidak ditemukan baris BKU untuk kata kunci <strong class="text-slate-800">&ldquo;${esc(rawSearch)}&rdquo;</strong>. <button type="button" onclick="clearDraftSearch()" class="ml-2 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0d5da6] font-bold cursor-pointer">Reset Pencarian</button></td></tr>`;
        } else if (mInfo && mInfo.status === 'unworked') {
            tbody.innerHTML = `<tr><td colspan="10" class="py-10 text-center text-amber-800 bg-amber-50/40 font-semibold"><i class="fa-solid fa-clock mr-1.5 text-amber-600"></i>Bulan <strong>${esc(mInfo.namaBulan)} ${esc(getBkuAnnualYear())}</strong> belum dikerjakan di file BKU Pertahun ini (Sisa Saldo Kas: <strong>${fmtRp(mInfo.endSaldo)}</strong>).</td></tr>`;
        } else {
            tbody.innerHTML = `<tr><td colspan="10" class="py-8 text-center text-slate-400 italic">Tidak ada baris ${bkuActiveLedgerTab === 'pajak' ? 'Pajak / Bunga Bank' : 'Belanja BKU'} pada filter ini.</td></tr>`;
        }
        if (tfoot) tfoot.innerHTML = ''; return; }
    const buildCatSelectHtml = (targetId, curCat, isGroup = false, groupBukti = '', groupMonth = '') => {
        const catCls = catClassMap[curCat] || catClassMap.spj || 'bg-slate-100 text-slate-800 border-slate-200';
        const distKnown = BKU_DISTRIBUTORS.some(dist => dist.key === curCat); const opts = BKU_DISTRIBUTORS.map(dist =>
            `<option value="${esc(dist.key)}" ${curCat === dist.key ? 'selected' : ''}>${esc(dist.shortLabel)}</option>`
        ).join('') + (!distKnown && curCat ? `<option value="${esc(curCat)}" selected>${esc(curCat)}</option>` : ''); const onChg = isGroup
            ? `updateBkuGroupCategory('${esc(groupBukti)}', '${esc(groupMonth)}', this.value)`
            : `updateDraftCategory('${esc(targetId)}', this.value)`;
        return `<select onclick="event.stopPropagation()" onchange="${onChg}" class="px-2 py-0.5 rounded-md border font-bold text-[10px] outline-none cursor-pointer ${catCls}">${opts}</select>`;
    }; const buildTypeBadgeHtml = (r) => {
        if (r.rowType === 'saldo_awal') return `<span class="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold text-[10px]">Saldo Awal</span>`;
        if (r.rowType === 'terima_dana') return `<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">Dana BOSP</span>`;
        if (r.rowType === 'mutasi_kas') return `<span class="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 font-bold text-[10px]">Mutasi Kas</span>`;
        if (r.rowType === 'bunga_bank') return `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">Bunga / Adm Bank</span>`;
        if (r.rowType === 'pajak') {
            const isTerima = (Number(r.penerimaan) || 0) > 0; return isTerima
                ? `<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px]">Terima Pajak</span>`
                : `<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">Setor Pajak</span>`; }
        return buildCatSelectHtml(r.draftId || r.id, r.kategori || 'spj'); };
    const buildSingleRowHtml = (r, displayNo, isChild = false) => {
        const actInfo = typeof getArkasActivityInfo === 'function' ? getArkasActivityInfo(r.program, r.rekening) : null;
        const pen = Number(r.penerimaan) || 0; const peng = Number(r.pengeluaran) || 0;
        const sld = Number(r.saldo) || 0; const canDelete = r.rowType === 'belanja';
        const delId = r.draftId || r.id; return `
        <tr class="${isChild ? 'bg-blue-50/25 hover:bg-blue-50/60' : 'hover:bg-slate-50/90'} transition">
            <td class="py-2.5 px-2.5 text-center font-mono text-[11px] ${isChild ? 'text-blue-600 font-bold pl-4' : 'text-slate-400 font-semibold'}">${esc(displayNo)}</td>
            <td class="py-2.5 px-2.5 whitespace-nowrap font-medium text-slate-700">${esc(fmtTanggalDash(r.tanggal))}</td>
            <td class="py-2.5 px-3 ${isChild ? 'pl-6' : ''}"> <div class="font-semibold text-slate-800 leading-snug">${esc(r.uraian)}</div>
                ${(r.rekening === '5.1.02.02.01.0029' || r.kategori === 'ekskul') ? '<div class="text-[10px] font-bold text-indigo-700 mt-0.5"><i class="fa-solid fa-medal mr-1 text-[9px]"></i>Pembayaran Honorarium Pembina Ekstrakurikuler</div>' : ''}
                ${(r.program || actInfo?.kegiatan) ? `<div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1"><i class="fa-regular fa-folder-open text-[9px]"></i><span class="truncate max-w-md">${esc(actInfo?.kegiatan || r.program)}</span></div>` : ''}
            </td>
            <td class="py-2.5 px-2.5 text-center font-mono text-[11px] font-bold ${r.noBukti ? 'text-slate-700' : 'text-slate-300'}">${esc(r.noBukti || '-')}</td>
            <td class="py-2.5 px-2.5">
                ${r.rekening ? `<div class="font-mono text-[11px] text-slate-700">${esc(r.rekening)}</div>${actInfo?.rekeningNama ? `<div class="text-[10px] text-slate-400 truncate max-w-[140px]">${esc(actInfo.rekeningNama)}</div>` : ''}` : '<span class="text-slate-300">-</span>'}
            </td> <td class="py-2.5 px-2.5 text-center">${buildTypeBadgeHtml(r)}</td>
            <td class="py-2.5 px-2.5 text-right font-bold whitespace-nowrap ${pen > 0 ? 'text-emerald-600' : 'text-slate-300'}">${pen > 0 ? fmtRp(pen, false) : '-'}</td>
            <td class="py-2.5 px-2.5 text-right font-bold whitespace-nowrap ${peng > 0 ? 'text-rose-600' : 'text-slate-300'}">${peng > 0 ? fmtRp(peng, false) : '-'}</td>
            <td class="py-2.5 px-2.5 text-right font-extrabold text-slate-900 whitespace-nowrap">${fmtRp(sld, false)}</td>
            <td class="py-2.5 px-2 text-center">
                ${canDelete ? `<button type="button" onclick="deleteDraftRow('${esc(delId)}')" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus baris"><i class="fa-solid fa-trash-can text-[11px]"></i></button>` : '<span class="text-slate-200">-</span>'}
            </td> </tr>`; };
    // Bangun tampilan dengan Smart Pengelompokan BNU (ketika di tab Belanja & bkuSmartGrouping aktif)
    const htmlRows = []; let seqNo = 0;
    let totalDebit = 0; let totalKredit = 0;
    list.forEach(r => {
        totalDebit += (Number(r.penerimaan) || 0); totalKredit += (Number(r.pengeluaran) || 0); });
    if (bkuSmartGrouping && bkuActiveLedgerTab === 'belanja') {
        const bnuBuckets = new Map(); list.forEach(r => {
            if (r.rowType === 'belanja' && r.noBukti) {
                const gk = `${r.bulanKey}::${r.noBukti}`;
                if (!bnuBuckets.has(gk)) bnuBuckets.set(gk, []); bnuBuckets.get(gk).push(r); } });
        const renderedGroups = new Set(); list.forEach(r => {
            if (r.rowType === 'belanja' && r.noBukti) {
                const gk = `${r.bulanKey}::${r.noBukti}`;
                const groupItems = bnuBuckets.get(gk) || [r]; if (groupItems.length > 1) {
                    if (renderedGroups.has(gk)) return; renderedGroups.add(gk);
                    const isExpanded = bkuExpandedGroups.has(gk) || searchTokens.length > 0;
                    const groupTotal = groupItems.reduce((s, it) => s + (Number(it.pengeluaran) || 0), 0); const firstIt = groupItems[0];
                    const lastIt = groupItems[groupItems.length - 1];
                    const actInfo = typeof getArkasActivityInfo === 'function' ? getArkasActivityInfo(firstIt.program, firstIt.rekening) : null;
                    htmlRows.push(`
                    <tr onclick="toggleBkuGroupExpand('${esc(gk)}')" class="bg-slate-50/95 hover:bg-blue-50/60 border-y border-slate-200/90 cursor-pointer transition select-none">
                        <td colspan="10" class="py-2.5 px-3"> <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex flex-wrap items-center gap-2">
                                    <i class="fa-solid ${isExpanded ? 'fa-chevron-down text-[#0b4fd4]' : 'fa-chevron-right text-slate-500'} text-[11px] w-3"></i>
                                    <span class="font-extrabold text-xs text-slate-900">${esc(firstIt.noBukti)}</span>
                                    ${buildCatSelectHtml('', firstIt.kategori || 'spj', true, firstIt.noBukti, firstIt.bulanKey)}
                                    <span class="text-xs text-slate-600 font-medium">${groupItems.length} rincian se-Bukti - <strong class="text-slate-900 font-extrabold">${fmtRp(groupTotal)}</strong></span>
                                    <span class="text-xs font-bold text-[#0b4fd4] hover:underline">${isExpanded ? 'Tutup rincian' : 'Lihat rincian'}</span>
                                    <span class="text-[11px] text-slate-400 font-mono">Kode: ${esc(firstIt.rekening || '-')}</span>
                                    ${actInfo?.kegiatan ? `<span class="hidden lg:inline-block text-[10px] text-slate-400 truncate max-w-xs">• ${esc(actInfo.kegiatan)}</span>` : ''}
                                </div> <div class="flex items-center gap-3 text-[11px]">
                                    <span class="text-slate-400">${esc(fmtTanggalDash(firstIt.tanggal))}</span>
                                    <span class="font-bold text-rose-600">-${fmtRp(groupTotal, false)}</span>
                                    <span class="font-extrabold text-slate-800">Saldo: ${fmtRp(lastIt.saldo, false)}</span> </div>
                            </div> </td> </tr>`);
                    if (isExpanded) {
                        groupItems.forEach((child, cIdx) => {
                            htmlRows.push(buildSingleRowHtml(child, `↳ ${cIdx + 1}`, true)); }); }
                    return; } }
            seqNo++; htmlRows.push(buildSingleRowHtml(r, String(seqNo).padStart(2, '0'), false)); });
    } else {
        list.forEach(r => {
            seqNo++; htmlRows.push(buildSingleRowHtml(r, String(seqNo).padStart(2, '0'), false));
        }); }
    tbody.innerHTML = htmlRows.join(''); if (tfoot) {
        const lastRowSaldo = list.length > 0 ? (Number(list[list.length - 1].saldo) || 0) : 0; if (bkuActiveLedgerTab === 'pajak') {
            const selisihPajak = totalDebit - totalKredit; tfoot.innerHTML = `
                <tr class="bg-slate-100 text-slate-900">
                    <td colspan="6" class="py-2.5 px-3 text-right uppercase text-xs font-extrabold">Total Mutasi Pajak &amp; Bank (${list.length} Baris - ${esc(formatMonthKeyLabel(curMonth))})</td>
                    <td class="py-2.5 px-2.5 text-right text-emerald-700 font-extrabold whitespace-nowrap">${fmtRp(totalDebit, false)}</td>
                    <td class="py-2.5 px-2.5 text-right text-rose-700 font-extrabold whitespace-nowrap">${fmtRp(totalKredit, false)}</td>
                    <td class="py-2.5 px-2.5 text-right font-extrabold whitespace-nowrap ${selisihPajak === 0 ? 'text-emerald-800' : 'text-amber-800'}">${selisihPajak === 0 ? 'LUNAS (Rp 0)' : fmtRp(selisihPajak)}</td>
                    <td></td> </tr>`;
        } else {
            const pureBelanjaTotal = list.filter(r => r.rowType === 'belanja').reduce((s, r) => s + (Number(r.pengeluaran) || 0), 0);
            tfoot.innerHTML = `
                <tr class="bg-emerald-50 text-slate-900">
                    <td colspan="6" class="py-2.5 px-3 text-right uppercase text-xs font-extrabold">Total (${list.length} Baris • Belanja Murni: ${fmtRp(pureBelanjaTotal)} • ${esc(formatMonthKeyLabel(curMonth))})</td>
                    <td class="py-2.5 px-2.5 text-right text-emerald-700 font-extrabold whitespace-nowrap">${fmtRp(totalDebit, false)}</td>
                    <td class="py-2.5 px-2.5 text-right text-rose-700 font-extrabold whitespace-nowrap">${fmtRp(totalKredit, false)}</td>
                    <td class="py-2.5 px-2.5 text-right text-[#0b4fd4] font-extrabold whitespace-nowrap">${fmtRp(lastRowSaldo, false)}</td>
                    <td></td> </tr>`; } } }
