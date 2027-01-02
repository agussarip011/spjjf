// ==================== TRANSAKSI SPJ BOS & HALAMAN AWAL DATA UTAMA ====================
function getVendor(id) {
    return appState.vendors.find(v => v.id === id) || { nama: '-', pimpinan: '-', jabatan: 'Direktur', alamat: '-', alamatSurat: '-', telp: '-', npwp: '-' };
}

function getActiveTransaction() {
    const filtered = getFilteredTransactions();
    if (!filtered || filtered.length === 0) return null;
    const cur = appState.transactions[appState.activeTxIndex];
    if (cur && filtered.some(t => t.id === cur.id)) return cur;
    const firstIdx = appState.transactions.findIndex(t => t.id === filtered[0].id);
    appState.activeTxIndex = firstIdx >= 0 ? firstIdx : 0;
    return filtered[0];
}

function selectTransactionById(id) {
    const idx = appState.transactions.findIndex(t => t.id === id);
    if (idx < 0) return;
    appState.activeTxIndex = idx;
    saveState();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
}

function prevTransaction() {
    const filtered = getFilteredTransactions();
    if (filtered.length === 0) return;
    const cur = getActiveTransaction();
    const relIdx = cur ? Math.max(0, filtered.findIndex(t => t.id === cur.id)) : 0;
    selectTransactionById(filtered[(relIdx - 1 + filtered.length) % filtered.length].id);
}

function nextTransaction() {
    const filtered = getFilteredTransactions();
    if (filtered.length === 0) return;
    const cur = getActiveTransaction();
    const relIdx = cur ? Math.max(0, filtered.findIndex(t => t.id === cur.id)) : 0;
    selectTransactionById(filtered[(relIdx + 1) % filtered.length].id);
}

function isTxNonSiplah(tx) {
    return Boolean(tx && tx.jalurPengadaan === 'non_siplah');
}

function applySpjJalurVisibility(tx) {
    const isNon = isTxNonSiplah(tx);
    const nonOnlyTabs = ['pembandingan', 'negosiasi', 'sp', 'pemeriksaan', 'bast'];
    nonOnlyTabs.forEach(t => {
        document.getElementById('spj-sheet-tab-' + t)?.classList.toggle('hidden', !isNon);
    });
    document.getElementById('du-card-pembandingan')?.classList.toggle('hidden', !isNon);
    document.getElementById('du-block-negosiasi-notes')?.classList.toggle('hidden', !isNon);
    document.querySelectorAll('#du-form-container .du-nonsiplah-only').forEach(el => {
        el.classList.toggle('hidden', !isNon);
    });

    const guideHint = document.getElementById('du-jalur-guide-hint');
    if (guideHint) {
        guideHint.textContent = isNon
            ? '1. Lengkapi Workplan, pembanding & tanggal → 2. Cek rincian barang → 3. Cetak paket 7 sheet'
            : '1. Cek Workplan & penyedia → 2. Periksa rincian barang → 3. Cetak Workplan';
        guideHint.className = 'text-xs text-slate-500';
    }
    const blok3Title = document.getElementById('du-blok3-title');
    if (blok3Title) blok3Title.textContent = isNon ? 'Tanggal, Waktu Serah & Nomor Surat' : 'Tanggal & Waktu Serah (Workplan)';
    const itemsTitle = document.getElementById('du-card-items-title');
    if (itemsTitle) itemsTitle.textContent = isNon ? 'Rincian Barang, Negosiasi & Pemeriksaan' : 'Rincian Barang & Harga (Workplan)';

    const btnSip = document.getElementById('btn-tx-jalur-siplah');
    const btnNon = document.getElementById('btn-tx-jalur-nonsiplah');
    if (btnSip && btnNon) {
        btnSip.className = !isNon
            ? 'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition bg-[#0d5da6] text-white shadow-2xs'
            : 'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition text-slate-600 hover:text-slate-900';
        btnNon.className = isNon
            ? 'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition bg-[#0d5da6] text-white shadow-2xs'
            : 'px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition text-slate-600 hover:text-slate-900';
    }
    const titleEl = document.getElementById('spj-ribbon-mode-title');
    if (titleEl) titleEl.textContent = isNon ? 'Data Pendukung Non-SIPLah (7 Sheet)' : 'Data Pendukung SIPLah (Workplan)';
    const pktLbl = document.getElementById('lbl-spj-print-paket');
    if (pktLbl) pktLbl.textContent = isNon ? 'Cetak Paket (6 Dok)' : 'Cetak Workplan';
    const xlsLbl = document.getElementById('lbl-spj-export-excel');
    if (xlsLbl) xlsLbl.textContent = isNon ? 'Excel (7 Sheet)' : 'Excel (Workplan)';

    if (!isNon && nonOnlyTabs.includes(appState.activeSpjSheet)) {
        appState.activeSpjSheet = 'workplan';
        ['utama', 'workplan', ...nonOnlyTabs].forEach(s => {
            document.getElementById('spj-sheet-' + s)?.classList.toggle('hidden', s !== 'workplan');
            document.getElementById('spj-sheet-tab-' + s)?.classList.toggle('active', s === 'workplan');
        });
    }
}

function setActiveTxJalurPengadaan(jalur, txIdOverride = null) {
    const tx = txIdOverride
        ? (appState.transactions || []).find(t => t.id === txIdOverride)
        : getActiveTransaction();
    if (!tx) return;
    const nextJalur = jalur === 'non_siplah' ? 'non_siplah' : 'siplah';
    tx.jalurPengadaan = nextJalur;
    if (nextJalur === 'non_siplah' && (!tx.kategoriSiplah || /melalui\s+SIPLah/i.test(tx.kategoriSiplah))) {
        tx.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)';
    } else if (nextJalur === 'siplah' && tx.kategoriSiplah === 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)') {
        tx.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
    }

    // Sinkronkan dua arah ke drafts, bkuLedger & meetings pada No. Bukti & bulan yang sama (per-BNU override)
    const bnuUp = String(tx.noBukti || '').trim().toUpperCase();
    const mk = getTxMonthKey(tx);
    const nextKat = nextJalur === 'non_siplah' ? 'non_siplah' : 'spj';
    if (bnuUp) {
        (appState.drafts || []).forEach(d => {
            if (getDraftMonthKey(d) === mk && String(d.noBukti || '').trim().toUpperCase() === bnuUp) {
                if (d.kategori === 'spj' || d.kategori === 'non_siplah') {
                    d.kategori = nextKat;
                    d.jalurPengadaan = nextJalur;
                    d.jalurManualOverride = true;
                } else if (d.kategori === 'konsumsi') {
                    d.jalurPengadaan = nextJalur;
                    d.jalurManualOverride = true;
                }
            }
        });
        (appState.bkuLedger || []).forEach(r => {
            if (r.rowType === 'belanja' && (r.bulanKey || getMonthKeyFromIso(r.tanggal)) === mk && String(r.noBukti || '').trim().toUpperCase() === bnuUp) {
                if (r.kategori === 'spj' || r.kategori === 'non_siplah') {
                    r.kategori = nextKat;
                    r.jalurPengadaan = nextJalur;
                    r.jalurManualOverride = true;
                } else if (r.kategori === 'konsumsi') {
                    r.jalurPengadaan = nextJalur;
                    r.jalurManualOverride = true;
                }
            }
        });
        (appState.meetings || []).forEach(m => {
            if ((m.bulanKey || getMonthKeyFromIso(m.tanggal || m.tanggalLunas)) === mk && String(m.nomorBnu || '').trim().toUpperCase() === bnuUp) {
                m.jalurPengadaan = nextJalur;
                m.jalurManualOverride = true;
            }
        });
    }

    saveState();
    applySpjJalurVisibility(getActiveTransaction());
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    if (typeof renderDraftsTable === 'function') renderDraftsTable();
    toast(nextJalur === 'non_siplah'
        ? `${tx.noBukti || 'Transaksi'} diubah ke Non-SIPLah — seluruh 7 sheet aktif!`
        : `${tx.noBukti || 'Transaksi'} diubah ke SIPLah — hanya data & Workplan yang dipakai.`, 'info');
}

function switchSpjSheet(sheetName) {
    const tx = getActiveTransaction();
    const isNon = isTxNonSiplah(tx);
    const valid = isNon
        ? ['utama', 'workplan', 'pembandingan', 'negosiasi', 'sp', 'pemeriksaan', 'bast']
        : ['utama', 'workplan'];
    if (!valid.includes(sheetName)) sheetName = isNon ? 'utama' : 'workplan';
    appState.activeSpjSheet = sheetName;
    saveState();

    ['utama', 'workplan', 'pembandingan', 'negosiasi', 'sp', 'pemeriksaan', 'bast'].forEach(s => {
        document.getElementById('spj-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        document.getElementById('spj-sheet-tab-' + s)?.classList.toggle('active', s === sheetName);
    });
    applySpjJalurVisibility(tx);
    if (sheetName !== 'utama') renderSpjActivePrintSheets();
}

function updateSpjHeaderAndFormula() {
    const filtered = getFilteredTransactions();
    const tx = getActiveTransaction();
    const total = filtered.length;
    const idx = (total > 0 && tx) ? (filtered.findIndex(t => t.id === tx.id) + 1) : 0;
    const lbl = document.getElementById('nav-tx-label');
    const sum = document.getElementById('active-tx-summary');
    const ban = document.getElementById('du-active-tx-banner');

    if (lbl) lbl.textContent = `Transaksi #${idx} / ${total}`;
    if (ban) {
        ban.textContent = tx ? `Aktif: #${idx} (${tx.noBukti || '-'})` : 'Aktif: Belum ada';
    }
    if (sum) {
        if (!tx) {
            sum.textContent = `Belum ada transaksi SPJ pada ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`;
        } else {
            const tot = calcTxTotals(tx);
            const rekName = getArkasRekeningName(tx.rekening);
            sum.innerHTML = `<span class="font-bold text-blue-700">[${esc(tx.noBukti || '-')}]</span> ` +
                `<span class="font-mono text-emerald-700 font-semibold">${esc(tx.rekening || '-')}</span> ` +
                `${rekName ? `<span class="text-slate-500">(${esc(rekName)})</span> ` : ''}&bull; ` +
                `<span>${esc(tx.uraian || '-')}</span> &bull; ` +
                `<span class="font-bold text-slate-900">Jumlah: ${esc(fmtRp(tot.bruto))}</span>`;
        }
    }

    const kuotaBtn = document.getElementById('btn-spj-open-kuota-lampiran');
    const kuotaLbl = document.getElementById('lbl-spj-open-kuota-lampiran');
    if (kuotaBtn) {
        const mkTx = tx ? getTxMonthKey(tx) : '';
        const bnuUp = tx ? String(tx.noBukti || '').trim().toUpperCase() : '';
        const kuotaSibs = (tx && bnuUp)
            ? (appState.drafts || []).filter(d => d.kategori === 'kuota' && getDraftMonthKey(d) === mkTx && String(d.noBukti || '').trim().toUpperCase() === bnuUp)
            : [];
        if (kuotaSibs.length > 0) {
            const kTotal = kuotaSibs.reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
            kuotaBtn.classList.remove('hidden');
            if (kuotaLbl) kuotaLbl.textContent = `Lampiran Pulsa/Kuota (${fmtRp(kTotal)})`;
            kuotaBtn.title = `Workplan/PBJ ${bnuUp} sudah mencakup total BKU penuh. Klik untuk membuka lampiran Bukti Penerima Pulsa & Kuota (${fmtRp(kTotal)}).`;
        } else {
            kuotaBtn.classList.add('hidden');
        }
    }
}

function openKuotaSheetForActiveTx() {
    const tx = getActiveTransaction();
    if (!tx) return;
    const mk = getTxMonthKey(tx);
    const bnuUp = String(tx.noBukti || '').trim().toUpperCase();
    if (!bnuUp) return;
    if (typeof pushSpjNavFrame === 'function') {
        pushSpjNavFrame({
            kind: 'spj_to_kuota',
            source: 'spj_tx',
            originMod: 'spj',
            originSub: 'transaksi',
            originLabel: tx.jalurPengadaan === 'non_siplah' ? 'Non-SIPLah' : 'SIPLah',
            targetMod: 'honor',
            targetSub: '',
            prevMonth: appState.activeMonth || 'all',
            originTxId: tx.id,
            originSpjSheet: appState.activeSpjSheet || 'utama',
            bulanKey: mk,
            noBukti: bnuUp,
            kategori: 'kuota',
            uraian: tx.uraian || '',
            focusOnly: false,
            queue: [],
            queueIndex: -1
        }, { replaceTopIfSameKind: true });
    }
    window._isJumpingToBnu = true;
    try {
        if (mk) {
            appState.activeMonth = mk;
            if (typeof renderAllMonthBars === 'function') renderAllMonthBars();
        }
        if (typeof switchHonorMode === 'function') appState.activeHonorMode = 'kuota';
        const kList = appState.kuotaPeriods || [];
        let kIdx = kList.findIndex(p => getHonorPeriodMonthKey(p) === mk && periodHasBnuToken(p.nomorBnu, bnuUp));
        if (kIdx < 0) kIdx = kList.findIndex(p => getHonorPeriodMonthKey(p) === mk);
        if (kIdx >= 0) appState.activeKuotaPeriodIndex = kIdx;
        switchMainModule('honor', { preserveFocus: true });
        if (typeof switchHonorMode === 'function') switchHonorMode('kuota');
    } finally {
        window._isJumpingToBnu = false;
    }
    if (typeof renderSpjReturnBanner === 'function') renderSpjReturnBanner();
    toast(`Membuka lampiran Bukti Penerima Pulsa & Kuota untuk ${bnuUp}.`, 'info');
}

function renderTransactionsTable() {
    const q = (document.getElementById('tx-search-input')?.value || '').toLowerCase();
    const mk = appState.activeMonth || 'all';
    const fullMonthTxs = mk === 'all' ? (appState.transactions || []) : (appState.transactions || []).filter(t => getTxMonthKey(t) === mk);
    const monthTxs = getFilteredTransactions();
    const list = monthTxs.filter(tx => {
        const v = getVendor(tx.vendorId);
        return !q || (tx.uraian || '').toLowerCase().includes(q) || (tx.spesifikasiSiplah || '').toLowerCase().includes(q) || (tx.noBukti || '').toLowerCase().includes(q) || (v.nama || '').toLowerCase().includes(q) || (tx.rekening || '').toLowerCase().includes(q);
    });
    const badgeEl = document.getElementById('badge-tx-count');
    if (badgeEl) badgeEl.textContent = String(fullMonthTxs.length);
    updateSpjHeaderAndFormula();

    const tbody = document.getElementById('spj-tx-tbody');
    if (!tbody) return;
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="11" class="py-6 text-center text-slate-400 italic">Belum ada data pengadaan SIPLah / Non-SIPLah pada bulan ini. Klik "+ Transaksi Baru" atau Import BKU ARKAS lalu kirim ke modul ini.</td></tr>';
        return;
    }
    const cur = getActiveTransaction();
    tbody.innerHTML = list.map((tx, idx) => {
        const sm = typeof getSiplahTxMeta === 'function' ? getSiplahTxMeta(tx) : null;
        const v = sm ? sm.v : getVendor(tx.vendorId);
        const total = sm ? sm.totalPembayaran : calcTxTotals(tx).bruto;
        const isSel = Boolean(cur && cur.id === tx.id);
        const isNon = isTxNonSiplah(tx);
        const nextJalur = isNon ? 'siplah' : 'non_siplah';
        const jalurBadge = isNon
            ? `<button type="button" onclick="event.stopPropagation(); setActiveTxJalurPengadaan('${nextJalur}', '${esc(tx.id)}')" title="Klik untuk ubah ke SIPLah (Workplan)" class="px-2 py-0.5 rounded-full bg-violet-100 hover:bg-violet-200 text-violet-800 border border-violet-200 text-[10px] font-extrabold cursor-pointer whitespace-nowrap">Non-SIPLah</button>`
            : `<button type="button" onclick="event.stopPropagation(); setActiveTxJalurPengadaan('${nextJalur}', '${esc(tx.id)}')" title="Klik untuk ubah ke Non-SIPLah (7 Sheet)" class="px-2 py-0.5 rounded-full bg-blue-100 hover:bg-blue-200 text-[#0d5da6] border border-blue-200 text-[10px] font-extrabold cursor-pointer whitespace-nowrap">SIPLah</button>`;
        return `
        <tr onclick="selectTransactionById('${esc(tx.id)}')" class="cursor-pointer transition ${isSel ? 'bg-blue-50/90' : 'bg-white hover:bg-slate-50'}">
            <td class="py-1.5 px-2 text-center">
                <button type="button" onclick="event.stopPropagation(); selectTransactionById('${esc(tx.id)}')" class="w-full py-1 px-1.5 rounded font-bold cursor-pointer ${isSel ? 'bg-[#0d5da6] text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">${idx + 1}</button>
            </td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap font-semibold text-slate-600">${esc(sm ? sm.bulanOnly : formatMonthKeyLabel(getTxMonthKey(tx)))}</td>
            <td class="py-1.5 px-2 text-center font-bold text-[#0d5da6] whitespace-nowrap">${esc(tx.noBukti || '-')}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap">${jalurBadge}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap">${esc(fmtDateId(tx.tglPesanan || tx.tanggal))}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap font-semibold text-slate-700">${esc(sm ? sm.jumlahRingkas : '-')}</td>
            <td class="py-1.5 px-2">${esc(sm ? sm.spesifikasi : tx.uraian)}</td>
            <td class="py-1.5 px-2 text-right font-bold text-slate-900 whitespace-nowrap">${fmtRp(total)}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap"><span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">${esc(v.jenisPenyedia || 'Perorangan')}</span></td>
            <td class="py-1.5 px-2 font-semibold">
                <div>${esc(v.nama)}</div>
                ${v.linkSiplah ? `<a href="${esc(v.linkSiplah)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="text-[10px] text-blue-600 hover:underline truncate block max-w-[155px]">Link SIPLah ↗</a>` : ''}
            </td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap" onclick="event.stopPropagation()">
                <button type="button" onclick="previewSingleTx('${esc(tx.id)}','paket_siplah')" class="px-1.5 py-1 rounded bg-blue-100 hover:bg-blue-200 text-[#0d5da6] cursor-pointer mr-0.5" title="Cetak Paket Lengkap SIPLah (6 Dokumen)"><i class="fa-solid fa-print"></i></button>
                <button type="button" onclick="deleteTx('${esc(tx.id)}')" class="px-1.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
    const focus = typeof getActiveBnuFocus === 'function' ? getActiveBnuFocus('spj') : null;
    if (focus && typeof buildFocusedBnuTableFooterRow === 'function') {
        tbody.innerHTML += buildFocusedBnuTableFooterRow(11, list.length, fullMonthTxs.length, focus.noBukti, 'transaksi');
    }
}

function createBlankQuickTx() {
    if (typeof clearActiveBnuFocus === 'function') clearActiveBnuFocus(false);
    const actMk = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : getMonthKeyFromIso(new Date().toISOString().slice(0, 10));
    const today = /^\d{4}-\d{2}$/.test(actMk) ? `${actMk}-15` : new Date().toISOString().slice(0, 10);
    const yr = today.slice(0, 4);
    const idxStr = String(appState.transactions.length + 1);
    const rom = toRomanMonth(today);
    const tahapInfo = getBosTahapFromIso(today);
    const newTx = {
        id: 'tx-' + Date.now(),
        bulanKey: getMonthKeyFromIso(today),
        jenis: 'Belanja Barang',
        noBukti: `BNU${85 + appState.transactions.length + 1}`,
        program: '08.04.13.',
        tanggal: today,
        sumberDana: appState.school.sumberDana || 'Bantuan Operasional Sekolah (BOS)',
        tahapLabel: tahapInfo.label,
        rekening: '5.1.02.01.01.0024',
        vendorId: appState.vendors[0]?.id || '',
        uraian: 'Belanja Kebutuhan Operasional Sekolah',
        uraianKwitansi: '',
        noUrut: idxStr,
        kodeKategori: 'operasional',
        kodeTahap: tahapInfo.kode,
        lamaPengerjaan: '1 Hari',
        tglPesanan: today,
        noPesanan: `${idxStr}/operasional/${tahapInfo.kode}/${rom}/${yr}`,
        tglBast: today,
        noBast: `${idxStr}//BAST/operasional/${tahapInfo.kode}/${rom}/${yr}`,
        noShp: `${idxStr}//SHP/operasional/${tahapInfo.kode}/${rom}/${yr}`,
        tglKwitansi: today,
        noKwitansi: `${idxStr}/KW/BOS/${yr}`,
        biayaKirim: 0,
        cetakLampiranGambar: true,
        photoLayout: '2',
        photos: [],
        items: [{ nama: 'Item Barang / Jasa 1', vol: 1, satuan: 'paket', harga: 0 }],
        taxes: []
    };
    appState.transactions.push(newTx);
    appState.activeTxIndex = appState.transactions.length - 1;
    saveState();
    renderAllMonthBars();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    switchSpjSheet('utama');
    toast('Transaksi baru siap diisi di Data Utama & Rincian.', 'success');
}

function syncActiveTxDates(mode) {
    const tx = getActiveTransaction();
    if (!tx) return;
    const baseIso = tx.tglBast || tx.tglKwitansi || tx.tanggal || new Date().toISOString().slice(0, 10);
    if (mode === 'same') {
        tx.tglPesanan = baseIso;
        tx.tglBatasSerah = baseIso;
        tx.tglPemeriksaan = baseIso;
        tx.tglBast = baseIso;
        tx.tglKwitansi = baseIso;
        tx.tanggal = baseIso;
        tx.bulanKey = getMonthKeyFromIso(baseIso);
        toast('Semua tanggal SIPLah (Pesanan, Batas Serah, Pemeriksaan & BAST) disamakan.', 'success');
    } else {
        const dt = parseIsoDateLocal(baseIso) || new Date();
        dt.setDate(dt.getDate() - 1);
        const prevIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        tx.tglPesanan = prevIso;
        tx.tglBatasSerah = baseIso;
        tx.tglPemeriksaan = baseIso;
        tx.tglBast = baseIso;
        tx.tglKwitansi = baseIso;
        tx.tanggal = baseIso;
        tx.bulanKey = getMonthKeyFromIso(baseIso);
        toast(`Tanggal Pesanan diatur H-1 (${fmtDateId(prevIso)}) sebelum Pemeriksaan & BAST.`, 'success');
    }
    saveState();
    renderAllMonthBars();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
}

function handleTxPhotoUpload(inp) {
    const tx = getActiveTransaction();
    if (!tx || !inp.files || inp.files.length === 0) return;
    if (!Array.isArray(tx.photos)) tx.photos = [];
    const files = Array.from(inp.files).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) { toast('Pilih file gambar (.jpg / .png).', 'error'); inp.value = ''; return; }

    let doneCount = 0;
    files.forEach((f, idx) => {
        const reader = new FileReader();
        reader.onload = ev => {
            compressTxPhotoDataUrl(ev.target.result, (compressedUrl) => {
                const pos = tx.photos.length;
                const defCap = tx.items?.[pos]?.nama || tx.uraian || `Dokumentasi Barang ${pos + 1}`;
                tx.photos.push({
                    id: `ph-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
                    dataUrl: compressedUrl,
                    caption: defCap
                });
                doneCount++;
                if (doneCount === files.length) {
                    tx.cetakLampiranGambar = true;
                    saveState();
                    renderActiveTxToMainSheet();
                    renderSpjActivePrintSheets();
                    toast(`${files.length} foto dokumentasi ditambahkan ke Lampiran SHP!`, 'success');
                }
            });
        };
        reader.readAsDataURL(f);
    });
    inp.value = '';
}

function updateActiveTxPhotoCaption(idx, val) {
    const tx = getActiveTransaction();
    if (!tx || !tx.photos || !tx.photos[idx]) return;
    tx.photos[idx].caption = val;
    saveState();
    renderSpjActivePrintSheets();
}

function deleteActiveTxPhoto(idx) {
    const tx = getActiveTransaction();
    if (!tx || !Array.isArray(tx.photos)) return;
    tx.photos.splice(idx, 1);
    saveState();
    renderActiveTxPhotosList();
    renderSpjActivePrintSheets();
    toast('Foto dokumentasi dihapus.', 'info');
}

function renderActiveTxPhotosList() {
    const tx = getActiveTransaction();
    const box = document.getElementById('du-photos-list');
    if (!tx || !box) return;
    const photos = tx.photos || [];
    if (photos.length === 0) {
        box.innerHTML = '<div class="p-3 rounded-xl border border-dashed border-pink-300 bg-pink-50/30 text-center text-[11px] text-slate-500">Belum ada foto diunggah. Klik <strong>"+ Upload Foto Barang"</strong> di atas untuk melampirkan foto setelah Surat SHP (jika kosong, tetap dicetak kotak bingkai foto resmi).</div>';
        return;
    }
    box.innerHTML = photos.map((ph, idx) => `
        <div class="flex items-center gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-200">
            <img src="${ph.dataUrl}" alt="Foto ${idx + 1}" class="w-16 h-14 object-contain p-0.5 rounded-lg border border-slate-300 bg-white shrink-0">
            <div class="flex-1 min-w-0">
                <div class="text-[10px] font-bold text-slate-500 mb-0.5">Keterangan Foto #${idx + 1}</div>
                <input type="text" value="${esc(ph.caption)}" oninput="updateActiveTxPhotoCaption(${idx}, this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-pink-600" placeholder="Keterangan foto barang...">
            </div>
            <button type="button" onclick="deleteActiveTxPhoto(${idx})" class="px-2 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer shrink-0" title="Hapus Foto"><i class="fa-solid fa-trash"></i></button>
        </div>`).join('');
}

function renderActiveTxToMainSheet() {
    const emptyEl = document.getElementById('du-form-empty');
    const contEl = document.getElementById('du-form-container');
    const tx = getActiveTransaction();
    if (!emptyEl || !contEl) return;

    const sc = appState.school;
    const bend = getBendaharaForPrint();
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v || '-'; };
    setTxt('du-lbl-tahun', sc.tahun || '2026');
    setTxt('du-lbl-kepsek', sc.kepsekNama);
    setTxt('du-lbl-kepsek-nip', fmtNip(sc.kepsekNip));
    setTxt('du-lbl-sekolah', sc.sekolah);
    setTxt('du-lbl-npsn', sc.npsn);
    setTxt('du-lbl-npwp', sc.npwp || '-');
    setTxt('du-lbl-telp', sc.telp || '-');
    setTxt('du-lbl-bendahara', bend.nama);
    setTxt('du-lbl-bendahara-nip', bend.nip);
    setTxt('du-lbl-alamat', sc.alamatSurat || sc.alamat);

    if (!tx) {
        emptyEl.classList.remove('hidden');
        contEl.classList.add('hidden');
        applySpjJalurVisibility(null);
        return;
    }
    emptyEl.classList.add('hidden');
    contEl.classList.remove('hidden');
    applySpjJalurVisibility(tx);

    populateArkasRekeningDatalist();
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    setTxt('du-active-bnu-badge', tx.noBukti || 'BNU');

    // Dropdown kategori barang/jasa SIPLah
    const katSel = document.getElementById('du-kategori-siplah');
    if (katSel && typeof SIPLAH_KATEGORI_LIST !== 'undefined') {
        katSel.innerHTML = SIPLAH_KATEGORI_LIST.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('');
        katSel.value = SIPLAH_KATEGORI_LIST.includes(tx.kategoriSiplah) ? tx.kategoriSiplah : SIPLAH_KATEGORI_LIST[0];
    }

    const vSel = document.getElementById('du-vendor-select');
    if (vSel) {
        vSel.innerHTML = appState.vendors.map(v => `<option value="${esc(v.id)}" ${v.id === tx.vendorId ? 'selected' : ''}>${esc(v.nama)}</option>`).join('');
    }
    const v = typeof getSiplahVendorInfo === 'function' ? getSiplahVendorInfo(tx) : getVendor(tx.vendorId);
    setVal('du-v-jenis', v.jenisPenyedia || 'Perorangan');
    setVal('du-v-nama', v.nama === '-' ? '' : v.nama);
    setVal('du-v-pimpinan', v.pimpinan === '-' ? '' : v.pimpinan);
    setVal('du-v-jabatan', v.jabatan || 'Direktur');
    setVal('du-v-link-siplah', v.linkSiplah || '');
    setVal('du-v-alamat', v.alamat === '-' ? '' : v.alamat);
    setVal('du-v-alamat-surat', v.alamatSurat || sc.kecamatan || '');
    setVal('du-v-telp', v.telp === '-' ? '' : (v.telp || ''));
    setVal('du-v-npwp', v.npwp === '-' ? '' : v.npwp);

    const tInfo = getBosTahapFromIso(tx.tglPesanan || tx.tanggal);
    const noPemVal = tx.noPemeriksaan || tx.noShp || (tx.noBast ? tx.noBast.replace(/BAST/i, 'SHP') : '');
    setVal('du-no-urut', tx.noUrut || String(appState.activeTxIndex + 1));
    setVal('du-kode-kat', tx.kodeKategori || 'operasional');
    setVal('du-bos-tahap', tx.kodeTahap || tInfo.kode);
    setVal('du-tgl-pesanan', tx.tglPesanan || tx.tanggal);
    setVal('du-tgl-batas-serah', tx.tglBatasSerah || tx.tglBast || tx.tanggal);
    setVal('du-tgl-pemeriksaan', tx.tglPemeriksaan || tx.tglBast || tx.tanggal);
    setVal('du-tgl-bast', tx.tglBast || tx.tanggal);
    setVal('du-waktu-serah', tx.waktuSerahTerima || '');
    setVal('du-no-pesanan', tx.noPesanan || '');
    setVal('du-no-pemeriksaan', noPemVal);
    setVal('du-no-bast', tx.noBast || '');
    setTxt('du-ringkasan-nomor', `SP: ${tx.noPesanan || '-'}  •  Pemeriksaan: ${noPemVal || '-'}  •  BAST: ${tx.noBast || '-'}`);

    setVal('du-nobukti', tx.noBukti || '');
    setVal('du-jumlah-ringkas', tx.jumlahRingkas || '');
    setVal('du-spesifikasi-siplah', tx.spesifikasiSiplah || '');
    setVal('du-jenis', tx.jenis || 'Belanja Barang');
    setVal('du-rekening', tx.rekening || '');
    setTxt('du-rekening-nama', getArkasRekeningName(tx.rekening) || 'Kode rekening belum ada di kamus');
    setVal('du-uraian', tx.uraian || '');
    setVal('du-ppn-nominal', Number(tx.ppnNominal) || 0);
    setVal('du-biaya-kirim', Number(tx.biayaKirim) || 0);
    setVal('du-asuransi-nominal', Number(tx.asuransiNominal) || 0);
    setVal('du-hasil-negosiasi', tx.hasilNegosiasi || '');
    setVal('du-ket-negosiasi', tx.keteranganNegosiasi || '');
    setVal('du-catatan-pembandingan', tx.catatanPembandingan || '');

    const pb = tx.pembandingan && typeof tx.pembandingan === 'object' ? tx.pembandingan : { p1: {}, p2: {} };
    const smMeta = typeof getSiplahTxMeta === 'function' ? getSiplahTxMeta(tx) : null;
    const vendorPickOpts = '<option value="">-- Pilih dari Penyedia SIPLah --</option>' +
        (appState.vendors || []).map(vn => `<option value="${esc(vn.id)}">${esc(vn.nama)}</option>`).join('');
    ['p1', 'p2'].forEach(side => {
        const d = pb[side] || {};
        const eff = smMeta ? smMeta[side] : d;
        const pickEl = document.getElementById(`du-pb-${side}-vendor-pick`);
        if (pickEl) {
            pickEl.innerHTML = vendorPickOpts;
            const matchedV = (appState.vendors || []).find(vn => String(vn.nama || '').trim().toLowerCase() === String(eff.penyedia || '').trim().toLowerCase());
            pickEl.value = matchedV ? matchedV.id : '';
        }
        setVal(`du-pb-${side}-penyedia`, eff.penyedia || '');
        setVal(`du-pb-${side}-produk`, d.produk || '');
        setVal(`du-pb-${side}-harga`, d.harga ? d.harga : '');
        setVal(`du-pb-${side}-spesifikasi`, d.spesifikasi || '');
        setVal(`du-pb-${side}-estimasi`, d.estimasi || '');
        setVal(`du-pb-${side}-alamat`, d.alamat || '');
        const hasImg = Boolean(d.gambar);
        document.getElementById(`btn-del-pb-${side}-img`)?.classList.toggle('hidden', !hasImg);
        document.getElementById(`sheet-del-pb-${side}-img`)?.classList.toggle('hidden', !hasImg);
        const prev = document.getElementById(`du-pb-${side}-prev`);
        if (prev) {
            prev.innerHTML = hasImg
                ? `<img src="${d.gambar}" alt="${side}" class="max-h-full max-w-full object-contain"><button type="button" onclick="removeSiplahCompareImg('${side}')" title="Hapus Foto" class="absolute top-1 right-1 w-5 h-5 rounded bg-rose-600/90 hover:bg-rose-700 text-white text-[9px] flex items-center justify-center cursor-pointer"><i class="fa-solid fa-xmark"></i></button>`
                : 'Belum ada foto';
        }
    });

    const cbG = document.getElementById('du-cetak-gambar');
    if (cbG) cbG.checked = tx.cetakLampiranGambar !== false;

    renderActiveTxItemsTable();
    renderActiveTxPhotosList();
    renderActiveTxTaxesList();
    updateActiveTxItemSummary();
}

function updateActiveTxField(field, val) {
    const tx = getActiveTransaction();
    if (!tx) return;
    tx[field] = val;

    if (field === 'tglKwitansi') {
        tx.tanggal = val;
        tx.bulanKey = getMonthKeyFromIso(val);
    }
    if (field === 'rekening') {
        const rn = getArkasRekeningName(val);
        const el = document.getElementById('du-rekening-nama');
        if (el) el.textContent = rn || 'Kode rekening custom';
        if (!tx.uraianKwitansi) {
            const kwEl = document.getElementById('du-uraian-kwitansi');
            if (kwEl) kwEl.value = buildAutoSpjNarrative(tx);
        }
    }
    if (field === 'uraian' || field === 'sumberDana' || field === 'tahapLabel') {
        if (!tx.uraianKwitansi) {
            const kwEl = document.getElementById('du-uraian-kwitansi');
            if (kwEl) kwEl.value = buildAutoSpjNarrative(tx);
        }
    }
    if (field === 'vendorId') {
        saveState();
        renderTransactionsTable();
        renderActiveTxToMainSheet();
        renderSpjActivePrintSheets();
        return;
    }
    if (field === 'noBukti') {
        const badge = document.getElementById('du-active-bnu-badge');
        if (badge) badge.textContent = val || 'BNU';
    }
    if (field === 'noPesanan' || field === 'noBast' || field === 'noShp' || field === 'noPemeriksaan') {
        const rnEl = document.getElementById('du-ringkasan-nomor');
        if (rnEl) rnEl.textContent = `SP: ${tx.noPesanan || '-'}  •  Pemeriksaan: ${tx.noPemeriksaan || tx.noShp || '-'}  •  BAST: ${tx.noBast || '-'}`;
    }

    saveState();
    if (field === 'tglKwitansi') renderAllMonthBars();
    renderTransactionsTable();
    updateActiveTxItemSummary();
    renderSpjActivePrintSheets();
}

function updateActiveTxVendorField(field, val) {
    const tx = getActiveTransaction();
    if (!tx) return;
    const v = appState.vendors.find(x => x.id === tx.vendorId);
    if (!v) return;
    v[field] = val;
    saveState();
    renderVendorsTable();
    renderTransactionsTable();
    const vSel = document.getElementById('du-vendor-select');
    if (vSel && field === 'nama') {
        const opt = vSel.querySelector(`option[value="${v.id}"]`);
        if (opt) opt.textContent = val;
    }
    renderSpjActivePrintSheets();
}

function autoComposeActiveTxNumbers() {
    const tx = getActiveTransaction();
    if (!tx) return;
    const tgl = tx.tglPesanan || tx.tanggal || new Date().toISOString().slice(0, 10);
    const yr = tgl.slice(0, 4) || appState.school.tahun || '2026';
    const rom = toRomanMonth(tgl);
    const noUrut = (document.getElementById('du-no-urut')?.value || tx.noUrut || '1').trim();
    const kat = (document.getElementById('du-kode-kat')?.value || tx.kodeKategori || 'operasional').trim();
    const tahap = (document.getElementById('du-bos-tahap')?.value || tx.kodeTahap || getBosTahapFromIso(tgl).kode).trim();

    tx.noUrut = noUrut;
    tx.kodeKategori = kat;
    tx.kodeTahap = tahap;
    tx.noPesanan = `${noUrut}/${kat}/${tahap}/${rom}/${yr}`;
    tx.noBast = `${noUrut}//BAST/${kat}/${tahap}/${rom}/${yr}`;
    tx.noShp = `${noUrut}//SHP/${kat}/${tahap}/${rom}/${yr}`;

    saveState();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    toast('Nomor Pesanan, BAST, dan SHP disusun otomatis!', 'success');
}

function autoComposeActiveTxNarrative() {
    const tx = getActiveTransaction();
    if (!tx) return;
    const kal = buildAutoSpjNarrative(tx);
    tx.uraianKwitansi = kal;
    const el = document.getElementById('du-uraian-kwitansi');
    if (el) el.value = kal;
    saveState();
    renderSpjActivePrintSheets();
    toast('Kalimat Untuk Pembayaran Kuitansi disusun dari kamus Rekening ARKAS!', 'success');
}

function pickSiplahCompareVendor(side, vendorId) {
    const tx = getActiveTransaction();
    if (!tx || !vendorId) return;
    const vn = (appState.vendors || []).find(x => x.id === vendorId);
    if (!vn) return;
    if (!tx.pembandingan || typeof tx.pembandingan !== 'object') tx.pembandingan = { p1: {}, p2: {} };
    if (!tx.pembandingan[side] || typeof tx.pembandingan[side] !== 'object') tx.pembandingan[side] = {};
    tx.pembandingan[side].penyedia = vn.nama || '';
    if (vn.alamat && vn.alamat !== '-') tx.pembandingan[side].alamat = vn.alamat;
    saveState();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
}

function updateSiplahCompareField(side, prop, val) {
    const tx = getActiveTransaction();
    if (!tx) return;
    if (!tx.pembandingan || typeof tx.pembandingan !== 'object') tx.pembandingan = { p1: {}, p2: {} };
    if (!tx.pembandingan[side] || typeof tx.pembandingan[side] !== 'object') tx.pembandingan[side] = {};
    tx.pembandingan[side][prop] = prop === 'harga' ? (parseFloat(val) || 0) : val;
    saveState();
    renderSpjActivePrintSheets();
}

function removeSiplahCompareImg(side) {
    const tx = getActiveTransaction();
    if (!tx || !tx.pembandingan?.[side]) return;
    tx.pembandingan[side].gambar = '';
    saveState();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    toast(`Foto ${side === 'p1' ? 'Produk I' : 'Produk II'} dihapus.`, 'info');
}

function handleSiplahCompareImgUpload(side, inp) {
    const tx = getActiveTransaction();
    const f = inp?.files?.[0];
    if (!tx || !f) return;
    if (!tx.pembandingan || typeof tx.pembandingan !== 'object') tx.pembandingan = { p1: {}, p2: {} };
    if (!tx.pembandingan[side] || typeof tx.pembandingan[side] !== 'object') tx.pembandingan[side] = {};
    const reader = new FileReader();
    reader.onload = ev => {
        const done = (finalUrl) => {
            tx.pembandingan[side].gambar = finalUrl;
            saveState();
            renderActiveTxToMainSheet();
            renderSpjActivePrintSheets();
            toast(`Gambar ${side === 'p1' ? 'Produk I' : 'Produk II'} terpasang!`, 'success');
        };
        if (typeof compressTxPhotoDataUrl === 'function') compressTxPhotoDataUrl(ev.target.result, done);
        else done(ev.target.result);
    };
    reader.readAsDataURL(f);
    inp.value = '';
}

function renderActiveTxItemsTable() {
    const tx = getActiveTransaction();
    const tbody = document.getElementById('du-items-tbody');
    if (!tx || !tbody) return;
    const items = tx.items || [];
    if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="py-5 text-center text-slate-400 italic">Belum ada rincian barang/jasa. Klik <strong>+ Tambah Baris</strong> di atas.</td></tr>';
        return;
    }
    tbody.innerHTML = items.map((it, idx) => {
        const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
        const hTawar = it.hargaPenawaran !== undefined && it.hargaPenawaran !== '' ? it.hargaPenawaran : (it.harga || 0);
        const spekSt = it.spesifikasiStatus || 'Sesuai';
        const kondSt = it.kondisiStatus || 'Baik';
        return `
        <tr class="bg-white">
            <td class="p-1 text-center font-semibold text-slate-500">${idx + 1}</td>
            <td class="p-0">
                <input type="text" value="${esc(it.nama)}" oninput="updateActiveTxItem(${idx},'nama',this.value)" class="excel-cell-input font-medium">
                <div class="flex flex-wrap items-center gap-1 px-1.5 pb-1 text-[10px]">
                    <select onchange="updateActiveTxItem(${idx},'spesifikasiStatus',this.value)" class="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-slate-600">
                        <option value="Sesuai" ${spekSt === 'Sesuai' ? 'selected' : ''}>Spek: Sesuai</option>
                        <option value="Belum Sesuai" ${spekSt === 'Belum Sesuai' ? 'selected' : ''}>Spek: Belum</option>
                    </select>
                    <select onchange="updateActiveTxItem(${idx},'kondisiStatus',this.value)" class="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-slate-600">
                        <option value="Baik" ${kondSt === 'Baik' ? 'selected' : ''}>Kondisi: Baik</option>
                        <option value="Rusak" ${kondSt === 'Rusak' ? 'selected' : ''}>Kondisi: Rusak</option>
                    </select>
                </div>
            </td>
            <td class="p-0"><input type="number" min="0" step="0.5" value="${esc(it.vol)}" oninput="updateActiveTxItem(${idx},'vol',parseFloat(this.value)||0)" class="excel-cell-input text-center font-bold"></td>
            <td class="p-0"><input type="text" value="${esc(it.satuan)}" oninput="updateActiveTxItem(${idx},'satuan',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="number" min="0" value="${esc(hTawar)}" oninput="updateActiveTxItem(${idx},'hargaPenawaran',parseFloat(this.value)||0)" class="excel-cell-input text-right text-slate-500"></td>
            <td class="p-0"><input type="number" min="0" value="${esc(it.harga)}" oninput="updateActiveTxItem(${idx},'harga',parseFloat(this.value)||0)" class="excel-cell-input text-right font-semibold"></td>
            <td id="du-it-jml-${idx}" class="px-2 py-1 text-right font-mono font-bold whitespace-nowrap">${fmtRp(jml, false)}</td>
            <td class="p-1 text-center"><button type="button" onclick="deleteActiveTxItem(${idx})" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
}

function updateActiveTxItem(idx, field, val) {
    const tx = getActiveTransaction();
    if (!tx || !tx.items || !tx.items[idx]) return;
    tx.items[idx][field] = val;
    if (field === 'vol' || field === 'harga') {
        const jml = Math.round((Number(tx.items[idx].vol) || 0) * (Number(tx.items[idx].harga) || 0));
        const cell = document.getElementById(`du-it-jml-${idx}`);
        if (cell) cell.textContent = fmtRp(jml, false);
    }
    saveState();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
}

function addActiveTxItemRow() {
    const tx = getActiveTransaction();
    if (!tx) return;
    if (!Array.isArray(tx.items)) tx.items = [];
    tx.items.push({ nama: '', vol: 1, satuan: 'paket', harga: 0 });
    saveState();
    renderActiveTxItemsTable();
    updateActiveTxItemSummary();
}

function deleteActiveTxItem(idx) {
    const tx = getActiveTransaction();
    if (!tx || !Array.isArray(tx.items)) return;
    tx.items.splice(idx, 1);
    saveState();
    renderActiveTxItemsTable();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
}

function calcTxTaxByTypeFromBruto(bruto, taxes, jenis) {
    if (bruto <= 0) return 0;
    const hasPpn = (taxes || []).some(t => t.jenis === 'PPN 11%');
    const dpp11 = Math.round(bruto / 1.11);
    if (jenis === 'PPN 11%') return Math.max(0, bruto - dpp11);
    if (jenis === 'PPh 22 (1.5%)') return Math.round((hasPpn ? dpp11 : bruto) * 0.015);
    if (jenis === 'PPh 23 (2%)') return Math.round((hasPpn ? dpp11 : bruto) * 0.02);
    if (jenis === 'PPh 21 (5%)' || jenis === 'PPh 21') return Math.round(bruto * 0.05);
    if (jenis === 'Pajak Daerah (10%)' || jenis === 'Pajak Daerah') return Math.max(0, bruto - Math.round(bruto / 1.10));
    return 0;
}

function renderActiveTxTaxesList() {
    const tx = getActiveTransaction();
    const box = document.getElementById('du-taxes-list');
    if (!tx || !box) return;
    const taxes = tx.taxes || [];
    if (taxes.length === 0) {
        box.innerHTML = '<div class="text-[11px] text-slate-400 italic">Tidak ada potongan pajak. Pajak dari BKU / sheet 1. BAYAR_PAJAK otomatis tertaut jika BNU memiliki setoran pajak, atau klik "+ Tambah Pajak".</div>';
        return;
    }
    box.innerHTML = taxes.map((t, idx) => `
        <div class="bg-slate-50 p-2 rounded-xl border border-slate-200 space-y-1.5">
            <div class="grid grid-cols-12 gap-2 items-center">
                <select onchange="onActiveTxTaxTypeChange(${idx}, this.value)" class="col-span-5 rounded-lg border border-slate-300 p-1.5 bg-white text-xs font-semibold">
                    <option value="PPN 11%" ${t.jenis === 'PPN 11%' ? 'selected' : ''}>PPN 11%</option>
                    <option value="PPh 22 (1.5%)" ${t.jenis === 'PPh 22 (1.5%)' ? 'selected' : ''}>PPh 22 (1.5%)</option>
                    <option value="PPh 23 (2%)" ${t.jenis === 'PPh 23 (2%)' ? 'selected' : ''}>PPh 23 (2%)</option>
                    <option value="PPh 21 (5%)" ${(t.jenis === 'PPh 21 (5%)' || t.jenis === 'PPh 21') ? 'selected' : ''}>PPh 21 (5%)</option>
                    <option value="Pajak Daerah (10%)" ${(t.jenis === 'Pajak Daerah (10%)' || t.jenis === 'Pajak Daerah') ? 'selected' : ''}>Pajak Daerah (10%)</option>
                </select>
                <input type="number" min="0" id="du-tax-nom-${idx}" value="${esc(t.nominal)}" oninput="updateActiveTxTaxNominal(${idx}, parseFloat(this.value)||0)" class="col-span-4 rounded-lg border border-slate-300 p-1.5 text-right font-bold bg-white text-xs">
                <button type="button" onclick="autoCalcActiveTxTaxRow(${idx})" class="col-span-2 px-2 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-[11px] cursor-pointer">Hitung</button>
                <button type="button" onclick="deleteActiveTxTaxRow(${idx})" class="col-span-1 text-rose-600 text-center cursor-pointer"><i class="fa-solid fa-trash"></i></button>
            </div>
            <div class="grid grid-cols-12 gap-1.5 items-center text-[11px]">
                <input type="text" maxlength="20" placeholder="NTPN 16 digit (sinkron 2 arah)..." value="${esc(t.ntpn || '')}" oninput="updateActiveTxTaxMeta(${idx}, 'ntpn', this.value)" class="col-span-6 rounded-lg border border-emerald-300 bg-emerald-50/50 px-2 py-1 font-mono font-bold text-emerald-950 uppercase">
                <input type="text" maxlength="20" placeholder="ID Billing..." value="${esc(t.kodeBilling || '')}" oninput="updateActiveTxTaxMeta(${idx}, 'kodeBilling', this.value)" class="col-span-4 rounded-lg border border-sky-200 bg-sky-50/40 px-2 py-1 font-mono text-sky-950">
                <span class="col-span-2 text-right text-[10px] font-bold ${t.ntpn ? 'text-emerald-700' : 'text-amber-600'}">${t.ntpn ? 'NTPN OK' : 'Belum NTPN'}</span>
            </div>
        </div>`).join('');
}

function updateActiveTxTaxMeta(idx, field, val) {
    const tx = getActiveTransaction();
    if (!tx || !tx.taxes?.[idx]) return;
    tx.taxes[idx][field] = String(val || '').trim().toUpperCase();
    if (typeof syncSpjTxTaxesToPajakRekap === 'function') syncSpjTxTaxesToPajakRekap(tx);
    saveState();
    renderSpjActivePrintSheets();
}

function addActiveTxTaxRow() {
    const tx = getActiveTransaction();
    if (!tx) return;
    if (!Array.isArray(tx.taxes)) tx.taxes = [];
    const tot = calcTxTotals(tx);
    const defType = tx.taxes.some(t => t.jenis === 'PPN 11%') ? 'PPh 22 (1.5%)' : 'PPN 11%';
    const nom = calcTxTaxByTypeFromBruto(tot.bruto, tx.taxes, defType);
    tx.taxes.push({ jenis: defType, nominal: nom, ntpn: '', kodeBilling: '' });
    if (typeof syncSpjTxTaxesToPajakRekap === 'function') syncSpjTxTaxesToPajakRekap(tx);
    saveState();
    renderActiveTxTaxesList();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
}

function onActiveTxTaxTypeChange(idx, val) {
    const tx = getActiveTransaction();
    if (!tx || !tx.taxes?.[idx]) return;
    tx.taxes[idx].jenis = val;
    autoCalcActiveTxTaxRow(idx);
}

function autoCalcActiveTxTaxRow(idx) {
    const tx = getActiveTransaction();
    if (!tx || !tx.taxes?.[idx]) return;
    const bruto = calcTxTotals(tx).bruto;
    const nom = calcTxTaxByTypeFromBruto(bruto, tx.taxes, tx.taxes[idx].jenis);
    tx.taxes[idx].nominal = nom;
    const inp = document.getElementById(`du-tax-nom-${idx}`);
    if (inp) inp.value = nom;
    if (typeof syncSpjTxTaxesToPajakRekap === 'function') syncSpjTxTaxesToPajakRekap(tx);
    saveState();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
}

function updateActiveTxTaxNominal(idx, val) {
    const tx = getActiveTransaction();
    if (!tx || !tx.taxes?.[idx]) return;
    tx.taxes[idx].nominal = val;
    if (typeof syncSpjTxTaxesToPajakRekap === 'function') syncSpjTxTaxesToPajakRekap(tx);
    saveState();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
}

function deleteActiveTxTaxRow(idx) {
    const tx = getActiveTransaction();
    if (!tx || !tx.taxes) return;
    tx.taxes.splice(idx, 1);
    if (typeof syncSpjTxTaxesToPajakRekap === 'function') syncSpjTxTaxesToPajakRekap(tx);
    saveState();
    renderActiveTxTaxesList();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
}

function updateActiveTxItemSummary() {
    const tx = getActiveTransaction();
    if (!tx) return;
    const tot = calcTxTotals(tx);
    const totalPay = tot.bruto + (Number(tx.ppnNominal) || 0) + (Number(tx.biayaKirim) || 0) + (Number(tx.asuransiNominal) || 0);
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('du-items-total', fmtRp(totalPay));
    setT('du-items-terbilang', terbilangRp(totalPay));
    setT('du-sum-pajak', fmtRp(tot.pajak));
    setT('du-sum-netto', fmtRp(tot.netto));
    updateSpjHeaderAndFormula();
}

function renderSpjActivePrintSheets() {
    const tx = getActiveTransaction();
    applySpjJalurVisibility(tx);
    const map = {
        'render-spj-workplan-single': typeof buildSiplahWorkplanDoc === 'function' ? buildSiplahWorkplanDoc : null,
        'render-spj-pembandingan-single': typeof buildSiplahPembandinganDoc === 'function' ? buildSiplahPembandinganDoc : null,
        'render-spj-negosiasi-single': typeof buildSiplahNegosiasiDoc === 'function' ? buildSiplahNegosiasiDoc : null,
        'render-spj-sp-single': typeof buildSiplahSuratPesananDoc === 'function' ? buildSiplahSuratPesananDoc : buildNotaPesananDoc,
        'render-spj-pemeriksaan-single': typeof buildSiplahPemeriksaanDoc === 'function' ? buildSiplahPemeriksaanDoc : buildShpDoc,
        'render-spj-bast-single': typeof buildSiplahBastDoc === 'function' ? buildSiplahBastDoc : buildBastDoc
    };
    Object.entries(map).forEach(([id, fn]) => {
        const el = document.getElementById(id);
        if (el && fn) el.innerHTML = tx ? fn(tx, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada data pengadaan SIPLah.</div>';
    });
    document.getElementById('sheet-del-pb-p1-img')?.classList.toggle('hidden', !tx?.pembandingan?.p1?.gambar);
    document.getElementById('sheet-del-pb-p2-img')?.classList.toggle('hidden', !tx?.pembandingan?.p2?.gambar);
}

function printCurrentSpjSheet() {
    const tx = getActiveTransaction();
    if (!tx) { toast('Belum ada transaksi SIPLah.', 'error'); return; }
    if (appState.activeSpjSheet === 'utama') switchSpjSheet('workplan');
    const s = appState.activeSpjSheet;
    const map = {
        workplan: [buildSiplahWorkplanDoc, 'Workplan (Perencanaan)'],
        pembandingan: [buildSiplahPembandinganDoc, 'Hasil Pembandingan'],
        negosiasi: [buildSiplahNegosiasiDoc, 'Hasil Negosiasi'],
        sp: [buildSiplahSuratPesananDoc, 'Surat Pesanan SIPLah'],
        pemeriksaan: [buildSiplahPemeriksaanDoc, 'Surat Hasil Pemeriksaan'],
        bast: [buildSiplahBastDoc, 'BAST + Lampiran Gambar']
    };
    const [fn, label] = map[s] || map.workplan;
    executePrintDirect(fn(tx), 'portrait', `${label} - ${tx.noBukti}`);
}

function printActiveTxPaket5() {
    const tx = getActiveTransaction();
    if (!tx) { toast('Belum ada transaksi SIPLah.', 'error'); return; }
    previewSingleTx(tx.id, 'paket_siplah');
}

function previewSingleTx(txId, docType = 'paket_siplah') {
    const tx = appState.transactions.find(t => t.id === txId);
    if (!tx) return;
    const isNon = isTxNonSiplah(tx);
    let html = '';
    let label = '';
    if (docType === 'paket_siplah' || docType === 'paket_lengkap') {
        if (isNon) {
            html = buildSiplahWorkplanDoc(tx) +
                buildSiplahPembandinganDoc(tx) +
                buildSiplahNegosiasiDoc(tx) +
                buildSiplahSuratPesananDoc(tx) +
                buildSiplahPemeriksaanDoc(tx) +
                buildSiplahBastDoc(tx);
            label = `Paket Lengkap Non-SIPLah (6 Dokumen) - ${tx.noBukti} (${appState.paperSize} Portrait)`;
        } else {
            html = buildSiplahWorkplanDoc(tx);
            label = `Workplan SIPLah (Dokumen Perencanaan) - ${tx.noBukti} (${appState.paperSize} Portrait)`;
        }
    } else {
        const map = {
            workplan: buildSiplahWorkplanDoc,
            pembandingan: buildSiplahPembandinganDoc,
            negosiasi: buildSiplahNegosiasiDoc,
            sp_siplah: buildSiplahSuratPesananDoc,
            pemeriksaan: buildSiplahPemeriksaanDoc,
            bast_siplah: buildSiplahBastDoc,
            kwitansi: buildKwitansiDoc,
            modela2: buildModelA2Doc,
            nota: buildNotaPesananDoc,
            bast: buildBastDoc,
            shp: buildShpDoc,
            gambar: buildLampiranGambarDoc,
            invoice: buildInvoiceDoc
        };
        const names = {
            workplan: 'Workplan (Perencanaan)', pembandingan: 'Hasil Pembandingan',
            negosiasi: 'Hasil Negosiasi', sp_siplah: 'Surat Pesanan SIPLah',
            pemeriksaan: 'Surat Hasil Pemeriksaan', bast_siplah: 'BAST + Lampiran Gambar',
            kwitansi: 'Kuitansi BOSP', modela2: 'Model A2', nota: 'Surat Pesanan (Lama)',
            bast: 'BAST (Lama)', shp: 'SHP (Lama)', gambar: 'Lampiran Gambar', invoice: 'Nota Rekanan'
        };
        html = (map[docType] || buildSiplahWorkplanDoc)(tx);
        label = `${names[docType] || 'Dokumen SIPLah'} - ${tx.noBukti} (${appState.paperSize} Portrait)`;
    }
    showUniversalPreview(html, 'portrait', label);
}
