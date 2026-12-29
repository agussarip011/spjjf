// ==================== PENGELOLA MEDIA EKSTERNAL (/api/media) & TITIK PULIH OTOMATIS (/api/snapshots) ====================

function _isVaultEncryptionActiveForMedia() {
    try {
        const raw = localStorage.getItem('spj_bos_terpadu_sec_v1');
        if (!raw) return false;
        const meta = JSON.parse(raw);
        return Boolean(meta && meta.enabled === true);
    } catch (e) {
        return false;
    }
}

async function offloadDataUrlToLocalMedia(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return dataUrl;
    if (typeof isWebIdbModeActive === 'function' && isWebIdbModeActive()) return dataUrl;
    if (typeof isLocalhostDiskApiCandidate === 'function' && !isLocalhostDiskApiCandidate()) return dataUrl;
    if (typeof diskSyncRuntime === 'object' && !diskSyncRuntime.diskAvailable) return dataUrl;
    if (_isVaultEncryptionActiveForMedia()) return dataUrl;
    try {
        const res = await fetch('/api/media', {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: dataUrl
        });
        if (!res.ok) return dataUrl;
        const info = await res.json().catch(() => null);
        if (info && info.ok && typeof info.url === 'string' && info.url.trim()) {
            return info.url.trim();
        }
    } catch (e) {}
    return dataUrl;
}

function countInlineBase64PhotosInState(stateObj = appState) {
    let count = 0;
    let approxBytes = 0;
    if (!stateObj || typeof stateObj !== 'object') return { count, approxBytes };
    const inspectUrl = (u) => {
        if (typeof u === 'string' && u.startsWith('data:image/') && u.length > 2048) {
            count++;
            approxBytes += Math.round((u.length * 3) / 4);
        }
    };
    (stateObj.transactions || []).forEach(tx => {
        (tx.photos || []).forEach(ph => inspectUrl(ph?.dataUrl));
        inspectUrl(tx?.pembandingan?.p1?.gambar);
        inspectUrl(tx?.pembandingan?.p2?.gambar);
    });
    (stateObj.meetings || []).forEach(m => {
        (m.photoGrid || []).forEach(sl => inspectUrl(sl?.dataUrl));
    });
    (stateObj.ekskulPeriods || []).forEach(per => {
        (per.photos || []).forEach(ph => inspectUrl(ph?.dataUrl));
        (per.certificates || []).forEach(ph => inspectUrl(ph?.dataUrl));
    });
    (stateObj.listrikPeriods || []).forEach(per => {
        (per.strukPhotos || []).forEach(ph => inspectUrl(ph?.dataUrl));
    });
    (stateObj.maintenancePackages || []).forEach(pkg => {
        (pkg.photos || []).forEach(ph => inspectUrl(ph?.dataUrl));
    });
    (stateObj.transporItems || []).forEach(tr => inspectUrl(tr?.visumStamp));
    return { count, approxBytes };
}

async function migrateInlinePhotosToMediaFolder(silent = false) {
    if (typeof isWebIdbModeActive === 'function' && isWebIdbModeActive()) {
        if (!silent) toast('Mode Web (Cloudflare): foto tersimpan otomatis & privat di IndexedDB browser sehingga tidak perlu dipindah ke folder lokal.', 'info');
        return 0;
    }
    if (typeof isLocalhostDiskApiCandidate === 'function' && !isLocalhostDiskApiCandidate()) {
        if (!silent) toast('Server lokal belum aktif. Buka aplikasi lewat peluncur SPJ BOS Terpadu.', 'error');
        return 0;
    }
    if (_isVaultEncryptionActiveForMedia()) {
        if (!silent) toast('Brankas Enkripsi AES-256 aktif: foto tetap disimpan terenkripsi di dalam brankas.', 'info');
        return 0;
    }

    let moved = 0;
    const convertField = async (holder, prop) => {
        const val = holder?.[prop];
        if (typeof val === 'string' && val.startsWith('data:image/') && val.length > 2048) {
            const url = await offloadDataUrlToLocalMedia(val);
            if (url && !url.startsWith('data:image/')) {
                holder[prop] = url;
                moved++;
            }
        }
    };

    const migrateWorkspaceObj = async (ws) => {
        if (!ws || typeof ws !== 'object') return;
        for (const tx of (ws.transactions || [])) {
            for (const ph of (tx.photos || [])) await convertField(ph, 'dataUrl');
            if (tx.pembandingan?.p1) await convertField(tx.pembandingan.p1, 'gambar');
            if (tx.pembandingan?.p2) await convertField(tx.pembandingan.p2, 'gambar');
        }
        for (const m of (ws.meetings || [])) {
            for (const sl of (m.photoGrid || [])) await convertField(sl, 'dataUrl');
        }
        for (const per of (ws.ekskulPeriods || [])) {
            for (const ph of (per.photos || [])) await convertField(ph, 'dataUrl');
            for (const ph of (per.certificates || [])) await convertField(ph, 'dataUrl');
        }
        for (const per of (ws.listrikPeriods || [])) {
            for (const ph of (per.strukPhotos || [])) await convertField(ph, 'dataUrl');
        }
        for (const pkg of (ws.maintenancePackages || [])) {
            for (const ph of (pkg.photos || [])) await convertField(ph, 'dataUrl');
        }
        for (const tr of (ws.transporItems || [])) {
            await convertField(tr, 'visumStamp');
        }
    };

    await migrateWorkspaceObj(appState);
    if (appState?.fiscalWorkspaces && typeof appState.fiscalWorkspaces === 'object') {
        for (const yr of Object.keys(appState.fiscalWorkspaces)) {
            await migrateWorkspaceObj(appState.fiscalWorkspaces[yr]);
        }
    }

    if (moved > 0) {
        saveState();
        if (typeof flushDiskAutoSaveQueue === 'function') {
            await flushDiskAutoSaveQueue();
        }
        if (!silent) {
            toast(`${moved} foto dokumentasi berhasil dipindahkan ke folder data_lokal/media/ — database JSON kini jauh lebih ringan!`, 'success');
        }
    } else if (!silent) {
        toast('Seluruh foto dokumentasi sudah tersimpan optimal di folder data_lokal/media/ (tidak ada Base64 besar tersisa).', 'info');
    }
    await refreshDiskSnapshotsModalList();
    return moved;
}

async function _fetchMediaPathAsDataUrl(relUrl, cacheMap) {
    if (!relUrl || typeof relUrl !== 'string' || relUrl.startsWith('data:')) return relUrl;
    if (cacheMap.has(relUrl)) return cacheMap.get(relUrl);
    try {
        const fetchUrl = relUrl.startsWith('/') || relUrl.startsWith('http') ? relUrl : ('/' + relUrl.replace(/^\.?\//, ''));
        const res = await fetch(fetchUrl, { cache: 'force-cache' });
        if (!res.ok) return relUrl;
        const blob = await res.blob();
        const dUrl = await new Promise((resolve) => {
            const fr = new FileReader();
            fr.onload = () => resolve(typeof fr.result === 'string' ? fr.result : relUrl);
            fr.onerror = () => resolve(relUrl);
            fr.readAsDataURL(blob);
        });
        cacheMap.set(relUrl, dUrl);
        return dUrl;
    } catch (e) {
        return relUrl;
    }
}

async function hydrateExternalMediaInStateClone(sourceState) {
    const baseSrc = typeof buildPersistableState === 'function' ? buildPersistableState(sourceState) : sourceState;
    const cloned = JSON.parse(JSON.stringify(baseSrc || {}));
    const cache = new Map();
    const hydrateField = async (holder, prop) => {
        const v = holder?.[prop];
        if (!v || typeof v !== 'string') return;
        if (v.startsWith('data:')) return;
        if (typeof resolveWebIdbMediaAsDataUrl === 'function' && (v.startsWith('idb-media://') || v.startsWith('blob:'))) {
            const dUrl = await resolveWebIdbMediaAsDataUrl(v, cache);
            if (dUrl) holder[prop] = dUrl;
            return;
        }
        if (v.includes('data_lokal/media/') || v.startsWith('/media/')) {
            holder[prop] = await _fetchMediaPathAsDataUrl(v, cache);
        }
    };
    const hydrateWs = async (ws) => {
        if (!ws || typeof ws !== 'object') return;
        for (const tx of (ws.transactions || [])) {
            for (const ph of (tx.photos || [])) await hydrateField(ph, 'dataUrl');
            if (tx.pembandingan?.p1) await hydrateField(tx.pembandingan.p1, 'gambar');
            if (tx.pembandingan?.p2) await hydrateField(tx.pembandingan.p2, 'gambar');
        }
        for (const m of (ws.meetings || [])) {
            for (const sl of (m.photoGrid || [])) await hydrateField(sl, 'dataUrl');
        }
        for (const per of (ws.ekskulPeriods || [])) {
            for (const ph of (per.photos || [])) await hydrateField(ph, 'dataUrl');
        }
        for (const pkg of (ws.maintenancePackages || [])) {
            for (const ph of (pkg.photos || [])) await hydrateField(ph, 'dataUrl');
        }
        for (const tr of (ws.transporItems || [])) {
            await hydrateField(tr, 'visumStamp');
        }
    };
    await hydrateWs(cloned);
    if (cloned.fiscalWorkspaces && typeof cloned.fiscalWorkspaces === 'object') {
        for (const yr of Object.keys(cloned.fiscalWorkspaces)) {
            await hydrateWs(cloned.fiscalWorkspaces[yr]);
        }
    }
    return cloned;
}

// -------------------- TITIK PULIH OTOMATIS (ROLLING SNAPSHOTS) --------------------

async function createAutoDiskSnapshot(label = 'Titik Pulih Otomatis') {
    if (typeof flushStatePersistNow === 'function') flushStatePersistNow();
    if (typeof isWebIdbModeActive === 'function' && isWebIdbModeActive()) {
        return typeof createWebIdbSnapshot === 'function' ? await createWebIdbSnapshot(label) : null;
    }
    if (typeof isLocalhostDiskApiCandidate === 'function' && !isLocalhostDiskApiCandidate()) return null;
    if (typeof diskSyncRuntime === 'object' && !diskSyncRuntime.diskAvailable) return null;
    try {
        const res = await fetch('/api/snapshots', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ label: String(label || 'Titik Pulih Otomatis') })
        });
        if (!res.ok) return null;
        return await res.json().catch(() => null);
    } catch (e) {
        return null;
    }
}

async function ensureDailyBootSnapshot() {
    const isWeb = typeof isWebIdbModeActive === 'function' && isWebIdbModeActive();
    if (!isWeb && (typeof isLocalhostDiskApiCandidate === 'function' && !isLocalhostDiskApiCandidate())) return;
    if (!isWeb && typeof diskSyncRuntime === 'object' && !diskSyncRuntime.diskAvailable) return;
    try {
        const today = new Date().toISOString().slice(0, 10);
        const key = isWeb ? 'spj_bos_daily_websnap_date' : 'spj_bos_daily_snap_date';
        if (localStorage.getItem(key) === today) return;
        const created = await createAutoDiskSnapshot(`Cadangan Harian ${today}`);
        if (created && created.ok) {
            localStorage.setItem(key, today);
        }
    } catch (e) {}
}

function _fmtSnapEpochId(epochSec) {
    if (!epochSec) return '-';
    const d = new Date(Number(epochSec) * 1000);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ' • ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

async function openDiskSnapshotsModal() {
    const modal = document.getElementById('modal-disk-snapshots');
    if (!modal) {
        if (typeof showDiskStorageInfoToast === 'function') showDiskStorageInfoToast();
        return;
    }
    modal.classList.remove('hidden');
    await refreshDiskSnapshotsModalList();
}

async function refreshDiskSnapshotsModalList() {
    const tbody = document.getElementById('disk-snapshots-tbody');
    const statDb = document.getElementById('snap-stat-db-size');
    const statMedia = document.getElementById('snap-stat-media-info');
    const statOffline = document.getElementById('snap-stat-offline-mode');
    const inlineBanner = document.getElementById('snap-inline-migrate-banner');
    if (!tbody) return;

    if (statOffline) {
        const ready = Boolean(window.__OFFLINE_VENDOR_READY);
        statOffline.textContent = ready ? 'Aktif (9/9 Library Lokal)' : 'Mode CDN Internet';
        statOffline.className = ready ? 'text-sm font-extrabold text-emerald-700 mt-0.5' : 'text-sm font-extrabold text-amber-700 mt-0.5';
    }

    const isWebMode = typeof isWebIdbModeActive === 'function' && isWebIdbModeActive();
    const inlineInfo = countInlineBase64PhotosInState(appState);
    if (inlineBanner) {
        if (!isWebMode && inlineInfo.count > 0 && !_isVaultEncryptionActiveForMedia()) {
            inlineBanner.classList.remove('hidden');
            const lbl = document.getElementById('snap-inline-photo-desc');
            if (lbl) {
                lbl.textContent = `Terdeteksi ${inlineInfo.count} foto Base64 (~${formatByteSizeId(inlineInfo.approxBytes)}) masih menempel di dalam database JSON. Pindahkan ke folder data_lokal/media/ agar simpan-otomatis jauh lebih cepat.`;
            }
        } else {
            inlineBanner.classList.add('hidden');
        }
    }

    if (isWebMode && typeof listWebIdbSnapshots === 'function') {
        try {
            const mediaStats = typeof getWebIdbMediaStats === 'function'
                ? await getWebIdbMediaStats().catch(() => ({ count: 0, bytes: 0 }))
                : { count: inlineInfo.count, bytes: inlineInfo.approxBytes };
            if (statDb) statDb.textContent = formatByteSizeId(diskSyncRuntime?.lastSavedBytes || 0);
            if (statMedia) statMedia.textContent = `${mediaStats.count || 0} Foto (${formatByteSizeId(mediaStats.bytes || 0)})`;
            const dbSub = document.getElementById('snap-stat-db-sub');
            const mediaSub = document.getElementById('snap-stat-media-sub');
            if (dbSub) dbSub.textContent = 'IndexedDB Browser (Teks JSON Ringan, Bebas Duplikasi)';
            if (mediaSub) mediaSub.textContent = 'Binary Blob terpisah di store media IndexedDB';
            const snaps = await listWebIdbSnapshots();
            if (snaps.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-500">Mode Web Aman (IndexedDB Browser): Belum ada titik pulih. Klik <strong>"+ Buat Titik Pulih Sekarang"</strong> di atas.</td></tr>';
                return;
            }
            tbody.innerHTML = snaps.map((s, idx) => `
                <tr class="hover:bg-slate-50">
                    <td class="py-2.5 px-3 font-semibold text-slate-800">
                        <div class="flex items-center gap-2">
                            <span class="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono text-[10px] font-bold text-emerald-700">#${idx + 1}</span>
                            <span class="capitalize">${esc(s.label || s.id)}</span>
                        </div>
                    </td>
                    <td class="py-2.5 px-3 text-slate-600 whitespace-nowrap">${esc(_fmtSnapEpochId(s.createdEpoch))}</td>
                    <td class="py-2.5 px-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">${esc(formatByteSizeId(s.bytes || 0))}</td>
                    <td class="py-2.5 px-3 text-center whitespace-nowrap">
                        <button type="button" onclick="restoreDiskSnapshotById('${esc(s.id)}')" class="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-[#0d5da6] font-bold text-[11px] cursor-pointer transition">
                            <i class="fa-solid fa-clock-rotate-left mr-1"></i>Pulihkan
                        </button>
                    </td>
                </tr>`).join('');
            return;
        } catch (err) {
            tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-500">Gagal membaca riwayat titik pulih IndexedDB browser.</td></tr>';
            return;
        }
    }

    try {
        const res = await fetch('/api/snapshots', { cache: 'no-store' });
        if (!res.ok) throw new Error('Endpoint /api/snapshots belum tersedia.');
        const data = await res.json();
        if (statDb) statDb.textContent = formatByteSizeId(data.dbBytes || diskSyncRuntime?.lastSavedBytes || 0);
        if (statMedia) statMedia.textContent = `${data.mediaCount || 0} Foto (${formatByteSizeId(data.mediaBytes || 0)})`;

        const snaps = Array.isArray(data.snapshots) ? data.snapshots : [];
        if (snaps.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-slate-500">Belum ada titik pulih tersimpan. Klik <strong>"+ Buat Titik Pulih Sekarang"</strong> di atas.</td></tr>';
            return;
        }
        tbody.innerHTML = snaps.map((s, idx) => `
            <tr class="hover:bg-slate-50">
                <td class="py-2.5 px-3 font-semibold text-slate-800">
                    <div class="flex items-center gap-2">
                        <span class="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-bold text-slate-600">#${idx + 1}</span>
                        <span class="capitalize">${esc(s.label || s.id)}</span>
                    </div>
                </td>
                <td class="py-2.5 px-3 text-slate-600 whitespace-nowrap">${esc(_fmtSnapEpochId(s.createdEpoch))}</td>
                <td class="py-2.5 px-3 text-right font-mono font-semibold text-slate-700 whitespace-nowrap">${esc(formatByteSizeId(s.bytes || 0))}</td>
                <td class="py-2.5 px-3 text-center whitespace-nowrap">
                    <button type="button" onclick="restoreDiskSnapshotById('${esc(s.id)}')" class="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-[#0d5da6] font-bold text-[11px] cursor-pointer transition">
                        <i class="fa-solid fa-clock-rotate-left mr-1"></i>Pulihkan
                    </button>
                </td>
            </tr>`).join('');
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-slate-500">Jalankan aplikasi melalui peluncur <strong>SPJ_BOS_Terpadu.exe</strong> / <strong>Buka_SPJ_BOS.bat</strong> untuk mengaktifkan fitur Titik Pulih Harddisk.</td></tr>`;
    }
}

async function createManualSnapshotFromModal() {
    if (typeof flushDiskAutoSaveQueue === 'function') await flushDiskAutoSaveQueue();
    const res = await createAutoDiskSnapshot('Titik Pulih Manual Operator');
    if (res && res.ok) {
        const where = (typeof isWebIdbModeActive === 'function' && isWebIdbModeActive())
            ? 'IndexedDB browser'
            : 'data_lokal/snapshots/';
        toast(`Titik pulih baru berhasil disimpan di ${where}!`, 'success');
        await refreshDiskSnapshotsModalList();
    } else {
        toast('Gagal membuat titik pulih. Periksa penyimpanan browser atau server lokal.', 'error');
    }
}

async function restoreDiskSnapshotById(snapId) {
    if (!snapId) return;
    const okConfirm = window.confirm('Pulihkan seluruh data aplikasi ke Titik Pulih ini?\n\nTenang: kondisi data Anda saat ini juga akan dicadangkan otomatis sebelum pemulihan dijalankan.');
    if (!okConfirm) return;
    if (typeof isWebIdbModeActive === 'function' && isWebIdbModeActive() && typeof restoreWebIdbSnapshotById === 'function') {
        try {
            await restoreWebIdbSnapshotById(snapId);
            initAllViews();
            if (typeof renderDualUploadStatusPills === 'function') renderDualUploadStatusPills();
            await refreshDiskSnapshotsModalList();
            closeModal('modal-disk-snapshots');
            toast('Data berhasil dipulihkan dari Titik Pulih IndexedDB!', 'success');
        } catch (err) {
            toast('Gagal memulihkan Titik Pulih Web: ' + (err?.message || err), 'error');
        }
        return;
    }
    try {
        const res = await fetch('/api/snapshots/restore', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: snapId })
        });
        const info = await res.json().catch(() => ({}));
        if (!res.ok || !info.ok) throw new Error(info.error || 'Gagal memulihkan snapshot.');

        const dbRes = await fetch('/api/db', { cache: 'no-store' });
        const restoredObj = await dbRes.json();
        if (restoredObj && restoredObj.__encrypted === true) {
            window.location.reload();
            return;
        }
        appState = sanitizeState(restoredObj);
        appState._diskSavedAt = Date.now();
        try {
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            localStorage.setItem(STORAGE_KEY, compact);
        } catch (e) {}
        initAllViews();
        if (typeof renderDualUploadStatusPills === 'function') renderDualUploadStatusPills();
        await refreshDiskSnapshotsModalList();
        closeModal('modal-disk-snapshots');
        toast('Data berhasil dipulihkan dari Titik Pulih yang dipilih!', 'success');
    } catch (err) {
        toast('Gagal memulihkan Titik Pulih: ' + (err?.message || err), 'error');
    }
}
