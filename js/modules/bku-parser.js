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
    } else if (/^5\.1\.02\.02\.01\.0061$/.test(rek) || (!isGoodsOrAssetRek && /\b(tagihan\s+listrik|token\s+listrik|listrik\s+pln|listrik\s+kwh|rekening\s+listrik)\b/i.test(u))) {
        kategori = 'listrik'; jenis = 'Belanja Jasa';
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
    let cachedHdrX = null;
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
            const isTableHdr = /TANGGAL/i.test(text) && /URAIAN/i.test(text) && (/PENGELUARAN/i.test(text) || /KREDIT/i.test(text));
            if (isTableHdr) {
                const findHdrX = (rx) => {
                    const hit = ln.items.find(i => rx.test(i.str));
                    return hit ? hit.x : null;
                };
                const hRek = findHdrX(/REKENING/i);
                const hBukti = findHdrX(/BUKTI/i);
                const hUraian = findHdrX(/URAIAN/i);
                const hPen = findHdrX(/PENERIMAAN|DEBIT/i);
                const hPeng = findHdrX(/PENGELUARAN|KREDIT/i);
                const hSaldo = findHdrX(/SALDO/i);
                if (hPen || hPeng || hRek) {
                    cachedHdrX = { rek: hRek, bukti: hBukti, uraian: hUraian, pen: hPen, peng: hPeng, saldo: hSaldo };
                    if (hRek && hBukti && hBukti > hRek) {
                        cachedRekBounds = { min: hRek - 14, max: hBukti - 6 };
                    }
                    if (hPen && hPen > pageW * 0.48) {
                        cachedAmountMinX = Math.min(cachedAmountMinX || Infinity, hPen - 22);
                    }
                }
            }
            if (isColNums || isTableHdr) {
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
            const isNtpnToken = (str, xPos) => {
                const c = String(str || '').replace(/\s+/g, '').toUpperCase();
                if (!/^[A-Z0-9]{16}$/.test(c) || !/\d/.test(c) || /^(BNU|BPU|BBU|KKP|STS)/.test(c)) return false;
                return (xPos <= rekBounds.max + 115) || /[A-Z]/.test(c);
            };
            const isLikelyUraian = it.x > (rekBounds.max + 15) && it.x < amountMinX &&
                !/^(BNU|BPU|BBU|BKK|BKM|KKP|STS|BPN)[-\s]?\d+[A-Z0-9\/-]*$/i.test(it.str.replace(/\s+/g, '')) &&
                !isNtpnToken(it.str, it.x) &&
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
                // Tangkap Kode Rekening utuh maupun terpecah 2 baris pada kolom PDF sempit (mis. "5.1.02.01.01." + "0055" / "0052" / "01.0053")
                if (/^5\.[12]\.\d{2}(?:\.\d{2}){0,2}(?:\.\d{2,4})?\.?$/.test(compact) || (/^(?:\.?\d{2,4}|\d{2}\.\d{2,4})$/.test(compact) && it.x >= rekBounds.min && it.x <= rekBounds.max)) {
                    rekParts.push(it); return; }
                if (/^(BNU|BPU|BBU|BKK|BKM|KKP|STS|BPN)[-\s]?\d+[A-Z0-9\/-]*$/i.test(s)) {
                    if (!noBukti) noBukti = compact.toUpperCase(); return; }
                if (/^[A-Z0-9]{16}$/i.test(compact) && /\d/.test(compact) && !noBukti) {
                    noBukti = compact.toUpperCase(); return; }
                if (it.x >= amountMinX && /^(0|\d{1,3}(\.\d{3})*(,\d+)?)$/.test(s)) {
                    amtNums.push(it); return; }
                // Sisanya di kolom Uraian (misal BNU/Kode tidak match exact atau teks pendek di x antara noBukti & amount)
                if (it.x > (rekBounds.max + 10) && it.x < amountMinX) {
                    urItems.push(it); } }); rekParts.sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x);
            const rawRekJoined = rekParts.map(x => x.str.replace(/\s+/g, '')).join('').replace(/\.{2,}/g, '.').replace(/\.$/, '');
            const rekMatch = rawRekJoined.match(/5\.[12]\.\d{2}\.\d{2}\.\d{2}(?:\.\d{2,4})?/);
            const rekening = rekMatch ? rekMatch[0] : rawRekJoined;
            urItems.sort((a, b) => Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x);
            const uraian = urItems.map(x => x.str).join(' ').replace(/\s+/g, ' ').trim(); amtNums.sort((a, b) => a.x - b.x);
            let pen = 0, peng = 0, saldo = 0; if (amtNums.length >= 3) {
                pen = parseIdNumber(amtNums[amtNums.length - 3].str); peng = parseIdNumber(amtNums[amtNums.length - 2].str);
                saldo = parseIdNumber(amtNums[amtNums.length - 1].str); } else if (amtNums.length === 2) {
                const isCloserToPen = Boolean(cachedHdrX?.pen && cachedHdrX?.peng && Math.abs(amtNums[0].x - cachedHdrX.pen) < Math.abs(amtNums[0].x - cachedHdrX.peng));
                if (isCloserToPen) { pen = parseIdNumber(amtNums[0].str); saldo = parseIdNumber(amtNums[1].str); }
                else { peng = parseIdNumber(amtNums[0].str); saldo = parseIdNumber(amtNums[1].str); }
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
        rest = rest.replace(/\b(5\.[12]\.\d{2}\.\d{2}\.\d{2})\.?\s*(\d{2,4})?\b/, (_m, g1, g2) => {
            rekening = g2 ? `${g1}.${g2}`.replace(/\.{2,}/g, '.') : g1; return ' '; });
        let noBukti = ''; rest = rest.replace(/\b((?:BNU|BPU|BBU|BKK|BKM|KKP|STS|BPN)[-\s]?\d+[A-Z0-9\/-]*)\b/i, (_m, g1) => {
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
                saldo: rowLower.findIndex(c => c.includes('saldo')),
                ntpn: rowLower.findIndex(c => c.includes('ntpn')),
                billing: rowLower.findIndex(c => c.includes('billing')) }; continue; }
        const joined = row.map(c => String(c || '').trim()).filter(Boolean).join(' ');
        if (!joined || ignoreMetaRegex.test(joined)) continue; let tanggal = lastDate;
        let program = ''; let rekening = '';
        let noBukti = ''; let uraian = '';
        let ntpn = ''; let kodeBilling = '';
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
            if (colMap.ntpn >= 0 && row[colMap.ntpn]) ntpn = String(row[colMap.ntpn]).replace(/\s+/g, '').toUpperCase();
            if (colMap.billing >= 0 && row[colMap.billing]) kodeBilling = String(row[colMap.billing]).replace(/\D+/g, '');
        } else {
            const uraianParts = []; const numCandidates = [];
            row.forEach(cell => {
                const s = String(cell || '').trim(); if (!s) return;
                const compact = s.replace(/\s+/g, ''); if (isPureDateStr(s)) { tanggal = normDateIso(s); lastDate = tanggal; sawExplicitDateOrBukti = true; return; }
                if (/^\d{2}\.\d{2}(\.\d{2})?\.?$/.test(compact)) { if (!program) program = compact; return; }
                if (/^5\.[12]\.\d{2}\.\d{2}\.\d{2}(\.\d{2,4})?$/.test(compact)) {
                    if (!rekening || compact.length > rekening.length) rekening = compact; return; }
                if (/^(BNU|BPU|BBU|BKK|BKM|KKP|STS|BPN)[-\s]?\d+[A-Z0-9\/-]*$/i.test(s)) { if (!noBukti) noBukti = compact.toUpperCase(); sawExplicitDateOrBukti = true; return; }
                if (/^[A-Z0-9]{16}$/i.test(compact) && /[A-Z]/i.test(compact) && /\d/.test(compact)) { if (!ntpn) ntpn = compact.toUpperCase(); return; }
                if (/^\d{15}$/.test(compact)) { if (!kodeBilling) kodeBilling = compact; return; }
                if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || (/^-?\d+$/.test(s) && s.length <= 13)) {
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
        const finalSaldo = hasExplicitSaldo ? saldo : (prevSaldo + penerimaan - pengeluaran);
        if (rowType === 'pajak' && typeof extractTaxIdentifiersFromText === 'function') {
            const taxCodes = extractTaxIdentifiersFromText(uraian, noBukti);
            if (!ntpn && taxCodes.ntpn) ntpn = taxCodes.ntpn;
            if (!kodeBilling && taxCodes.kodeBilling) kodeBilling = taxCodes.kodeBilling;
        }
        ledgerRows.push({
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
            jenis,
            ntpn,
            kodeBilling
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
    // Jika BKU yang diunggah berasal dari Tahun Anggaran berbeda (misal 2027/2028), amankan tahun aktif & pindah otomatis ke kantong tahun tersebut
    const impYears = Array.from(new Set(importedMonths.map(m => String(m || '').slice(0, 4)).filter(y => /^20\d{2}$/.test(y))));
    if (impYears.length === 1 && impYears[0] !== String(appState.school?.tahun || '2026') && typeof switchFiscalYearWorkspace === 'function') {
        switchFiscalYearWorkspace(impYears[0], true);
    }
    if (impYears.length > 0 && typeof ensureCalendarYearsSynced === 'function') {
        ensureCalendarYearsSynced(impYears.map(Number), { background: true }).catch(() => {});
    }
    runBkuDistributorPreSyncs();
    const keptDrafts = (appState.drafts || []).filter(d => !importedMonths.includes(getDraftMonthKey(d)));
    appState.drafts = keptDrafts.concat(norm);
    const keptLedger = (appState.bkuLedger || []).filter(r => !importedMonths.includes(r?.bulanKey || getMonthKeyFromIso(r?.tanggal)));
    appState.bkuLedger = keptLedger.concat(normLedger).sort((a, b) => {
        const ma = a.bulanKey || ''; const mb = b.bulanKey || '';
        if (ma !== mb) return ma.localeCompare(mb); return (Number(a.no) || 0) - (Number(b.no) || 0);
    }).map((r, idx) => ({ ...r, no: idx + 1 }));
    // Deteksi otomatis 4-lapis SIPLah vs Non-SIPLah (BPU / Pajak BKU / Preferensi Sekolah / Rekening TF Langsung)
    if (typeof applyAutoSiplahDetectionToCollection === 'function') {
        applyAutoSiplahDetectionToCollection(appState.drafts, appState.bkuLedger, appState.pajakItems, appState.schoolSiplahPrefs, importedMonths);
    }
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
    ['honorPeriods', 'tukangPeriods', 'ekskulPeriods', 'kuotaPeriods', 'listrikPeriods'].forEach(pk => {
        appState[pk] = (appState[pk] || []).filter(p => !impSet.has(getHonorPeriodMonthKey(p)));
    });
    appState.activeMonth = importedMonths.length > 1 ? 'all' : (importedMonths[0] || appState.activeMonth || 'all');
    const distRes = autoDistributeAllDrafts(true, importedMonths);
    if (typeof autoSyncPajakFromBku === 'function') autoSyncPajakFromBku(true, false);
    const restoredStats = (manualSnapshot && typeof restoreManualEditsSnapshotByBnu === 'function')
        ? restoreManualEditsSnapshotByBnu(manualSnapshot, importedMonths)
        : null;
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
async function processPastedBkuText() {
    const raw = (document.getElementById('inp-paste-bku')?.value || '').trim();
    if (!raw) { toast('Tempelkan baris tabel BKU terlebih dahulu.', 'error'); return; }
    const aoa = parsePastedBkuToMatrix(raw); const { drafts, ledgerRows } = parseMatrixToBkuData(aoa);
    if (drafts.length === 0 && ledgerRows.length === 0) {
        toast('Format teks tidak dikenali. Pastikan menyertakan No. Bukti/Rekening & Pengeluaran.', 'error'); } else {
        if (typeof ensureCalendarYearsSynced === 'function') {
            const pasteYears = Array.from(new Set([
                ...drafts.map(d => String(d?.bulanKey || d?.tanggal || '').slice(0, 4)),
                ...ledgerRows.map(r => String(r?.bulanKey || r?.tanggal || '').slice(0, 4))
            ].map(y => parseInt(y, 10)).filter(y => Number.isFinite(y) && y >= 2024 && y <= 2099)));
            const needPreSync = pasteYears.some(y => typeof getCalendarYearCoverage === 'function' ? !getCalendarYearCoverage(y).isFullyCovered : true);
            if (needPreSync && pasteYears.length > 0) {
                await ensureCalendarYearsSynced(pasteYears, { timeoutMs: 3500 }).catch(() => {});
            }
        }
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
    appState.listrikPeriods = []; appState.listrikRecipients = [];
    appState.transporItems = []; appState.pajakItems = []; appState.activeMonth = 'all';
    appState.activeTxIndex = 0; appState.activeMeetingIndex = 0;
    appState.activeHonorPeriodIndex = 0; appState.activeTukangPeriodIndex = 0;
    appState.activeEkskulPeriodIndex = 0; appState.activeKuotaPeriodIndex = 0;
    appState.activeListrikPeriodIndex = 0;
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
    else if (cat === 'honor' || cat === 'kuota' || cat === 'listrik') d.jenis = 'Belanja Jasa';
    else if (cat === 'tukang') d.jenis = 'Belanja Pemeliharaan'; else if (cat === 'transpor') d.jenis = 'Perjalanan Dinas';
    else if (cat === 'konsumsi') d.jenis = 'Belanja Barang';
    else if ((cat === 'spj' || cat === 'non_siplah') && !d.jenis) d.jenis = 'Belanja Barang';
    if (cat === 'non_siplah') { d.jalurPengadaan = 'non_siplah'; d.jalurManualOverride = true; }
    else if (cat === 'spj') { d.jalurPengadaan = 'siplah'; d.jalurManualOverride = true; }
}
function applySiplahPrefToRekening(rekening, jalur) {
    const cleanRek = String(rekening || '').replace(/\s+/g, '').trim();
    const nextJalur = jalur === 'non_siplah' ? 'non_siplah' : 'siplah';
    if (!cleanRek) return 0;
    if (!appState.schoolSiplahPrefs || typeof appState.schoolSiplahPrefs !== 'object') {
        appState.schoolSiplahPrefs = {};
    }
    appState.schoolSiplahPrefs[cleanRek] = nextJalur;
    const pajakSet = typeof buildBkuPajakBnuSet === 'function'
        ? buildBkuPajakBnuSet(appState.bkuLedger || [], appState.pajakItems || [])
        : new Set();
    let affectedBnus = new Set();
    const syncRow = (row) => {
        if (!row) return;
        const rk = String(row.rekening || '').replace(/\s+/g, '').trim();
        if (rk !== cleanRek) return;
        const kat = String(row.kategori || 'spj');
        if (kat === 'kuota') return;
        if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(rk, kat)) return;
        const bnuUp = String(row.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
        const mk = row.bulanKey || getMonthKeyFromIso(row.tanggal);
        // Tetap hormati fakta nasional BPU tunai & setor pajak BKU bila user pilih SIPLah
        if (nextJalur === 'siplah' && (/^BPU/i.test(bnuUp) || pajakSet.has(`${mk}::${bnuUp}`))) return;
        row.jalurPengadaan = nextJalur;
        row.jalurManualOverride = false;
        row.jalurReason = `Kebiasaan sekolah ini untuk kode ${cleanRek}: ${nextJalur === 'non_siplah' ? 'Non-SIPLah (TF Langsung)' : 'SIPLah (Workplan)'}`;
        if (kat === 'spj' || kat === 'non_siplah') {
            row.kategori = nextJalur === 'non_siplah' ? 'non_siplah' : 'spj';
        }
        if (bnuUp) affectedBnus.add(`${mk}::${bnuUp}`);
    };
    (appState.drafts || []).forEach(syncRow);
    (appState.bkuLedger || []).forEach(r => { if (r && r.rowType === 'belanja') syncRow(r); });
    (appState.meetings || []).forEach(m => {
        const mk = getMeetingMonthKey(m);
        const bnuUp = String(m.nomorBnu || '').replace(/\s+/g, '').trim().toUpperCase();
        if (affectedBnus.has(`${mk}::${bnuUp}`)) {
            m.jalurPengadaan = nextJalur;
            m.jalurManualOverride = false;
        }
    });
    (appState.transactions || []).forEach(t => {
        const mk = getTxMonthKey(t);
        const bnuUp = String(t.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
        if (affectedBnus.has(`${mk}::${bnuUp}`)) {
            t.jalurPengadaan = nextJalur;
            t.kategoriSiplah = nextJalur === 'non_siplah'
                ? 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)'
                : 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
        }
    });
    if (typeof autoGroupDraftsToSpj === 'function') autoGroupDraftsToSpj(true);
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState(); initAllViews();
    toast(`Kebiasaan sekolah disimpan: kode ${cleanRek} disetel ke ${nextJalur === 'non_siplah' ? 'Non-SIPLah (7 Sheet)' : 'SIPLah (Workplan)'} untuk ${affectedBnus.size} BNU.`, 'success');
    return affectedBnus.size;
}
function _notifyJalurChangeWithSchoolPrefOption(baseMsg, rekening, jalur, curBukti, curMonth) {
    const cleanRek = String(rekening || '').replace(/\s+/g, '').trim();
    const nextJalur = jalur === 'non_siplah' ? 'non_siplah' : 'siplah';
    if (!cleanRek) { toast(baseMsg, 'success'); return; }
    const pajakSet = typeof buildBkuPajakBnuSet === 'function'
        ? buildBkuPajakBnuSet(appState.bkuLedger || [], appState.pajakItems || [])
        : new Set();
    const curBnuUp = String(curBukti || '').replace(/\s+/g, '').trim().toUpperCase();
    const otherBnus = new Set();
    (appState.drafts || []).forEach(d => {
        const rk = String(d.rekening || '').replace(/\s+/g, '').trim();
        if (rk !== cleanRek || d.kategori === 'kuota') return;
        if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(rk, d.kategori)) return;
        const bnuUp = String(d.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
        const mk = getDraftMonthKey(d);
        if (bnuUp === curBnuUp && mk === curMonth) return;
        if (nextJalur === 'siplah' && (/^BPU/i.test(bnuUp) || pajakSet.has(`${mk}::${bnuUp}`))) return;
        const curRowJalur = d.jalurPengadaan || (d.kategori === 'non_siplah' ? 'non_siplah' : 'siplah');
        if (curRowJalur !== nextJalur) otherBnus.add(`${mk}::${bnuUp}`);
    });
    if (otherBnus.size > 0) {
        const shortRek = cleanRek.split('.').slice(-2).join('.');
        toast(baseMsg, 'success', {
            actionLabel: `Ingat utk semua *${shortRek} (${otherBnus.size} BNU lain)`,
            onAction: () => applySiplahPrefToRekening(cleanRek, nextJalur)
        });
    } else {
        toast(baseMsg, 'success');
    }
}
function updateKonsumsiJalurFromBku(noBukti, bulanKey, jalur) {
    const bnuUp = String(noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
    if (!bnuUp) return;
    const nextJalur = jalur === 'non_siplah' ? 'non_siplah' : 'siplah';
    let sampleRek = '';
    const matchScope = (nb, mk) => String(nb || '').replace(/\s+/g, '').trim().toUpperCase() === bnuUp && (!bulanKey || bulanKey === 'all' || mk === bulanKey);
    (appState.drafts || []).forEach(d => {
        if (d.kategori === 'konsumsi' && matchScope(d.noBukti, getDraftMonthKey(d))) {
            if (!sampleRek) sampleRek = d.rekening || '';
            d.jalurPengadaan = nextJalur;
            d.jalurManualOverride = true;
            d.jalurReason = nextJalur === 'non_siplah'
                ? 'Dipilih manual sebagai Konsumsi • Non-SIPLah (7 Sheet)'
                : 'Dipilih manual sebagai Konsumsi • SIPLah (Workplan)';
        }
    });
    (appState.bkuLedger || []).forEach(r => {
        if (r.rowType === 'belanja' && r.kategori === 'konsumsi' && matchScope(r.noBukti, r.bulanKey || getMonthKeyFromIso(r.tanggal))) {
            r.jalurPengadaan = nextJalur;
            r.jalurManualOverride = true;
            r.jalurReason = nextJalur === 'non_siplah'
                ? 'Dipilih manual sebagai Konsumsi • Non-SIPLah (7 Sheet)'
                : 'Dipilih manual sebagai Konsumsi • SIPLah (Workplan)';
        }
    });
    (appState.meetings || []).forEach(m => {
        if (matchScope(m.nomorBnu, getMeetingMonthKey(m))) {
            m.jalurPengadaan = nextJalur;
            m.jalurManualOverride = true;
        }
    });
    (appState.transactions || []).forEach(t => {
        if (matchScope(t.noBukti, getTxMonthKey(t))) {
            t.jalurPengadaan = nextJalur;
            t.kategoriSiplah = nextJalur === 'non_siplah'
                ? 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)'
                : 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
        }
    });
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState(); initAllViews();
    const msg = nextJalur === 'non_siplah'
        ? `${bnuUp} diatur ke Konsumsi • Non-SIPLah (Berkas Konsumsi + 7 Sheet PBJ Lengkap).`
        : `${bnuUp} diatur ke Konsumsi • SIPLah (Berkas Konsumsi + Workplan saja).`;
    _notifyJalurChangeWithSchoolPrefOption(msg, sampleRek, nextJalur, bnuUp, bulanKey);
}
function updateProcurementJalurFromBku(noBukti, bulanKey, nextCat) {
    const bnuUp = String(noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
    if (!bnuUp) return;
    if (nextCat !== 'spj' && nextCat !== 'non_siplah') {
        updateBkuGroupCategory(noBukti, bulanKey, nextCat);
        return;
    }
    const nextJalur = nextCat === 'non_siplah' ? 'non_siplah' : 'siplah';
    let sampleRek = '';
    const matchScope = (nb, mk) => String(nb || '').replace(/\s+/g, '').trim().toUpperCase() === bnuUp && (!bulanKey || bulanKey === 'all' || mk === bulanKey);
    (appState.drafts || []).forEach(d => {
        if (!matchScope(d.noBukti, getDraftMonthKey(d))) return;
        if (d.kategori === 'kuota') return;
        if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(d.rekening, d.kategori)) return;
        if (!sampleRek) sampleRek = d.rekening || '';
        applyCategoryToDraftObj(d, nextCat);
        d.jalurReason = nextJalur === 'non_siplah'
            ? 'Dipilih manual sebagai Non-SIPLah (7 Sheet)'
            : 'Dipilih manual sebagai SIPLah (Workplan)';
    });
    (appState.bkuLedger || []).forEach(r => {
        if (r.rowType !== 'belanja' || !matchScope(r.noBukti, r.bulanKey || getMonthKeyFromIso(r.tanggal))) return;
        if (r.kategori === 'kuota') return;
        if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(r.rekening, r.kategori)) return;
        applyCategoryToDraftObj(r, nextCat);
        r.jalurReason = nextJalur === 'non_siplah'
            ? 'Dipilih manual sebagai Non-SIPLah (7 Sheet)'
            : 'Dipilih manual sebagai SIPLah (Workplan)';
    });
    (appState.transactions || []).forEach(t => {
        if (matchScope(t.noBukti, getTxMonthKey(t))) {
            t.jalurPengadaan = nextJalur;
            t.kategoriSiplah = nextJalur === 'non_siplah'
                ? 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)'
                : 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
        }
    });
    if (typeof autoGroupDraftsToSpj === 'function') autoGroupDraftsToSpj(true, bulanKey && bulanKey !== 'all' ? [bulanKey] : null);
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState(); initAllViews();
    const msg = nextJalur === 'non_siplah'
        ? `${bnuUp} diubah ke Non-SIPLah (7 Sheet PBJ Lengkap — khusus BNU ini).`
        : `${bnuUp} diubah ke SIPLah (Workplan saja — khusus BNU ini).`;
    _notifyJalurChangeWithSchoolPrefOption(msg, sampleRek, nextJalur, bnuUp, bulanKey);
}
function updateDraftCategory(id, cat) {
    const d = appState.drafts.find(x => x.id === id);
    if (d && (cat === 'spj' || cat === 'non_siplah') && (d.kategori === 'spj' || d.kategori === 'non_siplah')) {
        updateProcurementJalurFromBku(d.noBukti, getDraftMonthKey(d), cat);
        return;
    }
    if (d) applyCategoryToDraftObj(d, cat);
    const led = (appState.bkuLedger || []).find(r => r.draftId === id || r.id === id || (d && r.bulanKey === getDraftMonthKey(d) && r.noBukti === d.noBukti && r.uraian === d.uraian && Number(r.pengeluaran) === Number(d.jumlah)));
    if (led) applyCategoryToDraftObj(led, cat);
    const learned = (d && typeof learnCustomArkasRule === 'function') ? learnCustomArkasRule(d.rekening, d.uraian, d.program, cat) : null;
    if (typeof autoDistributeAllDrafts === 'function') autoDistributeAllDrafts(true);
    if (typeof saveCurrentToFiscalWorkspace === 'function') saveCurrentToFiscalWorkspace();
    saveState(); initAllViews();
    const extraMsg = (learned && learned.updatedRows > 0) ? ` (+${learned.updatedRows} baris sejenis lintas bulan ikut disinkronkan & diingat)` : ' (diingat ke Aturan Kode ARKAS)';
    toast(`Kategori diubah ke ${cat.toUpperCase()}${extraMsg}.`, 'success'); }
function updateBkuGroupCategory(noBukti, bulanKey, cat) {
    if (!noBukti) return;
    if (cat === 'spj' || cat === 'non_siplah') {
        const hasAnySpj = (appState.drafts || []).some(d => d.noBukti === noBukti && (!bulanKey || bulanKey === 'all' || getDraftMonthKey(d) === bulanKey) && (d.kategori === 'spj' || d.kategori === 'non_siplah'));
        if (hasAnySpj) {
            updateProcurementJalurFromBku(noBukti, bulanKey, cat);
            return;
        }
    }
    let sampleDraft = null; (appState.drafts || []).forEach(d => {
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
    const onCls = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0d5da6] text-white shadow-2xs cursor-pointer transition inline-flex items-center gap-1.5 whitespace-nowrap';
    const offCls = 'px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white cursor-pointer transition inline-flex items-center gap-1.5 whitespace-nowrap';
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
    const seen = new Set(); rows.forEach(r => {
        const k = `${r.bulanKey || getMonthKeyFromIso(r.tanggal)}::${String(r.noBukti).trim().toUpperCase()}`;
        if (!seen.has(k)) { seen.add(k); allGroupKeys.push(k); }
    });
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
                <button type="button" data-import-month="${esc(m.monthKey)}" onclick="openReferensiBkuMonthFromImport('${esc(m.monthKey)}')" title="Klik untuk langsung membuka Referensi BKU bulan ${esc(m.namaBulan)}" class="p-3 rounded-xl border text-left transition hover:-translate-y-0.5 hover:shadow-xs cursor-pointer flex flex-col justify-between tabular-nums ${isAct ? 'bg-[#0d5da6] text-white border-[#0d5da6] shadow-sm' : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'}">
                    <div class="flex items-center justify-between gap-1.5">
                        <span class="font-bold text-xs ${isAct ? 'text-white' : 'text-slate-900'}">${esc(m.namaBulan)}</span>
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${isAct ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}">${m.bnuCount} BNU</span>
                    </div>
                    <div class="mt-2 text-xs font-bold whitespace-nowrap ${isAct ? 'text-white' : 'text-slate-900'}">${fmtRp(m.belanja)}</div>
                    <div class="text-[10.5px] mt-0.5 ${isAct ? 'text-blue-100' : 'text-slate-500'}">${m.belanjaCount} rincian</div> </button>`; }
            if (m.status === 'nihil') {
                return `
                <button type="button" data-import-month="${esc(m.monthKey)}" onclick="openReferensiBkuMonthFromImport('${esc(m.monthKey)}')" title="Klik untuk melihat Referensi BKU bulan ${esc(m.namaBulan)}" class="p-3 rounded-xl border text-left transition hover:-translate-y-0.5 hover:shadow-xs cursor-pointer flex flex-col justify-between tabular-nums ${isAct ? 'bg-[#0d5da6] text-white border-[#0d5da6] shadow-sm' : 'bg-slate-50/70 hover:bg-slate-100/70 border-slate-200 text-slate-700'}">
                    <div class="flex items-center justify-between gap-1.5">
                        <span class="font-bold text-xs ${isAct ? 'text-white' : 'text-slate-800'}">${esc(m.namaBulan)}</span>
                        <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${isAct ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'}">Nihil</span>
                    </div> <div class="mt-2 text-xs font-bold whitespace-nowrap ${isAct ? 'text-white' : 'text-slate-600'}">Rp 0</div>
                    <div class="text-[10.5px] mt-0.5 ${isAct ? 'text-blue-100' : 'text-slate-500'}">Mutasi Bank (${m.ledgerCount})</div> </button>`; }
            return `
            <button type="button" data-import-month="${esc(m.monthKey)}" onclick="openReferensiBkuMonthFromImport('${esc(m.monthKey)}')" title="Klik untuk memeriksa status bulan ${esc(m.namaBulan)} di Referensi BKU" class="p-3 rounded-xl border border-dashed text-left transition hover:-translate-y-0.5 hover:shadow-xs cursor-pointer flex flex-col justify-between tabular-nums ${isAct ? 'bg-amber-600 text-white border-amber-700 shadow-sm' : 'bg-amber-50/50 hover:bg-amber-50 border-amber-300 text-amber-950'}">
                <div class="flex items-center justify-between gap-1.5"> <span class="font-bold text-xs">${esc(m.namaBulan)}</span>
                    <i class="fa-solid fa-clock text-[10px] ${isAct ? 'text-amber-100' : 'text-amber-600'}"></i> </div>
                <div class="mt-2 text-[10px] font-bold uppercase tracking-tight ${isAct ? 'text-white' : 'text-amber-800'}">Belum Dikerjakan</div>
                <div class="text-[10.5px] mt-0.5 truncate ${isAct ? 'text-amber-100' : 'text-amber-700'}">Sisa: ${fmtRp(m.endSaldo)}</div> </button>`;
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
    const txCountEl = document.getElementById('bku-hdr-tx-count'); if (txCountEl) {
        txCountEl.textContent = curMonth === 'all'
            ? `${allLedger.length} transaksi setahun`
            : `${scopedLedger.length} baris bulan ini (${allLedger.length} setahun)`;
    }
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
            ? `${penCnt} transaksi penerimaan setahun`
            : `${saldoAwalScope > 0 ? `Saldo Awal ${fmtRp(saldoAwalScope)} • ` : ''}+${penCnt} penerimaan bulan ini`; }
    const pengValEl = document.getElementById('bku-card-pengeluaran-val');
    const pengSubEl = document.getElementById('bku-card-pengeluaran-sub'); if (pengValEl) pengValEl.textContent = fmtRp(totPeng);
    if (pengSubEl) pengSubEl.textContent = `${pengCnt} transaksi pengeluaran`;
    const sldValEl = document.getElementById('bku-card-saldo-val'); const sldSubEl = document.getElementById('bku-card-saldo-sub');
    if (sldValEl) sldValEl.textContent = fmtRp(saldoAkhirScope); if (sldSubEl) {
        if (curMonth === 'all') {
            sldSubEl.textContent = `Saldo Akhir Tahun (${tahun})`;
        } else {
            const filterLbl = monthInfo ? `${monthInfo.namaBulan}${monthInfo.status === 'unworked' ? ' • Belum Dikerjakan' : ''}` : formatMonthKeyLabel(curMonth);
            sldSubEl.innerHTML = `<span class="inline-flex flex-wrap items-center justify-between gap-2 w-full"><span>Sisa Kas s.d. ${esc(filterLbl)}</span><button type="button" onclick="setActiveMonth('all')" class="px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 text-white text-[10.5px] font-semibold cursor-pointer transition">Lihat 1 Tahun</button></span>`;
        } }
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
        const actInfo = typeof getArkasActivityInfo === 'function' ? getArkasActivityInfo(r.program, r.rekening) : null;
        const jalurHint = r.jalurPengadaan === 'non_siplah' || r.kategori === 'non_siplah'
            ? 'non-siplah non siplah tf langsung 7 sheet'
            : (r.jalurPengadaan === 'siplah' || r.kategori === 'spj' ? 'siplah workplan' : '');
        const hay = [
            r.noBukti || '',
            r.uraian || '',
            r.rekening || '',
            r.program || '',
            r.tanggal || '',
            fmtDateId(r.tanggal),
            r.kategori || '',
            catLabelMap[r.kategori] || '',
            jalurHint,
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
    const pajakBnuSet = typeof buildBkuPajakBnuSet === 'function'
        ? buildBkuPajakBnuSet(allLedger, appState.pajakItems || [])
        : new Set();
    const getEffectiveRowKat = (row) => {
        if (!row) return 'spj';
        if (typeof resolveCanonicalCategoryByRekening === 'function') {
            return resolveCanonicalCategoryByRekening(row.rekening, row.uraian, row.kategori, row.program);
        }
        return row.kategori || 'spj';
    };
    const buildSpecificCategoryControlHtml = (rowOrItems, isGroup = false, groupBukti = '', groupMonth = '', extraKuotaTag = false) => {
        const itemsArr = Array.isArray(rowOrItems) ? rowOrItems.filter(Boolean) : [rowOrItems].filter(Boolean);
        const primary = itemsArr.find(it => getEffectiveRowKat(it) !== 'kuota') || itemsArr[0];
        if (!primary) return '<span class="text-slate-300">-</span>';
        const curCat = getEffectiveRowKat(primary);
        const rek = String(primary.rekening || '').replace(/\s+/g, '').trim();
        const mk = groupMonth || primary.bulanKey || getMonthKeyFromIso(primary.tanggal);
        const bnuUp = String(groupBukti || primary.noBukti || '').trim().toUpperCase();

        // 1. Kategori Pasti Terkunci (Honor Guru/Tendik, Upah Tukang, Honor Ekskul, Transpor & SPPD) — TANPA dropdown
        if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(rek, curCat)) {
            const meta = typeof getLockedCategoryMeta === 'function'
                ? getLockedCategoryMeta(rek, curCat)
                : { label: catLabelMap[curCat] || curCat, badgeCls: 'bg-slate-100 text-slate-800 border-slate-200', tooltip: 'Kategori pasti dari kode rekening' };
            return `<span onclick="event.stopPropagation()" title="${esc(meta.tooltip)}" class="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-md border font-bold text-[10px] whitespace-nowrap ${meta.badgeCls}"><i class="fa-solid fa-lock text-[8px] opacity-60" aria-hidden="true"></i><span>${esc(meta.label)}</span></span>`;
        }

        // 2. Konsumsi (0052 / 0053 / 0055) — Dropdown 2 opsi: Konsumsi • SIPLah vs Konsumsi • Non-SIPLah
        if (curCat === 'konsumsi') {
            const det = typeof detectSiplahChannelForBnu === 'function'
                ? detectSiplahChannelForBnu(itemsArr, pajakBnuSet, appState.pajakItems || [], appState.schoolSiplahPrefs)
                : { jalur: primary.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'siplah', reason: '' };
            const curJalur = primary.jalurPengadaan === 'non_siplah' || primary.jalurPengadaan === 'siplah'
                ? primary.jalurPengadaan
                : det.jalur;
            const tip = primary.jalurReason || det.reason || 'Pilih jalur pengadaan Konsumsi';
            const selCls = curJalur === 'non_siplah'
                ? 'bg-rose-50 text-rose-900 border-rose-300'
                : 'bg-amber-50 text-amber-900 border-amber-300';
            return `<select onclick="event.stopPropagation()" onchange="updateKonsumsiJalurFromBku('${esc(bnuUp)}', '${esc(mk)}', this.value)" title="${esc(tip)}" class="max-w-[144px] px-1.5 py-0.5 rounded-md border font-bold text-[10px] outline-none cursor-pointer ${selCls}">` +
                `<option value="siplah" ${curJalur === 'siplah' ? 'selected' : ''}>Konsumsi • SIPLah</option>` +
                `<option value="non_siplah" ${curJalur === 'non_siplah' ? 'selected' : ''}>Konsumsi • Non-SIPLah</option>` +
                `</select>`;
        }

        // 3. Pengadaan Barang / Jasa / Modal (SIPLah vs Non-SIPLah / TF Langsung) — Dropdown 2 opsi
        if (curCat === 'spj' || curCat === 'non_siplah') {
            const det = typeof detectSiplahChannelForBnu === 'function'
                ? detectSiplahChannelForBnu(itemsArr, pajakBnuSet, appState.pajakItems || [], appState.schoolSiplahPrefs)
                : { jalur: curCat === 'non_siplah' ? 'non_siplah' : 'siplah', reason: '' };
            const isNon = curCat === 'non_siplah' || primary.jalurPengadaan === 'non_siplah';
            const tip = primary.jalurReason || det.reason || 'Pilih jalur SIPLah atau Non-SIPLah';
            const selCls = isNon
                ? 'bg-violet-50 text-violet-900 border-violet-300'
                : 'bg-blue-50 text-[#0d5da6] border-blue-200';
            const kuotaPill = extraKuotaTag
                ? `<div class="mt-0.5"><button type="button" onclick="event.stopPropagation(); openSpjFromReferensiBku('${esc(mk)}', '${esc(bnuUp)}', 'kuota')" title="Workplan/PBJ ${esc(bnuUp)} sudah mencakup total penuh BKU (WiFi + Paket Data). Klik tombol ini untuk mencetak lampiran Bukti Penerima Pulsa &amp; Kuota." class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-800 text-[9.5px] font-bold cursor-pointer transition whitespace-nowrap"><i class="fa-solid fa-wifi text-[8px]"></i><span>+ Pulsa/Kuota</span></button></div>`
                : '';
            return `<div class="inline-flex flex-col items-center"><select onclick="event.stopPropagation()" onchange="updateProcurementJalurFromBku('${esc(bnuUp)}', '${esc(mk)}', this.value)" title="${esc(tip)}" class="max-w-[122px] px-1.5 py-0.5 rounded-md border font-bold text-[10px] outline-none cursor-pointer ${selCls}">` +
                `<option value="spj" ${!isNon ? 'selected' : ''}>SIPLah</option>` +
                `<option value="non_siplah" ${isNon ? 'selected' : ''}>Non-SIPLah</option>` +
                `</select>${kuotaPill}</div>`;
        }

        // 4. Baris Pulsa / Kuota murni (0063 Paket Data) — Dropdown spesifik 3 opsi
        if (curCat === 'kuota') {
            const onChg = isGroup
                ? `updateBkuGroupCategory('${esc(bnuUp)}', '${esc(mk)}', this.value)`
                : `updateDraftCategory('${esc(primary.draftId || primary.id)}', this.value)`;
            return `<select onclick="event.stopPropagation()" onchange="${onChg}" title="Paket Data / Pulsa (Bukti Penerima Pulsa &amp; Kuota)" class="max-w-[122px] px-1.5 py-0.5 rounded-md border font-bold text-[10px] outline-none cursor-pointer bg-cyan-50 text-cyan-900 border-cyan-300">` +
                `<option value="kuota" selected>Pulsa / Kuota</option>` +
                `<option value="non_siplah">Non-SIPLah</option>` +
                `<option value="spj">SIPLah</option>` +
                `</select>`;
        }

        const catCls = catClassMap[curCat] || catClassMap.spj || 'bg-slate-100 text-slate-800 border-slate-200';
        const distKnown = BKU_DISTRIBUTORS.some(dist => dist.key === curCat); const opts = BKU_DISTRIBUTORS.map(dist =>
            `<option value="${esc(dist.key)}" ${curCat === dist.key ? 'selected' : ''}>${esc(dist.shortLabel)}</option>`
        ).join('') + (!distKnown && curCat ? `<option value="${esc(curCat)}" selected>${esc(curCat)}</option>` : ''); const onChg = isGroup
            ? `updateBkuGroupCategory('${esc(bnuUp)}', '${esc(mk)}', this.value)`
            : `updateDraftCategory('${esc(primary.draftId || primary.id)}', this.value)`;
        return `<select onclick="event.stopPropagation()" onchange="${onChg}" class="max-w-[116px] px-1.5 py-0.5 rounded-md border font-bold text-[10px] outline-none cursor-pointer ${catCls}">${opts}</select>`;
    }; const buildTypeBadgeHtml = (r) => {
        if (r.rowType === 'saldo_awal') return `<span class="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 font-bold text-[10px]">Saldo Awal</span>`;
        if (r.rowType === 'terima_dana') return `<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">Dana BOSP</span>`;
        if (r.rowType === 'mutasi_kas') return `<span class="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 font-bold text-[10px]">Mutasi Kas</span>`;
        if (r.rowType === 'bunga_bank') return `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">Bunga / Adm Bank</span>`;
        if (r.rowType === 'pajak') {
            const isTerima = (Number(r.penerimaan) || 0) > 0; return isTerima
                ? `<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px]">Terima Pajak</span>`
                : `<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px]">Setor Pajak</span>`; }
        return buildSpecificCategoryControlHtml(r, false, r.noBukti || '', r.bulanKey || getMonthKeyFromIso(r.tanggal), false); };
    const refBnuQueue = [];
    const refQueueSeen = new Set();
    const pushRefQueueItem = (bulanKey, noBukti, kategori, uraian) => {
        const bnuUp = String(noBukti || '').trim().toUpperCase();
        const mk = bulanKey || '';
        const qKey = `${mk}::${bnuUp}::${kategori || 'spj'}`;
        if (refQueueSeen.has(qKey)) return;
        refQueueSeen.add(qKey);
        refBnuQueue.push({ bulanKey: mk, noBukti: bnuUp, kategori: kategori || 'spj', uraian: uraian || '' });
    };

    const buildSingleRowHtml = (r, displayNo, isChild = false, isMixedGroupChild = false) => {
        const actInfo = typeof getArkasActivityInfo === 'function' ? getArkasActivityInfo(r.program, r.rekening) : null;
        const pen = Number(r.penerimaan) || 0; const peng = Number(r.pengeluaran) || 0;
        const sld = Number(r.saldo) || 0; const canDelete = r.rowType === 'belanja';
        const delId = r.draftId || r.id;
        const mk = r.bulanKey || getMonthKeyFromIso(r.tanggal);
        const bnuUp = String(r.noBukti || '').trim().toUpperCase();
        const rowKey = `${mk}::${bnuUp}`;
        const isDone = bnuUp && typeof isBnuCompleted === 'function' && isBnuCompleted(mk, bnuUp);
        const canOpenSpj = r.rowType === 'belanja' && Boolean(bnuUp);
        const effRowKat = canOpenSpj ? getEffectiveRowKat(r) : (r.kategori || 'spj');
        const canOpenPajak = r.rowType === 'pajak' && (pen > 0 || peng > 0) && !/pajak\s+bunga/i.test(String(r.uraian || ''));
        if (canOpenSpj && !isChild) pushRefQueueItem(mk, bnuUp, effRowKat, r.uraian || '');
        if (canOpenPajak) pushRefQueueItem(mk, bnuUp || 'PAJAK', 'pajak', r.uraian || '');

        let actionBtnsHtml = '<span class="text-slate-200">-</span>';
        if (isChild) {
            const childOpenBtn = (isMixedGroupChild && effRowKat === 'kuota' && bnuUp)
                ? `<button type="button" onclick="event.stopPropagation(); openSpjFromReferensiBku('${esc(mk)}', '${esc(bnuUp)}', 'kuota')" class="px-1.5 py-0.5 rounded bg-cyan-600 hover:bg-cyan-700 text-white text-[10px] font-bold cursor-pointer inline-flex items-center gap-1" title="Buka Bukti Penerima Pulsa &amp; Kuota"><i class="fa-solid fa-wifi text-[9px]"></i><span>Kuota</span></button>`
                : '';
            actionBtnsHtml = `<div class="inline-flex items-center justify-center gap-1 whitespace-nowrap">${childOpenBtn}${canDelete ? `<button type="button" onclick="event.stopPropagation(); deleteDraftRow('${esc(delId)}')" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus rincian ini"><i class="fa-solid fa-trash-can text-[11px]"></i></button>` : (!childOpenBtn ? '<span class="text-slate-200">-</span>' : '')}</div>`;
        } else if (canOpenSpj) {
            actionBtnsHtml = `<div class="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                <button type="button" onclick="event.stopPropagation(); openSpjFromReferensiBku('${esc(mk)}', '${esc(bnuUp)}', '${esc(effRowKat)}')" class="px-2 py-1 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs transition" title="Buka langsung ${esc(bnuUp)} pada modul SPJ terkait">
                    <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i><span>Buka SPJ</span>
                </button>
                <button type="button" onclick="event.stopPropagation(); deleteDraftRow('${esc(delId)}')" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus baris"><i class="fa-solid fa-trash-can text-[11px]"></i></button>
            </div>`;
        } else if (canOpenPajak) {
            actionBtnsHtml = `<button type="button" onclick="event.stopPropagation(); openSpjFromReferensiBku('${esc(mk)}', '${esc(bnuUp || 'PAJAK')}', 'pajak')" class="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs transition" title="Buka Rekap Pajak &amp; NTPN">
                <i class="fa-solid fa-percent text-[9px]"></i><span>Buka Pajak</span>
            </button>`;
        } else if (canDelete) {
            actionBtnsHtml = `<button type="button" onclick="deleteDraftRow('${esc(delId)}')" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus baris"><i class="fa-solid fa-trash-can text-[11px]"></i></button>`;
        }

        const tipeCellHtml = isChild
            ? (isMixedGroupChild
                ? (r.kategori === 'kuota'
                    ? '<span class="px-1.5 py-0.5 rounded bg-cyan-50 border border-cyan-200 text-cyan-800 font-bold text-[9.5px] whitespace-nowrap">Pulsa / Kuota</span>'
                    : (r.kategori === 'non_siplah'
                        ? '<span class="px-1.5 py-0.5 rounded bg-violet-50 border border-violet-200 text-violet-800 font-bold text-[9.5px] whitespace-nowrap">Non-SIPLah</span>'
                        : '<span class="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-[#0d5da6] font-bold text-[9.5px] whitespace-nowrap">SIPLah</span>'))
                : '<span class="text-slate-300">-</span>')
            : buildTypeBadgeHtml(r);
        const stickyActionBg = isChild ? 'bg-[#f4f8ff]' : (isDone ? 'bg-emerald-50/70' : 'bg-white');
        const singleCheckBtn = (!isChild && canOpenSpj)
            ? `<button type="button" onclick="event.stopPropagation(); toggleBnuCompletedStatus('${esc(mk)}', '${esc(bnuUp)}')" class="ml-1 inline-flex items-center align-middle cursor-pointer transition hover:scale-110" title="${isDone ? 'Selesai dikerjakan / sudah dicetak (tersimpan permanen). Klik untuk batalkan tanda.' : 'Belum dicetak/selesai. Otomatis terceklis saat dicetak, atau klik untuk tandai selesai.'}"><i class="${isDone ? 'fa-solid fa-circle-check text-emerald-600 text-[11px]' : 'fa-regular fa-circle text-slate-300 hover:text-emerald-500 text-[10px]'}"></i></button>`
            : '';

        return `
        <tr ${(!isChild && bnuUp) ? `data-bnu-row-key="${esc(rowKey)}"` : ''} class="${isChild ? 'bg-blue-50/25 hover:bg-blue-50/60' : (isDone ? 'bg-emerald-50/45 hover:bg-emerald-50/80' : 'bg-white hover:bg-slate-50/90')} transition">
            <td class="py-2 px-1.5 text-center font-mono text-[11px] whitespace-nowrap ${isChild ? 'text-blue-600 font-bold pl-3' : 'text-slate-400 font-semibold'}">${esc(displayNo)}</td>
            <td class="py-2 px-2 whitespace-nowrap font-medium text-slate-700 text-[11px]">${esc(fmtTanggalDash(r.tanggal))}</td>
            <td class="py-2 px-2.5 ${isChild ? 'pl-5' : ''}"> <div class="font-semibold text-slate-800 leading-snug">${esc(r.uraian)}</div>
                ${(r.rekening === '5.1.02.02.01.0029' || r.kategori === 'ekskul') ? '<div class="text-[10px] font-bold text-indigo-700 mt-0.5"><i class="fa-solid fa-medal mr-1 text-[9px]"></i>Pembayaran Honorarium Pembina Ekstrakurikuler</div>' : ''}
                ${(typeof isKonsumsiTamuEntry === 'function' && isKonsumsiTamuEntry(r.rekening, r.uraian)) ? '<div class="text-[10px] font-bold text-slate-600 mt-0.5"><i class="fa-solid fa-user-tie mr-1 text-[9px] text-amber-700"></i>Konsumsi Tamu (' + esc(r.rekening || 'Jamuan Tamu') + ')</div>' : ''}
                ${(r.program || actInfo?.kegiatan) ? `<div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1"><i class="fa-regular fa-folder-open text-[9px]"></i><span class="truncate max-w-[260px] xl:max-w-[340px]">${esc(actInfo?.kegiatan || r.program)}</span></div>` : ''}
            </td>
            <td class="py-2 px-1.5 text-center font-mono text-[11px] font-bold whitespace-nowrap ${r.noBukti ? 'text-slate-700' : 'text-slate-300'}">${esc(r.noBukti || '-')}${singleCheckBtn}</td>
            <td class="py-2 px-2">
                ${r.rekening ? `<div class="font-mono text-[10.5px] text-slate-700 whitespace-nowrap">${esc(r.rekening)}</div>${actInfo?.rekeningNama ? `<div class="text-[10px] text-slate-400 truncate max-w-[116px]" title="${esc(actInfo.rekeningNama)}">${esc(actInfo.rekeningNama)}</div>` : ''}` : '<span class="text-slate-300">-</span>'}
            </td> <td class="py-2 px-1.5 text-center">${tipeCellHtml}</td>
            <td class="py-2 px-1.5 text-right font-bold whitespace-nowrap text-[11px] ${pen > 0 ? 'text-emerald-600' : 'text-slate-300'}">${pen > 0 ? fmtRp(pen, false) : '-'}</td>
            <td class="py-2 px-1.5 text-right font-bold whitespace-nowrap text-[11px] ${peng > 0 ? 'text-rose-600' : 'text-slate-300'}">${peng > 0 ? fmtRp(peng, false) : '-'}</td>
            <td class="py-2 px-2 text-right font-extrabold text-slate-900 whitespace-nowrap text-[11px]">${fmtRp(sld, false)}</td>
            <td class="py-2 px-2 text-center whitespace-nowrap sticky right-0 z-10 ${stickyActionBg} border-l border-slate-200/80 shadow-[-4px_0_8px_-6px_rgba(15,23,42,0.12)]">${actionBtnsHtml}</td>
        </tr>`; };
    // Bangun tampilan per Nomor Bukti BKU berurutan (Smart BNU: setiap BNU menjadi baris lipat seragam; klik untuk lihat rincian & tanggal)
    const parseRefBnuSortKey = (raw) => {
        const s = String(raw || '').trim().toUpperCase();
        const m = s.match(/^([A-Z]+)[-\s]?(\d+)(.*)$/);
        if (!m) return { prefixRank: 9, prefix: s, num: 999999, tail: '' };
        const pfx = m[1];
        const prefixRank = pfx === 'BPU' ? 0 : (pfx === 'BNU' ? 1 : (pfx === 'BBU' ? 2 : 5));
        return { prefixRank, prefix: pfx, num: parseInt(m[2], 10) || 0, tail: m[3] || '' };
    };
    const htmlRows = []; let seqNo = 0;
    let totalDebit = 0; let totalKredit = 0;
    list.forEach(r => {
        totalDebit += (Number(r.penerimaan) || 0); totalKredit += (Number(r.pengeluaran) || 0); });
    if (bkuSmartGrouping && bkuActiveLedgerTab === 'belanja') {
        const bnuBuckets = new Map();
        const nonBelanjaRows = [];
        list.forEach(r => {
            if (r.rowType === 'belanja' && r.noBukti) {
                const mk = r.bulanKey || getMonthKeyFromIso(r.tanggal);
                const bnuUp = String(r.noBukti).trim().toUpperCase();
                const gk = `${mk}::${bnuUp}`;
                if (!bnuBuckets.has(gk)) bnuBuckets.set(gk, { gk, bulanKey: mk, noBukti: bnuUp, items: [] });
                bnuBuckets.get(gk).items.push(r);
            } else {
                nonBelanjaRows.push(r);
            }
        });
        const sortedGroups = Array.from(bnuBuckets.values()).sort((a, b) => {
            if (a.bulanKey !== b.bulanKey) return a.bulanKey.localeCompare(b.bulanKey);
            const sa = parseRefBnuSortKey(a.noBukti);
            const sb = parseRefBnuSortKey(b.noBukti);
            if (sa.prefixRank !== sb.prefixRank) return sa.prefixRank - sb.prefixRank;
            if (sa.num !== sb.num) return sa.num - sb.num;
            return a.noBukti.localeCompare(b.noBukti);
        });
        sortedGroups.forEach(grp => {
            seqNo++;
            const gk = grp.gk;
            const groupItems = grp.items;
            const isExpanded = bkuExpandedGroups.has(gk) || searchTokens.length > 0;
            const groupDebit = groupItems.reduce((s, it) => s + (Number(it.penerimaan) || 0), 0);
            const groupTotal = groupItems.reduce((s, it) => s + (Number(it.pengeluaran) || 0), 0);
            const firstIt = groupItems[0];
            const lastIt = groupItems[groupItems.length - 1];
            const nonKuotaItems = groupItems.filter(it => getEffectiveRowKat(it) !== 'kuota');
            const hasKuotaChild = groupItems.some(it => getEffectiveRowKat(it) === 'kuota');
            const isMixedKuotaGroup = hasKuotaChild && nonKuotaItems.length > 0;
            const primaryIt = nonKuotaItems[0] || firstIt;
            const primaryKat = getEffectiveRowKat(primaryIt);
            const actInfo = typeof getArkasActivityInfo === 'function' ? getArkasActivityInfo(primaryIt.program, primaryIt.rekening) : null;
            const grpMk = grp.bulanKey;
            const grpBnu = grp.noBukti;
            const grpKey = `${grpMk}::${grpBnu}`;
            const grpDone = typeof isBnuCompleted === 'function' && isBnuCompleted(grpMk, grpBnu);
            const grpUraian = groupItems.length > 1
                ? `${primaryIt.uraian || ''} (+${groupItems.length - 1} rincian)`
                : (primaryIt.uraian || '');
            pushRefQueueItem(grpMk, grpBnu, primaryKat, grpUraian);

            const isTamuGrp = typeof isKonsumsiTamuEntry === 'function' && groupItems.some(it => isKonsumsiTamuEntry(it.rekening, it.uraian));
            const isEkskulGrp = primaryIt.rekening === '5.1.02.02.01.0029' || primaryKat === 'ekskul';
            const uniqueReks = Array.from(new Set(groupItems.map(it => it.rekening).filter(Boolean)));
            const toggleLbl = isExpanded ? 'Tutup rincian' : 'Lihat rincian';
            const uraianPrimaryHtml = groupItems.length === 1
                ? `<div class="font-semibold text-slate-800 leading-snug">${esc(primaryIt.uraian || '-')}<span class="ml-1.5 text-[10.5px] font-bold text-[#0d5da6] hover:underline whitespace-nowrap">${toggleLbl}</span></div>`
                : `<div class="font-semibold text-slate-800 leading-snug">${groupItems.length} rincian se-Bukti<span class="ml-1.5 text-[10.5px] font-bold text-[#0d5da6] hover:underline whitespace-nowrap">${toggleLbl}</span></div>`
                  + (primaryIt.uraian ? `<div class="text-[10.5px] text-slate-500 truncate max-w-[260px] xl:max-w-[340px] mt-0.5" title="${esc(primaryIt.uraian)}">${esc(primaryIt.uraian)}</div>` : '');
            const subMetaHtml = [
                isEkskulGrp ? '<div class="text-[10px] font-bold text-indigo-700 mt-0.5"><i class="fa-solid fa-medal mr-1 text-[9px]"></i>Pembayaran Honorarium Pembina Ekstrakurikuler</div>' : '',
                isTamuGrp ? '<div class="text-[10px] font-bold text-slate-600 mt-0.5"><i class="fa-solid fa-user-tie mr-1 text-[9px] text-amber-700"></i>Konsumsi Tamu</div>' : '',
                (primaryIt.program || actInfo?.kegiatan) ? `<div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1"><i class="fa-regular fa-folder-open text-[9px]"></i><span class="truncate max-w-[240px] xl:max-w-[320px]">${esc(actInfo?.kegiatan || primaryIt.program)}</span></div>` : ''
            ].join('');
            const kodeCellHtml = primaryIt.rekening
                ? `<div class="font-mono text-[10.5px] text-slate-700 whitespace-nowrap">${esc(primaryIt.rekening)}</div>`
                  + (uniqueReks.length > 1
                      ? `<div class="text-[10px] text-slate-500 font-semibold">+${uniqueReks.length - 1} kode lainnya</div>`
                      : (actInfo?.rekeningNama ? `<div class="text-[10px] text-slate-400 truncate max-w-[116px]" title="${esc(actInfo.rekeningNama)}">${esc(actInfo.rekeningNama)}</div>` : ''))
                : '<span class="text-slate-300">-</span>';

            const grpCheckBtn = `<button type="button" onclick="event.stopPropagation(); toggleBnuCompletedStatus('${esc(grpMk)}', '${esc(grpBnu)}')" class="ml-1 inline-flex items-center align-middle cursor-pointer transition hover:scale-110" title="${grpDone ? 'Selesai dikerjakan / sudah dicetak (tersimpan permanen). Klik untuk batalkan tanda.' : 'Belum dicetak/selesai. Otomatis terceklis saat dicetak, atau klik untuk tandai selesai.'}"><i class="${grpDone ? 'fa-solid fa-circle-check text-emerald-600 text-[11px]' : 'fa-regular fa-circle text-slate-300 hover:text-emerald-500 text-[10px]'}"></i></button>`;

            htmlRows.push(`
            <tr data-bnu-row-key="${esc(grpKey)}" onclick="toggleBkuGroupExpand('${esc(gk)}')" class="${grpDone ? 'bg-emerald-50/55 hover:bg-emerald-50/85' : 'bg-slate-50/95 hover:bg-blue-50/60'} border-y border-slate-200/90 cursor-pointer transition select-none">
                <td class="py-2 px-1.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                    <span class="inline-flex items-center justify-center gap-1">
                        <i class="fa-solid ${isExpanded ? 'fa-chevron-down text-[#0d5da6]' : 'fa-chevron-right text-slate-400'} text-[10px] w-2.5"></i>
                        <span>${String(seqNo).padStart(2, '0')}</span>
                    </span>
                </td>
                <td class="py-2 px-2 whitespace-nowrap font-medium text-slate-700 text-[11px]">${esc(fmtTanggalDash(firstIt.tanggal))}</td>
                <td class="py-2 px-2.5">${uraianPrimaryHtml}${subMetaHtml}</td>
                <td class="py-2 px-1.5 text-center font-mono text-[11px] font-extrabold text-slate-900 whitespace-nowrap">${esc(grpBnu)}${grpCheckBtn}</td>
                <td class="py-2 px-2">${kodeCellHtml}</td>
                <td class="py-2 px-1.5 text-center">${buildSpecificCategoryControlHtml(groupItems, true, grpBnu, grpMk, isMixedKuotaGroup)}</td>
                <td class="py-2 px-1.5 text-right font-bold whitespace-nowrap text-[11px] ${groupDebit > 0 ? 'text-emerald-600' : 'text-slate-300'}">${groupDebit > 0 ? fmtRp(groupDebit, false) : '-'}</td>
                <td class="py-2 px-1.5 text-right font-bold whitespace-nowrap text-[11px] ${groupTotal > 0 ? 'text-rose-600' : 'text-slate-300'}">${groupTotal > 0 ? fmtRp(groupTotal, false) : '-'}</td>
                <td class="py-2 px-2 text-right font-extrabold text-slate-900 whitespace-nowrap text-[11px]">${fmtRp(lastIt.saldo, false)}</td>
                <td class="py-2 px-2 text-center whitespace-nowrap sticky right-0 z-10 ${grpDone ? 'bg-emerald-50/80' : 'bg-slate-50'} border-l border-slate-200/80 shadow-[-4px_0_8px_-6px_rgba(15,23,42,0.12)]">
                    <button type="button" onclick="event.stopPropagation(); openSpjFromReferensiBku('${esc(grpMk)}', '${esc(grpBnu)}', '${esc(primaryKat)}')" class="px-2 py-1 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs transition" title="Buka langsung ${esc(grpBnu)} pada modul SPJ terkait">
                        <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i><span>Buka SPJ</span>
                    </button>
                </td>
            </tr>`);
            if (isExpanded) {
                groupItems.forEach((child, cIdx) => {
                    htmlRows.push(buildSingleRowHtml(child, `↳ ${cIdx + 1}`, true, isMixedKuotaGroup));
                });
            }
        });
        nonBelanjaRows.forEach(r => {
            seqNo++; htmlRows.push(buildSingleRowHtml(r, String(seqNo).padStart(2, '0'), false));
        });
    } else {
        list.forEach(r => {
            seqNo++; htmlRows.push(buildSingleRowHtml(r, String(seqNo).padStart(2, '0'), false));
        }); }
    window._lastReferensiBkuQueue = refBnuQueue;
    tbody.innerHTML = htmlRows.join(''); if (tfoot) {
        const lastRowSaldo = list.length > 0 ? (Number(list[list.length - 1].saldo) || 0) : 0; if (bkuActiveLedgerTab === 'pajak') {
            const selisihPajak = totalDebit - totalKredit; tfoot.innerHTML = `
                <tr class="bg-slate-100 text-slate-900">
                    <td colspan="6" class="py-2 px-2.5 text-right uppercase text-[11px] font-extrabold">Total Mutasi Pajak &amp; Bank (${list.length} Baris - ${esc(formatMonthKeyLabel(curMonth))})</td>
                    <td class="py-2 px-1.5 text-right text-emerald-700 font-extrabold whitespace-nowrap text-[11px]">${fmtRp(totalDebit, false)}</td>
                    <td class="py-2 px-1.5 text-right text-rose-700 font-extrabold whitespace-nowrap text-[11px]">${fmtRp(totalKredit, false)}</td>
                    <td class="py-2 px-2 text-right font-extrabold whitespace-nowrap text-[11px] ${selisihPajak === 0 ? 'text-emerald-800' : 'text-amber-800'}">${selisihPajak === 0 ? 'LUNAS (Rp 0)' : fmtRp(selisihPajak)}</td>
                    <td class="sticky right-0 z-10 bg-slate-100 border-l border-slate-200/80"></td> </tr>`;
        } else {
            const pureBelanjaTotal = list.filter(r => r.rowType === 'belanja').reduce((s, r) => s + (Number(r.pengeluaran) || 0), 0);
            tfoot.innerHTML = `
                <tr class="bg-emerald-50 text-slate-900">
                    <td colspan="6" class="py-2 px-2.5 text-right uppercase text-[11px] font-extrabold">Total (${list.length} Baris • Belanja Murni: ${fmtRp(pureBelanjaTotal)} • ${esc(formatMonthKeyLabel(curMonth))})</td>
                    <td class="py-2 px-1.5 text-right text-emerald-700 font-extrabold whitespace-nowrap text-[11px]">${fmtRp(totalDebit, false)}</td>
                    <td class="py-2 px-1.5 text-right text-rose-700 font-extrabold whitespace-nowrap text-[11px]">${fmtRp(totalKredit, false)}</td>
                    <td class="py-2 px-2 text-right text-[#0b4fd4] font-extrabold whitespace-nowrap text-[11px]">${fmtRp(lastRowSaldo, false)}</td>
                    <td class="sticky right-0 z-10 bg-emerald-50 border-l border-emerald-200/80"></td> </tr>`; } } }
