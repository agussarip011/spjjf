// ==================== SECURITY VAULT (PBKDF2-SHA256 + AES-256-GCM) ====================
function isWebCryptoAvailable() {
    return Boolean(window.crypto && window.crypto.subtle && typeof window.TextEncoder === 'function' && typeof window.TextDecoder === 'function');
}

function loadSecMeta() {
    try {
        const raw = localStorage.getItem(SEC_META_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) {
        return null;
    }
}

function saveSecMeta(meta) {
    localStorage.setItem(SEC_META_KEY, JSON.stringify(meta));
    if (typeof syncSecMetaToDisk === 'function') syncSecMetaToDisk(meta);
}

function clearSecMeta() {
    try { localStorage.removeItem(SEC_META_KEY); } catch (e) {}
    if (typeof syncSecMetaToDisk === 'function') syncSecMetaToDisk({ enabled: false });
}

function isSecurityVaultEnabled() {
    const meta = loadSecMeta();
    return Boolean(meta && meta.enabled === true);
}

function secBytesToB64(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const CHUNK = 0x8000;
    const parts = [];
    for (let i = 0; i < arr.length; i += CHUNK) {
        parts.push(String.fromCharCode.apply(null, arr.subarray(i, i + CHUNK)));
    }
    return btoa(parts.join(''));
}

function secB64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
    }
    return out;
}

async function secDeriveKek(secretStr, saltBytes, iterations = 150000) {
    const enc = new TextEncoder().encode(String(secretStr));
    const baseKey = await window.crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveKey']);
    return window.crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: saltBytes, iterations: iterations, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

async function secWrapRawDek(rawDekBytes, secretStr, iterations = 150000) {
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const kek = await secDeriveKek(secretStr, salt, iterations);
    const ctBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, kek, rawDekBytes);
    return { salt: secBytesToB64(salt), iv: secBytesToB64(iv), ct: secBytesToB64(new Uint8Array(ctBuf)) };
}

async function secUnwrapRawDek(wrapObj, secretStr, iterations = 150000) {
    if (!wrapObj || !wrapObj.salt || !wrapObj.iv || !wrapObj.ct) {
        throw new Error('Metadata kunci tidak valid.');
    }
    const salt = secB64ToBytes(wrapObj.salt);
    const iv = secB64ToBytes(wrapObj.iv);
    const ct = secB64ToBytes(wrapObj.ct);
    const kek = await secDeriveKek(secretStr, salt, iterations);
    const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, kek, ct);
    return new Uint8Array(plainBuf);
}

async function secImportDekKey(rawDekBytes) {
    return window.crypto.subtle.importKey(
        'raw',
        rawDekBytes,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

async function secEncryptStringWithKey(plainStr, aesKey) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const plainBytes = new TextEncoder().encode(plainStr);
    const ctBuf = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, aesKey, plainBytes);
    return { iv: secBytesToB64(iv), ct: secBytesToB64(new Uint8Array(ctBuf)) };
}

async function secDecryptStringWithKey(ivB64, ctB64, aesKey) {
    const iv = secB64ToBytes(ivB64);
    const ct = secB64ToBytes(ctB64);
    const plainBuf = await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, aesKey, ct);
    return new TextDecoder().decode(plainBuf);
}

function generateRecoveryKeyString() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rand = window.crypto.getRandomValues(new Uint8Array(20));
    const chars = [];
    for (let i = 0; i < 20; i++) {
        chars.push(alphabet[rand[i] % alphabet.length]);
    }
    return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}-${chars.slice(12, 16).join('')}-${chars.slice(16, 20).join('')}`;
}

function normalizeRecoveryKeyInput(str) {
    return String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function togglePasswordInputVisibility(inputId, btnEl) {
    const inp = document.getElementById(inputId);
    if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    const icon = btnEl ? btnEl.querySelector('i') : null;
    if (icon) {
        icon.className = show ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
    }
}

function enqueueEncryptedStateSave(jsonStr) {
    secVaultRuntime.pendingPlaintext = jsonStr;
    if (secVaultRuntime.isWriting) return secVaultRuntime.writePromise;
    secVaultRuntime.isWriting = true;
    secVaultRuntime.writePromise = (async () => {
        try {
            while (secVaultRuntime.pendingPlaintext !== null) {
                if (!secVaultRuntime.unlocked || !secVaultRuntime.dekKey) {
                    secVaultRuntime.pendingPlaintext = null;
                    break;
                }
                const dataToEncrypt = secVaultRuntime.pendingPlaintext;
                secVaultRuntime.pendingPlaintext = null;
                const activeKey = secVaultRuntime.dekKey;
                const enc = await secEncryptStringWithKey(dataToEncrypt, activeKey);
                const envelopeStr = JSON.stringify({ __encrypted: true, v: 1, alg: 'AES-256-GCM', iv: enc.iv, ct: enc.ct });
                window.__diskEncryptedEnvelope = JSON.parse(envelopeStr);
                try { localStorage.setItem(STORAGE_KEY, envelopeStr); } catch (qe) {
                    if (!(typeof diskSyncRuntime === 'object' && (diskSyncRuntime.diskAvailable || diskSyncRuntime.storageMode === 'web-idb'))) throw qe;
                }
                if (typeof scheduleDiskAutoSave === 'function') scheduleDiskAutoSave(envelopeStr);
            }
        } catch (e) {
            console.error('Security Vault save error:', e);
            if (e && e.name === 'QuotaExceededError') {
                toast('Penyimpanan lokal penuh (perkecil atau hapus gambar logo).', 'error');
            }
        } finally {
            secVaultRuntime.isWriting = false;
        }
    })();
    return secVaultRuntime.writePromise;
}

function getSecHostDescriptor() {
    const proto = window.location.protocol;
    const host = window.location.host || '';
    const hostname = window.location.hostname || '';
    const isLocalhost = (proto === 'http:' || proto === 'https:') && (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]');
    return { proto, host, hostname, isLocalhost, hasCrypto: isWebCryptoAvailable() };
}

function renderSecurityStatusUI() {
    const info = getSecHostDescriptor();
    const meta = loadSecMeta();
    const enabled = Boolean(meta && meta.enabled);

    if (enabled && secVaultRuntime.unlocked && appState?.school?.sekolah && meta.schoolHint !== appState.school.sekolah) {
        meta.schoolHint = appState.school.sekolah;
        try { saveSecMeta(meta); } catch (e) {}
    }

    const hdrBtn = document.getElementById('btn-header-lock');
    const hdrIcon = document.getElementById('header-lock-icon');
    const hdrLbl = document.getElementById('header-lock-label');
    if (hdrBtn && hdrIcon && hdrLbl) {
        if (enabled) {
            hdrBtn.className = 'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold cursor-pointer transition';
            hdrIcon.className = 'fa-solid fa-lock text-amber-600';
            hdrLbl.textContent = 'Kunci';
            hdrBtn.title = 'Kunci Aplikasi Sekarang';
        } else {
            hdrBtn.className = 'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition';
            hdrIcon.className = 'fa-solid fa-shield-halved text-slate-500';
            hdrLbl.textContent = 'Keamanan';
            hdrBtn.title = 'Aktifkan Password & Keamanan Brankas';
        }
    }

    const hostBadge = document.getElementById('sec-host-badge');
    if (hostBadge) {
        if (info.isLocalhost) {
            hostBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 font-bold';
            hostBadge.innerHTML = `<i class="fa-solid fa-desktop"></i> Desktop Localhost (${esc(info.host)})`;
        } else if (info.proto === 'https:') {
            hostBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold';
            hostBadge.innerHTML = `<i class="fa-solid fa-lock"></i> HTTPS Aman (${esc(info.host)})`;
        } else {
            hostBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold';
            hostBadge.innerHTML = `<i class="fa-solid fa-folder-open"></i> Mode File Langsung (file:///)`;
        }
    }

    const vaultBadge = document.getElementById('sec-vault-badge');
    if (vaultBadge) {
        if (enabled) {
            vaultBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold';
            vaultBadge.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Aktif &bull; Terenkripsi AES-256';
        } else {
            vaultBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold';
            vaultBadge.innerHTML = '<i class="fa-solid fa-lock-open"></i> Belum Diaktifkan';
        }
    }

    const lockHostBadge = document.getElementById('lock-host-badge');
    if (lockHostBadge) {
        lockHostBadge.innerHTML = info.isLocalhost
            ? `<i class="fa-solid fa-desktop text-[#0d5da6]"></i> Localhost (${esc(info.host)}) &bull; AES-256-GCM`
            : `<i class="fa-solid fa-lock text-[#0d5da6]"></i> Brankas Terenkripsi AES-256-GCM`;
    }

    const notice = document.getElementById('sec-host-notice');
    if (notice) {
        notice.classList.remove('hidden');
        if (!info.hasCrypto) {
            notice.className = 'rounded-xl border border-rose-200 bg-rose-50 text-rose-800 p-3.5 text-xs space-y-1';
            notice.innerHTML = `<div class="font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Enkripsi Web Crypto Tidak Tersedia di Mode Ini</div>
                <p>Browser memblokir fitur enkripsi modern pada pembukaan langsung <code>file:///</code>. Jalankan <strong>Buka_SPJ_BOS.bat</strong> (Windows) atau <strong>./buka_spj_bos.sh</strong> (Linux/macOS) agar berjalan di <strong>http://localhost:5784/</strong>.</p>`;
        } else if (info.proto === 'file:') {
            notice.className = 'rounded-xl border border-amber-200 bg-amber-50 text-amber-900 p-3.5 text-xs space-y-1';
            notice.innerHTML = `<div class="font-bold"><i class="fa-solid fa-circle-info mr-1"></i>Disarankan Membuka Lewat Mode Localhost Desktop</div>
                <p>Anda sedang membuka HTML langsung (<code>file:///</code>). Untuk berjalan di <strong>http://localhost:5784/</strong>, jalankan <strong>Buka_SPJ_BOS.bat</strong> (Windows) atau <strong>./buka_spj_bos.sh</strong> (Linux/macOS).</p>`;
        } else if (info.isLocalhost) {
            notice.className = 'rounded-xl border border-sky-200 bg-sky-50 text-sky-900 p-3.5 text-xs space-y-1';
            notice.innerHTML = `<div class="font-bold"><i class="fa-solid fa-circle-check text-sky-600 mr-1"></i>Mode Aplikasi Laptop Localhost Aktif (http://${esc(info.host)})</div>
                <p>Server berjalan lokal khusus di PC ini pada port terpisah dari Dapodik (5774). Konteks keamanan Web Crypto AES-256 siap melindungi data Anda.</p>`;
        } else {
            notice.classList.add('hidden');
        }
    }

    const setupPanel = document.getElementById('sec-setup-panel');
    const activePanel = document.getElementById('sec-active-panel');
    if (setupPanel && activePanel) {
        setupPanel.classList.toggle('hidden', enabled);
        activePanel.classList.toggle('hidden', !enabled);
    }

    const autoLockSel = document.getElementById('sec-active-autolock');
    if (autoLockSel && meta) {
        autoLockSel.value = String(meta.autoLockMinutes ?? 15);
    }
}

function handleHeaderLockClick() {
    if (isSecurityVaultEnabled()) {
        lockSecurityVault(true);
    } else {
        switchMainModule('profil');
        if (typeof switchProfilTab === 'function') switchProfilTab('keamanan');
        setTimeout(() => {
            document.getElementById('card-profil-security')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
    }
}

function clearSecurityCooldownInterval() {
    if (secVaultRuntime.cooldownInterval) {
        clearInterval(secVaultRuntime.cooldownInterval);
        secVaultRuntime.cooldownInterval = null;
    }
}

function showLockCooldownCountdown(lockUntilMs) {
    clearSecurityCooldownInterval();
    const errBox = document.getElementById('lock-error-msg');
    const unlockBtn = document.getElementById('btn-lock-unlock');
    const tick = () => {
        const remainSec = Math.ceil((lockUntilMs - Date.now()) / 1000);
        if (remainSec <= 0) {
            clearSecurityCooldownInterval();
            if (errBox) errBox.classList.add('hidden');
            if (unlockBtn) unlockBtn.disabled = false;
            return;
        }
        if (errBox) {
            errBox.classList.remove('hidden');
            errBox.textContent = `Terlalu banyak percobaan salah. Silakan tunggu ${remainSec} detik sebelum mencoba lagi.`;
        }
        if (unlockBtn) unlockBtn.disabled = true;
    };
    tick();
    secVaultRuntime.cooldownInterval = setInterval(tick, 1000);
}

function toggleLockRecoveryMode(forceShow) {
    const pwForm = document.getElementById('lock-pw-form');
    const recForm = document.getElementById('lock-recovery-form');
    const showRec = typeof forceShow === 'boolean' ? forceShow : recForm?.classList.contains('hidden');
    if (pwForm && recForm) {
        pwForm.classList.toggle('hidden', showRec);
        recForm.classList.toggle('hidden', !showRec);
    }
    document.getElementById('lock-error-msg')?.classList.add('hidden');
    document.getElementById('lock-recovery-error')?.classList.add('hidden');
    if (showRec) {
        setTimeout(() => document.getElementById('lock-recovery-input')?.focus(), 50);
    } else {
        setTimeout(() => document.getElementById('lock-password-input')?.focus(), 50);
    }
}

function initSecurityVaultOnBoot() {
    const meta = loadSecMeta();
    const lockEl = document.getElementById('security-lock-screen');
    if (meta && meta.enabled) {
        document.body.classList.add('vault-locked');
        const schEl = document.getElementById('lock-school-name');
        if (schEl) schEl.textContent = meta.schoolHint || 'Aplikasi BOS & SPJ ARKAS';
        toggleLockRecoveryMode(false);
        if (lockEl) lockEl.classList.remove('hidden');
        if (meta.lockUntil && Date.now() < meta.lockUntil) {
            showLockCooldownCountdown(meta.lockUntil);
        } else {
            const btn = document.getElementById('btn-lock-unlock');
            if (btn) btn.disabled = false;
        }
        setTimeout(() => document.getElementById('lock-password-input')?.focus(), 60);
    } else {
        document.body.classList.remove('vault-locked');
        if (lockEl) lockEl.classList.add('hidden');
    }
    attachSecurityIdleListeners();
    renderSecurityStatusUI();
}

function attachSecurityIdleListeners() {
    if (secVaultRuntime.idleListenersAttached) return;
    secVaultRuntime.idleListenersAttached = true;
    const markActive = () => {
        const now = Date.now();
        if (now - secVaultRuntime.lastActivityTs > 2000) {
            secVaultRuntime.lastActivityTs = now;
        }
    };
    ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'].forEach(ev => {
        window.addEventListener(ev, markActive, { passive: true });
    });
}

function stopSecurityIdleWatcher() {
    if (secVaultRuntime.idleTimer) {
        clearInterval(secVaultRuntime.idleTimer);
        secVaultRuntime.idleTimer = null;
    }
}

function startSecurityIdleWatcher() {
    stopSecurityIdleWatcher();
    const meta = loadSecMeta();
    const mins = Number(meta?.autoLockMinutes ?? 15);
    if (!meta || !meta.enabled || !secVaultRuntime.unlocked || mins <= 0) return;
    secVaultRuntime.lastActivityTs = Date.now();
    secVaultRuntime.idleTimer = setInterval(() => {
        if (!secVaultRuntime.unlocked || !isSecurityVaultEnabled()) {
            stopSecurityIdleWatcher();
            return;
        }
        const curMeta = loadSecMeta();
        const curMins = Number(curMeta?.autoLockMinutes ?? 15);
        if (curMins <= 0) return;
        if (Date.now() - secVaultRuntime.lastActivityTs >= curMins * 60000) {
            lockSecurityVault(false);
            toast('Aplikasi dikunci otomatis karena tidak ada aktivitas.', 'info');
        }
    }, 5000);
}

async function enableSecurityVault() {
    if (!isWebCryptoAvailable()) {
        toast('Buka aplikasi lewat Buka_SPJ_BOS.bat (http://localhost:5784/) untuk mengaktifkan enkripsi.', 'error');
        return;
    }
    const pw = document.getElementById('sec-new-pw')?.value || '';
    const pw2 = document.getElementById('sec-new-pw-confirm')?.value || '';
    const autoLockMinutes = parseInt(document.getElementById('sec-setup-autolock')?.value || '15', 10);

    if (pw.length < 6) {
        toast('Password minimal 6 karakter.', 'error');
        return;
    }
    if (pw !== pw2) {
        toast('Konfirmasi password tidak cocok.', 'error');
        return;
    }

    try {
        const rawDek = window.crypto.getRandomValues(new Uint8Array(32));
        const recoveryKey = generateRecoveryKeyString();
        const iter = 150000;
        const pwWrap = await secWrapRawDek(rawDek, pw, iter);
        const recWrap = await secWrapRawDek(rawDek, normalizeRecoveryKeyInput(recoveryKey), iter);
        const dekKey = await secImportDekKey(rawDek);
        const rawForEnc = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
        const enc = await secEncryptStringWithKey(rawForEnc, dekKey);
        const envelope = { __encrypted: true, v: 1, alg: 'AES-256-GCM', iv: enc.iv, ct: enc.ct };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
        } catch (quotaErr) {
            toast('Penyimpanan lokal penuh! Perkecil foto/logo terlebih dahulu.', 'error');
            return;
        }

        const meta = {
            enabled: true,
            v: 1,
            iter,
            pwWrap,
            recWrap,
            autoLockMinutes: isNaN(autoLockMinutes) ? 15 : autoLockMinutes,
            failedCount: 0,
            lockUntil: 0,
            schoolHint: appState?.school?.sekolah || '',
            updatedAt: new Date().toISOString()
        };
        saveSecMeta(meta);
        secVaultRuntime.unlocked = true;
        secVaultRuntime.dekKey = dekKey;

        document.getElementById('sec-new-pw').value = '';
        document.getElementById('sec-new-pw-confirm').value = '';

        const codeEl = document.getElementById('sec-recovery-code-text');
        const dispEl = document.getElementById('sec-recovery-display');
        if (codeEl && dispEl) {
            codeEl.textContent = recoveryKey;
            dispEl.classList.remove('hidden');
        }

        startSecurityIdleWatcher();
        renderSecurityStatusUI();
        toast('Brankas keamanan AES-256 aktif! Simpan Kode Pemulihan Anda.', 'success');
    } catch (e) {
        console.error(e);
        toast('Gagal mengaktifkan brankas keamanan: ' + (e.message || e), 'error');
    }
}

async function unlockSecurityVault(event) {
    if (event) event.preventDefault();
    const errBox = document.getElementById('lock-error-msg');
    const unlockBtn = document.getElementById('btn-lock-unlock');
    const pwInput = document.getElementById('lock-password-input');
    const meta = loadSecMeta();

    if (!meta || !meta.enabled) {
        document.body.classList.remove('vault-locked');
        document.getElementById('security-lock-screen')?.classList.add('hidden');
        return;
    }
    if (!isWebCryptoAvailable()) {
        if (errBox) {
            errBox.classList.remove('hidden');
            errBox.textContent = 'Web Crypto tidak tersedia. Buka aplikasi melalui Buka_SPJ_BOS.bat (http://localhost:5784/).';
        }
        return;
    }
    if (meta.lockUntil && Date.now() < meta.lockUntil) {
        showLockCooldownCountdown(meta.lockUntil);
        return;
    }

    const pw = pwInput ? pwInput.value : '';
    if (!pw) {
        if (errBox) {
            errBox.classList.remove('hidden');
            errBox.textContent = 'Masukkan password brankas terlebih dahulu.';
        }
        return;
    }

    const origBtnHtml = unlockBtn ? unlockBtn.innerHTML : '';
    if (unlockBtn) {
        unlockBtn.disabled = true;
        unlockBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Membuka Brankas...';
    }

    let rawDek;
    try {
        rawDek = await secUnwrapRawDek(meta.pwWrap, pw, meta.iter || 150000);
    } catch (pwErr) {
        const nextFailed = (Number(meta.failedCount) || 0) + 1;
        if (nextFailed >= 5) {
            meta.failedCount = 0;
            meta.lockUntil = Date.now() + 60000;
            saveSecMeta(meta);
            if (unlockBtn) unlockBtn.innerHTML = origBtnHtml;
            showLockCooldownCountdown(meta.lockUntil);
        } else {
            meta.failedCount = nextFailed;
            saveSecMeta(meta);
            if (unlockBtn) {
                unlockBtn.disabled = false;
                unlockBtn.innerHTML = origBtnHtml;
            }
            if (errBox) {
                errBox.classList.remove('hidden');
                errBox.textContent = `Password salah (${nextFailed}/5 percobaan sebelum jeda 60 detik).`;
            }
        }
        if (pwInput) { pwInput.select(); pwInput.focus(); }
        return;
    }

    try {
        const dekKey = await secImportDekKey(rawDek);
        const rawStored = localStorage.getItem(STORAGE_KEY) || (window.__diskEncryptedEnvelope ? JSON.stringify(window.__diskEncryptedEnvelope) : '');
        let loadedObj = null;
        let needsImmediateEncrypt = false;

        if (rawStored) {
            const parsed = JSON.parse(rawStored);
            if (parsed && parsed.__encrypted === true && parsed.iv && parsed.ct) {
                const plainJson = await secDecryptStringWithKey(parsed.iv, parsed.ct, dekKey);
                loadedObj = JSON.parse(plainJson);
            } else if (parsed && typeof parsed === 'object') {
                loadedObj = parsed;
                needsImmediateEncrypt = true;
            }
        } else {
            loadedObj = getDefaultState();
            needsImmediateEncrypt = true;
        }

        meta.failedCount = 0;
        meta.lockUntil = 0;
        appState = sanitizeState(loadedObj);
        meta.schoolHint = appState?.school?.sekolah || meta.schoolHint || '';
        saveSecMeta(meta);

        secVaultRuntime.unlocked = true;
        secVaultRuntime.dekKey = dekKey;
        if (needsImmediateEncrypt) {
            const rawForEnc = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
            await enqueueEncryptedStateSave(rawForEnc);
        }

        clearSecurityCooldownInterval();
        if (pwInput) pwInput.value = '';
        if (errBox) errBox.classList.add('hidden');
        if (unlockBtn) {
            unlockBtn.disabled = false;
            unlockBtn.innerHTML = origBtnHtml;
        }

        document.body.classList.remove('vault-locked');
        document.getElementById('security-lock-screen')?.classList.add('hidden');
        initAllViews();
        startSecurityIdleWatcher();
        toast('Brankas aplikasi berhasil dibuka.', 'success');
    } catch (decErr) {
        console.error(decErr);
        if (unlockBtn) {
            unlockBtn.disabled = false;
            unlockBtn.innerHTML = origBtnHtml;
        }
        if (errBox) {
            errBox.classList.remove('hidden');
            errBox.textContent = 'Data brankas terenkripsi tidak dapat dibaca atau rusak.';
        }
    }
}

async function recoverSecurityVaultWithKey(event) {
    if (event) event.preventDefault();
    const recInput = document.getElementById('lock-recovery-input')?.value || '';
    const newPw = document.getElementById('lock-recovery-new-pw')?.value || '';
    const newPw2 = document.getElementById('lock-recovery-new-pw2')?.value || '';
    const errBox = document.getElementById('lock-recovery-error');
    const recBtn = document.getElementById('btn-lock-recover');
    const meta = loadSecMeta();

    const normKey = normalizeRecoveryKeyInput(recInput);
    if (!normKey || normKey.length < 16) {
        if (errBox) { errBox.classList.remove('hidden'); errBox.textContent = 'Masukkan Kode Pemulihan 20 karakter yang valid.'; }
        return;
    }
    if (newPw.length < 6) {
        if (errBox) { errBox.classList.remove('hidden'); errBox.textContent = 'Password baru minimal 6 karakter.'; }
        return;
    }
    if (newPw !== newPw2) {
        if (errBox) { errBox.classList.remove('hidden'); errBox.textContent = 'Konfirmasi password baru tidak cocok.'; }
        return;
    }
    if (!meta || !meta.recWrap) {
        if (errBox) { errBox.classList.remove('hidden'); errBox.textContent = 'Metadata pemulihan tidak ditemukan.'; }
        return;
    }

    if (recBtn) recBtn.disabled = true;
    try {
        const rawDek = await secUnwrapRawDek(meta.recWrap, normKey, meta.iter || 150000);
        const dekKey = await secImportDekKey(rawDek);
        const newPwWrap = await secWrapRawDek(rawDek, newPw, meta.iter || 150000);

        const rawStored = localStorage.getItem(STORAGE_KEY) || (window.__diskEncryptedEnvelope ? JSON.stringify(window.__diskEncryptedEnvelope) : '');
        let loadedObj = getDefaultState();
        if (rawStored) {
            const parsed = JSON.parse(rawStored);
            if (parsed && parsed.__encrypted === true && parsed.iv && parsed.ct) {
                loadedObj = JSON.parse(await secDecryptStringWithKey(parsed.iv, parsed.ct, dekKey));
            } else if (parsed && typeof parsed === 'object') {
                loadedObj = parsed;
            }
        }

        meta.pwWrap = newPwWrap;
        meta.failedCount = 0;
        meta.lockUntil = 0;
        meta.updatedAt = new Date().toISOString();
        appState = sanitizeState(loadedObj);
        meta.schoolHint = appState?.school?.sekolah || meta.schoolHint || '';
        saveSecMeta(meta);

        secVaultRuntime.unlocked = true;
        secVaultRuntime.dekKey = dekKey;

        clearSecurityCooldownInterval();
        document.getElementById('lock-recovery-input').value = '';
        document.getElementById('lock-recovery-new-pw').value = '';
        document.getElementById('lock-recovery-new-pw2').value = '';
        if (errBox) errBox.classList.add('hidden');
        if (recBtn) recBtn.disabled = false;

        document.body.classList.remove('vault-locked');
        document.getElementById('security-lock-screen')?.classList.add('hidden');
        toggleLockRecoveryMode(false);
        initAllViews();
        startSecurityIdleWatcher();
        toast('Password baru tersimpan dan seluruh data berhasil dipulihkan!', 'success');
    } catch (e) {
        if (recBtn) recBtn.disabled = false;
        if (errBox) {
            errBox.classList.remove('hidden');
            errBox.textContent = 'Kode Pemulihan salah atau tidak cocok.';
        }
    }
}

async function lockSecurityVault(showToastMsg = true) {
    const meta = loadSecMeta();
    if (!meta || !meta.enabled) {
        handleHeaderLockClick();
        return;
    }
    try { await secVaultRuntime.writePromise; } catch (e) {}

    if (appState?.school?.sekolah && meta.schoolHint !== appState.school.sekolah) {
        meta.schoolHint = appState.school.sekolah;
        try { saveSecMeta(meta); } catch (e) {}
    }

    secVaultRuntime.unlocked = false;
    secVaultRuntime.dekKey = null;
    secVaultRuntime.pendingPlaintext = null;
    stopSecurityIdleWatcher();

    [
        'modal-doc-preview', 'modal-vendor', 'modal-tx-form', 'modal-pick-draft',
        'modal-print-select', 'modal-resume-editor', 'modal-ai-settings',
        'modal-konsumsi-arkas', 'modal-import-manual-meetings', 'modal-konsumsi-batch',
        'modal-honor-batch', 'modal-import-honor-rec', 'modal-import-employees',
        'modal-reset-confirm', 'modal-sec-passphrase'
    ].forEach(id => {
        if (typeof closeModal === 'function') closeModal(id);
        else document.getElementById(id)?.classList.add('hidden');
    });
    if (typeof toggleAiAgentDrawer === 'function') toggleAiAgentDrawer(false);

    appState = getDefaultState();
    initAllViews();

    document.body.classList.add('vault-locked');
    const schEl = document.getElementById('lock-school-name');
    if (schEl) schEl.textContent = meta.schoolHint || 'Aplikasi BOS & SPJ ARKAS';
    toggleLockRecoveryMode(false);
    document.getElementById('security-lock-screen')?.classList.remove('hidden');
    setTimeout(() => document.getElementById('lock-password-input')?.focus(), 60);
    if (showToastMsg) toast('Aplikasi berhasil dikunci.', 'info');
}

async function changeSecurityPassword() {
    const meta = loadSecMeta();
    if (!meta || !meta.enabled) return;
    const oldPw = document.getElementById('sec-old-pw')?.value || '';
    const newPw = document.getElementById('sec-change-pw')?.value || '';
    const newPw2 = document.getElementById('sec-change-pw-confirm')?.value || '';

    if (!oldPw) { toast('Masukkan password saat ini.', 'error'); return; }
    if (newPw.length < 6) { toast('Password baru minimal 6 karakter.', 'error'); return; }
    if (newPw !== newPw2) { toast('Konfirmasi password baru tidak cocok.', 'error'); return; }

    try {
        const rawDek = await secUnwrapRawDek(meta.pwWrap, oldPw, meta.iter || 150000);
        meta.pwWrap = await secWrapRawDek(rawDek, newPw, meta.iter || 150000);
        meta.updatedAt = new Date().toISOString();
        saveSecMeta(meta);
        document.getElementById('sec-old-pw').value = '';
        document.getElementById('sec-change-pw').value = '';
        document.getElementById('sec-change-pw-confirm').value = '';
        toast('Password brankas berhasil diperbarui!', 'success');
    } catch (e) {
        toast('Password saat ini salah!', 'error');
    }
}

async function disableSecurityVault() {
    const meta = loadSecMeta();
    if (!meta || !meta.enabled) return;
    const pw = document.getElementById('sec-disable-pw')?.value || '';
    if (!pw) { toast('Masukkan password aktif untuk menonaktifkan keamanan.', 'error'); return; }

    try {
        await secUnwrapRawDek(meta.pwWrap, pw, meta.iter || 150000);
        await secVaultRuntime.writePromise;
        const compact = typeof serializeAppStateForStorage === 'function' ? serializeAppStateForStorage(appState) : JSON.stringify(appState);
        localStorage.setItem(STORAGE_KEY, compact);
        clearSecMeta();
        secVaultRuntime.unlocked = false;
        secVaultRuntime.dekKey = null;
        secVaultRuntime.pendingPlaintext = null;
        stopSecurityIdleWatcher();

        document.getElementById('sec-disable-pw').value = '';
        document.getElementById('sec-old-pw').value = '';
        document.getElementById('sec-change-pw').value = '';
        document.getElementById('sec-change-pw-confirm').value = '';
        document.getElementById('sec-recovery-display')?.classList.add('hidden');

        renderSecurityStatusUI();
        toast('Keamanan & enkripsi brankas telah dinonaktifkan.', 'info');
    } catch (e) {
        toast('Password salah! Enkripsi tidak dinonaktifkan.', 'error');
    }
}

function updateSecurityAutoLock(val) {
    const meta = loadSecMeta();
    if (!meta || !meta.enabled) return;
    const mins = parseInt(val, 10);
    meta.autoLockMinutes = isNaN(mins) ? 15 : mins;
    meta.updatedAt = new Date().toISOString();
    saveSecMeta(meta);
    startSecurityIdleWatcher();
    toast(mins > 0 ? `Auto-Lock diatur ke ${mins} menit tidak aktif.` : 'Auto-Lock otomatis dimatikan (hanya kunci manual).', 'info');
}

function openSecPassphraseModal(mode, titleText, descText, needConfirm, submitLabel) {
    secVaultRuntime.modalMode = mode;
    const titleEl = document.getElementById('sec-pass-modal-title');
    const descEl = document.getElementById('sec-pass-modal-desc');
    const inpEl = document.getElementById('sec-pass-modal-input');
    const confWrap = document.getElementById('sec-pass-modal-confirm-wrap');
    const confEl = document.getElementById('sec-pass-modal-confirm');
    const errEl = document.getElementById('sec-pass-modal-error');
    const subBtn = document.getElementById('sec-pass-modal-submit');

    if (titleEl) titleEl.innerHTML = `<i class="fa-solid fa-file-shield"></i> <span>${esc(titleText)}</span>`;
    if (descEl) descEl.textContent = descText;
    if (inpEl) { inpEl.value = ''; inpEl.type = 'password'; }
    if (confEl) { confEl.value = ''; confEl.type = 'password'; }
    if (confWrap) confWrap.classList.toggle('hidden', !needConfirm);
    if (errEl) errEl.classList.add('hidden');
    if (subBtn) { subBtn.disabled = false; subBtn.textContent = submitLabel || 'Lanjutkan'; }

    document.getElementById('modal-sec-passphrase')?.classList.remove('hidden');
    setTimeout(() => inpEl?.focus(), 60);
}

function closeSecPassphraseModal() {
    secVaultRuntime.modalMode = null;
    secVaultRuntime.pendingRestorePayload = null;
    document.getElementById('modal-sec-passphrase')?.classList.add('hidden');
}

function regenerateRecoveryKey() {
    if (!isSecurityVaultEnabled() || !isWebCryptoAvailable()) return;
    openSecPassphraseModal(
        'regen-rec',
        'Verifikasi Password Aktif',
        'Masukkan password brankas Anda saat ini untuk membuat Kode Pemulihan 20 karakter yang baru. Kode lama tidak akan berlaku lagi.',
        false,
        'Buat Kode Baru'
    );
}

function openEncryptedBackupModal() {
    if (!isWebCryptoAvailable()) {
        toast('Buka lewat Buka_SPJ_BOS.bat (http://localhost:5784/) untuk membuat Backup Terenkripsi.', 'error');
        return;
    }
    openSecPassphraseModal(
        'export-backup',
        'Buat Backup JSON Terenkripsi',
        'File backup ini akan dikunci dengan AES-256-GCM sehingga aman jika disimpan di flashdisk atau Google Drive. Minimal 6 karakter.',
        true,
        'Unduh Backup Terenkripsi'
    );
}

function openEncryptedRestoreModal(rawPayload) {
    if (!isWebCryptoAvailable()) {
        toast('Buka lewat Buka_SPJ_BOS.bat (http://localhost:5784/) untuk memulihkan Backup Terenkripsi.', 'error');
        return;
    }
    secVaultRuntime.pendingRestorePayload = rawPayload;
    openSecPassphraseModal(
        'import-backup',
        'Restore Backup JSON Terenkripsi',
        'File backup ini terkunci oleh enkripsi AES-256. Masukkan password file backup untuk memulihkan data.',
        false,
        'Buka & Restore Data'
    );
}

async function submitSecPassphraseModal(event) {
    if (event) event.preventDefault();
    const mode = secVaultRuntime.modalMode;
    const inp = document.getElementById('sec-pass-modal-input')?.value || '';
    const conf = document.getElementById('sec-pass-modal-confirm')?.value || '';
    const errEl = document.getElementById('sec-pass-modal-error');
    const subBtn = document.getElementById('sec-pass-modal-submit');
    const showErr = (msg) => {
        if (errEl) { errEl.classList.remove('hidden'); errEl.textContent = msg; }
    };

    if (!inp) { showErr('Masukkan password terlebih dahulu.'); return; }

    if (mode === 'export-backup') {
        if (inp.length < 6) { showErr('Password backup minimal 6 karakter.'); return; }
        if (inp !== conf) { showErr('Konfirmasi password tidak cocok.'); return; }
        if (subBtn) subBtn.disabled = true;
        try {
            const iter = 150000;
            const salt = window.crypto.getRandomValues(new Uint8Array(16));
            const kek = await secDeriveKek(inp, salt, iter);
            const innerPayload = JSON.stringify({ app: 'SPJ BOS TERPADU', version: 4, exportedAt: new Date().toISOString(), data: appState });
            const enc = await secEncryptStringWithKey(innerPayload, kek);
            const vaultFile = {
                __spjVaultBackup: true,
                app: 'SPJ BOS TERPADU VAULT',
                v: 1,
                iter,
                salt: secBytesToB64(salt),
                iv: enc.iv,
                ct: enc.ct,
                exportedAt: new Date().toISOString()
            };
            const blob = new Blob([JSON.stringify(vaultFile, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const slug = (appState.school.sekolah || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
            a.href = url;
            a.download = `Backup_Terenkripsi_SPJ_BOS_${slug}_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            closeSecPassphraseModal();
            toast('File Backup JSON Terenkripsi berhasil diunduh!', 'success');
        } catch (e) {
            if (subBtn) subBtn.disabled = false;
            showErr('Gagal mengenkripsi file backup.');
        }
        return;
    }

    if (mode === 'import-backup') {
        const raw = secVaultRuntime.pendingRestorePayload;
        if (!raw) { closeSecPassphraseModal(); return; }
        if (subBtn) subBtn.disabled = true;
        try {
            const salt = secB64ToBytes(raw.salt);
            const kek = await secDeriveKek(inp, salt, Number(raw.iter) || 150000);
            const plainJson = await secDecryptStringWithKey(raw.iv, raw.ct, kek);
            const parsedInner = JSON.parse(plainJson);
            const candidate = parsedInner && parsedInner.data ? parsedInner.data : parsedInner;
            if (!candidate || typeof candidate !== 'object' || (!candidate.school && !Array.isArray(candidate.transactions) && !Array.isArray(candidate.meetings))) {
                throw new Error('Struktur isi backup tidak valid.');
            }
            appState = sanitizeState(candidate);
            saveState();
            initAllViews();
            closeSecPassphraseModal();
            toast('Restore data dari Backup Terenkripsi berhasil!', 'success');
        } catch (e) {
            if (subBtn) subBtn.disabled = false;
            showErr('Password backup salah atau file backup rusak.');
        }
        return;
    }

    if (mode === 'regen-rec') {
        const meta = loadSecMeta();
        if (!meta || !meta.enabled) { closeSecPassphraseModal(); return; }
        if (subBtn) subBtn.disabled = true;
        try {
            const rawDek = await secUnwrapRawDek(meta.pwWrap, inp, meta.iter || 150000);
            const newRecKey = generateRecoveryKeyString();
            meta.recWrap = await secWrapRawDek(rawDek, normalizeRecoveryKeyInput(newRecKey), meta.iter || 150000);
            meta.updatedAt = new Date().toISOString();
            saveSecMeta(meta);
            closeSecPassphraseModal();
            const codeEl = document.getElementById('sec-recovery-code-text');
            const dispEl = document.getElementById('sec-recovery-display');
            if (codeEl && dispEl) {
                codeEl.textContent = newRecKey;
                dispEl.classList.remove('hidden');
            }
            toast('Kode pemulihan baru berhasil dibuat! Segera catat.', 'success');
        } catch (e) {
            if (subBtn) subBtn.disabled = false;
            showErr('Password aktif salah.');
        }
    }
}

function copyRecoveryKeyToClipboard() {
    const text = document.getElementById('sec-recovery-code-text')?.textContent?.trim() || '';
    if (!text) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(() => {
            toast('Kode Pemulihan berhasil disalin ke clipboard!', 'success');
        }).catch(() => fallbackCopyText(text));
    } else {
        fallbackCopyText(text);
    }
}

function fallbackCopyText(text) {
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        toast('Kode Pemulihan disalin ke clipboard!', 'success');
    } catch (e) {
        toast('Silakan blok dan salin kode secara manual.', 'info');
    }
}
