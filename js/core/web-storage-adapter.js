// ==================== ADAPTOR PENYIMPANAN WEB (INDEXEDDB + SNAPSHOT BROWSER) ====================
// Aktif otomatis di mode Cloudflare Workers / Web HTTPS (atau saat server disk lokal tidak tersedia),
// sehingga aplikasi tetap bebas batas 5 MB localStorage & 100% privat di browser pengguna.

const WEB_IDB_NAME = 'spj_bos_terpadu_web_v1';
const WEB_IDB_VERSION = 2;
const WEB_IDB_KV_STORE = 'kv';
const WEB_IDB_SNAP_STORE = 'snapshots';
const WEB_IDB_MEDIA_STORE = 'media';
const WEB_IDB_MAX_SNAPSHOTS = 10;
const WEB_IDB_MEDIA_PREFIX = 'idb-media://';
const WEB_IDB_INLINE_THRESHOLD = 2048;

const _webIdbRefToBlobUrl = new Map();
const _webIdbBlobUrlToRef = new Map();

const webIdbRuntime = {
    available: false,
    dbPromise: null,
    timer: null,
    inFlight: false,
    pendingPayload: null,
    lastSavedBytes: 0,
    lastSavedAt: ''
};

function isWebIdbModeActive() {
    return typeof diskSyncRuntime === 'object' && diskSyncRuntime.storageMode === 'web-idb';
}

function isIndexedDbSupported() {
    try {
        return typeof indexedDB !== 'undefined' && indexedDB !== null;
    } catch (e) {
        return false;
    }
}

function openSpjWebIdb() {
    if (!isIndexedDbSupported()) return Promise.reject(new Error('IndexedDB tidak tersedia di browser ini.'));
    if (webIdbRuntime.dbPromise) return webIdbRuntime.dbPromise;
    webIdbRuntime.dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(WEB_IDB_NAME, WEB_IDB_VERSION);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(WEB_IDB_KV_STORE)) {
                db.createObjectStore(WEB_IDB_KV_STORE);
            }
            if (!db.objectStoreNames.contains(WEB_IDB_SNAP_STORE)) {
                db.createObjectStore(WEB_IDB_SNAP_STORE, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(WEB_IDB_MEDIA_STORE)) {
                db.createObjectStore(WEB_IDB_MEDIA_STORE, { keyPath: 'hash' });
            }
        };
        req.onsuccess = () => {
            webIdbRuntime.available = true;
            resolve(req.result);
        };
        req.onerror = () => {
            webIdbRuntime.dbPromise = null;
            reject(req.error || new Error('Gagal membuka IndexedDB.'));
        };
    });
    return webIdbRuntime.dbPromise;
}

async function webIdbGet(key) {
    const db = await openSpjWebIdb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(WEB_IDB_KV_STORE, 'readonly');
        const req = tx.objectStore(WEB_IDB_KV_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
    });
}

async function webIdbSet(key, value) {
    const db = await openSpjWebIdb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(WEB_IDB_KV_STORE, 'readwrite');
        tx.objectStore(WEB_IDB_KV_STORE).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
    });
}

async function syncSecMetaToWebIdb(metaObj) {
    if (!isIndexedDbSupported()) return false;
    try {
        await webIdbSet('sec_meta', JSON.stringify(metaObj || { enabled: false }));
        return true;
    } catch (e) {
        return false;
    }
}

// -------------------- STORE MEDIA BINARY BLOB (ANTI-BLOAT MODE WEB) --------------------

function _webIdbHashDataUrl(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    const len = str.length;
    const step = len > 4096 ? Math.floor(len / 2048) : 1;
    for (let i = 0; i < len; i += step) {
        const c = str.charCodeAt(i);
        h1 ^= c;
        h1 = Math.imul(h1, 0x01000193) >>> 0;
        h2 ^= (c + (i & 0xff));
        h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}_${len.toString(16)}`;
}

function _dataUrlToBlobSync(dataUrl) {
    const comma = dataUrl.indexOf(',');
    if (comma < 0) return null;
    const header = dataUrl.slice(0, comma);
    const mimeMatch = header.match(/^data:([^;]+);base64$/i);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const b64 = dataUrl.slice(comma + 1);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
}

function _blobToDataUrlAsync(blob) {
    return new Promise((resolve) => {
        const fr = new FileReader();
        fr.onload = () => resolve(typeof fr.result === 'string' ? fr.result : '');
        fr.onerror = () => resolve('');
        fr.readAsDataURL(blob);
    });
}

async function putWebIdbMediaDataUrl(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) return dataUrl;
    if (dataUrl.length <= WEB_IDB_INLINE_THRESHOLD) return dataUrl;
    const hash = _webIdbHashDataUrl(dataUrl);
    const refUrl = `${WEB_IDB_MEDIA_PREFIX}${hash}`;
    const blob = _dataUrlToBlobSync(dataUrl);
    if (!blob) return dataUrl;
    const db = await openSpjWebIdb();
    await new Promise((resolve, reject) => {
        const tx = db.transaction(WEB_IDB_MEDIA_STORE, 'readwrite');
        tx.objectStore(WEB_IDB_MEDIA_STORE).put({
            hash,
            blob,
            mime: blob.type || 'image/jpeg',
            bytes: blob.size,
            updatedAt: Date.now()
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
    });
    return refUrl;
}

async function getWebIdbMediaRecord(refUrl) {
    if (!refUrl || typeof refUrl !== 'string' || !refUrl.startsWith(WEB_IDB_MEDIA_PREFIX)) return null;
    const hash = refUrl.slice(WEB_IDB_MEDIA_PREFIX.length);
    if (!hash) return null;
    const db = await openSpjWebIdb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(WEB_IDB_MEDIA_STORE, 'readonly');
        const req = tx.objectStore(WEB_IDB_MEDIA_STORE).get(hash);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
    });
}

async function resolveWebIdbMediaAsDataUrl(urlOrBlob, cacheMap = null) {
    if (!urlOrBlob || typeof urlOrBlob !== 'string') return '';
    if (urlOrBlob.startsWith('data:')) return urlOrBlob;
    const refUrl = urlOrBlob.startsWith('blob:') ? (_webIdbBlobUrlToRef.get(urlOrBlob) || '') : urlOrBlob;
    if (!refUrl || !refUrl.startsWith(WEB_IDB_MEDIA_PREFIX)) return urlOrBlob;
    if (cacheMap && cacheMap.has(refUrl)) return cacheMap.get(refUrl);
    try {
        const rec = await getWebIdbMediaRecord(refUrl);
        if (!rec || !rec.blob) return '';
        const dUrl = await _blobToDataUrlAsync(rec.blob);
        if (dUrl && cacheMap) cacheMap.set(refUrl, dUrl);
        return dUrl;
    } catch (e) {
        return '';
    }
}

async function getWebIdbMediaStats() {
    if (!isIndexedDbSupported()) return { count: 0, bytes: 0 };
    const db = await openSpjWebIdb();
    if (!db.objectStoreNames.contains(WEB_IDB_MEDIA_STORE)) return { count: 0, bytes: 0 };
    return new Promise((resolve) => {
        const tx = db.transaction(WEB_IDB_MEDIA_STORE, 'readonly');
        const req = tx.objectStore(WEB_IDB_MEDIA_STORE).getAll();
        req.onsuccess = () => {
            const rows = Array.isArray(req.result) ? req.result : [];
            const bytes = rows.reduce((s, r) => s + (Number(r?.bytes) || Number(r?.blob?.size) || 0), 0);
            resolve({ count: rows.length, bytes });
        };
        req.onerror = () => resolve({ count: 0, bytes: 0 });
    });
}

async function _transformWebMediaRefs(ws, fn) {
    if (!ws || typeof ws !== 'object') return;
    const visit = async (holder, prop) => {
        if (!holder || typeof holder[prop] !== 'string') return;
        const nextVal = await fn(holder[prop]);
        if (nextVal && nextVal !== holder[prop]) holder[prop] = nextVal;
    };
    for (const tx of (ws.transactions || [])) {
        for (const ph of (tx.photos || [])) await visit(ph, 'dataUrl');
        if (tx.pembandingan?.p1) await visit(tx.pembandingan.p1, 'gambar');
        if (tx.pembandingan?.p2) await visit(tx.pembandingan.p2, 'gambar');
    }
    for (const m of (ws.meetings || [])) {
        for (const sl of (m.photoGrid || [])) await visit(sl, 'dataUrl');
    }
    for (const per of (ws.ekskulPeriods || [])) {
        for (const ph of (per.photos || [])) await visit(ph, 'dataUrl');
        for (const ph of (per.certificates || [])) await visit(ph, 'dataUrl');
    }
    for (const per of (ws.listrikPeriods || [])) {
        for (const ph of (per.strukPhotos || [])) await visit(ph, 'dataUrl');
    }
    for (const pkg of (ws.maintenancePackages || [])) {
        for (const ph of (pkg.photos || [])) await visit(ph, 'dataUrl');
    }
    for (const tr of (ws.transporItems || [])) {
        await visit(tr, 'visumStamp');
    }
}

async function dehydrateWebIdbPhotosInJsonString(rawStr) {
    if (!rawStr || typeof rawStr !== 'string') return rawStr;
    if (!rawStr.includes('data:image/') && !rawStr.includes('blob:')) return rawStr;
    let obj = null;
    try { obj = JSON.parse(rawStr); } catch (e) { return rawStr; }
    if (!obj || obj.__encrypted === true) return rawStr;

    const convert = async (val) => {
        if (val.startsWith('blob:')) return _webIdbBlobUrlToRef.get(val) || val;
        if (val.startsWith('data:image/') && val.length > WEB_IDB_INLINE_THRESHOLD) {
            try { return await putWebIdbMediaDataUrl(val); } catch (e) { return val; }
        }
        return val;
    };
    await _transformWebMediaRefs(obj, convert);
    if (obj.fiscalWorkspaces && typeof obj.fiscalWorkspaces === 'object') {
        for (const yr of Object.keys(obj.fiscalWorkspaces)) {
            await _transformWebMediaRefs(obj.fiscalWorkspaces[yr], convert);
        }
    }
    return JSON.stringify(obj);
}

async function hydrateWebIdbBlobUrlsInState(stateObj) {
    if (!stateObj || typeof stateObj !== 'object') return;
    const toBlobUrl = async (val) => {
        if (!val.startsWith(WEB_IDB_MEDIA_PREFIX)) return val;
        if (_webIdbRefToBlobUrl.has(val)) return _webIdbRefToBlobUrl.get(val);
        try {
            const rec = await getWebIdbMediaRecord(val);
            if (!rec || !rec.blob) return '';
            const objUrl = URL.createObjectURL(rec.blob);
            _webIdbRefToBlobUrl.set(val, objUrl);
            _webIdbBlobUrlToRef.set(objUrl, val);
            return objUrl;
        } catch (e) {
            return '';
        }
    };
    await _transformWebMediaRefs(stateObj, toBlobUrl);
    if (stateObj.fiscalWorkspaces && typeof stateObj.fiscalWorkspaces === 'object') {
        for (const yr of Object.keys(stateObj.fiscalWorkspaces)) {
            await _transformWebMediaRefs(stateObj.fiscalWorkspaces[yr], toBlobUrl);
        }
    }
}

async function flushWebIdbSaveQueue() {
    if (webIdbRuntime.inFlight || webIdbRuntime.pendingPayload === null) return;
    if (!isIndexedDbSupported()) {
        webIdbRuntime.pendingPayload = null;
        return;
    }
    webIdbRuntime.inFlight = true;
    updateHeaderDiskStatusUI('saving');
    try {
        while (webIdbRuntime.pendingPayload !== null) {
            const incomingStr = webIdbRuntime.pendingPayload;
            webIdbRuntime.pendingPayload = null;
            const rawStr = await dehydrateWebIdbPhotosInJsonString(incomingStr);
            await webIdbSet('db', rawStr);
            const savedAt = new Date().toISOString();
            await webIdbSet('saved_at', savedAt);
            webIdbRuntime.lastSavedBytes = new Blob([rawStr]).size;
            webIdbRuntime.lastSavedAt = savedAt;
            if (typeof diskSyncRuntime === 'object') {
                diskSyncRuntime.lastSavedBytes = webIdbRuntime.lastSavedBytes;
                diskSyncRuntime.lastSavedAt = savedAt;
                diskSyncRuntime.storageMode = 'web-idb';
            }
            updateHeaderDiskStatusUI('web_saved');
        }
    } catch (e) {
        updateHeaderDiskStatusUI('browser_only');
    } finally {
        webIdbRuntime.inFlight = false;
    }
}

function scheduleWebIdbSave(rawJsonStr) {
    if (!rawJsonStr || !isIndexedDbSupported()) return;
    webIdbRuntime.pendingPayload = rawJsonStr;
    if (webIdbRuntime.timer) clearTimeout(webIdbRuntime.timer);
    webIdbRuntime.timer = setTimeout(() => {
        webIdbRuntime.timer = null;
        flushWebIdbSaveQueue();
    }, 300);
}

async function tryRestoreFromWebIdbOnBoot() {
    if (!isIndexedDbSupported()) {
        updateHeaderDiskStatusUI('browser_only', 'Memori Browser');
        return false;
    }
    if (typeof diskSyncRuntime === 'object') {
        diskSyncRuntime.diskAvailable = false;
        diskSyncRuntime.storageMode = 'web-idb';
    }
    let restored = false;
    try {
        await openSpjWebIdb();

        // 1. Pulihkan metadata brankas jika localStorage sempat dibersihkan
        let localSecRaw = null;
        try { localSecRaw = localStorage.getItem(SEC_META_KEY); } catch (e) {}
        if (!localSecRaw) {
            const idbSecRaw = await webIdbGet('sec_meta');
            if (idbSecRaw) {
                const diskMeta = JSON.parse(idbSecRaw);
                if (diskMeta && diskMeta.enabled === true && diskMeta.salt && diskMeta.wrappedDek) {
                    try { localStorage.setItem(SEC_META_KEY, idbSecRaw); } catch (e) {}
                    document.body.classList.add('vault-locked');
                }
            }
        }

        // 2. Pulihkan database utama dari IndexedDB
        const idbRaw = await webIdbGet('db');
        if (!idbRaw) {
            if (!document.body.classList.contains('vault-locked') && typeof appState === 'object' && appState) {
                const curRich = typeof computeStateRichness === 'function' ? computeStateRichness(appState) : { isDefaultSeed: false };
                if (!curRich.isDefaultSeed) {
                    const seed = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
                    webIdbRuntime.lastSavedBytes = new Blob([seed]).size;
                    diskSyncRuntime.lastSavedBytes = webIdbRuntime.lastSavedBytes;
                    scheduleWebIdbSave(seed);
                }
            } else {
                const existingEnc = localStorage.getItem(STORAGE_KEY);
                if (existingEnc) {
                    webIdbRuntime.lastSavedBytes = new Blob([existingEnc]).size;
                    diskSyncRuntime.lastSavedBytes = webIdbRuntime.lastSavedBytes;
                    scheduleWebIdbSave(existingEnc);
                }
            }
            updateHeaderDiskStatusUI('web_saved');
            return false;
        }

        const idbObj = JSON.parse(idbRaw || '{}');
        webIdbRuntime.lastSavedBytes = new Blob([idbRaw]).size;
        diskSyncRuntime.lastSavedBytes = webIdbRuntime.lastSavedBytes;
        updateHeaderDiskStatusUI('web_saved');

        if (idbObj && idbObj.__encrypted === true) {
            window.__diskEncryptedEnvelope = idbObj;
            if (!localStorage.getItem(STORAGE_KEY)) {
                try { localStorage.setItem(STORAGE_KEY, idbRaw); } catch (e) {}
            }
            return false;
        }
        if (document.body.classList.contains('vault-locked')) return false;

        const localRaw = localStorage.getItem(STORAGE_KEY);
        let localParsed = null;
        try { localParsed = localRaw ? JSON.parse(localRaw) : null; } catch (e) {}
        const idbTs = Number(idbObj?._diskSavedAt) || 0;
        const resolution = typeof decideBootStorageResolution === 'function'
            ? decideBootStorageResolution(localParsed, idbObj)
            : ((!localRaw || !localParsed || idbTs > (Number(localParsed?._diskSavedAt) || 0)) ? 'adopt_remote' : 'push_local');

        if (resolution === 'adopt_remote' && idbObj && (idbObj.school || Array.isArray(idbObj.transactions) || Array.isArray(idbObj.drafts))) {
            appState = sanitizeState(idbObj);
            appState._isDefaultSeed = false;
            appState._diskSavedAt = idbTs || Date.now();
            await hydrateWebIdbBlobUrlsInState(appState);
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            try {
                if (!compact.includes('"blob:') && compact.length < 3_500_000) localStorage.setItem(STORAGE_KEY, compact);
            } catch (e) {
                diskSyncRuntime.localQuotaExceeded = true;
            }
            restored = true;
        } else if (resolution === 'merge_remote_master_then_push' && localParsed) {
            if (!appState || appState._isDefaultSeed === true) {
                appState = sanitizeState(localParsed);
            }
            if (typeof mergeProtectedMasterData === 'function') {
                mergeProtectedMasterData(appState, idbObj);
            }
            appState._isDefaultSeed = false;
            appState._diskSavedAt = Math.max(Number(appState._diskSavedAt) || 0, idbTs) + 1;
            await hydrateWebIdbBlobUrlsInState(appState);
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            try {
                if (!compact.includes('"blob:') && compact.length < 3_500_000) localStorage.setItem(STORAGE_KEY, compact);
            } catch (e) {
                diskSyncRuntime.localQuotaExceeded = true;
            }
            scheduleWebIdbSave(compact);
            restored = true;
        } else if (resolution === 'push_local' && localParsed) {
            if (!appState || appState._isDefaultSeed === true) {
                appState = sanitizeState(localParsed);
            }
            appState._isDefaultSeed = false;
            const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            scheduleWebIdbSave(compact);
        }
    } catch (e) {
        updateHeaderDiskStatusUI('browser_only');
    }
    return restored;
}

// -------------------- TITIK PULIH OTOMATIS DI INDEXEDDB (MODE WEB) --------------------

async function listWebIdbSnapshots() {
    const db = await openSpjWebIdb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(WEB_IDB_SNAP_STORE, 'readonly');
        const req = tx.objectStore(WEB_IDB_SNAP_STORE).getAll();
        req.onsuccess = () => {
            const rows = Array.isArray(req.result) ? req.result : [];
            rows.sort((a, b) => (b.createdEpoch || 0) - (a.createdEpoch || 0));
            resolve(rows);
        };
        req.onerror = () => reject(req.error);
    });
}

async function createWebIdbSnapshot(label = 'Titik Pulih Otomatis') {
    if (!isIndexedDbSupported()) return null;
    try {
        await flushWebIdbSaveQueue();
        const db = await openSpjWebIdb();
        let rawJson = await webIdbGet('db');
        if (!rawJson && typeof appState === 'object' && appState) {
            const seed = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            rawJson = await dehydrateWebIdbPhotosInJsonString(seed);
        }
        if (!rawJson) return null;

        const nowMs = Date.now();
        const safeLabel = String(label || 'Titik Pulih Otomatis').trim();
        const slug = safeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) || 'snapshot';
        const snap = {
            id: `websnap_${nowMs}_${slug}`,
            label: safeLabel,
            createdEpoch: Math.floor(nowMs / 1000),
            bytes: new Blob([rawJson]).size,
            rawJson
        };

        await new Promise((resolve, reject) => {
            const tx = db.transaction(WEB_IDB_SNAP_STORE, 'readwrite');
            tx.objectStore(WEB_IDB_SNAP_STORE).put(snap);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });

        const all = await listWebIdbSnapshots();
        if (all.length > WEB_IDB_MAX_SNAPSHOTS) {
            const old = all.slice(WEB_IDB_MAX_SNAPSHOTS);
            await new Promise((resolve) => {
                const tx = db.transaction(WEB_IDB_SNAP_STORE, 'readwrite');
                const store = tx.objectStore(WEB_IDB_SNAP_STORE);
                old.forEach(item => store.delete(item.id));
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        }
        return { ok: true, id: snap.id, bytes: snap.bytes, createdEpoch: snap.createdEpoch };
    } catch (e) {
        return null;
    }
}

async function restoreWebIdbSnapshotById(snapId) {
    if (!snapId || !isIndexedDbSupported()) return false;
    const db = await openSpjWebIdb();
    const snap = await new Promise((resolve, reject) => {
        const tx = db.transaction(WEB_IDB_SNAP_STORE, 'readonly');
        const req = tx.objectStore(WEB_IDB_SNAP_STORE).get(snapId);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
    });
    if (!snap || !snap.rawJson) throw new Error('Snapshot tidak ditemukan di IndexedDB.');

    await createWebIdbSnapshot('Cadangan Sebelum Pemulihan');
    await webIdbSet('db', snap.rawJson);
    const parsed = JSON.parse(snap.rawJson);
    if (parsed && parsed.__encrypted === true) {
        try { localStorage.setItem(STORAGE_KEY, snap.rawJson); } catch (e) {}
        window.location.reload();
        return true;
    }
    appState = sanitizeState(parsed);
    appState._diskSavedAt = Date.now();
    await hydrateWebIdbBlobUrlsInState(appState);
    try {
        const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
        if (!compact.includes('"blob:') && compact.length < 3_500_000) localStorage.setItem(STORAGE_KEY, compact);
    } catch (e) {}
    return true;
}
