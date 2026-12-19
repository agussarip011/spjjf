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
                uraianList: [], nominalBku: 0
            });
        }
        const g = groups.get(gk);
        g.nominalBku += Math.round(Number(d.jumlah) || 0);
        if (d.uraian && !g.uraianList.includes(d.uraian)) g.uraianList.push(d.uraian);
    });

    const catMeta = {
        spj: { label: 'SPJ Barang/Jasa', badgeCls: 'bg-blue-100 text-blue-800' },
        konsumsi: { label: 'Konsumsi & Rapat', badgeCls: 'bg-emerald-100 text-emerald-800' },
        honor: { label: 'Honor Guru/Tendik', badgeCls: 'bg-violet-100 text-violet-800' },
        tukang: { label: 'Upah Tukang', badgeCls: 'bg-amber-100 text-amber-800' },
        ekskul: { label: 'Honor Ekskul', badgeCls: 'bg-indigo-100 text-indigo-800' },
        kuota: { label: 'Pulsa / Kuota', badgeCls: 'bg-cyan-100 text-cyan-800' },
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

        if (kat === 'spj') {
            const tx = (appState.transactions || []).find(t => getTxMonthKey(t) === mk && String(t.noBukti || '').trim().toUpperCase() === bnu);
            if (tx) {
                inModule = true;
                nominalModul = calcTxTotals(tx).bruto;
                hasPhoto = Array.isArray(tx.photos) && tx.photos.length > 0;
                if (!hasPhoto) notes.push('Belum foto');
                if (!tx.vendorId) notes.push('Belum pilih toko');
            }
        } else if (kat === 'konsumsi') {
            const mtgs = (appState.meetings || []).filter(m => (m.bulanKey || getMonthKeyFromIso(m.tanggal)) === mk && periodHasBnuToken(m.nomorBnu, bnu));
            if (mtgs.length > 0) {
                inModule = true;
                nominalModul = mtgs.reduce((s, m) => s + (Number(m.nominal) || 0), 0);
            }
        } else if (kat === 'honor' || kat === 'tukang' || kat === 'ekskul' || kat === 'kuota') {
            const modeKey = kat === 'honor' ? 'guru' : kat;
            const cfgM = typeof getPayModeConfig === 'function' ? getPayModeConfig(modeKey) : null;
            const pool = cfgM ? (appState[cfgM.periodKey] || []) : [];
            const per = pool.find(p => getHonorPeriodMonthKey(p) === mk && periodHasBnuToken(p.nomorBnu, bnu)) || pool.find(p => getHonorPeriodMonthKey(p) === mk);
            if (per) {
                inModule = true;
                const fallbackRecs = cfgM ? (appState[cfgM.recKey] || []) : [];
                nominalModul = typeof getActiveHonorTotals === 'function' ? getActiveHonorTotals(per.recipients || fallbackRecs).bruto : 0;
                nominalCompareBku = drafts.filter(d => getDraftMonthKey(d) === mk && (d.kategori || 'spj') === kat && (periodHasBnuToken(per.nomorBnu, d.noBukti) || pool.filter(x => getHonorPeriodMonthKey(x) === mk).length === 1))
                    .reduce((s, d) => s + Math.round(Number(d.jumlah) || 0), 0) || g.nominalBku;
                if (kat === 'ekskul') {
                    hasPhoto = Array.isArray(per.photos) && per.photos.length > 0;
                    if (!hasPhoto) notes.push('Belum foto ekskul');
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

        return {
            ...g, uraian,
            catLabel: (catMeta[kat] || catMeta.spj).label,
            catBadgeCls: (catMeta[kat] || catMeta.spj).badgeCls,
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

function jumpToBnuModuleItem(bulanKey, noBukti, kategori) {
    const bnu = String(noBukti || '').trim().toUpperCase();
    appState.activeMonth = bulanKey || 'all';
    renderAllMonthBars();

    if (kategori === 'spj') {
        switchMainModule('spj');
        switchSpjTab('transaksi');
        const idx = (appState.transactions || []).findIndex(t => getTxMonthKey(t) === bulanKey && String(t.noBukti || '').trim().toUpperCase() === bnu);
        if (idx >= 0) selectTransactionRow(idx);
    } else if (kategori === 'konsumsi') {
        switchMainModule('konsumsi');
        const idx = (appState.meetings || []).findIndex(m => (m.bulanKey || getMonthKeyFromIso(m.tanggal)) === bulanKey && String(m.nomorBnu || '').trim().toUpperCase() === bnu);
        if (idx >= 0 && typeof selectMeetingRow === 'function') selectMeetingRow(idx);
    } else if (kategori === 'honor' || kategori === 'tukang' || kategori === 'ekskul' || kategori === 'kuota') {
        const modeKey = kategori === 'honor' ? 'guru' : kategori;
        appState.activeHonorMode = modeKey;
        const cfgM = typeof getPayModeConfig === 'function' ? getPayModeConfig(modeKey) : null;
        if (cfgM) {
            const pool = appState[cfgM.periodKey] || [];
            let idx = pool.findIndex(p => getHonorPeriodMonthKey(p) === bulanKey && periodHasBnuToken(p.nomorBnu, bnu));
            if (idx < 0) idx = pool.findIndex(p => getHonorPeriodMonthKey(p) === bulanKey);
            if (idx >= 0) appState[cfgM.activeIdxKey] = idx;
        }
        switchMainModule('honor');
    } else if (kategori === 'transpor') {
        switchMainModule('transpor');
        const idx = (appState.transporItems || []).findIndex(t => (t.bulanKey || getMonthKeyFromIso(t.tanggal)) === bulanKey && String(t.nomorBnu || '').trim().toUpperCase() === bnu);
        if (idx >= 0 && typeof selectTransporRow === 'function') selectTransporRow(idx);
    }
    toast(`Membuka ${bnu} pada modul terkait!`, 'info');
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

        return `
        <tr class="hover:bg-slate-50 transition">
            <td class="py-2 px-2.5 text-center font-mono text-slate-400">${idx + 1}</td>
            <td class="py-2 px-2.5 text-center font-mono font-extrabold text-slate-900">${esc(it.noBukti)}</td>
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
                <button type="button" onclick="jumpToBnuModuleItem('${esc(it.bulanKey)}', '${esc(it.noBukti)}', '${esc(it.kategori)}')" class="px-2.5 py-1 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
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
