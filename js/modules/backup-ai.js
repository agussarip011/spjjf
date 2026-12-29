// ==================== BACKUP, RESTORE & RESET DATA ====================
async function exportAllBackupJson() {
    const portableState = typeof hydrateExternalMediaInStateClone === 'function'
        ? await hydrateExternalMediaInStateClone(appState)
        : appState;
    const payload = { app: 'SPJ BOS TERPADU', version: 4, exportedAt: new Date().toISOString(), data: portableState };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (appState.school.sekolah || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
    a.href = url;
    a.download = `Backup_SPJ_BOS_${slug}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('File Backup JSON portabel (lengkap beserta seluruh foto) berhasil diunduh!', 'success');
}

function importAllBackupJson(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
        try {
            const raw = JSON.parse(ev.target.result);
            if (raw && raw.__spjVaultBackup === true && raw.salt && raw.iv && raw.ct) {
                openEncryptedRestoreModal(raw);
                return;
            }
            const candidate = raw && raw.data ? raw.data : raw;
            if (!candidate || typeof candidate !== 'object' || (!candidate.school && !Array.isArray(candidate.transactions) && !Array.isArray(candidate.meetings))) {
                throw new Error('Struktur file JSON bukan backup SPJ BOS Terpadu.');
            }
            if (typeof createAutoDiskSnapshot === 'function') {
                await createAutoDiskSnapshot('Sebelum Restore Backup JSON').catch(() => {});
            }
            appState = sanitizeState(candidate);
            saveState();
            if (typeof migrateInlinePhotosToMediaFolder === 'function') {
                await migrateInlinePhotosToMediaFolder(true).catch(() => {});
            }
            initAllViews();
            toast('Restore data dari JSON berhasil!', 'success');
        } catch (err) {
            toast('Gagal restore JSON: ' + err.message, 'error');
        } finally {
            inputEl.value = '';
        }
    };
    reader.readAsText(file);
}

function openResetConfirmModal() { document.getElementById('modal-reset-confirm').classList.remove('hidden'); }

async function confirmResetAll() {
    if (typeof createAutoDiskSnapshot === 'function') {
        await createAutoDiskSnapshot('Sebelum Reset Seluruh Data').catch(() => {});
    }
    appState = getDefaultState();
    saveState();
    initAllViews();
    closeModal('modal-reset-confirm');
    toast('Seluruh data aplikasi dikembalikan ke pengaturan awal (titik pulih sebelumnya telah diamankan).', 'info');
}

// ==================== AI AGEN PEMBANTU OPERATOR (OFFLINE) ====================
function toggleAiAgentDrawer(show) {
    const overlay = document.getElementById('ai-agent-overlay');
    if (!overlay) return;
    overlay.classList.toggle('hidden', !show);
    if (show) {
        const box = document.getElementById('ai-chat-messages');
        if (box && box.children.length === 0) appendAiMessage('assistant', buildAiWelcomeText());
        setTimeout(() => document.getElementById('ai-chat-input')?.focus(), 100);
    }
}

function buildAiWelcomeText() {
    const sc = appState.school;
    return `Halo Operator <strong>${esc(sc.sekolah || 'Sekolah')}</strong>! Saya siap membantu mengecek kelengkapan SPJ, menghitung pajak BOSP, serta memandu import BKU ARKAS, Konsumsi Rapat, Honorarium, dan cetak F4/A4.\n\nSilakan klik salah satu tombol cepat di atas atau ketik pertanyaan Anda di bawah.`;
}

function clearAiChat() {
    const box = document.getElementById('ai-chat-messages');
    if (!box) return;
    box.innerHTML = '';
    appendAiMessage('assistant', buildAiWelcomeText());
}

function sendQuickAiPrompt(promptText) {
    const inp = document.getElementById('ai-chat-input');
    if (!inp) return;
    inp.value = promptText;
    handleAiChatSubmit(new Event('submit'));
}

function handleAiChatSubmit(event) {
    event.preventDefault();
    const inp = document.getElementById('ai-chat-input');
    const text = (inp?.value || '').trim();
    if (!text) return;
    inp.value = '';
    appendAiMessage('user', esc(text));
    appendAiMessage('assistant', generateAiAssistantReply(text));
}

function appendAiMessage(role, htmlOrText) {
    const box = document.getElementById('ai-chat-messages');
    if (!box) return;
    const wrap = document.createElement('div');
    if (role === 'user') {
        wrap.className = 'flex justify-end';
        wrap.innerHTML = `<div class="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#107c41] text-white px-3.5 py-2.5 shadow-sm whitespace-pre-line leading-relaxed">${htmlOrText}</div>`;
    } else {
        wrap.className = 'flex justify-start';
        wrap.innerHTML = `<div class="ai-bubble max-w-[92%] rounded-2xl rounded-tl-sm bg-white border border-slate-200 text-slate-800 px-3.5 py-2.5 shadow-sm leading-relaxed space-y-1.5">${htmlOrText}</div>`;
    }
    box.appendChild(wrap);
    box.scrollTop = box.scrollHeight;
}

function generateAiAssistantReply(query) {
    const q = query.toLowerCase();
    const sc = appState.school;

    if (q.includes('audit') || q.includes('ringkasan') || q.includes('cek data') || q.includes('kelengkapan')) {
        const spjTotal = appState.transactions.reduce((s, tx) => s + calcTxTotals(tx).bruto, 0);
        const spjTax = appState.transactions.reduce((s, tx) => s + calcTxTotals(tx).pajak, 0);
        const hTot = getActiveHonorTotals();
        const tTot = getActiveHonorTotals(appState.tukangRecipients);
        const issues = [];

        if (!sc.logoKiri || !sc.logoKanan) issues.push('Logo kop surat (Kiri/Kanan) belum lengkap di tab <strong>Profil &amp; Pegawai</strong>.');
        if (!sc.kepsekNip || sc.kepsekNip === '-' || !sc.bendaharaNip || sc.bendaharaNip === '-') issues.push('NIP Kepala Sekolah atau Bendahara BOS masih kosong.');
        const txNeedTax = appState.transactions.filter(tx => calcTxTotals(tx).bruto > 2000000 && calcTxTotals(tx).pajak === 0);
        if (txNeedTax.length > 0) issues.push(`Ada <strong>${txNeedTax.length} transaksi SPJ</strong> bernilai di atas Rp 2.000.000 yang belum memiliki catatan pajak (${txNeedTax.map(t => esc(t.noBukti)).join(', ')}).`);
        const txNoDoc = appState.transactions.filter(tx => !tx.noPesanan || !tx.noBast || !tx.noKwitansi);
        if (txNoDoc.length > 0) issues.push(`Ada <strong>${txNoDoc.length} transaksi</strong> yang nomor Nota Pesanan / BAST / Kwitansinya belum terisi.`);
        const mtgNoResume = appState.meetings.filter(m => m.cetakResume !== false && (!m.resume || m.resume.trim().length < 15));
        if (mtgNoResume.length > 0) issues.push(`Ada <strong>${mtgNoResume.length} agenda rapat</strong> bertanda Notulen yang isi resumenya masih kosong (buka sheet <em>RESUME</em> lalu klik <em>Buat Resume Otomatis</em>).`);

        const issueHtml = issues.length ? `<ul>${issues.map(i => `<li>${i}</li>`).join('')}</ul>` : '<p class="text-emerald-700 font-semibold">&#10004; Semua data inti terlihat rapi dan siap cetak!</p>';
        return `
            <p><strong>Hasil Audit Data Keuangan ${esc(sc.sekolah)} (TA ${esc(sc.tahun)}):</strong></p>
            <ul>
                <li><strong>Draf BKU:</strong> ${appState.drafts.length} baris tersimpan.</li>
                <li><strong>Transaksi SPJ:</strong> ${appState.transactions.length} transaksi &bull; Bruto <strong>${fmtRp(spjTotal)}</strong> (Pajak: ${fmtRp(spjTax)}).</li>
                <li><strong>Konsumsi &amp; Rapat:</strong> ${appState.meetings.length} baris (${appState.meetings.filter(m => m.cetakResume !== false).length} notulen aktif).</li>
                <li><strong>Honor Guru/Tendik:</strong> ${appState.honorPeriods.length} periode &bull; ${hTot.count} penerima aktif (Netto <strong>${fmtRp(hTot.netto)}/bln</strong>).</li>
                <li><strong>Upah Tukang (Terpisah):</strong> ${(appState.tukangPeriods || []).length} periode &bull; ${tTot.count} pekerja aktif (Netto <strong>${fmtRp(tTot.netto)}/bln</strong>).</li>
            </ul>
            <p><strong>Catatan Kelengkapan:</strong></p>${issueHtml}`;
    }

    if (q.includes('pajak') || q.includes('ppn') || q.includes('pph')) {
        const numMatch = query.replace(/\./g, '').match(/\b(\d{5,})\b/);
        let calcHtml = '';
        if (numMatch) {
            const bruto = parseInt(numMatch[1], 10);
            const dpp = Math.round(bruto / 1.11);
            const ppn = bruto - dpp;
            const pph22 = Math.round(dpp * 0.015);
            const pph23 = Math.round(dpp * 0.02);
            calcHtml = `
                <p><strong>Simulasi Hitung untuk Nominal ${fmtRp(bruto)} (asumsi termasuk PPN):</strong></p>
                <ul>
                    <li>DPP (100/111): <strong>${fmtRp(dpp)}</strong></li>
                    <li>PPN 11%: <strong>${fmtRp(ppn)}</strong></li>
                    <li>PPh 22 (1,5% belanja barang non-SIPLah &gt; Rp 2 juta): <strong>${fmtRp(pph22)}</strong></li>
                    <li>PPh 23 (2% belanja jasa/sewa berbadan usaha): <strong>${fmtRp(pph23)}</strong></li>
                </ul>`;
        }
        return `
            <p><strong>Panduan Ringkas Pajak Belanja Dana BOSP:</strong></p>
            <ul>
                <li><strong>PPN 11%:</strong> Atas penyerahan BKP/JKP oleh PKP. Untuk transaksi SIPLah, umumnya dipungut langsung oleh mitra/SIPLah (PMK 58/2022).</li>
                <li><strong>PPh Pasal 22 (1,5%):</strong> Pembelian barang non-SIPLah dengan nilai transaksi di atas <strong>Rp 2.000.000</strong>.</li>
                <li><strong>PPh Pasal 23 (2%):</strong> Untuk belanja jasa (servis, cetak/desain non-barang, sewa tenda/alat, jasa tenaga ahli), tanpa batas minimum nilai.</li>
                <li><strong>PPh Pasal 21:</strong> Atas honorarium/upah orang pribadi.</li>
                <li><strong>Pajak Daerah (PB1 10%):</strong> Belanja makan &amp; minum (katering/restoran) sesuai Perda setempat.</li>
            </ul>${calcHtml}
            <p class="text-[11px] text-slate-500">Tips: Ketik nominal (misal: <em>hitung pajak 3500000</em>) untuk simulasi otomatis.</p>`;
    }

    if (q.includes('import') || q.includes('arkas') || q.includes('bku') || q.includes('pdf') || q.includes('excel')) {
        return `
            <p><strong>Langkah Import BKU ARKAS (PDF/Excel/Paste):</strong></p>
            <ul>
                <li>Buka modul <strong>Import BKU &amp; SPJ</strong> &rarr; tab <strong>1. Smart Import BKU ARKAS</strong>.</li>
                <li>Unggah file <strong>PDF BKU</strong> dari ARKAS (atau Excel/CSV, atau Paste langsung dari PDF/Excel), lalu klik <strong>Proses File BKU</strong>.</li>
                <li>Sistem membaca kolom Tanggal, Kode Kegiatan, Kode Rekening 2 baris, No. Bukti, Uraian multi-baris, serta memisahkan <strong>Pengeluaran</strong> dari Saldo (dan melewati baris Terima Dana / Saldo Awal).</li>
                <li>Klik <strong>Kirim ke SPJ (Grup BNU)</strong>, <strong>Kirim ke Konsumsi Rapat</strong>, dan <strong>Kirim ke Honorarium</strong> untuk mengisi ketiga modul sekaligus!</li>
            </ul>`;
    }

    if (q.includes('cetak') || q.includes('print') || q.includes('f4') || q.includes('kertas')) {
        return `
            <p><strong>Panduan Cetak Bersih F4 / A4 / Legal / Letter:</strong></p>
            <ul>
                <li>Pilih ukuran kertas di pojok kanan atas modul SPJ, Konsumsi, atau Honorarium (default: <strong>F4 / Folio 215 x 330 mm</strong>).</li>
                <li>Pada modul <strong>Konsumsi &amp; Rapat</strong> atau <strong>Honorarium</strong>, gunakan sub-tab worksheet untuk pratinjau kertas langsung, atur slider di <em>Sesuaikan Tampilan</em> bila perlu, lalu klik <strong>Cetak Lembar Ini</strong> atau <strong>Cetak Banyak</strong> (mendukung campuran Landscape + Portrait sekaligus!).</li>
                <li>Pada dialog print browser: pilih ukuran kertas yang sesuai, atur <strong>Margins: None / Minimum</strong>, dan matikan <em>Headers and footers</em>.</li>
            </ul>`;
    }

    return `
        <p>Asisten offline siap membantu Anda untuk topik berikut:</p>
        <ul>
            <li>Ketik <strong>"Audit SPJ"</strong> untuk memeriksa kelengkapan BKU, transaksi SPJ, notulen rapat, honorarium, dan profil sekolah.</li>
            <li>Ketik <strong>"Aturan Pajak"</strong> atau <strong>"Hitung pajak 2500000"</strong> untuk simulasi PPN/PPh/Pajak Daerah.</li>
            <li>Ketik <strong>"Cara Import"</strong> untuk panduan import PDF/Excel BKU ARKAS.</li>
            <li>Ketik <strong>"Cara Cetak"</strong> untuk panduan cetak satuan &amp; Cetak Banyak F4/A4.</li>
        </ul>`;
}

// ==================== SHEET 4 DATA PENDUKUNG: AUDIT KELENGKAPAN BNU BERURUTAN ====================
function parseBnuSortNumber(noBukti) {
    const s = String(noBukti || '').trim().toUpperCase();
    const m = s.match(/^(BPU|BNU)[-\s]*(\d+)/);
    if (!m) return { prefixRank: 3, num: 999999, raw: s };
    return { prefixRank: m[1] === 'BPU' ? 1 : 2, num: parseInt(m[2], 10) || 0, raw: s };
}

function periodHasBnuToken(nomorBnuStr, bnuTarget) {
    const tokens = String(nomorBnuStr || '').toUpperCase().split(/[\s,;/|]+/).filter(Boolean);
    return tokens.includes(String(bnuTarget || '').trim().toUpperCase());
}

function computeBnuCompletenessAudit() {
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const drafts = (appState.drafts || []).filter(d => String(getDraftMonthKey(d)).startsWith(yr + '-'));
    const groups = new Map();

    drafts.forEach(d => {
        const mk = getDraftMonthKey(d);
        const bnu = String(d.noBukti || '').trim().toUpperCase() || '-';
        const kat = d.kategori || 'spj';
        const gk = `${mk}::${bnu}::${kat}`;
        if (!groups.has(gk)) {
            groups.set(gk, {
                gk, bulanKey: mk, noBukti: bnu, tanggal: d.tanggal,
                rekening: d.rekening || '', kategori: kat,
                jalurPengadaan: d.jalurPengadaan || (kat === 'non_siplah' ? 'non_siplah' : 'siplah'),
                uraianList: [], nominalBku: 0
            });
        }
        const g = groups.get(gk);
        if (d.jalurPengadaan === 'non_siplah' || kat === 'non_siplah') g.jalurPengadaan = 'non_siplah';
        g.nominalBku += Math.round(Number(d.jumlah) || 0);
        if (d.uraian && !g.uraianList.includes(d.uraian)) g.uraianList.push(d.uraian);
    });

    const catMeta = {
        spj: { label: 'SIPLah (Workplan)', badgeCls: 'bg-blue-100 text-blue-800' },
        non_siplah: { label: 'Non-SIPLah (7 Sheet)', badgeCls: 'bg-violet-100 text-violet-800' },
        konsumsi: { label: 'Konsumsi & Rapat', badgeCls: 'bg-emerald-100 text-emerald-800' },
        honor: { label: 'Honor Guru/Tendik', badgeCls: 'bg-violet-100 text-violet-800' },
        tukang: { label: 'Upah Tukang', badgeCls: 'bg-amber-100 text-amber-800' },
        ekskul: { label: 'Honor Ekskul', badgeCls: 'bg-indigo-100 text-indigo-800' },
        kuota: { label: 'Pulsa / Kuota', badgeCls: 'bg-cyan-100 text-cyan-800' },
        listrik: { label: 'Listrik (PLN)', badgeCls: 'bg-amber-100 text-amber-900' },
        transpor: { label: 'Transpor & SPPD', badgeCls: 'bg-teal-100 text-teal-800' }
    };

    const items = Array.from(groups.values()).map(g => {
        const { bulanKey: mk, noBukti: bnu, kategori: kat } = g;
        const uraian = g.uraianList.slice(0, 2).join(' • ') + (g.uraianList.length > 2 ? ` (+${g.uraianList.length - 2} item)` : '');
        let inModule = false;
        let nominalCompareBku = g.nominalBku;
        let nominalModul = 0;
        let hasPhoto = true;
        const notes = [];

        if (kat === 'spj' || kat === 'non_siplah') {
            // Dual-Dokumen Klop BNU: transaksi Workplan/PBJ mencakup saudara kuota dalam BNU yang sama
            const combinedBku = drafts
                .filter(d => getDraftMonthKey(d) === mk && String(d.noBukti || '').trim().toUpperCase() === bnu && ['spj', 'non_siplah', 'kuota'].includes(d.kategori || 'spj'))
                .reduce((s, d) => s + Math.round(Number(d.jumlah) || 0), 0);
            if (combinedBku > 0) nominalCompareBku = combinedBku;
            const tx = (appState.transactions || []).find(t => getTxMonthKey(t) === mk && String(t.noBukti || '').trim().toUpperCase() === bnu);
            if (tx) {
                inModule = true;
                nominalModul = calcTxTotals(tx).bruto;
                const isNon = kat === 'non_siplah' || tx.jalurPengadaan === 'non_siplah';
                hasPhoto = isNon ? (Array.isArray(tx.photos) && tx.photos.length > 0) : true;
                if (isNon && !hasPhoto) notes.push('Belum foto');
                if (!tx.vendorId) notes.push('Belum pilih toko');
            }
        } else if (kat === 'konsumsi') {
            const mtgs = (appState.meetings || []).filter(m => (m.bulanKey || getMonthKeyFromIso(m.tanggal)) === mk && periodHasBnuToken(m.nomorBnu, bnu));
            if (mtgs.length > 0) {
                inModule = true;
                nominalModul = mtgs.reduce((s, m) => s + (Number(m.nominal) || 0), 0);
            }
        } else if (kat === 'honor' || kat === 'tukang' || kat === 'ekskul' || kat === 'kuota' || kat === 'listrik') {
            const modeKey = kat === 'honor' ? 'guru' : kat;
            const cfgM = typeof getPayModeConfig === 'function' ? getPayModeConfig(modeKey) : null;
            const pool = cfgM ? (appState[cfgM.periodKey] || []) : [];
            const per = pool.find(p => getHonorPeriodMonthKey(p) === mk && periodHasBnuToken(p.nomorBnu, bnu)) || (kat === 'listrik' ? null : pool.find(p => getHonorPeriodMonthKey(p) === mk));
            if (per) {
                inModule = true;
                const fallbackRecs = cfgM ? (appState[cfgM.recKey] || []) : [];
                nominalModul = typeof getActiveHonorTotals === 'function' ? getActiveHonorTotals(per.recipients || fallbackRecs).bruto : 0;
                nominalCompareBku = kat === 'listrik'
                    ? g.nominalBku
                    : (drafts.filter(d => getDraftMonthKey(d) === mk && (d.kategori || 'spj') === kat && (periodHasBnuToken(per.nomorBnu, d.noBukti) || pool.filter(x => getHonorPeriodMonthKey(x) === mk).length === 1))
                        .reduce((s, d) => s + Math.round(Number(d.jumlah) || 0), 0) || g.nominalBku);
                if (kat === 'ekskul') {
                    hasPhoto = Array.isArray(per.photos) && per.photos.length > 0;
                    if (!hasPhoto) notes.push('Belum foto ekskul');
                } else if (kat === 'listrik') {
                    hasPhoto = Array.isArray(per.strukPhotos) && per.strukPhotos.length > 0;
                    if (!hasPhoto) notes.push('Belum struk PLN');
                }
            }
        } else if (kat === 'transpor') {
            const tr = (appState.transporItems || []).find(t => (t.bulanKey || getMonthKeyFromIso(t.tanggal)) === mk && periodHasBnuToken(t.nomorBnu, bnu));
            if (tr) {
                inModule = true;
                nominalModul = typeof calcTransporTotals === 'function' ? calcTransporTotals(tr).total : 0;
            }
        }

        const pjkRows = (appState.pajakItems || []).filter(p => p.bulanKey === mk && String(p.noBukti || '').trim().toUpperCase() === bnu);
        const totalPajak = pjkRows.reduce((s, p) => s + Math.round(Number(p.nominalPajak) || 0), 0);
        const hasTax = pjkRows.length > 0 && totalPajak > 0;
        const allNtpnFilled = hasTax ? pjkRows.every(p => String(p.ntpn || '').trim().length > 0) : true;
        const ntpnSample = hasTax ? Array.from(new Set(pjkRows.map(p => p.ntpn).filter(Boolean))).join(', ') : '';

        const diffNom = Math.abs(nominalCompareBku - nominalModul);
        let status = 'siap';
        let statusLabel = 'Siap Cetak';
        if (!inModule) {
            status = 'perlu_cek';
            statusLabel = 'Belum Masuk Modul';
        } else if (diffNom > 100) {
            status = 'perlu_cek';
            statusLabel = `Selisih ${fmtRp(diffNom)}`;
        } else if (hasTax && !allNtpnFilled) {
            status = 'kurang_ntpn';
            statusLabel = 'Kurang NTPN Pajak';
        }

        const resolvedCatMeta = kat === 'konsumsi'
            ? (g.jalurPengadaan === 'non_siplah'
                ? { label: 'Konsumsi • Non-SIPLah', badgeCls: 'bg-rose-100 text-rose-900' }
                : { label: 'Konsumsi • SIPLah', badgeCls: 'bg-amber-100 text-amber-900' })
            : (catMeta[kat] || catMeta.spj);

        return {
            ...g, uraian,
            catLabel: resolvedCatMeta.label,
            catBadgeCls: resolvedCatMeta.badgeCls,
            inModule, nominalModul, hasPhoto, notes,
            hasTax, totalPajak, allNtpnFilled, ntpnSample,
            status, statusLabel
        };
    });

    items.sort((a, b) => {
        if (a.bulanKey !== b.bulanKey) return a.bulanKey.localeCompare(b.bulanKey);
        const sa = parseBnuSortNumber(a.noBukti);
        const sb = parseBnuSortNumber(b.noBukti);
        if (sa.prefixRank !== sb.prefixRank) return sa.prefixRank - sb.prefixRank;
        if (sa.num !== sb.num) return sa.num - sb.num;
        return sa.raw.localeCompare(sb.raw);
    });

    return { yr, items };
}

window._spjNavStack = Array.isArray(window._spjNavStack) ? window._spjNavStack : [];
window._spjReturnContext = null;
window._isJumpingToBnu = false;
window._spjVisitedBnuKeys = window._spjVisitedBnuKeys || new Set();
window._lastAuditBnuQueue = [];

const SPJ_JUMP_CAT_LABEL = {
    spj: 'SIPLah (Workplan)',
    non_siplah: 'Non-SIPLah (7 Sheet)',
    konsumsi: 'Konsumsi & Rapat',
    honor: 'Honor Guru & Tendik',
    tukang: 'Upah Tukang',
    ekskul: 'Honor Pembina Ekskul',
    kuota: 'Pulsa & Kuota Internet',
    listrik: 'Pembayaran Listrik (PLN)',
    transpor: 'Transpor & SPPD',
    pemeliharaan: 'Paket Pemeliharaan',
    pajak: 'Rekap Pajak & NTPN'
};

function _syncReturnContextFromStack() {
    const stack = Array.isArray(window._spjNavStack) ? window._spjNavStack : [];
    window._spjReturnContext = stack.length > 0 ? stack[stack.length - 1] : null;
    return window._spjReturnContext;
}

function getTopSpjNavFrame() {
    return _syncReturnContextFromStack();
}

function pushSpjNavFrame(frame, opts = null) {
    if (!frame || typeof frame !== 'object') return null;
    const stack = Array.isArray(window._spjNavStack) ? window._spjNavStack : (window._spjNavStack = []);
    const replaceSame = Boolean(opts && opts.replaceTopIfSameKind);
    const normalized = { active: true, ...frame };

    if (replaceSame && stack.length > 0) {
        const top = stack[stack.length - 1];
        if (top.kind === normalized.kind && top.source === normalized.source) {
            stack[stack.length - 1] = {
                ...normalized,
                originMod: top.originMod || normalized.originMod,
                originSub: top.originSub !== undefined ? top.originSub : normalized.originSub,
                originLabel: top.originLabel || normalized.originLabel,
                prevMonth: top.prevMonth !== undefined ? top.prevMonth : normalized.prevMonth,
                prevSearch: top.prevSearch !== undefined ? top.prevSearch : normalized.prevSearch,
                prevLedgerTab: top.prevLedgerTab !== undefined ? top.prevLedgerTab : normalized.prevLedgerTab,
                prevScrollY: top.prevScrollY !== undefined ? top.prevScrollY : normalized.prevScrollY
            };
            return _syncReturnContextFromStack();
        }
    }

    // Cegah loop melingkar: jika tujuan yang dituju adalah asal frame lama di stack, potong di atasnya
    const dupOriginIdx = stack.findIndex(f =>
        f.originMod === normalized.targetMod &&
        String(f.originSub || '') === String(normalized.targetSub || '')
    );
    if (dupOriginIdx >= 0) {
        stack.splice(dupOriginIdx);
    }

    stack.push(normalized);
    if (stack.length > 10) stack.shift();
    return _syncReturnContextFromStack();
}

function clearSpjNavStack() {
    window._spjNavStack = [];
    window._spjReturnContext = null;
}

function _mapSpjKategoriToFocusKey(kat) {
    if (kat === 'spj' || kat === 'non_siplah') return 'spj';
    if (kat === 'honor') return 'guru';
    return String(kat || '');
}

function _resolveTargetModSubForKategori(kat) {
    if (kat === 'pajak') return { mod: 'pendukung', sub: 'pajak' };
    if (kat === 'spj' || kat === 'non_siplah') return { mod: 'spj', sub: 'transaksi' };
    if (kat === 'konsumsi') return { mod: 'konsumsi', sub: '' };
    if (kat === 'honor' || kat === 'tukang' || kat === 'ekskul' || kat === 'kuota' || kat === 'listrik') return { mod: 'honor', sub: '' };
    if (kat === 'transpor') return { mod: 'transpor', sub: '' };
    if (kat === 'pemeliharaan') return { mod: 'pemeliharaan', sub: '' };
    return { mod: 'spj', sub: 'transaksi' };
}

function getActiveBnuFocus(moduleOrKat) {
    const ctx = getTopSpjNavFrame();
    if (!ctx || !ctx.active || !ctx.focusOnly) return null;
    const bnu = String(ctx.noBukti || '').trim().toUpperCase();
    if (!bnu || bnu === '-' || bnu === 'PAJAK') return null;
    if (_mapSpjKategoriToFocusKey(ctx.kategori) !== String(moduleOrKat || '')) return null;
    return {
        noBukti: bnu,
        bulanKey: ctx.bulanKey || 'all',
        kategori: ctx.kategori || 'spj'
    };
}

function buildFocusedBnuTableFooterRow(colspan, shownCount, totalInMonthCount, focusNoBukti, unitLabel = 'baris') {
    const hiddenCount = Math.max(0, Number(totalInMonthCount || 0) - Number(shownCount || 0));
    if (hiddenCount <= 0) return '';
    const monthLbl = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(appState.activeMonth || 'all') : (appState.activeMonth || '');
    return `
        <tr class="bg-blue-50/75 border-t border-blue-200">
            <td colspan="${colspan}" class="py-2 px-3">
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                    <div class="flex items-center gap-2 text-slate-700">
                        <span class="px-2 py-0.5 rounded-md bg-[#0d5da6] text-white font-mono text-[10.5px] font-bold">Fokus ${esc(focusNoBukti)}</span>
                        <span>Menampilkan khusus <strong>${esc(focusNoBukti)}</strong> (${shownCount} ${esc(unitLabel)}) agar tidak menumpuk &mdash; ${hiddenCount} ${esc(unitLabel)} lain pada <strong>${esc(monthLbl)}</strong> disembunyikan sementara.</span>
                    </div>
                    <button type="button" onclick="clearActiveBnuFocus(true)" class="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-100 border border-blue-300 text-[#0d5da6] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 transition shrink-0">
                        <i class="fa-solid fa-layer-group text-[10px]"></i>
                        <span>Tampilkan Semua (${totalInMonthCount})</span>
                    </button>
                </div>
            </td>
        </tr>`;
}

function refreshActiveModuleAfterFocusChange(kategoriHint = '') {
    const k = kategoriHint || getTopSpjNavFrame()?.kategori || '';
    const fk = _mapSpjKategoriToFocusKey(k);
    if (fk === 'konsumsi' || !fk) {
        if (typeof renderKonsumsiTable === 'function') renderKonsumsiTable();
        if (typeof renderKonsumsiActivePrintSheets === 'function') renderKonsumsiActivePrintSheets();
    }
    if (fk === 'spj' || !fk) {
        if (typeof renderTransactionsTable === 'function') renderTransactionsTable();
        if (typeof renderActiveTxToMainSheet === 'function') renderActiveTxToMainSheet();
        if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
    }
    if (fk === 'transpor' || !fk) {
        if (typeof renderTransporTable === 'function') renderTransporTable();
        if (typeof renderActiveTransporToMaster === 'function') renderActiveTransporToMaster();
        if (typeof renderTransporActivePrintSheets === 'function') renderTransporActivePrintSheets();
    }
    if (['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(fk) || !fk) {
        if (typeof renderHonorPeriodsTable === 'function') renderHonorPeriodsTable();
        if (typeof renderTukangPeriodsTable === 'function') renderTukangPeriodsTable();
        if (typeof renderEkskulPeriodsTable === 'function') renderEkskulPeriodsTable();
        if (typeof renderKuotaPeriodsTable === 'function') renderKuotaPeriodsTable();
        if (typeof renderListrikPeriodsTable === 'function') renderListrikPeriodsTable();
        if (typeof renderListrikStrukPhotosList === 'function') renderListrikStrukPhotosList();
        if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
    }
    if (fk === 'pemeliharaan' || !fk) {
        if (typeof renderMaintenanceModule === 'function') renderMaintenanceModule();
    }
    renderSpjReturnBanner();
}

function clearActiveBnuFocus(reRender = true) {
    const ctx = getTopSpjNavFrame();
    if (!ctx || !ctx.focusOnly) return;
    ctx.focusOnly = false;
    if (reRender) refreshActiveModuleAfterFocusChange(ctx.kategori);
    else renderSpjReturnBanner();
}

function toggleActiveBnuFocus() {
    const ctx = getTopSpjNavFrame();
    if (!ctx || !ctx.active || !ctx.noBukti || ctx.noBukti === '-' || ctx.kategori === 'pajak') return;
    ctx.focusOnly = !ctx.focusOnly;
    refreshActiveModuleAfterFocusChange(ctx.kategori);
    toast(ctx.focusOnly
        ? `Menampilkan khusus ${ctx.noBukti} agar tabel tetap ringkas.`
        : `Menampilkan seluruh data bulan ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`, 'info');
}

function _buildNavBreadcrumbHtml() {
    const stack = Array.isArray(window._spjNavStack) ? window._spjNavStack : [];
    if (stack.length < 2) return '';
    const labels = stack.map(f => f.originLabel || (f.source === 'import' ? 'Smart Import BKU' : (f.source === 'audit' ? 'Audit BNU' : 'Referensi BKU')));
    return `<span class="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 border border-slate-200 text-[10px] font-semibold text-slate-500 shrink-0" title="Riwayat navigasi kembali berjenjang">${labels.map(l => `<span>${esc(l)}</span>`).join('<i class="fa-solid fa-angle-right text-[8px] opacity-60"></i>')}</span>`;
}

function openReferensiBkuMonthFromImport(monthKey) {
    const mk = String(monthKey || 'all').trim() || 'all';
    const prevMonth = (typeof appState !== 'undefined' && appState?.activeMonth) ? appState.activeMonth : 'all';
    const prevSearch = document.getElementById('draft-search-input')?.value || '';
    const prevLedgerTab = typeof bkuActiveLedgerTab !== 'undefined' ? bkuActiveLedgerTab : 'belanja';
    const prevScrollY = typeof window !== 'undefined' ? (window.scrollY || 0) : 0;

    window._lastVisitedImportMonth = mk;
    pushSpjNavFrame({
        kind: 'import_to_referensi',
        source: 'import',
        originMod: 'spj',
        originSub: 'import',
        originLabel: 'Smart Import BKU',
        targetMod: 'spj',
        targetSub: 'referensi',
        prevMonth,
        prevSearch,
        prevLedgerTab,
        prevScrollY,
        bulanKey: mk,
        noBukti: '',
        kategori: '',
        uraian: '',
        focusOnly: false,
        queue: [],
        queueIndex: -1
    }, { replaceTopIfSameKind: true });

    window._isJumpingToBnu = true;
    try {
        if (typeof setActiveMonth === 'function') {
            setActiveMonth(mk, true);
        } else if (typeof appState !== 'undefined') {
            appState.activeMonth = mk;
        }
        const spjSec = document.getElementById('mod-spj');
        if (!spjSec || spjSec.classList.contains('hidden')) {
            switchMainModule('spj', { preserveFocus: true });
        }
        switchSpjTab('referensi');
    } finally {
        window._isJumpingToBnu = false;
    }

    renderSpjReturnBanner();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const mLbl = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(mk) : mk;
    toast(`Membuka Referensi BKU bulan ${mLbl}.`, 'info');
}

function stepImportReferensiMonth(delta) {
    const ctx = getTopSpjNavFrame();
    if (!ctx || ctx.kind !== 'import_to_referensi') return;
    const breakdown = typeof getBku12MonthsBreakdown === 'function' ? getBku12MonthsBreakdown() : [];
    if (!breakdown.length) return;
    const curMk = appState.activeMonth || ctx.bulanKey || 'all';
    const curIdx = breakdown.findIndex(m => m.monthKey === curMk);
    const nextIdx = curIdx < 0 ? 0 : (curIdx + delta);
    if (nextIdx < 0 || nextIdx >= breakdown.length) return;
    const nextMk = breakdown[nextIdx].monthKey;
    ctx.bulanKey = nextMk;
    window._lastVisitedImportMonth = nextMk;
    window._isJumpingToBnu = true;
    try {
        if (typeof setActiveMonth === 'function') setActiveMonth(nextMk, true);
    } finally {
        window._isJumpingToBnu = false;
    }
    renderSpjReturnBanner();
}

function syncImportReferensiBannerMonth(monthKey) {
    const ctx = getTopSpjNavFrame();
    if (!ctx || ctx.kind !== 'import_to_referensi') return;
    ctx.bulanKey = monthKey || 'all';
    renderSpjReturnBanner();
}

function renderSpjReturnBanner() {
    const el = document.getElementById('spj-return-banner');
    if (!el) return;
    const ctx = getTopSpjNavFrame();
    if (!ctx || !ctx.active) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
    }

    const breadcrumbHtml = _buildNavBreadcrumbHtml();

    // MODE A: Datang dari klik kartu bulan Smart Import BKU -> Referensi BKU
    if (ctx.kind === 'import_to_referensi') {
        const curMk = (typeof appState !== 'undefined' && appState?.activeMonth) ? appState.activeMonth : (ctx.bulanKey || 'all');
        const monthLbl = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(curMk) : curMk;
        const breakdown = typeof getBku12MonthsBreakdown === 'function' ? getBku12MonthsBreakdown() : [];
        const curIdx = breakdown.findIndex(m => m.monthKey === curMk);
        const curInfo = curIdx >= 0 ? breakdown[curIdx] : null;
        const prevMonthInfo = curIdx > 0 ? breakdown[curIdx - 1] : null;
        const nextMonthInfo = (curIdx >= 0 && curIdx < breakdown.length - 1) ? breakdown[curIdx + 1] : null;
        let statusPill = '';
        if (curInfo) {
            if (curInfo.status === 'done') {
                statusPill = `<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10.5px] shrink-0">${curInfo.bnuCount} BNU &bull; ${curInfo.belanjaCount} rincian</span>`;
            } else if (curInfo.status === 'nihil') {
                statusPill = `<span class="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 font-bold text-[10.5px] shrink-0">Bulan Nihil Belanja</span>`;
            } else {
                statusPill = `<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold text-[10.5px] shrink-0">Belum Dikerjakan</span>`;
            }
        }
        el.classList.remove('hidden');
        el.innerHTML = `
            <div class="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2 min-w-0">
                    <button type="button" onclick="returnFromBnuJump()" class="px-3 py-1.5 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition shrink-0">
                        <i class="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Kembali ke ${esc(ctx.originLabel || 'Smart Import BKU')}</span>
                    </button>
                    <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span class="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-bold shrink-0"><i class="fa-regular fa-calendar mr-1 text-[10px]"></i>${esc(monthLbl)}</span>
                        ${statusPill}
                        <span class="hidden md:inline text-[11px] text-slate-600 font-medium">Menampilkan rincian Referensi BKU bulan terpilih</span>
                    </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    ${prevMonthInfo ? `
                        <button type="button" onclick="stepImportReferensiMonth(-1)" title="Pindah ke bulan ${esc(prevMonthInfo.namaBulan)}" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold cursor-pointer inline-flex items-center gap-1 transition">
                            <i class="fa-solid fa-chevron-left text-[10px]"></i>
                            <span>${esc(prevMonthInfo.shortBulan)}</span>
                        </button>` : ''}
                    ${nextMonthInfo ? `
                        <button type="button" onclick="stepImportReferensiMonth(1)" title="Pindah ke bulan ${esc(nextMonthInfo.namaBulan)}" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold cursor-pointer inline-flex items-center gap-1 transition">
                            <span>${esc(nextMonthInfo.shortBulan)}</span>
                            <i class="fa-solid fa-chevron-right text-[10px]"></i>
                        </button>` : ''}
                    <button type="button" onclick="dismissSpjReturnBanner()" title="Tutup bilah kembali" aria-label="Tutup bilah kembali" class="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition">
                        <i class="fa-solid fa-xmark text-xs"></i>
                    </button>
                </div>
            </div>`;
        return;
    }

    // MODE B: Datang dari SK Honor -> Lengkapi di Profil & Pegawai
    if (ctx.kind === 'sk_to_profil') {
        el.classList.remove('hidden');
        el.innerHTML = `
            <div class="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2 min-w-0">
                    <button type="button" onclick="returnFromBnuJump()" class="px-3 py-1.5 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition shrink-0">
                        <i class="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Kembali ke ${esc(ctx.originLabel || 'SK Honor (1 Tahun)')}</span>
                    </button>
                    <span class="text-[11px] text-slate-700 font-medium">Lengkapi <strong>Status</strong>, <strong>Tugas / Mengajar Kelas</strong>, <strong>TTL</strong>, <strong>Pendidikan</strong> &amp; <strong>Alamat</strong>${ctx.uraian ? ` untuk <strong>${esc(ctx.uraian)}</strong>` : ''}, lalu klik Kembali.</span>
                </div>
                <button type="button" onclick="dismissSpjReturnBanner()" title="Tutup bilah kembali" aria-label="Tutup bilah kembali" class="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition">
                    <i class="fa-solid fa-xmark text-xs"></i>
                </button>
            </div>`;
        return;
    }

    // MODE C: Lompatan BNU (Referensi BKU / Audit BNU / Konsumsi -> PBJ)
    const backLabel = ctx.originLabel
        ? `Kembali ke ${ctx.originLabel}`
        : (ctx.source === 'audit' ? 'Kembali ke Audit BNU' : (ctx.source === 'konsumsi' ? 'Kembali ke Konsumsi & Rapat' : 'Kembali ke Referensi BKU'));
    const queue = Array.isArray(ctx.queue) ? ctx.queue : [];
    const idx = typeof ctx.queueIndex === 'number' ? ctx.queueIndex : -1;
    const hasPrev = idx > 0;
    const hasNext = idx >= 0 && idx < queue.length - 1;
    const posBadge = (idx >= 0 && queue.length > 1)
        ? `<span class="px-2 py-0.5 rounded-full bg-white border border-blue-200 text-[10.5px] font-bold text-[#0d5da6] tabular-nums shrink-0">${idx + 1} / ${queue.length} BNU</span>`
        : '';
    const catLbl = SPJ_JUMP_CAT_LABEL[ctx.kategori] || String(ctx.kategori || 'SPJ').toUpperCase();
    const monthLbl = typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(ctx.bulanKey || 'all') : (ctx.bulanKey || '');
    const canFocus = Boolean(ctx.noBukti && ctx.noBukti !== '-' && ctx.kategori !== 'pajak');
    let konsumsiPbjBtnHtml = '';
    if (ctx.kategori === 'konsumsi' && ctx.noBukti && ctx.noBukti !== '-') {
        const bnuUp = String(ctx.noBukti).trim().toUpperCase();
        const kDraft = (appState.drafts || []).find(d => d.kategori === 'konsumsi' && getDraftMonthKey(d) === ctx.bulanKey && String(d.noBukti || '').trim().toUpperCase() === bnuUp);
        const kMtg = (appState.meetings || []).find(m => getMeetingMonthKey(m) === ctx.bulanKey && String(m.nomorBnu || '').trim().toUpperCase() === bnuUp);
        const isKonsNon = kDraft?.jalurPengadaan === 'non_siplah' || kMtg?.jalurPengadaan === 'non_siplah';
        konsumsiPbjBtnHtml = `<button type="button" onclick="openKonsumsiPbjDoc('${esc(ctx.bulanKey || 'all')}', '${esc(bnuUp)}')" class="px-2.5 py-1.5 rounded-lg ${isKonsNon ? 'bg-violet-700 hover:bg-violet-800 text-white' : 'bg-amber-500 hover:bg-amber-600 text-slate-950'} font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition" title="${isKonsNon ? 'Buka 7 Sheet PBJ Lengkap (Non-SIPLah)' : 'Buka Workplan (SIPLah)'} untuk ${esc(bnuUp)}"><i class="fa-solid ${isKonsNon ? 'fa-folder-open' : 'fa-file-invoice-dollar'} text-[10px]"></i><span>${isKonsNon ? 'Buka 7 Sheet (Non-SIPLah)' : 'Buka Workplan (SIPLah)'}</span></button>`;
    }
    const focusBtnHtml = canFocus
        ? (ctx.focusOnly
            ? `<button type="button" onclick="toggleActiveBnuFocus()" title="Sedang menampilkan khusus ${esc(ctx.noBukti)}. Klik untuk melihat seluruh BNU di bulan ini." class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold cursor-pointer inline-flex items-center gap-1.5 transition"><i class="fa-solid fa-layer-group text-[10px]"></i><span class="hidden md:inline">Tampilkan Semua</span></button>`
            : `<button type="button" onclick="toggleActiveBnuFocus()" title="Saring kembali agar hanya menampilkan ${esc(ctx.noBukti)}" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-50 border border-blue-300 text-[#0d5da6] font-bold cursor-pointer inline-flex items-center gap-1.5 transition"><i class="fa-solid fa-crosshairs text-[10px]"></i><span class="hidden md:inline">Fokus ${esc(ctx.noBukti)}</span></button>`)
        : '';

    el.classList.remove('hidden');
    el.innerHTML = `
        <div class="w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2 min-w-0">
                <button type="button" onclick="returnFromBnuJump()" class="px-3 py-1.5 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition shrink-0">
                    <i class="fa-solid fa-arrow-left text-[11px]"></i>
                    <span>${esc(backLabel)}</span>
                </button>
                ${breadcrumbHtml}
                <div class="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span class="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold shrink-0">${esc(ctx.noBukti || 'PAJAK')}</span>
                    <span class="px-2 py-0.5 rounded-md bg-blue-100 text-[#0b4f90] font-bold text-[10.5px] shrink-0">${esc(catLbl)}</span>
                    ${monthLbl ? `<span class="hidden sm:inline text-[11px] font-semibold text-slate-500 shrink-0">&bull; ${esc(monthLbl)}</span>` : ''}
                    ${ctx.uraian ? `<span class="hidden md:inline text-[11px] text-slate-700 font-medium truncate max-w-sm" title="${esc(ctx.uraian)}">&mdash; ${esc(ctx.uraian)}</span>` : ''}
                </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                ${konsumsiPbjBtnHtml}
                ${focusBtnHtml}
                ${posBadge}
                ${queue.length > 1 ? `
                    <button type="button" onclick="stepBnuJumpQueue(-1)" ${hasPrev ? '' : 'disabled'} title="Kerjakan BNU Sebelumnya" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-300 text-slate-700 font-bold cursor-pointer inline-flex items-center gap-1 transition">
                        <i class="fa-solid fa-chevron-left text-[10px]"></i>
                        <span class="hidden sm:inline">BNU Seb.</span>
                    </button>
                    <button type="button" onclick="stepBnuJumpQueue(1)" ${hasNext ? '' : 'disabled'} title="Lanjut ke BNU Berikutnya" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-300 text-slate-700 font-bold cursor-pointer inline-flex items-center gap-1 transition">
                        <span class="hidden sm:inline">BNU Berik.</span>
                        <i class="fa-solid fa-chevron-right text-[10px]"></i>
                    </button>
                ` : ''}
                <button type="button" onclick="dismissSpjReturnBanner()" title="Tutup bilah kembali & tampilkan semua data" aria-label="Tutup bilah kembali" class="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition">
                    <i class="fa-solid fa-xmark text-xs"></i>
                </button>
            </div>
        </div>`;
}

function dismissSpjReturnBanner() {
    const prevKat = getTopSpjNavFrame()?.kategori || '';
    clearSpjNavStack();
    renderSpjReturnBanner();
    refreshActiveModuleAfterFocusChange(prevKat);
}

function _isRouteMatching(mod, sub, expectedMod, expectedSub) {
    if (mod !== expectedMod) return false;
    if (expectedSub && sub && sub !== expectedSub) return false;
    if (expectedSub && !sub) return false;
    return true;
}

function syncSpjReturnBannerVisibility(currentMod, currentSub = '') {
    if (window._isJumpingToBnu) return;
    const stack = Array.isArray(window._spjNavStack) ? window._spjNavStack : [];
    if (stack.length === 0) {
        const el = document.getElementById('spj-return-banner');
        if (el) el.classList.add('hidden');
        return;
    }

    const top = stack[stack.length - 1];
    // 1. Masih berada di layar tujuan frame paling atas -> tampilkan banner
    if (_isRouteMatching(currentMod, currentSub, top.targetMod, top.targetSub)) {
        renderSpjReturnBanner();
        return;
    }

    // 2. Pengguna berpindah manual kembali ke salah satu layar asal di dalam riwayat stack -> pangkas frame di atasnya
    for (let i = stack.length - 1; i >= 0; i--) {
        const f = stack[i];
        if (_isRouteMatching(currentMod, currentSub, f.originMod, f.originSub)) {
            stack.splice(i);
            _syncReturnContextFromStack();
            if (stack.length > 0 && _isRouteMatching(currentMod, currentSub, stack[stack.length - 1].targetMod, stack[stack.length - 1].targetSub)) {
                renderSpjReturnBanner();
            } else {
                const el = document.getElementById('spj-return-banner');
                if (el) el.classList.add('hidden');
            }
            return;
        }
    }

    // 3. Pengguna berpindah manual ke modul lain yang tidak terkait lewat sidebar/pencarian -> bersihkan stack agar tombol kembali tidak salah arah
    clearSpjNavStack();
    const el = document.getElementById('spj-return-banner');
    if (el) el.classList.add('hidden');
}

function returnFromBnuJump() {
    const stack = Array.isArray(window._spjNavStack) ? window._spjNavStack : [];
    if (stack.length === 0) {
        if (typeof openSpjSubmenu === 'function') openSpjSubmenu('referensi');
        return;
    }

    const frame = stack.pop();
    _syncReturnContextFromStack();

    window._isJumpingToBnu = true;
    try {
        // Kembali ke Smart Import BKU dari Referensi BKU
        if (frame.kind === 'import_to_referensi' || frame.source === 'import') {
            const restoreMonth = frame.prevMonth || 'all';
            const visitedMk = frame.bulanKey || window._lastVisitedImportMonth || '';
            if (typeof setActiveMonth === 'function') {
                setActiveMonth(restoreMonth, true);
            } else if (typeof appState !== 'undefined') {
                appState.activeMonth = restoreMonth;
            }
            if (typeof openSpjSubmenu === 'function') openSpjSubmenu('import');
            else { switchMainModule('spj', { preserveFocus: true }); switchSpjTab('import'); }
            if (typeof renderDraftsTable === 'function') renderDraftsTable();

            setTimeout(() => {
                const panel = document.getElementById('bku-12months-panel');
                if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
                if (visitedMk) {
                    const card = document.querySelector(`#bku-12months-grid button[data-import-month="${CSS.escape(visitedMk)}"]`);
                    if (card) {
                        card.classList.add('ring-2', 'ring-[#0d5da6]', 'ring-offset-1');
                        setTimeout(() => card.classList.remove('ring-2', 'ring-[#0d5da6]', 'ring-offset-1'), 2200);
                    }
                }
            }, 120);
            return;
        }

        // Kembali ke SK Honor (1 Tahun) dari Profil & Pegawai
        if (frame.kind === 'sk_to_profil') {
            if (typeof appState !== 'undefined') appState.activeHonorMode = 'guru';
            switchMainModule('honor', { preserveFocus: true });
            if (typeof switchHonorSheet === 'function') switchHonorSheet('sk_honor');
            if (typeof renderHonorSkSheet === 'function') renderHonorSkSheet();
            return;
        }

        // Kembali ke Data Pendukung SIPLah / Non-SIPLah dari Lampiran Pulsa & Kuota
        if (frame.kind === 'spj_to_kuota') {
            const targetMonth = frame.prevMonth || frame.bulanKey || 'all';
            if (typeof appState !== 'undefined') {
                appState.activeMonth = targetMonth;
                if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
                if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();
            }
            switchMainModule('spj', { preserveFocus: true });
            switchSpjTab('transaksi');
            if (frame.originTxId && typeof selectTransactionById === 'function') {
                selectTransactionById(frame.originTxId);
            }
            if (frame.originSpjSheet && typeof switchSpjSheet === 'function') {
                switchSpjSheet(frame.originSpjSheet);
            }
            return;
        }

        // Kembali ke Pulsa & Kuota dari Workplan / PBJ
        if (frame.kind === 'kuota_to_pbj') {
            const targetMonth = frame.prevMonth || frame.bulanKey || 'all';
            if (typeof appState !== 'undefined') {
                appState.activeMonth = targetMonth;
                appState.activeHonorMode = 'kuota';
                if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
                if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();
            }
            switchMainModule('honor', { preserveFocus: true });
            if (typeof switchHonorMode === 'function') switchHonorMode('kuota');
            if (frame.originHonorSheet && typeof switchHonorSheet === 'function') {
                switchHonorSheet(frame.originHonorSheet);
            }
            return;
        }

        // Kembali ke Konsumsi & Rapat dari Workplan / 7 Sheet PBJ Konsumsi
        if (frame.kind === 'konsumsi_to_pbj' || frame.source === 'konsumsi') {
            const targetMonth = frame.prevMonth || frame.bulanKey || 'all';
            if (typeof appState !== 'undefined') {
                appState.activeMonth = targetMonth;
                if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
                if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();
            }
            switchMainModule('konsumsi', { preserveFocus: true });
            if (frame.originMeetingId && typeof selectMeetingById === 'function') {
                selectMeetingById(frame.originMeetingId);
            }
            return;
        }

        // Kembali ke Audit BNU atau Referensi BKU
        const targetKey = `${frame.bulanKey || ''}::${String(frame.noBukti || '').trim().toUpperCase()}`;
        const prevMonth = frame.prevMonth || 'all';
        const prevSearch = frame.prevSearch || '';
        const prevLedgerTab = frame.prevLedgerTab || 'belanja';
        const src = frame.source || 'referensi';

        if (typeof appState !== 'undefined') {
            appState.activeMonth = prevMonth;
            if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
            if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();
        }

        if (src === 'audit') {
            switchMainModule('pendukung', { preserveFocus: true });
            if (typeof switchPendukungSheet === 'function') switchPendukungSheet('audit');
            setTimeout(() => {
                const row = document.querySelector(`#audit-bnu-tbody tr[data-bnu-row-key="${CSS.escape(targetKey)}"]`);
                if (row) {
                    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    row.classList.add('bg-emerald-50');
                    setTimeout(() => row.classList.remove('bg-emerald-50'), 2200);
                }
            }, 120);
        } else {
            if (typeof setBkuLedgerTab === 'function' && typeof bkuActiveLedgerTab !== 'undefined' && bkuActiveLedgerTab !== prevLedgerTab) {
                setBkuLedgerTab(prevLedgerTab);
            }
            const searchEl = document.getElementById('draft-search-input');
            if (searchEl && searchEl.value !== prevSearch) searchEl.value = prevSearch;
            if (typeof openSpjSubmenu === 'function') openSpjSubmenu('referensi');
            else { switchMainModule('spj', { preserveFocus: true }); switchSpjTab('referensi'); }
            if (typeof renderDraftsTable === 'function') renderDraftsTable();

            setTimeout(() => {
                const row = document.querySelector(`#draft-arkas-tbody tr[data-bnu-row-key="${CSS.escape(targetKey)}"]`);
                if (row) {
                    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    row.classList.add('ring-2', 'ring-emerald-400', 'bg-emerald-50');
                    setTimeout(() => row.classList.remove('ring-2', 'ring-emerald-400', 'bg-emerald-50'), 2400);
                }
            }, 140);
        }
    } finally {
        window._isJumpingToBnu = false;
        renderSpjReturnBanner();
    }
}

function stepBnuJumpQueue(delta) {
    const ctx = getTopSpjNavFrame();
    if (!ctx || !Array.isArray(ctx.queue) || ctx.queue.length === 0) return;
    const nextIdx = (typeof ctx.queueIndex === 'number' ? ctx.queueIndex : 0) + delta;
    if (nextIdx < 0 || nextIdx >= ctx.queue.length) return;
    const item = ctx.queue[nextIdx];
    if (!item) return;
    jumpToBnuModuleItem(item.bulanKey, item.noBukti, item.kategori, {
        source: ctx.source,
        originMod: ctx.originMod,
        originSub: ctx.originSub,
        originLabel: ctx.originLabel,
        prevMonth: ctx.prevMonth,
        prevSearch: ctx.prevSearch,
        prevLedgerTab: ctx.prevLedgerTab,
        uraian: item.uraian || '',
        queue: ctx.queue,
        queueIndex: nextIdx,
        replaceTop: true
    });
}

function jumpToBnuModuleItem(bulanKey, noBukti, kategori, originOpts = null) {
    const bnu = String(noBukti || '').trim().toUpperCase();
    const prevMonthBeforeJump = (originOpts && originOpts.prevMonth !== undefined)
        ? originOpts.prevMonth
        : (appState.activeMonth || 'all');
    const prevSearchBeforeJump = (originOpts && originOpts.prevSearch !== undefined)
        ? originOpts.prevSearch
        : (document.getElementById('draft-search-input')?.value || '');
    const prevLedgerTabBeforeJump = (originOpts && originOpts.prevLedgerTab !== undefined)
        ? originOpts.prevLedgerTab
        : (typeof bkuActiveLedgerTab !== 'undefined' ? bkuActiveLedgerTab : 'belanja');

    if (bnu && bulanKey) {
        window._spjVisitedBnuKeys.add(`${bulanKey}::${bnu}`);
    }

    const src = originOpts?.source || 'audit';
    const originMod = originOpts?.originMod || (src === 'audit' ? 'pendukung' : 'spj');
    const originSub = originOpts?.originSub !== undefined ? originOpts.originSub : (src === 'audit' ? 'audit' : 'referensi');
    const originLabel = originOpts?.originLabel || (src === 'audit' ? 'Audit BNU' : 'Referensi BKU');
    const targetRoute = _resolveTargetModSubForKategori(kategori || 'spj');
    const queue = Array.isArray(originOpts?.queue) ? originOpts.queue : [];
    let qIdx = typeof originOpts?.queueIndex === 'number' ? originOpts.queueIndex : -1;
    if (qIdx < 0 && queue.length > 0) {
        qIdx = queue.findIndex(q => q.bulanKey === bulanKey && String(q.noBukti || '').trim().toUpperCase() === bnu && q.kategori === kategori);
        if (qIdx < 0) qIdx = queue.findIndex(q => q.bulanKey === bulanKey && String(q.noBukti || '').trim().toUpperCase() === bnu);
    }

    pushSpjNavFrame({
        kind: 'bnu_jump',
        focusOnly: Boolean(bnu && kategori !== 'pajak'),
        source: src,
        originMod,
        originSub,
        originLabel,
        targetMod: targetRoute.mod,
        targetSub: targetRoute.sub,
        prevMonth: prevMonthBeforeJump,
        prevSearch: prevSearchBeforeJump,
        prevLedgerTab: prevLedgerTabBeforeJump,
        bulanKey: bulanKey || 'all',
        noBukti: bnu || (kategori === 'pajak' ? 'PAJAK' : '-'),
        kategori: kategori || 'spj',
        uraian: originOpts?.uraian || '',
        queue,
        queueIndex: qIdx
    }, { replaceTopIfSameKind: Boolean(originOpts?.replaceTop) });

    if (bulanKey && bulanKey !== 'all') {
        appState.activeMonth = bulanKey;
        if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
        if (typeof syncHeaderMonthPillUI === 'function') syncHeaderMonthPillUI();
    }

    let foundTarget = true;
    const jumpNavOpts = { preserveFocus: true };
    window._isJumpingToBnu = true;
    try {
        if (kategori === 'pajak') {
            switchMainModule('pendukung', jumpNavOpts);
            if (typeof switchPendukungSheet === 'function') switchPendukungSheet('pajak');
        } else if (kategori === 'spj' || kategori === 'non_siplah') {
            const tx = (appState.transactions || []).find(t => getTxMonthKey(t) === bulanKey && String(t.noBukti || '').trim().toUpperCase() === bnu)
                || (appState.transactions || []).find(t => String(t.noBukti || '').trim().toUpperCase() === bnu);
            if (tx) {
                const txIdx = (appState.transactions || []).findIndex(t => t.id === tx.id);
                if (txIdx >= 0) appState.activeTxIndex = txIdx;
            }
            switchMainModule('spj', jumpNavOpts);
            switchSpjTab('transaksi');
            if (tx && typeof selectTransactionById === 'function') {
                selectTransactionById(tx.id);
            } else {
                foundTarget = false;
            }
        } else if (kategori === 'konsumsi') {
            const mtg = (appState.meetings || []).find(m => (m.bulanKey || getMonthKeyFromIso(m.tanggal)) === bulanKey && String(m.nomorBnu || '').trim().toUpperCase() === bnu)
                || (appState.meetings || []).find(m => String(m.nomorBnu || '').trim().toUpperCase() === bnu);
            if (mtg) {
                const mIdx = (appState.meetings || []).findIndex(m => m.id === mtg.id);
                if (mIdx >= 0) appState.activeMeetingIndex = mIdx;
            }
            switchMainModule('konsumsi', jumpNavOpts);
            if (mtg && typeof selectMeetingById === 'function') {
                selectMeetingById(mtg.id);
            } else {
                foundTarget = false;
            }
        } else if (kategori === 'honor' || kategori === 'tukang' || kategori === 'ekskul' || kategori === 'kuota' || kategori === 'listrik') {
            const modeKey = kategori === 'honor' ? 'guru' : kategori;
            appState.activeHonorMode = modeKey;
            const cfgM = typeof getPayModeConfig === 'function' ? getPayModeConfig(modeKey) : null;
            let matchedPer = null;
            if (cfgM) {
                const pool = appState[cfgM.periodKey] || [];
                matchedPer = pool.find(p => getHonorPeriodMonthKey(p) === bulanKey && periodHasBnuToken(p.nomorBnu, bnu))
                    || pool.find(p => periodHasBnuToken(p.nomorBnu, bnu))
                    || (modeKey === 'listrik' ? null : pool.find(p => getHonorPeriodMonthKey(p) === bulanKey));
                if (matchedPer) {
                    const idx = pool.findIndex(p => p.id === matchedPer.id);
                    if (idx >= 0) appState[cfgM.activeIdxKey] = idx;
                } else {
                    foundTarget = false;
                }
            }
            switchMainModule('honor', jumpNavOpts);
            if (matchedPer && typeof selectPeriodByIdByMode === 'function') {
                selectPeriodByIdByMode(modeKey, matchedPer.id);
            }
        } else if (kategori === 'transpor') {
            const tr = (appState.transporItems || []).find(t => (t.bulanKey || getMonthKeyFromIso(t.tanggal)) === bulanKey && String(t.nomorBnu || '').trim().toUpperCase() === bnu)
                || (appState.transporItems || []).find(t => String(t.nomorBnu || '').trim().toUpperCase() === bnu);
            if (tr) {
                const trIdx = (appState.transporItems || []).findIndex(t => t.id === tr.id);
                if (trIdx >= 0) appState.activeTransporIndex = trIdx;
            }
            switchMainModule('transpor', jumpNavOpts);
            if (tr && typeof selectTransporById === 'function') {
                selectTransporById(tr.id);
            } else {
                foundTarget = false;
            }
        } else if (kategori === 'pemeliharaan') {
            const pkg = (appState.maintenancePackages || []).find(p => {
                const pBnu = typeof getMaintPkgNoBnu === 'function' ? getMaintPkgNoBnu(p) : (p.noBukti || p.noBnu || '');
                return String(pBnu || '').toUpperCase().includes(bnu) || String(p.noBnu || '').toUpperCase().includes(bnu);
            }) || (appState.maintenancePackages || []).find(p => String(p.tglMulai || '').slice(0, 7) === bulanKey);
            if (pkg) {
                const pIdx = (appState.maintenancePackages || []).findIndex(p => p.id === pkg.id);
                if (pIdx >= 0) appState.activeMaintPkgIndex = pIdx;
            }
            switchMainModule('pemeliharaan', jumpNavOpts);
            if (pkg && typeof selectMaintPkgById === 'function') {
                selectMaintPkgById(pkg.id);
            } else {
                foundTarget = false;
            }
        }
    } finally {
        window._isJumpingToBnu = false;
    }

    renderSpjReturnBanner();
    if (foundTarget) {
        toast(`Membuka ${bnu || 'Pajak'} pada modul ${SPJ_JUMP_CAT_LABEL[kategori] || kategori}.`, 'info');
    } else {
        toast(`${bnu || 'Baris ini'} belum terdistribusi ke modul ${SPJ_JUMP_CAT_LABEL[kategori] || kategori}. Klik "Kirim ke Semua Modul" di Smart Import BKU terlebih dahulu.`, 'info');
    }
}

function openSpjFromAuditBnu(index) {
    const q = Array.isArray(window._lastAuditBnuQueue) ? window._lastAuditBnuQueue : [];
    const item = q[index];
    if (!item) return;
    jumpToBnuModuleItem(item.bulanKey, item.noBukti, item.kategori, {
        source: 'audit',
        uraian: item.uraian || '',
        queue: q,
        queueIndex: index
    });
}

function openSpjFromReferensiBku(bulanKey, noBukti, kategori) {
    const bnuUp = String(noBukti || '').trim().toUpperCase();
    const q = Array.isArray(window._lastReferensiBkuQueue) ? window._lastReferensiBkuQueue : [];
    let qIdx = q.findIndex(it => it.bulanKey === bulanKey && it.noBukti === bnuUp && it.kategori === kategori);
    if (qIdx < 0) qIdx = q.findIndex(it => it.bulanKey === bulanKey && it.noBukti === bnuUp);
    const matched = qIdx >= 0 ? q[qIdx] : null;
    jumpToBnuModuleItem(bulanKey, bnuUp, kategori, {
        source: 'referensi',
        uraian: matched?.uraian || '',
        queue: q,
        queueIndex: qIdx
    });
}

function renderAuditKelengkapanBnuView() {
    const { yr, items } = computeBnuCompletenessAudit();
    const selBulanEl = document.getElementById('audit-bnu-bulan');
    if (selBulanEl) {
        const curVal = selBulanEl.value || 'all';
        const months = Array.from(new Set(items.map(i => i.bulanKey))).sort();
        selBulanEl.innerHTML = `<option value="all">Semua Bulan (${items.length} Bukti)</option>` +
            months.map(mk => `<option value="${esc(mk)}" ${curVal === mk ? 'selected' : ''}>${esc(formatMonthKeyLabel(mk))}</option>`).join('');
    }

    const fBulan = selBulanEl?.value || 'all';
    const fStatus = document.getElementById('audit-bnu-status')?.value || 'all';
    const q = (document.getElementById('audit-bnu-search')?.value || '').trim().toLowerCase();

    const filtered = items.filter(it => {
        if (fBulan !== 'all' && it.bulanKey !== fBulan) return false;
        if (fStatus === 'siap' && it.status !== 'siap') return false;
        if (fStatus === 'kurang_ntpn' && it.status !== 'kurang_ntpn') return false;
        if (fStatus === 'belum_foto' && it.hasPhoto) return false;
        if (fStatus === 'perlu_cek' && it.status !== 'perlu_cek') return false;
        if (q && !(it.noBukti.toLowerCase().includes(q) || it.uraian.toLowerCase().includes(q) || it.catLabel.toLowerCase().includes(q))) return false;
        return true;
    });

    const cntSiap = items.filter(i => i.status === 'siap').length;
    const cntNtpn = items.filter(i => i.status === 'kurang_ntpn').length;
    const cntCek = items.filter(i => i.status === 'perlu_cek').length;
    const cntNoFoto = items.filter(i => !i.hasPhoto).length;

    const kpiEl = document.getElementById('audit-bnu-kpi-bar');
    if (kpiEl) {
        kpiEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                <div class="text-[11px] font-bold text-emerald-800">Siap Cetak (Klop)</div>
                <div class="text-lg font-extrabold text-emerald-700">${cntSiap} <span class="text-xs font-semibold text-slate-500">/ ${items.length} BNU</span></div>
            </div>
            <div class="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
                <div class="text-[11px] font-bold text-amber-800">Belum Isi NTPN Pajak</div>
                <div class="text-lg font-extrabold text-amber-700">${cntNtpn} <span class="text-xs font-semibold">Bukti</span></div>
            </div>
            <div class="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5">
                <div class="text-[11px] font-bold text-sky-800">Info: Belum Upload Foto</div>
                <div class="text-lg font-extrabold text-sky-700">${cntNoFoto} <span class="text-xs font-semibold">SPJ/Ekskul</span></div>
            </div>
            <div class="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5">
                <div class="text-[11px] font-bold text-rose-800">Perlu Cek / Selisih</div>
                <div class="text-lg font-extrabold text-rose-700">${cntCek} <span class="text-xs font-semibold">Bukti</span></div>
            </div>
        </div>`;
    }

    const tbody = document.getElementById('audit-bnu-tbody');
    if (!tbody) return;
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-8 text-center text-slate-400 italic">Tidak ada bukti BNU/BPU yang cocok dengan filter saat ini.</td></tr>`;
        return;
    }

    window._lastAuditBnuQueue = filtered.map(it => ({
        bulanKey: it.bulanKey,
        noBukti: it.noBukti,
        kategori: it.kategori,
        uraian: it.uraian
    }));

    tbody.innerHTML = filtered.map((it, idx) => {
        const taxHtml = !it.hasTax
            ? '<span class="text-[11px] text-slate-400">Non-Pajak</span>'
            : (it.allNtpnFilled
                ? `<div class="text-[11px] font-bold text-emerald-700">${fmtRp(it.totalPajak)}</div><div class="font-mono text-[10px] text-emerald-900">${esc(it.ntpnSample)}</div>`
                : `<button type="button" onclick="switchPendukungSheet('pajak')" class="px-2 py-0.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[10px] cursor-pointer">${fmtRp(it.totalPajak)} • Isi NTPN</button>`);

        const stBadge = it.status === 'siap'
            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]"><i class="fa-solid fa-check mr-1"></i>Siap Cetak</span>`
            : (it.status === 'kurang_ntpn'
                ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px]"><i class="fa-solid fa-clock mr-1"></i>Kurang NTPN</span>`
                : `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]"><i class="fa-solid fa-triangle-exclamation mr-1"></i>${esc(it.statusLabel)}</span>`);

        const photoNote = !it.hasPhoto ? `<div class="text-[10px] text-sky-700 mt-0.5"><i class="fa-regular fa-image mr-0.5"></i>Belum foto</div>` : '';
        const bnuUpAudit = String(it.noBukti || '').trim().toUpperCase();
        const rowKey = `${it.bulanKey}::${bnuUpAudit}`;
        const isDone = typeof isBnuCompleted === 'function' && isBnuCompleted(it.bulanKey, bnuUpAudit);
        const auditCheckBtn = `<button type="button" onclick="event.stopPropagation(); toggleBnuCompletedStatus('${esc(it.bulanKey)}', '${esc(bnuUpAudit)}')" class="ml-1 inline-flex items-center align-middle cursor-pointer transition hover:scale-110" title="${isDone ? 'Selesai dikerjakan / sudah dicetak (tersimpan permanen). Klik untuk batalkan tanda.' : 'Belum dicetak/selesai. Otomatis terceklis saat dicetak, atau klik untuk tandai selesai.'}"><i class="${isDone ? 'fa-solid fa-circle-check text-emerald-600 text-[11px]' : 'fa-regular fa-circle text-slate-300 hover:text-emerald-500 text-[10px]'}"></i></button>`;

        return `
        <tr data-bnu-row-key="${esc(rowKey)}" class="${isDone ? 'bg-emerald-50/45 hover:bg-emerald-50/80' : 'hover:bg-slate-50'} transition">
            <td class="py-2 px-2.5 text-center font-mono text-slate-400">${idx + 1}</td>
            <td class="py-2 px-2.5 text-center font-mono font-extrabold text-slate-900 whitespace-nowrap">${esc(it.noBukti)}${auditCheckBtn}</td>
            <td class="py-2 px-2.5 text-center whitespace-nowrap text-slate-600">${esc(fmtTanggalDash(it.tanggal))}</td>
            <td class="py-2 px-3">
                <div class="font-semibold text-slate-900 leading-snug">${esc(it.uraian)}</div>
                <div class="text-[10px] font-mono text-slate-400">${esc(it.rekening)}</div>
            </td>
            <td class="py-2 px-2.5 text-center"><span class="px-2 py-0.5 rounded-md font-bold text-[10px] ${it.catBadgeCls}">${esc(it.catLabel)}</span></td>
            <td class="py-2 px-2.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">${fmtRp(it.nominalBku, false)}</td>
            <td class="py-2 px-2.5 text-center">${taxHtml}</td>
            <td class="py-2 px-2.5 text-center">${stBadge}${photoNote}</td>
            <td class="py-2 px-2.5 text-center">
                <button type="button" onclick="openSpjFromAuditBnu(${idx})" class="px-2.5 py-1 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                    <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i><span>Buka SPJ</span>
                </button>
            </td>
        </tr>`;
    }).join('');
}

function printAuditKelengkapanBnuDoc() {
    const { yr, items } = computeBnuCompletenessAudit();
    const sc = appState.school || {};
    const bdr = 'border:1px solid #000; padding:3px 5px; font-size:7.8pt;';
    const rows = items.map((it, i) => `
        <tr>
            <td style="${bdr} text-align:center;">${i + 1}</td>
            <td style="${bdr} text-align:center; font-weight:bold;">${esc(it.noBukti)}</td>
            <td style="${bdr} text-align:center;">${esc(fmtTanggalDash(it.tanggal))}</td>
            <td style="${bdr}">${esc(it.uraian)}</td>
            <td style="${bdr} text-align:center;">${esc(it.catLabel)}</td>
            <td style="${bdr} text-align:right;">${fmtRp(it.nominalBku, false)}</td>
            <td style="${bdr} text-align:center;">${it.hasTax ? (it.allNtpnFilled ? 'NTPN: ' + esc(it.ntpnSample) : 'Belum NTPN') : '-'}</td>
            <td style="${bdr} text-align:center; font-weight:bold;">${esc(it.statusLabel)}</td>
        </tr>`).join('');
    const html = `
    <div class="doc-page is-landscape" style="font-family:Arial,sans-serif; padding:10mm;">
        <div style="text-align:center; font-weight:bold; font-size:10.5pt; margin-bottom:8px;">
            DAFTAR PERIKSA (CHECKLIST) KELENGKAPAN BUKTI SPJ BOSP — ${esc((sc.sekolah || '').toUpperCase())} (TA ${esc(yr)})
        </div>
        <table style="width:100%; border-collapse:collapse;">
            <thead><tr style="background:#f1f5f9; font-weight:bold;">
                <th style="${bdr}">No</th><th style="${bdr}">No. Bukti</th><th style="${bdr}">Tanggal</th>
                <th style="${bdr}">Uraian Belanja BKU</th><th style="${bdr}">Modul</th>
                <th style="${bdr}">Nominal (Rp)</th><th style="${bdr}">Pajak / NTPN</th><th style="${bdr}">Status</th>
            </tr></thead>
            <tbody>${rows}</tbody>
        </table>
    </div>`;
    executePrintDirect(html, 'landscape', `Checklist_Kelengkapan_BNU_${yr}`);
}

async function exportAuditKelengkapanBnuToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat.', 'error');
        return;
    }
    const { yr, items } = computeBnuCompletenessAudit();
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('CHECKLIST_BNU');
    ws.columns = [{ width: 6 }, { width: 12 }, { width: 13 }, { width: 48 }, { width: 20 }, { width: 16 }, { width: 22 }, { width: 18 }, { width: 18 }];
    const thin = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    ['No', 'No. Bukti', 'Tanggal', 'Uraian Belanja BKU', 'Modul SPJ', 'Nominal BKU', 'Pajak & NTPN', 'Foto Dokumentasi', 'Status Kelengkapan'].forEach((h, i) => {
        const c = ws.getCell(1, i + 1);
        c.value = h; c.font = { bold: true }; c.border = thin;
    });
    items.forEach((it, idx) => {
        const rn = idx + 2;
        [idx + 1, it.noBukti, fmtTanggalDash(it.tanggal), it.uraian, it.catLabel, it.nominalBku, it.hasTax ? (it.ntpnSample || 'Belum NTPN') : 'Non-Pajak', it.hasPhoto ? 'Lengkap/Tidak Wajib' : 'Belum Upload Foto', it.statusLabel].forEach((v, ci) => {
            const c = ws.getCell(rn, ci + 1);
            c.value = v; c.border = thin;
            if (ci === 5) c.numFmt = '#,##0';
        });
    });
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `Checklist_Kelengkapan_BNU_${yr}.xlsx`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('File Excel Checklist Kelengkapan BNU (.xlsx) berhasil diunduh!', 'success');
}
