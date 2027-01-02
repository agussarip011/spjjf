// ==================== DUAL-UPLOAD GUARD (BKU VS RKAS), SMART NON-DESTRUCTIVE MERGE & AUTO-VOLUME RKAS ====================

let selectedRkasMainFile = null;

// -------------------- 1. DETEKTOR SIDIK JARI DOKUMEN (ANTI-TUBRUKAN BKU VS RKAS) --------------------

function detectArkasDocumentKindFromMatrix(aoa) {
    if (!Array.isArray(aoa) || aoa.length === 0) return 'unknown';
    let hasBkuTitle = false;
    let hasBkuCols = false;
    let hasRkasTitle = false;
    let hasRkasCols = false;
    let dateRows = 0;
    let bnuRows = 0;
    let rekWithoutDateOrBnuRows = 0;

    const scanLimit = Math.min(aoa.length, 120);
    for (let i = 0; i < scanLimit; i++) {
        const row = aoa[i];
        if (!Array.isArray(row)) continue;
        const cells = row.map(c => String(c ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!cells.length) continue;
        const line = cells.join(' ');
        const low = line.toLowerCase();

        if (/buku\s+kas\s+umum|\bbku\b.*bulan/i.test(line)) hasBkuTitle = true;
        if ((low.includes('no. bukti') || low.includes('no bukti') || low.includes('nomor bukti')) &&
            (low.includes('pengeluaran') || low.includes('penerimaan') || low.includes('saldo'))) {
            hasBkuCols = true;
        }
        if (/kertas\s+kerja|rencana\s+kegiatan\s+dan\s+anggaran|rincian\s+anggaran|\brkas\b/i.test(line)) {
            hasRkasTitle = true;
        }
        if ((low.includes('belanja operasi') && low.includes('belanja modal')) ||
            (low.includes('harga satuan') && low.includes('volume')) ||
            (low.includes('januari') && low.includes('februari') && low.includes('maret') && low.includes('desember'))) {
            hasRkasCols = true;
        }

        const rowHasDate = cells.some(c => typeof isPureDateStr === 'function' ? isPureDateStr(c) : /^\d{1,2}[-\/]\d{1,2}[-\/]\d{4}$/.test(c));
        const rowHasBnu = cells.some(c => /^(BNU|BPU|BBU|KKP|STS)[-\s]?\d+[A-Z0-9]*$/i.test(c));
        const rowHasRek = cells.some(c => /^5\.[12]\.\d{2}\.\d{2}\.\d{2}(\.\d{2,4})?$/.test(c.replace(/\s+/g, '')));

        if (rowHasDate) dateRows++;
        if (rowHasBnu) bnuRows++;
        if (rowHasRek && !rowHasDate && !rowHasBnu) rekWithoutDateOrBnuRows++;
    }

    if ((hasBkuTitle || hasBkuCols || bnuRows >= 1) && !hasRkasCols) return 'bku';
    if ((hasRkasTitle || hasRkasCols || rekWithoutDateOrBnuRows >= 3) && dateRows === 0 && bnuRows === 0) return 'rkas';
    if (dateRows >= 2 && bnuRows >= 1) return 'bku';
    if (dateRows >= 2 && !hasRkasTitle && !hasRkasCols) return 'bku';
    return 'unknown';
}

async function detectArkasDocumentKindFromPdf(arrayBuffer) {
    if (typeof pdfjsLib === 'undefined') return 'unknown';
    try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
            pdfjsLib.GlobalWorkerOptions.workerSrc = window.__OFFLINE_VENDOR_READY
                ? 'vendor/pdf.worker.min.js'
                : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer.slice(0) }).promise;
        const maxPages = Math.min(pdf.numPages, 2);
        let combined = '';
        for (let p = 1; p <= maxPages; p++) {
            const page = await pdf.getPage(p);
            const tc = await page.getTextContent();
            combined += ' ' + tc.items.map(it => it.str || '').join(' ');
        }
        const norm = combined.replace(/\s+/g, ' ');
        const hasBkuTitle = /BUKU\s+KAS\s+UMUM|\bB\s+U\s+K\s+U\s+K\s+A\s+S\b/i.test(norm);
        const hasBnuTokens = /\b(BNU|BPU|BBU)\s?\d{1,4}\b/i.test(norm);
        const hasDateAnchors = (norm.match(/\b\d{2}-\d{2}-20\d{2}\b/g) || []).length >= 2;
        const hasBkuCols = /Penerimaan/i.test(norm) && /Pengeluaran/i.test(norm) && /Saldo/i.test(norm);

        const hasRkasTitle = /Kertas\s+Kerja|RENCANA\s+KEGIATAN\s+DAN\s+ANGGARAN\s+SEKOLAH|RINCIAN\s+KERTAS\s+KERJA/i.test(norm);
        const hasOpModCols = /Belanja\s+Operasi/i.test(norm) && /Belanja\s+Modal/i.test(norm);
        const hasVolHargaCols = /Harga\s+Satuan/i.test(norm) && /Volume/i.test(norm);

        if ((hasBkuTitle || hasBnuTokens || (hasDateAnchors && hasBkuCols)) && !hasOpModCols) return 'bku';
        if ((hasRkasTitle || hasOpModCols || hasVolHargaCols) && !hasBnuTokens && !hasBkuTitle) return 'rkas';
        return 'unknown';
    } catch (e) {
        return 'unknown';
    }
}

// -------------------- 2. ROUTER UNGGAH PINTAR (KOTAK A: BKU & KOTAK B: RKAS PERTAHUN) --------------------

function setSelectedRkasMainFile(file) {
    if (!file) return;
    selectedRkasMainFile = file;
    const lbl = document.getElementById('lbl-file-rkas-main');
    if (!lbl) return;
    lbl.textContent = `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`;
    lbl.className = 'mt-3 px-3 py-1 rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-900';
}

function handleRkasMainFileSelect(inputEl) {
    const file = inputEl?.files?.[0];
    if (file) setSelectedRkasMainFile(file);
}

function setupRkasMainDropzone() {
    const dz = document.getElementById('rkas-main-dropzone');
    if (!dz || dz.dataset.bound === '1') return;
    dz.dataset.bound = '1';
    ['dragenter', 'dragover'].forEach(evName => {
        dz.addEventListener(evName, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach(evName => {
        dz.addEventListener(evName, (e) => { e.preventDefault(); e.stopPropagation(); dz.classList.remove('dragover'); });
    });
    dz.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (!file) return;
        if (!/\.(pdf|xlsx|xls|csv)$/i.test(file.name)) {
            toast('Format file RKAS harus .pdf, .xlsx, .xls, atau .csv.', 'error');
            return;
        }
        setSelectedRkasMainFile(file);
        toast(`File RKAS "${file.name}" siap diproses. Klik "Proses File RKAS Pertahun".`, 'info');
    });
}

function renderDualUploadStatusPills() {
    const bkuPill = document.getElementById('bku-active-file-pill');
    if (bkuPill && typeof appState === 'object' && appState) {
        const drafts = Array.isArray(appState.drafts) ? appState.drafts : [];
        const months = typeof getAvailableMonths === 'function' ? getAvailableMonths() : [];
        const totBelanja = drafts.reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
        if (drafts.length > 0) {
            bkuPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold';
            bkuPill.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-600"></i><span>${months.length} Bulan &bull; ${drafts.length} Belanja (${fmtRp(totBelanja)})</span>`;
        } else {
            bkuPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold';
            bkuPill.innerHTML = '<i class="fa-regular fa-clock"></i><span>Belum ada BKU diunggah</span>';
        }
    }

    const rkasPill = document.getElementById('rkas-active-file-pill');
    if (rkasPill && typeof ensureRkasRincianState === 'function') {
        const rr = ensureRkasRincianState();
        const itemCount = Array.isArray(rr.items) ? rr.items.length : 0;
        const kegCount = Array.isArray(rr.kegiatan) ? rr.kegiatan.length : 0;
        const pagu = Number(rr.pagu) || 0;
        if (itemCount > 0 || pagu > 0) {
            rkasPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 text-[11px] font-bold';
            rkasPill.innerHTML = `<i class="fa-solid fa-shield-check text-indigo-600"></i><span>TA ${esc(rr.tahun || '2026')} &bull; ${kegCount} Keg / ${itemCount} Rincian (${fmtRp(pagu)})</span>`;
        } else {
            rkasPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-semibold';
            rkasPill.innerHTML = '<i class="fa-regular fa-clock"></i><span>Belum ada Kertas Kerja RKAS</span>';
        }
    }
}

async function _executeRkasImportFromBuffer(buf, fileName, ext, autoRedirected = false) {
    if (typeof createAutoDiskSnapshot === 'function') {
        await createAutoDiskSnapshot(`Sebelum Impor RKAS (${fileName})`).catch(() => {});
    }
    let res = null;
    if (ext === 'pdf') {
        res = await extractRkasRincianFromPdf(buf.slice(0));
    } else {
        if (typeof XLSX === 'undefined') throw new Error('Library SheetJS (XLSX) belum termuat.');
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        let bestAoa = null;
        for (const sName of wb.SheetNames) {
            const candidate = XLSX.utils.sheet_to_json(wb.Sheets[sName], { header: 1, defval: '' });
            if (candidate.some(r => Array.isArray(r) && r.some(c => /^5\.\d+\.\d{2}\./.test(String(c || '').trim())))) {
                bestAoa = candidate;
                break;
            }
        }
        const aoa = bestAoa || XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
        res = extractRkasRincianFromMatrix(aoa);
    }
    applyParsedRkasRincianToState(res, fileName);
    const enrichedCount = enrichAllSpjItemsFromRkas(true);
    const enrichedKonsCount = typeof enrichAllKonsumsiHargaFromRkas === 'function' ? enrichAllKonsumsiHargaFromRkas(true) : 0;
    renderDualUploadStatusPills();
    const rec = typeof computeRkasVsBkuReconciliation === 'function' ? computeRkasVsBkuReconciliation() : null;
    const prefix = autoRedirected
        ? 'Anti-Tubrukan Aktif: File terdeteksi sebagai Kertas Kerja RKAS (bukan BKU), otomatis disimpan ke Pagu RKAS tanpa mengubah BKU! '
        : '';
    const enrichParts = [];
    if (enrichedCount > 0) enrichParts.push(`${enrichedCount} rincian nota SPJ diperkaya Volume & Harga Satuan`);
    if (enrichedKonsCount > 0) enrichParts.push(`${enrichedKonsCount} konsumsi disesuaikan ke Harga Satuan RKAS`);
    const enrichInfo = enrichParts.length > 0 ? ` • ${enrichParts.join(' & ')}` : '';
    const sisaInfo = rec ? ` (${rec.counts.unspentTotal} kegiatan belum lunas: ${fmtRp(rec.totalSisaPositif)})` : '';
    toast(`${prefix}RKAS "${fileName}" tersimpan (${res.items.length} rincian • ${fmtRp(rec ? rec.totalRkas : res.detectedPagu)})${sisaInfo}${enrichInfo}.`, 'success');
    const rkasNpsn = String(res?.detectedNpsn || '').replace(/\D+/g, '').trim();
    const bkuNpsn = String(appState?.bkuSchoolMeta?.npsn || appState?.school?.npsn || '').replace(/\D+/g, '').trim();
    if (rkasNpsn && bkuNpsn && rkasNpsn !== bkuNpsn && (appState?.drafts || []).length > 0) {
        toast(`Info Multi-Sekolah: RKAS ini milik ${res.detectedSchoolName || ('NPSN ' + rkasNpsn)}, sedangkan BKU aktif masih milik ${appState?.bkuSchoolMeta?.sekolah || ('NPSN ' + bkuNpsn)}. Silakan unggah juga BKU ${res.detectedSchoolName || 'sekolah ini'} di Kotak A.`, 'info');
    }
}

async function _executeBkuImportFromBuffer(buf, fileName, ext, autoRedirected = false) {
    let aoa = [];
    if (ext === 'pdf') {
        aoa = await extractRowsFromArkasPdf(buf.slice(0));
    } else {
        if (typeof XLSX === 'undefined') throw new Error('Library SheetJS (XLSX) belum termuat.');
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        wb.SheetNames.forEach(sn => {
            aoa = aoa.concat(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' }));
        });
        if (typeof extractSchoolMetaFromBkuMatrix === 'function') {
            const m = extractSchoolMetaFromBkuMatrix(aoa);
            if (m && (m.npsn || m.sekolah)) aoa._bkuSchoolMeta = m;
        }
    }
    const { drafts, ledgerRows } = parseMatrixToBkuData(aoa);
    if (drafts.length === 0 && ledgerRows.length === 0) {
        throw new Error('Tidak ditemukan baris transaksi BKU (Tanggal & No. Bukti BNU). Pastikan file adalah BKU ARKAS.');
    }
    if (autoRedirected) {
        toast('Anti-Tubrukan Aktif: File terdeteksi sebagai Realisasi BKU (memuat Tanggal & BNU), otomatis dialihkan ke Buku Kas Umum tanpa menimpa Pagu RKAS!', 'info');
    }
    // Pra-sinkronisasi Kaldik & Libur Nasional bila file BKU berasal dari tahun baru (mis. 2028/2029) sebelum distribusi tanggal otomatis
    if (typeof ensureCalendarYearsSynced === 'function') {
        const bkuYears = Array.from(new Set([
            ...drafts.map(d => String(d?.bulanKey || d?.tanggal || '').slice(0, 4)),
            ...ledgerRows.map(r => String(r?.bulanKey || r?.tanggal || '').slice(0, 4))
        ].map(y => parseInt(y, 10)).filter(y => Number.isFinite(y) && y >= 2024 && y <= 2099)));
        const needPreSync = bkuYears.some(y => typeof getCalendarYearCoverage === 'function' ? !getCalendarYearCoverage(y).isFullyCovered : true);
        if (needPreSync && bkuYears.length > 0) {
            await ensureCalendarYearsSynced(bkuYears, { timeoutMs: 3500 }).catch(() => {});
        }
    }
    await mergeImportedDraftsByMonth(drafts, ledgerRows, aoa._bkuSchoolMeta || null);
    renderDualUploadStatusPills();
    if (typeof computeRkasVsBkuReconciliation === 'function') {
        const recCheck = computeRkasVsBkuReconciliation();
        const npsnDiff = Boolean(recCheck.rkasSchoolNpsn && recCheck.bkuSchoolNpsn && recCheck.rkasSchoolNpsn !== recCheck.bkuSchoolNpsn);
        if (npsnDiff) {
            toast(`Info Multi-Sekolah: BKU aktif kini milik ${recCheck.bkuSchoolName || ('NPSN ' + recCheck.bkuSchoolNpsn)}, sedangkan Kertas Kerja RKAS masih milik ${recCheck.rkasSchoolName || ('NPSN ' + recCheck.rkasSchoolNpsn)}. Silakan unggah Kertas Kerja RKAS sekolah ini di Kotak B agar 100% klop.`, 'info');
        } else if (recCheck.hasRkasItems && recCheck.totalRkas > 0 && recCheck.totalRealisasi > recCheck.totalRkas + 1000) {
            toast(`Perhatian: Realisasi BKU (${fmtRp(recCheck.totalRealisasi)}) melebihi Pagu RKAS tersimpan (${fmtRp(recCheck.totalRkas)}). Jika Anda berganti sekolah atau revisi anggaran, unggah juga Kertas Kerja RKAS yang sesuai di Kotak B.`, 'info');
        }
    }
}

async function routeSmartArkasUpload(file, intendedTarget = 'bku') {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['pdf', 'xlsx', 'xls', 'csv'].includes(ext)) {
        throw new Error('Format file harus .pdf, .xlsx, .xls, atau .csv.');
    }
    const buf = await file.arrayBuffer();
    let detected = 'unknown';

    if (ext === 'pdf') {
        detected = await detectArkasDocumentKindFromPdf(buf);
    } else {
        if (typeof XLSX === 'undefined') throw new Error('Library SheetJS (XLSX) belum termuat.');
        const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
        let sampleAoa = [];
        wb.SheetNames.forEach(sn => {
            if (sampleAoa.length < 120) {
                sampleAoa = sampleAoa.concat(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' }));
            }
        });
        detected = detectArkasDocumentKindFromMatrix(sampleAoa);
    }

    if (intendedTarget === 'bku') {
        if (detected === 'rkas') {
            await _executeRkasImportFromBuffer(buf, file.name, ext, true);
            return 'redirected_to_rkas';
        }
        await _executeBkuImportFromBuffer(buf, file.name, ext, false);
        return 'bku';
    } else {
        if (detected === 'bku') {
            await _executeBkuImportFromBuffer(buf, file.name, ext, true);
            return 'redirected_to_bku';
        }
        await _executeRkasImportFromBuffer(buf, file.name, ext, false);
        return 'rkas';
    }
}

async function processUploadedRkasMainFile() {
    if (!selectedRkasMainFile) {
        toast('Pilih atau seret file PDF/Excel Kertas Kerja RKAS Pertahun terlebih dahulu pada Kotak B.', 'error');
        return;
    }
    const btn = document.getElementById('btn-process-rkas-main');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memindai Kertas Kerja RKAS...';
    }
    try {
        await routeSmartArkasUpload(selectedRkasMainFile, 'rkas');
        selectedRkasMainFile = null;
        const lbl = document.getElementById('lbl-file-rkas-main');
        if (lbl) {
            lbl.textContent = 'Belum ada file RKAS dipilih';
            lbl.className = 'mt-3 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600';
        }
    } catch (err) {
        toast('Gagal memproses file RKAS: ' + (err?.message || err), 'error');
    } finally {
        const inp = document.getElementById('inp-file-rkas-main');
        if (inp) inp.value = '';
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-file-shield"></i> Proses File RKAS Pertahun';
        }
    }
}

// -------------------- 3. SMART NON-DESTRUCTIVE BKU RE-IMPORT (ANTI HILANG FOTO & EDITAN MANUAL) --------------------

function _deepClonePlain(val) {
    if (val === undefined || val === null) return val;
    try { return JSON.parse(JSON.stringify(val)); } catch (e) { return val; }
}

function captureManualEditsSnapshotByBnu(importedMonths) {
    const impSet = new Set(Array.isArray(importedMonths) ? importedMonths : []);
    const snap = {
        txByKey: {},
        konsumsiPbjTxs: [],
        kuotaPbjTxs: [],
        draftJalurByKey: {},
        mtgByExactKey: {},
        mtgByTypeQueue: {},
        trByKey: {},
        periodsByKey: {},
        pajakByKey: {},
        pajakManualItems: []
    };
    if (!impSet.size || typeof appState !== 'object' || !appState) return snap;

    // 0. Pilihan manual jalur SIPLah / Non-SIPLah per BNU (termasuk Konsumsi)
    (appState.drafts || []).forEach(d => {
        const mk = typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : (d.bulanKey || '');
        if (!impSet.has(mk) || !d.jalurManualOverride) return;
        const bnu = String(d.noBukti || '').trim().toUpperCase();
        if (!bnu) return;
        snap.draftJalurByKey[`${mk}||${bnu}`] = {
            jalurPengadaan: d.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'siplah',
            jalurManualOverride: true,
            kategori: d.kategori
        };
    });

    const defaultVendorId = appState.vendors?.[0]?.id || '';

    // 1. Transaksi SPJ Barang/Jasa/Modal (termasuk PBJ Konsumsi)
    (appState.transactions || []).forEach(tx => {
        const mk = typeof getTxMonthKey === 'function' ? getTxMonthKey(tx) : (tx.bulanKey || '');
        if (!impSet.has(mk)) return;
        const bnu = String(tx.noBukti || '').trim().toUpperCase();
        if (!bnu) return;
        if (tx.isKonsumsiPbj) {
            snap.konsumsiPbjTxs.push(_deepClonePlain(tx));
        }
        if (tx.isKuotaPbj) {
            snap.kuotaPbjTxs.push(_deepClonePlain(tx));
        }
        const key = `${mk}||${bnu}`;
        const itemsTotal = (tx.items || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
        const hasCustomItems = Array.isArray(tx.items) && tx.items.some(it =>
            (Number(it.vol) || 1) !== 1 ||
            (it.satuan && String(it.satuan).toLowerCase() !== 'paket')
        );
        snap.txByKey[key] = {
            id: tx.id,
            prevTanggal: tx.tanggal,
            vendorId: tx.vendorId || '',
            hasCustomVendor: Boolean(tx.vendorId && tx.vendorId !== defaultVendorId),
            uraianKwitansi: tx.uraianKwitansi || '',
            noUrut: tx.noUrut || '',
            kodeKategori: tx.kodeKategori || '',
            kodeTahap: tx.kodeTahap || '',
            lamaPengerjaan: tx.lamaPengerjaan || '',
            tglPesanan: tx.tglPesanan || '',
            noPesanan: tx.noPesanan || '',
            tglBast: tx.tglBast || '',
            noBast: tx.noBast || '',
            noShp: tx.noShp || '',
            tglKwitansi: tx.tglKwitansi || '',
            noKwitansi: tx.noKwitansi || '',
            biayaKirim: Number(tx.biayaKirim) || 0,
            cetakLampiranGambar: tx.cetakLampiranGambar !== false,
            photoLayout: tx.photoLayout || '2',
            photos: Array.isArray(tx.photos) && tx.photos.length > 0 ? _deepClonePlain(tx.photos) : [],
            items: _deepClonePlain(tx.items || []),
            itemsTotal,
            hasCustomItems,
            manualTaxes: _deepClonePlain((tx.taxes || []).filter(t => t && !t.syncedFromPajak))
        };
    });

    // 2. Konsumsi & Rapat (Undangan, Daftar Hadir, Smart Resume AI, Foto 4 Grid)
    (appState.meetings || []).forEach(m => {
        const mk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(m) : (m.bulanKey || '');
        if (!impSet.has(mk)) return;
        const bnu = String(m.nomorBnu || '').trim().toUpperCase();
        if (!bnu) return;
        const isSnack = /\b(snack|kudapan|kue|ringan)\b/i.test(m.agenda || '');
        const normAg = String(m.agenda || '').trim().toLowerCase();
        const exactKey = `${mk}||${bnu}||${normAg}`;
        const typeKey = `${mk}||${bnu}||${isSnack ? 'S' : 'M'}`;

        const hasPhotos = Array.isArray(m.photoGrid) && m.photoGrid.some(sl => sl && sl.dataUrl);
        const entry = {
            id: m.id,
            pairGroupId: m.pairGroupId || '',
            tanggal: m.tanggal || '',
            tanggalManual: Boolean(m.tanggalManual),
            tanggalLunas: m.tanggalLunas || '',
            waktu: m.waktu || '',
            tempat: m.tempat || '',
            jumlahPeserta: m.jumlahPeserta,
            volumePerOrang: m.volumePerOrang,
            hargaSatuan: m.hargaSatuan,
            hargaManual: Boolean(m.hargaManual),
            hargaSource: m.hargaSource || '',
            totalPorsi: m.totalPorsi,
            ketTamu: m.ketTamu || '',
            namaTamu: m.namaTamu || '',
            nominal: Number(m.nominal) || 0,
            notulisId: m.notulisId || '',
            cetakDaftarHadir: m.cetakDaftarHadir,
            cetakResume: m.cetakResume,
            resume: m.resume || '',
            _aiResumeHistory: _deepClonePlain(m._aiResumeHistory || []),
            _aiLastAngleIdx: m._aiLastAngleIdx,
            photoGrid: hasPhotos ? _deepClonePlain(m.photoGrid) : null,
            photoCaptionsOnly: !hasPhotos && Array.isArray(m.photoGrid) ? _deepClonePlain(m.photoGrid) : null,
            photoCount: [1, 2, 3, 4].includes(Number(m.photoCount)) ? Number(m.photoCount) : 4,
            photoFit: m.photoFit || 'contain',
            photoBoxH: m.photoBoxH || 150
        };
        if (!snap.mtgByExactKey[exactKey]) snap.mtgByExactKey[exactKey] = [];
        snap.mtgByExactKey[exactKey].push(entry);
        if (!snap.mtgByTypeQueue[typeKey]) snap.mtgByTypeQueue[typeKey] = [];
        snap.mtgByTypeQueue[typeKey].push(entry);
    });

    // 3. Transpor & SPPD (Nomor Surat, Tujuan, Peserta, Stempel Visum)
    (appState.transporItems || []).forEach(tr => {
        const mk = typeof getTransporMonthKey === 'function' ? getTransporMonthKey(tr) : (tr.bulanKey || '');
        if (!impSet.has(mk)) return;
        const bnu = String(tr.nomorBnu || '').trim().toUpperCase();
        if (!bnu) return;
        const key = `${mk}||${bnu}`;
        const tot = typeof calcTransporTotals === 'function' ? calcTransporTotals(tr).total : 0;
        snap.trByKey[key] = {
            id: tr.id,
            prevTanggal: tr.tanggal,
            judulDaftar: tr.judulDaftar,
            tanggalSurat: tr.tanggalSurat,
            tanggalKembali: tr.tanggalKembali,
            kodePenggunaan: tr.kodePenggunaan,
            noUrut: tr.noUrut,
            nomorSpt: tr.nomorSpt,
            nomorSppd: tr.nomorSppd,
            maksud: tr.maksud,
            alatAngkut: tr.alatAngkut,
            tempatBerangkat: tr.tempatBerangkat,
            tempatTujuan: tr.tempatTujuan,
            lamaPerjalanan: tr.lamaPerjalanan,
            instansiAnggaran: tr.instansiAnggaran,
            mataAnggaran: tr.mataAnggaran,
            participants: _deepClonePlain(tr.participants || []),
            participantsTotal: tot,
            sppdMode: tr.sppdMode || 'single',
            sppdTrips: Array.isArray(tr.sppdTrips) ? _deepClonePlain(tr.sppdTrips) : [],
            visumStamp: tr.visumStamp || '',
            visumStampSize: tr.visumStampSize,
            visumStampThickness: tr.visumStampThickness,
            visumStampOffsetX: tr.visumStampOffsetX,
            visumStampOffsetY: tr.visumStampOffsetY,
            visumStampLeft: tr.visumStampLeft,
            visumStampRight: tr.visumStampRight,
            visumStampBlend: tr.visumStampBlend
        };
    });

    // 4. Periode Honor Guru/Tendik, Upah Tukang, Pembina Ekskul (Jadwal & Foto), Pulsa/Kuota & Pembayaran Listrik (Struk PLN)
    ['honorPeriods', 'tukangPeriods', 'ekskulPeriods', 'kuotaPeriods', 'listrikPeriods'].forEach(pk => {
        (appState[pk] || []).forEach(per => {
            const mk = typeof getHonorPeriodMonthKey === 'function' ? getHonorPeriodMonthKey(per) : (per.bulanKey || '');
            if (!impSet.has(mk)) return;
            const bnuPart = pk === 'listrikPeriods' ? `::${String(per.nomorBnu || '').trim().toUpperCase()}` : '';
            snap.periodsByKey[`${pk}::${mk}${bnuPart}`] = {
                id: per.id,
                uraian: per.uraian,
                recipients: _deepClonePlain(per.recipients || []),
                schedules: Array.isArray(per.schedules) ? _deepClonePlain(per.schedules) : null,
                photoLayout: per.photoLayout || '2',
                photos: Array.isArray(per.photos) && per.photos.length > 0 ? _deepClonePlain(per.photos) : [],
                strukLayout: per.strukLayout || '2',
                strukPhotos: Array.isArray(per.strukPhotos) && per.strukPhotos.length > 0 ? _deepClonePlain(per.strukPhotos) : []
            };
        });
    });

    // 5. Data Pajak (NTPN, Kode Billing, Tanggal Bayar, Keterangan BOS & Baris Manual BOS Kinerja)
    (appState.pajakItems || []).forEach(pj => {
        if (!pj) return;
        if (pj.isManual) {
            snap.pajakManualItems.push(_deepClonePlain(pj));
            return;
        }
        const mk = String(pj.bulanKey || '').trim();
        const bnu = String(pj.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
        const jp = String(pj.jenisPajak || 'pph23').trim().toLowerCase();
        if (!mk || !bnu || bnu === '-') return;
        const meta = {
            tanggalBayar: pj.tanggalBayar || '',
            tanggalNtpn: pj.tanggalNtpn || '',
            ntpn: pj.ntpn || '',
            kodeBilling: pj.kodeBilling || '',
            keterangan: pj.keterangan || ''
        };
        if (!meta.ntpn && !meta.kodeBilling && !meta.tanggalBayar && !meta.tanggalNtpn && !meta.keterangan) return;
        const mergeInto = (k) => {
            const cur = snap.pajakByKey[k] || {};
            snap.pajakByKey[k] = {
                tanggalBayar: cur.tanggalBayar || meta.tanggalBayar,
                tanggalNtpn: cur.tanggalNtpn || meta.tanggalNtpn,
                ntpn: cur.ntpn || meta.ntpn,
                kodeBilling: cur.kodeBilling || meta.kodeBilling,
                keterangan: cur.keterangan || meta.keterangan
            };
        };
        mergeInto(`${mk}::${bnu}::${jp}`);
        mergeInto(`${mk}::${bnu}`);
    });

    return snap;
}

function restoreManualEditsSnapshotByBnu(snap, importedMonths) {
    const stats = { txRestored: 0, photosRestored: 0, mtgRestored: 0, trRestored: 0, honorRestored: 0, pajakRestored: 0 };
    if (!snap || typeof appState !== 'object' || !appState) return stats;
    const impSet = new Set(Array.isArray(importedMonths) ? importedMonths : []);

    // 0. Pulihkan pilihan manual jalur SIPLah / Non-SIPLah per BNU & transaksi PBJ Konsumsi
    if (snap.draftJalurByKey && Object.keys(snap.draftJalurByKey).length > 0) {
        (appState.drafts || []).forEach(d => {
            const mk = typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : (d.bulanKey || '');
            if (!impSet.has(mk) || d.kategori === 'kuota') return;
            const bnu = String(d.noBukti || '').trim().toUpperCase();
            const savedJ = snap.draftJalurByKey[`${mk}||${bnu}`];
            if (!savedJ) return;
            if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(d.rekening, d.kategori)) return;
            d.jalurPengadaan = savedJ.jalurPengadaan;
            d.jalurManualOverride = true;
            if (d.kategori === 'spj' || d.kategori === 'non_siplah') {
                d.kategori = savedJ.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'spj';
            }
        });
        (appState.bkuLedger || []).forEach(r => {
            if (r.rowType !== 'belanja' || r.kategori === 'kuota') return;
            const mk = r.bulanKey || (typeof getMonthKeyFromIso === 'function' ? getMonthKeyFromIso(r.tanggal) : '');
            if (!impSet.has(mk)) return;
            const bnu = String(r.noBukti || '').trim().toUpperCase();
            const savedJ = snap.draftJalurByKey[`${mk}||${bnu}`];
            if (!savedJ) return;
            if (typeof isLockedCategoryRekening === 'function' && isLockedCategoryRekening(r.rekening, r.kategori)) return;
            r.jalurPengadaan = savedJ.jalurPengadaan;
            r.jalurManualOverride = true;
            if (r.kategori === 'spj' || r.kategori === 'non_siplah') {
                r.kategori = savedJ.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'spj';
            }
        });
        (appState.meetings || []).forEach(m => {
            const mk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(m) : (m.bulanKey || '');
            if (!impSet.has(mk)) return;
            const bnu = String(m.nomorBnu || '').trim().toUpperCase();
            const savedJ = snap.draftJalurByKey[`${mk}||${bnu}`];
            if (savedJ) {
                m.jalurPengadaan = savedJ.jalurPengadaan;
                m.jalurManualOverride = true;
            }
        });
        (appState.transactions || []).forEach(t => {
            const mk = typeof getTxMonthKey === 'function' ? getTxMonthKey(t) : (t.bulanKey || '');
            if (!impSet.has(mk)) return;
            const bnu = String(t.noBukti || '').trim().toUpperCase();
            const savedJ = snap.draftJalurByKey[`${mk}||${bnu}`];
            if (savedJ) {
                t.jalurPengadaan = savedJ.jalurPengadaan;
                t.kategoriSiplah = savedJ.jalurPengadaan === 'non_siplah'
                    ? 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)'
                    : 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
            }
        });
    }
    if (Array.isArray(snap.konsumsiPbjTxs) && snap.konsumsiPbjTxs.length > 0) {
        snap.konsumsiPbjTxs.forEach(ktx => {
            const mk = typeof getTxMonthKey === 'function' ? getTxMonthKey(ktx) : (ktx.bulanKey || '');
            const bnu = String(ktx.noBukti || '').trim().toUpperCase();
            const hasKons = (appState.drafts || []).some(d => d.kategori === 'konsumsi' && (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : d.bulanKey) === mk && String(d.noBukti || '').trim().toUpperCase() === bnu);
            const already = (appState.transactions || []).some(t => (typeof getTxMonthKey === 'function' ? getTxMonthKey(t) : t.bulanKey) === mk && String(t.noBukti || '').trim().toUpperCase() === bnu);
            if (hasKons && !already) {
                const clone = _deepClonePlain(ktx);
                const kDraft = (appState.drafts || []).find(d => d.kategori === 'konsumsi' && (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : d.bulanKey) === mk && String(d.noBukti || '').trim().toUpperCase() === bnu);
                if (kDraft && kDraft.jalurPengadaan) {
                    clone.jalurPengadaan = kDraft.jalurPengadaan;
                }
                appState.transactions.push(clone);
                stats.txRestored++;
            }
        });
    }

    if (Array.isArray(snap.kuotaPbjTxs) && snap.kuotaPbjTxs.length > 0) {
        snap.kuotaPbjTxs.forEach(qtx => {
            const mk = typeof getTxMonthKey === 'function' ? getTxMonthKey(qtx) : (qtx.bulanKey || '');
            const bnu = String(qtx.noBukti || '').trim().toUpperCase();
            const hasKuota = (appState.drafts || []).some(d => d.kategori === 'kuota' && (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : d.bulanKey) === mk && String(d.noBukti || '').trim().toUpperCase() === bnu);
            const already = (appState.transactions || []).some(t => (typeof getTxMonthKey === 'function' ? getTxMonthKey(t) : t.bulanKey) === mk && String(t.noBukti || '').trim().toUpperCase() === bnu);
            if (hasKuota && !already) {
                appState.transactions.push(_deepClonePlain(qtx));
                stats.txRestored++;
            }
        });
    }

    // 1. Pulihkan editan manual & foto SPJ Barang/Jasa
    (appState.transactions || []).forEach(tx => {
        const mk = typeof getTxMonthKey === 'function' ? getTxMonthKey(tx) : (tx.bulanKey || '');
        if (!impSet.has(mk)) return;
        const bnu = String(tx.noBukti || '').trim().toUpperCase();
        const saved = snap.txByKey[`${mk}||${bnu}`];
        if (!saved) return;

        tx.id = saved.id || tx.id;
        if (saved.vendorId) tx.vendorId = saved.vendorId;
        if (saved.uraianKwitansi) tx.uraianKwitansi = saved.uraianKwitansi;
        if (saved.noUrut) tx.noUrut = saved.noUrut;
        if (saved.kodeKategori) tx.kodeKategori = saved.kodeKategori;
        if (saved.kodeTahap) tx.kodeTahap = saved.kodeTahap;
        if (saved.lamaPengerjaan) tx.lamaPengerjaan = saved.lamaPengerjaan;
        if (saved.noPesanan) tx.noPesanan = saved.noPesanan;
        if (saved.noBast) tx.noBast = saved.noBast;
        if (saved.noShp) tx.noShp = saved.noShp;
        if (saved.noKwitansi) tx.noKwitansi = saved.noKwitansi;
        if (saved.prevTanggal === tx.tanggal) {
            if (saved.tglPesanan) tx.tglPesanan = saved.tglPesanan;
            if (saved.tglBast) tx.tglBast = saved.tglBast;
            if (saved.tglKwitansi) tx.tglKwitansi = saved.tglKwitansi;
        }
        tx.biayaKirim = saved.biayaKirim;
        tx.cetakLampiranGambar = saved.cetakLampiranGambar;
        tx.photoLayout = saved.photoLayout || tx.photoLayout;
        if (saved.photos && saved.photos.length > 0) {
            tx.photos = _deepClonePlain(saved.photos);
            stats.photosRestored += saved.photos.length;
        }
        const newTotal = (tx.items || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
        if (saved.hasCustomItems && saved.itemsTotal === newTotal && saved.items.length > 0) {
            tx.items = _deepClonePlain(saved.items);
        }
        if (saved.manualTaxes && saved.manualTaxes.length > 0) {
            const synced = (tx.taxes || []).filter(t => t && t.syncedFromPajak);
            tx.taxes = synced.concat(_deepClonePlain(saved.manualTaxes));
        }
        stats.txRestored++;
    });

    // 2. Pulihkan Smart Resume AI, Notulis, Waktu/Tempat & Foto 4-Grid Konsumsi
    const usedMtgEntries = new Set();
    (appState.meetings || []).forEach(m => {
        const mk = typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(m) : (m.bulanKey || '');
        if (!impSet.has(mk)) return;
        const bnu = String(m.nomorBnu || '').trim().toUpperCase();
        const isSnack = /\b(snack|kudapan|kue|ringan)\b/i.test(m.agenda || '');
        const normAg = String(m.agenda || '').trim().toLowerCase();
        const exactList = snap.mtgByExactKey[`${mk}||${bnu}||${normAg}`] || [];
        const typeList = snap.mtgByTypeQueue[`${mk}||${bnu}||${isSnack ? 'S' : 'M'}`] || [];

        let saved = exactList.find(e => !usedMtgEntries.has(e));
        if (!saved) saved = typeList.find(e => !usedMtgEntries.has(e));
        if (!saved) return;
        usedMtgEntries.add(saved);

        m.id = saved.id || m.id;
        if (saved.pairGroupId) m.pairGroupId = saved.pairGroupId;
        if (saved.tanggalManual && saved.tanggal) {
            m.tanggal = saved.tanggal;
            m.tanggalManual = true;
        }
        if (saved.waktu) m.waktu = saved.waktu;
        if (saved.tempat) m.tempat = saved.tempat;
        if (saved.notulisId) m.notulisId = saved.notulisId;
        if (typeof saved.cetakDaftarHadir === 'boolean') m.cetakDaftarHadir = saved.cetakDaftarHadir;
        if (typeof saved.cetakResume === 'boolean') m.cetakResume = saved.cetakResume;
        if (saved.resume && saved.resume.trim()) m.resume = saved.resume;
        if (Array.isArray(saved._aiResumeHistory) && saved._aiResumeHistory.length > 0) {
            m._aiResumeHistory = _deepClonePlain(saved._aiResumeHistory);
        }
        if (saved._aiLastAngleIdx !== undefined) m._aiLastAngleIdx = saved._aiLastAngleIdx;
        if (saved.ketTamu) m.ketTamu = saved.ketTamu;
        if (saved.namaTamu) m.namaTamu = saved.namaTamu;
        if (saved.nominal === Number(m.nominal)) {
            if (saved.jumlahPeserta) m.jumlahPeserta = saved.jumlahPeserta;
            if (saved.volumePerOrang) m.volumePerOrang = saved.volumePerOrang;
            if (saved.hargaSatuan) m.hargaSatuan = saved.hargaSatuan;
            if (saved.hargaManual) m.hargaManual = true;
            if (saved.hargaSource) m.hargaSource = saved.hargaSource;
            if (saved.totalPorsi) m.totalPorsi = saved.totalPorsi;
        } else if (saved.hargaManual && Number(saved.hargaSatuan) > 0) {
            m.hargaSatuan = Number(saved.hargaSatuan);
            m.hargaManual = true;
            m.hargaSource = 'manual';
            if (Number(m.nominal) > 0) {
                m.totalPorsi = Math.max(1, Math.round(Number(m.nominal) / m.hargaSatuan));
                m.jumlahPeserta = m.totalPorsi;
                m.volumePerOrang = 1;
            }
        }
        if (saved.photoGrid) {
            m.photoGrid = _deepClonePlain(saved.photoGrid);
            stats.photosRestored += saved.photoGrid.filter(sl => sl && sl.dataUrl).length;
        } else if (saved.photoCaptionsOnly) {
            m.photoGrid = _deepClonePlain(saved.photoCaptionsOnly);
        }
        m.photoCount = [1, 2, 3, 4].includes(Number(saved.photoCount)) ? Number(saved.photoCount) : (m.photoCount || 4);
        m.photoFit = saved.photoFit || 'contain';
        m.photoBoxH = saved.photoBoxH || 150;
        stats.mtgRestored++;
    });

    // 3. Pulihkan Nomor SPT/SPPD, Tujuan & Cap Visum Transpor
    (appState.transporItems || []).forEach(tr => {
        const mk = typeof getTransporMonthKey === 'function' ? getTransporMonthKey(tr) : (tr.bulanKey || '');
        if (!impSet.has(mk)) return;
        const bnu = String(tr.nomorBnu || '').trim().toUpperCase();
        const saved = snap.trByKey[`${mk}||${bnu}`];
        if (!saved) return;

        tr.id = saved.id || tr.id;
        if (saved.judulDaftar) tr.judulDaftar = saved.judulDaftar;
        if (saved.prevTanggal === tr.tanggal) {
            if (saved.tanggalSurat) tr.tanggalSurat = saved.tanggalSurat;
            if (saved.tanggalKembali) tr.tanggalKembali = saved.tanggalKembali;
        }
        if (saved.kodePenggunaan) tr.kodePenggunaan = saved.kodePenggunaan;
        if (saved.noUrut) tr.noUrut = saved.noUrut;
        if (saved.nomorSpt) tr.nomorSpt = saved.nomorSpt;
        if (saved.nomorSppd) tr.nomorSppd = saved.nomorSppd;
        if (saved.maksud) tr.maksud = saved.maksud;
        if (saved.alatAngkut) tr.alatAngkut = saved.alatAngkut;
        if (saved.tempatBerangkat) tr.tempatBerangkat = saved.tempatBerangkat;
        if (saved.tempatTujuan) tr.tempatTujuan = saved.tempatTujuan;
        if (saved.lamaPerjalanan) tr.lamaPerjalanan = saved.lamaPerjalanan;
        if (saved.instansiAnggaran) tr.instansiAnggaran = saved.instansiAnggaran;
        if (saved.mataAnggaran) tr.mataAnggaran = saved.mataAnggaran;
        const newTot = typeof calcTransporTotals === 'function' ? calcTransporTotals(tr).total : 0;
        if (saved.participantsTotal > 0 && saved.participantsTotal === newTot && saved.participants.length > 0) {
            tr.participants = _deepClonePlain(saved.participants);
        }
        if (Array.isArray(saved.sppdTrips) && saved.sppdTrips.length > 0) {
            tr.sppdTrips = _deepClonePlain(saved.sppdTrips);
            tr.sppdMode = (saved.sppdMode === 'multi' || tr.sppdTrips.length > 1) ? 'multi' : 'single';
            stats.photosRestored += tr.sppdTrips.filter(st => st && st.visumStamp).length;
        }
        if (saved.visumStamp) {
            tr.visumStamp = saved.visumStamp;
            tr.visumStampSize = saved.visumStampSize;
            tr.visumStampThickness = saved.visumStampThickness;
            tr.visumStampOffsetX = saved.visumStampOffsetX;
            tr.visumStampOffsetY = saved.visumStampOffsetY;
            tr.visumStampLeft = saved.visumStampLeft;
            tr.visumStampRight = saved.visumStampRight;
            tr.visumStampBlend = saved.visumStampBlend;
            if (!Array.isArray(saved.sppdTrips) || saved.sppdTrips.length === 0) stats.photosRestored += 1;
        }
        stats.trRestored++;
    });

    // 4. Pulihkan Jadwal, Foto Ekskul, Struk Listrik PLN & Identitas Penerima Honor/Tukang/Ekskul/Kuota/Listrik
    ['honorPeriods', 'tukangPeriods', 'ekskulPeriods', 'kuotaPeriods', 'listrikPeriods'].forEach(pk => {
        (appState[pk] || []).forEach(per => {
            const mk = typeof getHonorPeriodMonthKey === 'function' ? getHonorPeriodMonthKey(per) : (per.bulanKey || '');
            if (!impSet.has(mk)) return;
            const bnuPart = pk === 'listrikPeriods' ? `::${String(per.nomorBnu || '').trim().toUpperCase()}` : '';
            const saved = snap.periodsByKey[`${pk}::${mk}${bnuPart}`] || snap.periodsByKey[`${pk}::${mk}`];
            if (!saved) return;

            per.id = saved.id || per.id;
            if (saved.uraian) per.uraian = saved.uraian;
            if (Array.isArray(saved.schedules) && saved.schedules.length > 0) {
                per.schedules = _deepClonePlain(saved.schedules);
            }
            if (saved.photoLayout) per.photoLayout = saved.photoLayout;
            if (Array.isArray(saved.photos) && saved.photos.length > 0) {
                per.photos = _deepClonePlain(saved.photos);
                stats.photosRestored += saved.photos.length;
            }
            if (saved.strukLayout) per.strukLayout = saved.strukLayout;
            if (Array.isArray(saved.strukPhotos) && saved.strukPhotos.length > 0) {
                per.strukPhotos = _deepClonePlain(saved.strukPhotos);
                stats.photosRestored += saved.strukPhotos.length;
            }
            // Wariskan NUPTK/No HP, jabatan kustom, PPh, atau nama pembina ekskul yang sudah diganti dari placeholder generik
            const oldRecs = Array.isArray(saved.recipients) ? saved.recipients : [];
            const oldHasTaxBleed = oldRecs.some(r => /(?:TERIMA|SETOR)\s+(?:PPH|PPN|PAJAK\b)/i.test(String(r?.nama || '')));
            const oldTotal = oldRecs.reduce((s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)), 0);
            const newTotal = (per.recipients || []).reduce((s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)), 0);
            if (!oldHasTaxBleed && oldRecs.length > 0 && oldTotal === newTotal) {
                per.recipients = _deepClonePlain(oldRecs);
            } else if (oldRecs.length > 0) {
                (per.recipients || []).forEach((nr, idx) => {
                    const match = oldRecs.find(or => String(or.nama || '').toUpperCase() === String(nr.nama || '').toUpperCase())
                        || (pk === 'ekskulPeriods' && nr.nama === 'PEMBINA EKSTRAKURIKULER' && oldRecs[idx] ? oldRecs[idx] : null);
                    if (match) {
                        if (pk === 'ekskulPeriods' && nr.nama === 'PEMBINA EKSTRAKURIKULER' && match.nama) nr.nama = match.nama;
                        if (match.nuptk && match.nuptk !== '-') nr.nuptk = match.nuptk;
                        if (match.jabatan) nr.jabatan = match.jabatan;
                        if (match.satuan) nr.satuan = match.satuan;
                        if (typeof match.pphPersen === 'number') nr.pphPersen = match.pphPersen;
                    }
                });
            }
            stats.honorRestored++;
        });
    });

    // 5. Pulihkan NTPN, Kode Billing, Tanggal Bayar, Keterangan BOS & Baris Manual Pajak
    if (snap.pajakByKey && Object.keys(snap.pajakByKey).length > 0) {
        (appState.pajakItems || []).forEach(pj => {
            if (!pj || pj.isManual) return;
            const mk = String(pj.bulanKey || '').trim();
            const bnu = String(pj.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
            const jp = String(pj.jenisPajak || 'pph23').trim().toLowerCase();
            const saved = snap.pajakByKey[`${mk}::${bnu}::${jp}`] || snap.pajakByKey[`${mk}::${bnu}`];
            if (!saved) return;
            let touched = false;
            if (!pj.ntpn && saved.ntpn) { pj.ntpn = saved.ntpn; touched = true; }
            if (!pj.kodeBilling && saved.kodeBilling) { pj.kodeBilling = saved.kodeBilling; touched = true; }
            if (!pj.tanggalBayar && saved.tanggalBayar) { pj.tanggalBayar = saved.tanggalBayar; touched = true; }
            if (!pj.tanggalNtpn && saved.tanggalNtpn) { pj.tanggalNtpn = saved.tanggalNtpn; touched = true; }
            if (saved.keterangan && (!pj.keterangan || pj.keterangan === 'BOS Reguler')) { pj.keterangan = saved.keterangan; }
            if (touched) stats.pajakRestored++;
        });
    }
    if (Array.isArray(snap.pajakManualItems) && snap.pajakManualItems.length > 0) {
        const existingIds = new Set((appState.pajakItems || []).map(x => x.id));
        snap.pajakManualItems.forEach(mi => {
            if (mi && !existingIds.has(mi.id)) {
                appState.pajakItems.push(_deepClonePlain(mi));
                existingIds.add(mi.id);
                stats.pajakRestored++;
            }
        });
    }
    if (stats.pajakRestored > 0 && typeof syncPajakRekapToTransactions === 'function') {
        syncPajakRekapToTransactions();
    }

    if (typeof syncActivePeriodRecipientsToState === 'function') syncActivePeriodRecipientsToState();
    if (typeof syncActiveTukangPeriodRecipientsToState === 'function') syncActiveTukangPeriodRecipientsToState();
    if (typeof syncActiveEkskulPeriodRecipientsToState === 'function') syncActiveEkskulPeriodRecipientsToState();
    if (typeof syncActiveKuotaPeriodRecipientsToState === 'function') syncActiveKuotaPeriodRecipientsToState();
    if (typeof syncActiveListrikPeriodRecipientsToState === 'function') syncActiveListrikPeriodRecipientsToState();

    return stats;
}

// -------------------- 4. AUTO-ENRICH VOLUME x SATUAN x HARGA SATUAN SPJ DARI KERTAS KERJA RKAS --------------------

function inferSpjItemVolumeFromRkas(uraianRaw, nominalRaw, programRaw = '', rekeningRaw = '') {
    const nominal = Math.max(0, Math.round(Number(nominalRaw) || 0));
    const uraian = String(uraianRaw || '').trim();
    if (nominal <= 0) return { nama: uraian, vol: 1, satuan: 'paket', harga: 0 };

    const normProg = typeof normRkasProgCode === 'function' ? normRkasProgCode(programRaw) : String(programRaw || '').trim();
    const normRek = typeof normRkasRekCode === 'function' ? normRkasRekCode(rekeningRaw) : String(rekeningRaw || '').replace(/\s+/g, '');
    const uKey = typeof normRkasItemMatchKey === 'function'
        ? normRkasItemMatchKey(uraian)
        : uraian.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

    // A. Cek kecocokan terhadap Rincian Kertas Kerja RKAS (bila memiliki hargaSatuan eksplisit atau frekuensi bulanan)
    const rkasItems = Array.isArray(appState?.rkasRincian?.items) ? appState.rkasRincian.items : [];
    let bestRkas = null;
    let bestScore = 0;
    rkasItems.forEach(it => {
        const itProg = typeof normRkasProgCode === 'function' ? normRkasProgCode(it.program) : String(it.program || '').trim();
        const itRek = typeof normRkasRekCode === 'function' ? normRkasRekCode(it.rekening) : String(it.rekening || '').trim();
        if (normRek && itRek && normRek !== itRek) return;
        const itKey = typeof normRkasItemMatchKey === 'function' ? normRkasItemMatchKey(it.uraian) : String(it.uraian || '').toLowerCase();
        const sim = typeof _calcTokenSimilarity === 'function' ? _calcTokenSimilarity(uKey, itKey) : (uKey === itKey ? 1 : 0);
        const progBonus = (normProg && itProg && normProg === itProg) ? 0.35 : 0;
        const score = sim + progBonus;
        if (score > bestScore && (sim >= 0.35 || (progBonus > 0 && sim >= 0.2))) {
            bestScore = score;
            bestRkas = it;
        }
    });

    if (bestRkas) {
        const hs = Math.round(Number(bestRkas.hargaSatuan) || 0);
        if (hs > 0 && hs <= nominal && nominal % hs === 0) {
            const vol = Math.round(nominal / hs);
            if (vol >= 1 && vol <= 5000) {
                return {
                    nama: uraian,
                    vol,
                    satuan: bestRkas.satuan || _guessCleanUnitByUraian(uraian, normRek),
                    harga: hs
                };
            }
        }
    }

    // B. Cek pola kuantitas pembelian eksplisit di teks uraian (abaikan spesifikasi seperti "Isi 100 Lembar", "80 gsm", "Kelas 1-6")
    const cleanedForQty = uraian
        .replace(/\b(isi|ukuran|tebal|berat|daya|kelas|semester|tahap|tipe|type|seri)\s*\d+\s*[a-zA-Z]*/gi, ' ')
        .replace(/\b\d+\s*(gsm|gram|gr|ml|liter|lt|watt|va|mbps|gb|tb|cm|mm|inch|inci)\b/gi, ' ');
    const qtyRegex = /(?:^|[\s(])(\d{1,4})\s*(rim|buah|bh|pcs|pak|pack|dus|box|kotak|lusin|set|unit|botol|btl|tube|roll|gulung|lembar|lbr|eksemplar|eks|buku|jilid|meter|mtr|kaleng|sak|karung|pasang|stel|tabung|galon|orang|org|kali|bulan|bln)\b/i;
    const qm = cleanedForQty.match(qtyRegex);
    if (qm) {
        const qVol = parseInt(qm[1], 10);
        const rawUnit = qm[2].toLowerCase();
        if (qVol >= 1 && qVol <= 2000 && nominal % qVol === 0) {
            const unitPrice = Math.round(nominal / qVol);
            if (unitPrice >= 200) {
                return {
                    nama: uraian,
                    vol: qVol,
                    satuan: _normalizeUnitLabel(rawUnit),
                    harga: unitPrice
                };
            }
        }
    }

    // C. Untuk tagihan rutin bulanan (Listrik / Internet / Air / Langganan) atau unit tunggal modal/barang jelas
    const inferredUnit = bestRkas?.satuan || _guessCleanUnitByUraian(uraian, normRek);
    return {
        nama: uraian,
        vol: 1,
        satuan: inferredUnit,
        harga: nominal
    };
}

function _normalizeUnitLabel(u) {
    const map = {
        bh: 'buah', pcs: 'buah', btl: 'botol', lbr: 'lembar', eks: 'eksemplar',
        mtr: 'meter', org: 'orang', bln: 'bulan', pack: 'pak'
    };
    return map[u] || u;
}

function _guessCleanUnitByUraian(uraian, rekening = '') {
    const u = String(uraian || '').toLowerCase();
    const rek = String(rekening || '');
    if (/^5\.1\.02\.02\.01\.006[0123]$/.test(rek) || /\b(listrik|internet|wifi|indihome|telepon|air|pdam|langganan)\b/.test(u)) return 'bulan';
    if (/\b(kertas\s+hvs|kertas\s+f4|kertas\s+a4)\b/.test(u)) return 'paket';
    if (rek.startsWith('5.2.02.') && /\b(laptop|printer|proyektor|infocus|komputer|pc|lemari|meja|kursi|speaker|sound|kipas|ac|pompa)\b/.test(u)) return 'unit';
    if (rek.startsWith('5.2.05.') || /\b(buku\s+teks|buku\s+siswa|buku\s+guru|buku\s+bacaan|ensiklopedia|kamus)\b/.test(u)) return 'paket';
    if (/\b(spanduk|banner|baliho)\b/.test(u)) return 'buah';
    if (/\b(materai|meterai)\b/.test(u)) return 'paket';
    if (/\b(servis|service|pemeliharaan|perbaikan|instalasi)\b/.test(u)) return 'kegiatan';
    return 'paket';
}

function enrichAllSpjItemsFromRkas(silent = false) {
    if (!Array.isArray(appState?.transactions)) return 0;
    let updatedItemCount = 0;
    let updatedTxCount = 0;

    appState.transactions.forEach(tx => {
        if (!Array.isArray(tx.items) || tx.items.length === 0) return;
        let txChanged = false;
        tx.items.forEach(it => {
            const curVol = Number(it.vol) || 1;
            const curSat = String(it.satuan || 'paket').trim().toLowerCase();
            const curTotal = Math.round(curVol * (Number(it.harga) || 0));
            // Hanya perkaya item yang masih default "1 paket" agar editan manual operator tidak pernah tertimpa
            if (curVol !== 1 || curSat !== 'paket' || curTotal <= 0) return;
            const enriched = inferSpjItemVolumeFromRkas(it.nama || tx.uraian, curTotal, tx.program, tx.rekening);
            if (Math.round(enriched.vol * enriched.harga) === curTotal &&
                (enriched.vol !== 1 || enriched.satuan !== 'paket')) {
                it.vol = enriched.vol;
                it.satuan = enriched.satuan;
                it.harga = enriched.harga;
                updatedItemCount++;
                txChanged = true;
            }
        });
        if (txChanged) updatedTxCount++;
    });

    if (updatedItemCount > 0) {
        saveState();
        if (typeof renderTransactionsTable === 'function') renderTransactionsTable();
        if (typeof renderActiveTxToMainSheet === 'function') renderActiveTxToMainSheet();
        if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
    }
    if (!silent) {
        if (updatedItemCount > 0) {
            toast(`${updatedItemCount} rincian barang pada ${updatedTxCount} transaksi SPJ berhasil diperkaya Volume & Harga Satuan (Total tetap 100% klop BKU)!`, 'success');
        } else {
            toast('Seluruh rincian transaksi SPJ sudah sesuai atau tidak ditemukan pemecahan harga satuan tambahan pada RKAS.', 'info');
        }
    }
    return updatedItemCount;
}
