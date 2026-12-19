// ==================== ADAPTOR PENYIMPANAN WEB (INDEXEDDB + SNAPSHOT BROWSER) ====================
// Aktif otomatis di mode Cloudflare Workers / Web HTTPS (atau saat server disk lokal tidak tersedia),
// sehingga aplikasi tetap bebas batas 5 MB localStorage & 100% privat di browser pengguna.

const WEB_IDB_NAME = 'spj_bos_terpadu_web_v1';
const WEB_IDB_VERSION = 1;
const WEB_IDB_KV_STORE = 'kv';
const WEB_IDB_SNAP_STORE = 'snapshots';
const WEB_IDB_MAX_SNAPSHOTS = 10;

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
            const rawStr = webIdbRuntime.pendingPayload;
            webIdbRuntime.pendingPayload = null;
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
                const seed = JSON.stringify(appState);
                webIdbRuntime.lastSavedBytes = new Blob([seed]).size;
                diskSyncRuntime.lastSavedBytes = webIdbRuntime.lastSavedBytes;
                scheduleWebIdbSave(seed);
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
        const localTs = Number(localParsed?._diskSavedAt) || 0;
        const shouldAdopt = !localRaw || !localParsed || idbTs > localTs;

        if (shouldAdopt && idbObj && (idbObj.school || Array.isArray(idbObj.transactions) || Array.isArray(idbObj.drafts))) {
            appState = sanitizeState(idbObj);
            appState._diskSavedAt = idbTs || Date.now();
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {
                diskSyncRuntime.localQuotaExceeded = true;
            }
            restored = true;
        } else if (localParsed && localTs > idbTs) {
            scheduleWebIdbSave(JSON.stringify(appState));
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
            rawJson = JSON.stringify(appState);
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
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
    return true;
}
