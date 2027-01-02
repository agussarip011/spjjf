// ==================== UTILITAS KOMPRESI MEDIA & EXCELJS BERSAMA ====================
function compressTxPhotoDataUrl(dataUrl, callback) {
    const img = new Image();
    img.onload = () => {
        const maxW = 860, maxH = 640;
        let w = img.width || maxW, h = img.height || maxH;
        const ratio = Math.min(maxW / w, maxH / h, 1);
        w = Math.max(1, Math.round(w * ratio));
        h = Math.max(1, Math.round(h * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const rawJpg = canvas.toDataURL('image/jpeg', 0.82);
        if (typeof offloadDataUrlToLocalMedia === 'function') {
            offloadDataUrlToLocalMedia(rawJpg).then(url => callback(url || rawJpg)).catch(() => callback(rawJpg));
        } else {
            callback(rawJpg);
        }
    };
    img.onerror = () => callback(dataUrl);
    img.src = dataUrl;
}

function compressLogoDataUrl(dataUrl, callback) {
    const img = new Image();
    img.onload = () => {
        const maxDim = 240;
        let w = img.width || maxDim, h = img.height || maxDim;
        if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio); h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL('image/png');
        if (out.length > 180000) out = canvas.toDataURL('image/jpeg', 0.85);
        callback(out);
    };
    img.onerror = () => callback(dataUrl);
    img.src = dataUrl;
}

function compressVisumStampDataUrl(dataUrl, callback) {
    const img = new Image();
    img.onload = () => {
        const encodeAtMax = (maxDim, mime, quality) => {
            let w = img.width || maxDim, h = img.height || maxDim;
            if (w > maxDim || h > maxDim) {
                const ratio = Math.min(maxDim / w, maxDim / h);
                w = Math.max(1, Math.round(w * ratio));
                h = Math.max(1, Math.round(h * ratio));
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, w, h);
            if (mime === 'image/jpeg') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
            }
            ctx.drawImage(img, 0, 0, w, h);
            return quality !== undefined ? canvas.toDataURL(mime, quality) : canvas.toDataURL(mime);
        };
        let out = encodeAtMax(560, 'image/png');
        if (out.length > 260000) out = encodeAtMax(400, 'image/png');
        if (out.length > 260000) out = encodeAtMax(560, 'image/jpeg', 0.86);
        if (typeof offloadDataUrlToLocalMedia === 'function') {
            offloadDataUrlToLocalMedia(out).then(url => callback(url || out)).catch(() => callback(out));
        } else {
            callback(out);
        }
    };
    img.onerror = () => callback(dataUrl);
    img.src = dataUrl;
}

function getExcelPaperCode() {
    const map = { F4: 14, A4: 9, Legal: 5, Letter: 1 };
    return map[appState.paperSize] || 14;
}

function parseDataUrlImageInfo(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return null;
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
    if (!match) return null;
    let ext = match[1].toLowerCase();
    if (ext === 'jpg') ext = 'jpeg';
    if (ext === 'webp') return null; // ExcelJS supports png/jpeg reliably
    return { extension: ext, base64: dataUrl };
}

function setRangeBorder(ws, startRow, endRow, startCol, endCol, style = 'thin') {
    const b = { top: { style }, left: { style }, bottom: { style }, right: { style } };
    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) ws.getCell(r, c).border = b;
    }
}

// ==================== AUTO-SAVE DATABASE KE HARDDISK LOKAL (/api/db) ====================
const diskSyncRuntime = {
    timer: null,
    inFlight: false,
    pendingPayload: null,
    lastSavedBytes: 0,
    lastSavedAt: '',
    diskAvailable: false,
    storageMode: 'pending',
    localQuotaExceeded: false
};

function isLocalhostDiskApiCandidate() {
    try {
        if (typeof window === 'undefined' || !window.location) return false;
        const p = window.location.protocol;
        const h = window.location.hostname || '';
        return (p === 'http:' || p === 'https:') && (h === 'localhost' || h === '127.0.0.1' || h === '[::1]');
    } catch (e) {
        return false;
    }
}

function formatByteSizeId(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1048576) return `${(b / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(b / 1048576).toFixed(2).replace('.', ',')} MB`;
}

function updateHeaderDiskStatusUI(status, detail = '') {
    const btn = document.getElementById('btn-header-disk-status');
    const icon = document.getElementById('header-disk-icon');
    const lbl = document.getElementById('header-disk-label');
    const foot = document.getElementById('footer-storage-note');
    const dashLbl = document.getElementById('dash-disk-inline-label');
    const dashChk = document.getElementById('dash-disk-inline-check');
    if (!btn || !icon || !lbl) return;

    const syncInline = (txt, isOk = true) => {
        if (dashLbl) dashLbl.textContent = txt;
        if (dashChk) {
            dashChk.textContent = isOk ? '✓' : '•';
            dashChk.className = isOk ? 'text-[#107c41] font-bold' : 'text-amber-600 font-bold';
        }
    };

    if (status === 'saving') {
        btn.className = 'hidden lg:inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[11.5px] font-semibold cursor-pointer transition';
        icon.className = 'fa-solid fa-rotate fa-spin text-sky-600';
        lbl.textContent = 'Menyimpan...';
        syncInline('Menyimpan...', false);
    } else if (status === 'saved') {
        const sizeTxt = diskSyncRuntime.lastSavedBytes > 0 ? ` (${formatByteSizeId(diskSyncRuntime.lastSavedBytes)})` : '';
        btn.className = 'hidden lg:inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11.5px] font-semibold cursor-pointer transition';
        icon.className = 'fa-solid fa-circle-check text-[#107c41] text-[12px]';
        lbl.textContent = `Tersimpan${sizeTxt}`;
        syncInline(`Tersimpan${sizeTxt}`, true);
        btn.title = `Tersimpan otomatis di harddisk lokal: data_lokal\\database_spj_bos.json${sizeTxt} (teks JSON saja — foto dokumentasi tersimpan terpisah di data_lokal\\media\\ agar tetap ringan). Klik untuk melihat statistik & titik pulih.`;
        if (foot) {
            foot.innerHTML = `<i class="fa-solid fa-circle-check text-[#107c41] mr-1"></i>Database lokal aktif: <strong>data_lokal/database_spj_bos.json</strong>${sizeTxt} (foto terpisah di <code>media/</code>) &bull; Pintasan cari: <kbd class="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-700">Ctrl + K</kbd>`;
        }
    } else if (status === 'web_saved') {
        const sizeTxt = diskSyncRuntime.lastSavedBytes > 0 ? ` (${formatByteSizeId(diskSyncRuntime.lastSavedBytes)})` : '';
        btn.className = 'hidden lg:inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11.5px] font-semibold cursor-pointer transition';
        icon.className = 'fa-solid fa-circle-check text-[#107c41] text-[12px]';
        lbl.textContent = `Tersimpan Web${sizeTxt}`;
        syncInline(`Tersimpan${sizeTxt}`, true);
        btn.title = `Mode Web Aman (Cloudflare / Browser): Data teks JSON tersimpan privat di IndexedDB${sizeTxt}, sedangkan foto disimpan terpisah sebagai Blob biner di store media IndexedDB. Gunakan Backup JSON untuk pindah perangkat.`;
        if (foot) {
            foot.innerHTML = `<i class="fa-solid fa-shield-halved text-[#107c41] mr-1"></i>Mode Web Aman (IndexedDB Lokal Browser${sizeTxt} &bull; Foto di Blob Store terpisah) &bull; Pintasan cari: <kbd class="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-700">Ctrl + K</kbd>`;
        }
    } else if (status === 'browser_only') {
        btn.className = 'hidden lg:inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11.5px] font-semibold cursor-pointer transition';
        icon.className = 'fa-solid fa-database text-amber-600';
        lbl.textContent = detail || 'Memori Browser';
        syncInline(detail || 'Memori Browser', false);
        btn.title = 'Jalankan lewat Buka_SPJ_BOS.bat (Windows) atau ./buka_spj_bos.sh (Linux/macOS) agar Auto-Save ke data_lokal/database_spj_bos.json aktif.';
    }
}

function handleHeaderDiskStatusClick() {
    if (typeof openDiskSnapshotsModal === 'function') {
        openDiskSnapshotsModal();
    } else {
        showDiskStorageInfoToast();
    }
}

function showDiskStorageInfoToast() {
    if (diskSyncRuntime.diskAvailable) {
        const sz = formatByteSizeId(diskSyncRuntime.lastSavedBytes);
        toast(`Auto-Save Harddisk Aktif! Data tersimpan otomatis di folder aplikasi: data_lokal\\database_spj_bos.json (${sz}, kapasitas hingga 150 MB).`, 'success');
    } else if (diskSyncRuntime.storageMode === 'web-idb') {
        const sz = formatByteSizeId(diskSyncRuntime.lastSavedBytes);
        toast(`Mode Web Aman Aktif! Data tersimpan privat di IndexedDB browser (${sz}, bebas batas 5 MB). Disarankan rutin ekspor Backup JSON.`, 'success');
    } else {
        toast('Saat ini penyimpanan memakai localStorage browser. Buka aplikasi lewat Buka_SPJ_BOS.bat untuk mengaktifkan Auto-Save ke harddisk lokal.', 'info');
    }
}

async function flushDiskAutoSaveQueue() {
    if (typeof flushStatePersistNow === 'function') flushStatePersistNow();
    if (diskSyncRuntime.storageMode === 'web-idb' && typeof flushWebIdbSaveQueue === 'function') {
        await flushWebIdbSaveQueue();
        return;
    }
    if (diskSyncRuntime.inFlight || diskSyncRuntime.pendingPayload === null) return;
    if (!isLocalhostDiskApiCandidate() || typeof fetch !== 'function') {
        diskSyncRuntime.pendingPayload = null;
        return;
    }
    diskSyncRuntime.inFlight = true;
    updateHeaderDiskStatusUI('saving');
    try {
        while (diskSyncRuntime.pendingPayload !== null) {
            const bodyStr = diskSyncRuntime.pendingPayload;
            diskSyncRuntime.pendingPayload = null;
            const res = await fetch('/api/db', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: bodyStr
            });
            if (res.ok) {
                const info = await res.json().catch(() => ({}));
                diskSyncRuntime.diskAvailable = true;
                diskSyncRuntime.storageMode = 'local-disk';
                diskSyncRuntime.lastSavedBytes = Number(info.bytes) || bodyStr.length;
                diskSyncRuntime.lastSavedAt = info.savedAt || new Date().toISOString();
                updateHeaderDiskStatusUI('saved');
            } else if (typeof flushWebIdbSaveQueue === 'function') {
                diskSyncRuntime.storageMode = 'web-idb';
                diskSyncRuntime.diskAvailable = false;
                scheduleWebIdbSave(bodyStr);
            } else {
                updateHeaderDiskStatusUI('browser_only');
            }
        }
    } catch (e) {
        updateHeaderDiskStatusUI('browser_only');
    } finally {
        diskSyncRuntime.inFlight = false;
    }
}

function scheduleDiskAutoSave(rawJsonStr, opts = null) {
    if (!rawJsonStr) return;
    if ((diskSyncRuntime.storageMode === 'web-idb' || !isLocalhostDiskApiCandidate()) && typeof scheduleWebIdbSave === 'function') {
        diskSyncRuntime.storageMode = 'web-idb';
        scheduleWebIdbSave(rawJsonStr);
        return;
    }
    if (typeof fetch !== 'function') return;
    diskSyncRuntime.pendingPayload = rawJsonStr;
    if (diskSyncRuntime.timer) {
        clearTimeout(diskSyncRuntime.timer);
        diskSyncRuntime.timer = null;
    }
    if (opts && opts.immediate === true) {
        flushDiskAutoSaveQueue();
        return;
    }
    diskSyncRuntime.timer = setTimeout(() => {
        diskSyncRuntime.timer = null;
        flushDiskAutoSaveQueue();
    }, 150);
}

function flushDiskAutoSaveNow(rawJsonStr = null, opts = null) {
    if (diskSyncRuntime.timer) {
        clearTimeout(diskSyncRuntime.timer);
        diskSyncRuntime.timer = null;
    }
    const payload = rawJsonStr || diskSyncRuntime.pendingPayload;
    if (!payload) return false;

    if ((diskSyncRuntime.storageMode === 'web-idb' || !isLocalhostDiskApiCandidate()) && typeof scheduleWebIdbSave === 'function') {
        diskSyncRuntime.storageMode = 'web-idb';
        diskSyncRuntime.pendingPayload = null;
        scheduleWebIdbSave(payload);
        if (typeof flushWebIdbSaveQueue === 'function') flushWebIdbSaveQueue();
        return true;
    }

    if (!isLocalhostDiskApiCandidate()) return false;

    if (opts && opts.useBeacon === true) {
        diskSyncRuntime.pendingPayload = null;
        let sent = false;
        // sendBeacon / keepalive memiliki batas ~64 KB di Chromium; gunakan untuk payload kecil, lalu fallback fetch normal untuk payload besar
        if (payload.length <= 60000 && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && typeof Blob !== 'undefined') {
            try {
                sent = navigator.sendBeacon('/api/db', new Blob([payload], { type: 'application/json' }));
            } catch (e) { sent = false; }
        }
        if (!sent && typeof fetch === 'function') {
            try {
                fetch('/api/db', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: payload,
                    keepalive: payload.length <= 60000
                }).catch(() => {});
                sent = true;
            } catch (e) {}
        }
        return sent;
    }

    diskSyncRuntime.pendingPayload = payload;
    flushDiskAutoSaveQueue();
    return true;
}

async function syncSecMetaToDisk(metaObj) {
    if ((diskSyncRuntime.storageMode === 'web-idb' || !isLocalhostDiskApiCandidate()) && typeof syncSecMetaToWebIdb === 'function') {
        await syncSecMetaToWebIdb(metaObj);
        return;
    }
    if (typeof fetch !== 'function') return;
    try {
        await fetch('/api/sec-meta', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(metaObj || { enabled: false })
        });
    } catch (e) {}
}

async function tryRestoreFromLocalDiskOnBoot() {
    if (!isLocalhostDiskApiCandidate() || typeof fetch !== 'function') {
        if (typeof tryRestoreFromWebIdbOnBoot === 'function') {
            return await tryRestoreFromWebIdbOnBoot();
        }
        updateHeaderDiskStatusUI('browser_only');
        return false;
    }
    let restored = false;
    try {
        // 0. Deteksi runtime Cloudflare Worker (termasuk saat uji coba lokal wrangler dev di localhost:8787)
        const healthRes = await fetch('/api/health', { cache: 'no-store' }).catch(() => null);
        if (healthRes && healthRes.ok) {
            const hData = await healthRes.json().catch(() => null);
            if (hData && hData.mode === 'cloudflare-workers') {
                if (typeof tryRestoreFromWebIdbOnBoot === 'function') {
                    return await tryRestoreFromWebIdbOnBoot();
                }
            }
        }

        // 1. Pulihkan metadata brankas jika localStorage sempat terhapus oleh Clear Browser History
        let localSecRaw = null;
        try { localSecRaw = localStorage.getItem(SEC_META_KEY); } catch (e) {}
        if (!localSecRaw) {
            const metaRes = await fetch('/api/sec-meta', { cache: 'no-store' }).catch(() => null);
            if (metaRes && metaRes.ok) {
                const diskMeta = await metaRes.json().catch(() => null);
                if (diskMeta && diskMeta.enabled === true && diskMeta.salt && diskMeta.wrappedDek) {
                    try { localStorage.setItem(SEC_META_KEY, JSON.stringify(diskMeta)); } catch (e) {}
                    document.body.classList.add('vault-locked');
                }
            }
        }

        // 2. Cek database_spj_bos.json di harddisk lokal
        const dbRes = await fetch('/api/db', { cache: 'no-store' });
        if (!dbRes.ok) {
            if (typeof tryRestoreFromWebIdbOnBoot === 'function') {
                return await tryRestoreFromWebIdbOnBoot();
            }
            updateHeaderDiskStatusUI('browser_only');
            return false;
        }
        const rawText = await dbRes.text();
        const diskObj = JSON.parse(rawText || '{}');
        diskSyncRuntime.diskAvailable = true;
        diskSyncRuntime.storageMode = 'local-disk';

        if (diskObj && diskObj.exists === false) {
            // Belum ada file di data_lokal/, cadangkan state nyata ke harddisk (jangan cadangkan default seed kosong)
            if (!document.body.classList.contains('vault-locked') && typeof appState === 'object' && appState) {
                const curRich = typeof computeStateRichness === 'function' ? computeStateRichness(appState) : { isDefaultSeed: false };
                if (!curRich.isDefaultSeed) {
                    appState._diskSavedAt = appState._diskSavedAt || Date.now();
                    const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
                    scheduleDiskAutoSave(compact);
                }
            } else {
                const existingEnc = localStorage.getItem(STORAGE_KEY);
                if (existingEnc) scheduleDiskAutoSave(existingEnc);
            }
            return false;
        }

        diskSyncRuntime.lastSavedBytes = rawText.length;
        updateHeaderDiskStatusUI('saved');

        // Jika brankas terkunci AES-256-GCM, simpan amplop terenkripsi di memori & localStorage
        if (diskObj && diskObj.__encrypted === true) {
            window.__diskEncryptedEnvelope = diskObj;
            if (!localStorage.getItem(STORAGE_KEY)) {
                try { localStorage.setItem(STORAGE_KEY, rawText); } catch (e) {}
            }
            return false;
        }

        if (document.body.classList.contains('vault-locked')) return false;

        // Bandingkan kelengkapan & kebaruan data antara localStorage vs database_spj_bos.json (Anti-Reset Guard)
        const localRaw = localStorage.getItem(STORAGE_KEY);
        let localParsed = null;
        try { localParsed = localRaw ? JSON.parse(localRaw) : null; } catch (e) {}
        const diskTs = Number(diskObj?._diskSavedAt) || 0;
        const resolution = typeof decideBootStorageResolution === 'function'
            ? decideBootStorageResolution(localParsed, diskObj)
            : ((!localRaw || !localParsed || diskTs > (Number(localParsed?._diskSavedAt) || 0)) ? 'adopt_remote' : 'push_local');

        if (resolution === 'adopt_remote' && diskObj && (diskObj.school || Array.isArray(diskObj.transactions) || Array.isArray(diskObj.drafts))) {
            appState = sanitizeState(diskObj);
            appState._isDefaultSeed = false;
            appState._diskSavedAt = diskTs || Date.now();
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            try { localStorage.setItem(STORAGE_KEY, compact); } catch (e) {
                diskSyncRuntime.localQuotaExceeded = true;
            }
            // Jika file disk lama masih memiliki duplikasi fiscalWorkspaces[tahunAktif] atau kebocoran listrik lintas tahun, simpan hasil pembersihan otomatis sekali
            const hasLegacyDup = Boolean(diskObj?.fiscalWorkspaces?.[String(appState.school?.tahun || '2026')]?.drafts?.length);
            const hasHealedFiscalLeak = (Array.isArray(diskObj?.listrikPeriods) && diskObj.listrikPeriods.length > 0 && (appState.listrikPeriods || []).length === 0)
                || (String(appState.school?.tahun || '2026') !== '2026' && (appState.drafts || []).length === 0 && Number(diskObj?.rkas12?.pagu || 0) > 0 && Number(appState.rkas12?.pagu || 0) === 0);
            if ((hasLegacyDup && compact.length < rawText.length * 0.8) || hasHealedFiscalLeak) {
                scheduleDiskAutoSave(compact);
            }
            restored = true;
        } else if (resolution === 'merge_remote_master_then_push' && localParsed) {
            if (!appState || appState._isDefaultSeed === true) {
                appState = sanitizeState(localParsed);
            }
            if (typeof mergeProtectedMasterData === 'function') {
                mergeProtectedMasterData(appState, diskObj);
            }
            appState._isDefaultSeed = false;
            appState._diskSavedAt = Math.max(Number(appState._diskSavedAt) || 0, diskTs) + 1;
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            try { localStorage.setItem(STORAGE_KEY, compact); } catch (e) {
                diskSyncRuntime.localQuotaExceeded = true;
            }
            scheduleDiskAutoSave(compact, { immediate: true });
            restored = true;
        } else if (resolution === 'push_local' && localParsed) {
            if (!appState || appState._isDefaultSeed === true) {
                appState = sanitizeState(localParsed);
            }
            appState._isDefaultSeed = false;
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            scheduleDiskAutoSave(compact);
        }
    } catch (e) {
        updateHeaderDiskStatusUI('browser_only');
    }
    return restored;
}

// ==================== SINKRONISASI 2 ARAH PAJAK & NTPN (BAYAR_PAJAK <-> SPJ & HONOR) ====================
function mapPajakCodeToSpjLabel(code) {
    if (code === 'pph21') return 'PPh 21 (5%)';
    if (code === 'pph22') return 'PPh 22 (1.5%)';
    if (code === 'ppn') return 'PPN 11%';
    return 'PPh 23 (2%)';
}

function mapSpjLabelToPajakCode(label) {
    const s = String(label || '').toLowerCase();
    if (s.includes('ppn')) return 'ppn';
    if (s.includes('21')) return 'pph21';
    if (s.includes('22')) return 'pph22';
    if (s.includes('23')) return 'pph23';
    return '';
}

function syncPajakRekapToTransactions() {
    if (typeof appState !== 'object' || !appState) return 0;
    if ((!Array.isArray(appState.pajakItems) || appState.pajakItems.length === 0) && typeof extractBkuTaxSourceRows === 'function' && typeof autoSyncPajakFromBku === 'function') {
        if (extractBkuTaxSourceRows().length > 0) autoSyncPajakFromBku(true);
    }
    const pajakList = Array.isArray(appState.pajakItems) ? appState.pajakItems : [];
    const byBnuMonth = new Map();

    pajakList.forEach(it => {
        const bnu = String(it.noBukti || '').trim().toUpperCase();
        const mk = String(it.bulanKey || '').trim();
        if (!bnu || bnu === '-' || bnu === 'BNU-') return;
        const gk = `${mk}::${bnu}`;
        if (!byBnuMonth.has(gk)) byBnuMonth.set(gk, new Map());
        const typeMap = byBnuMonth.get(gk);
        const code = it.jenisPajak || 'pph23';
        if (!typeMap.has(code)) {
            typeMap.set(code, {
                pajakCode: code,
                jenis: mapPajakCodeToSpjLabel(code),
                nominal: 0,
                ntpns: [],
                billings: [],
                tanggalBayar: ''
            });
        }
        const entry = typeMap.get(code);
        entry.nominal += Math.max(0, Math.round(Number(it.nominalPajak) || 0));
        const ntpn = String(it.ntpn || '').trim().toUpperCase();
        if (ntpn && !entry.ntpns.includes(ntpn)) entry.ntpns.push(ntpn);
        const bill = String(it.kodeBilling || '').trim();
        if (bill && !entry.billings.includes(bill)) entry.billings.push(bill);
        if (it.tanggalBayar && !entry.tanggalBayar) entry.tanggalBayar = it.tanggalBayar;
    });

    let updatedCount = 0;
    (appState.transactions || []).forEach(tx => {
        const bnu = String(tx.noBukti || '').trim().toUpperCase();
        if (!bnu || bnu === '-') return;
        const mk = tx.bulanKey || (typeof getTxMonthKey === 'function' ? getTxMonthKey(tx) : '');
        const gk = `${mk}::${bnu}`;
        const typeMap = byBnuMonth.get(gk);
        const curTaxes = Array.isArray(tx.taxes) ? tx.taxes : [];

        if (!typeMap || typeMap.size === 0) {
            const hadSynced = curTaxes.some(t => t && t.syncedFromPajak);
            if (hadSynced) {
                tx.taxes = curTaxes.filter(t => !t.syncedFromPajak);
                updatedCount++;
            }
            return;
        }

        const preservedOtherTaxes = curTaxes.filter(t => {
            const c = mapSpjLabelToPajakCode(t?.jenis);
            return !c && !t?.syncedFromPajak;
        });

        const nextDjpTaxes = [];
        // Pertahankan pajak DJP lokal yang tidak ada di typeMap jika user menambah manual dan belum tersinkron
        curTaxes.forEach(t => {
            const c = mapSpjLabelToPajakCode(t?.jenis);
            if (c && !typeMap.has(c) && !t?.syncedFromPajak) nextDjpTaxes.push(t);
        });

        typeMap.forEach(entry => {
            if (entry.nominal <= 0) return;
            nextDjpTaxes.push({
                jenis: entry.jenis,
                nominal: entry.nominal,
                ntpn: entry.ntpns.join(', '),
                kodeBilling: entry.billings.join(', '),
                tanggalBayar: entry.tanggalBayar || '',
                syncedFromPajak: true
            });
        });

        tx.taxes = nextDjpTaxes.concat(preservedOtherTaxes);
        updatedCount++;
    });

    return updatedCount;
}

function syncSpjTxTaxesToPajakRekap(tx) {
    if (!tx || typeof ensurePajakState !== 'function') return;
    ensurePajakState();
    const bnu = String(tx.noBukti || '').trim().toUpperCase();
    if (!bnu || bnu === '-') return;
    const mk = tx.bulanKey || (typeof getTxMonthKey === 'function' ? getTxMonthKey(tx) : '');
    const bruto = typeof calcTxTotals === 'function' ? calcTxTotals(tx).bruto : 0;
    const activeCodes = new Set();

    (tx.taxes || []).forEach((t, idx) => {
        const code = mapSpjLabelToPajakCode(t?.jenis);
        const nom = Math.max(0, Math.round(Number(t?.nominal) || 0));
        if (!code || nom <= 0) return;
        activeCodes.add(code);

        const matchingRows = (appState.pajakItems || []).filter(p =>
            p.bulanKey === mk && String(p.noBukti || '').trim().toUpperCase() === bnu && (p.jenisPajak || 'pph23') === code
        );

        if (matchingRows.length === 0) {
            appState.pajakItems.push({
                id: `pjk-spj-${tx.id || Date.now()}-${code}-${idx}`,
                syncKey: '',
                bnuKey: `bnu-${mk}-${bnu}`,
                bulanKey: mk,
                tanggalBku: tx.tanggal || `${mk}-15`,
                noBukti: tx.noBukti,
                program: '',
                rekening: tx.rekening || '',
                uraianPajak: tx.uraian || 'Belanja Barang/Jasa SPJ',
                nilaiBelanja: bruto,
                jenisPajak: code,
                nominalPajak: nom,
                tanggalBayar: t.tanggalBayar || '',
                ntpn: String(t.ntpn || '').trim().toUpperCase(),
                kodeBilling: String(t.kodeBilling || '').trim(),
                keterangan: 'Sinkron SPJ',
                isManual: true,
                sourceSpjTxId: tx.id
            });
            t.syncedFromPajak = true;
        } else {
            if (matchingRows.length === 1) {
                matchingRows[0].nominalPajak = nom;
            }
            if (t.ntpn !== undefined) {
                const cleanNtpn = String(t.ntpn || '').trim().toUpperCase();
                matchingRows.forEach(r => { r.ntpn = cleanNtpn; });
            }
            if (t.kodeBilling !== undefined) {
                const cleanBill = String(t.kodeBilling || '').trim();
                matchingRows.forEach(r => { r.kodeBilling = cleanBill; });
            }
            if (t.tanggalBayar !== undefined && t.tanggalBayar) {
                matchingRows.forEach(r => { r.tanggalBayar = t.tanggalBayar; });
            }
        }
    });

    // Jika pajak manual asal SPJ dihapus di SPJ, hapus juga baris sinkronnya di Rekap Pajak
    appState.pajakItems = (appState.pajakItems || []).filter(p => {
        if (p.sourceSpjTxId === tx.id && !activeCodes.has(p.jenisPajak || 'pph23')) return false;
        return true;
    });
}

function syncHonorTaxesToPajakRekap() {
    if (typeof appState !== 'object' || !appState || typeof ensurePajakState !== 'function') return;
    ensurePajakState();
    const groups = [
        { list: appState.honorPeriods || [], label: 'Honorarium Guru/Tendik' },
        { list: appState.tukangPeriods || [], label: 'Upah Tukang / Pemeliharaan' },
        { list: appState.ekskulPeriods || [], label: 'Honor Pembina Ekstrakurikuler' }
    ];
    groups.forEach(g => {
        g.list.forEach(per => {
            const bnu = String(per.nomorBnu || '').trim().toUpperCase();
            const mk = per.bulanKey || '';
            if (!bnu || bnu === '-' || !mk) return;
            const totH = typeof getActiveHonorTotals === 'function' ? getActiveHonorTotals(per.recipients || []) : { bruto: 0, pajak: 0 };
            const totalBruto = totH.bruto;
            const totalPph = totH.pajak;
            const existing = (appState.pajakItems || []).find(p =>
                p.bulanKey === mk && String(p.noBukti || '').trim().toUpperCase() === bnu && p.jenisPajak === 'pph21'
            );
            if (totalPph > 0) {
                if (!existing) {
                    appState.pajakItems.push({
                        id: `pjk-hnr-${per.id || Date.now()}`,
                        syncKey: '',
                        bnuKey: `bnu-${mk}-${bnu}`,
                        bulanKey: mk,
                        tanggalBku: per.tanggalLunas || `${mk}-25`,
                        noBukti: per.nomorBnu,
                        program: per.kodeProgram || '',
                        rekening: per.kodeRekening || '',
                        uraianPajak: per.uraian || g.label,
                        nilaiBelanja: totalBruto,
                        jenisPajak: 'pph21',
                        nominalPajak: totalPph,
                        tanggalBayar: '',
                        ntpn: '',
                        kodeBilling: '',
                        keterangan: 'PPh 21 Honor',
                        isManual: true,
                        sourceHonorId: per.id
                    });
                } else if (existing.sourceHonorId === per.id) {
                    existing.nilaiBelanja = totalBruto;
                    existing.nominalPajak = totalPph;
                }
            } else if (existing && existing.sourceHonorId === per.id) {
                appState.pajakItems = appState.pajakItems.filter(x => x.id !== existing.id);
            }
        });
    });
}
