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

function switchSpjSheet(sheetName) {
    const valid = ['utama', 'kuitansi', 'nota', 'bast', 'shp', 'gambar', 'sp', 'modela2'];
    if (!valid.includes(sheetName)) sheetName = 'utama';
    appState.activeSpjSheet = sheetName;
    saveState();

    valid.forEach(s => {
        document.getElementById('spj-sheet-' + s)?.classList.toggle('hidden', s !== sheetName);
        document.getElementById('spj-sheet-tab-' + s)?.classList.toggle('active', s === sheetName);
    });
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
}

function renderTransactionsTable() {
    const q = (document.getElementById('tx-search-input')?.value || '').toLowerCase();
    const monthTxs = getFilteredTransactions();
    const list = monthTxs.filter(tx => {
        const v = getVendor(tx.vendorId);
        return !q || (tx.uraian || '').toLowerCase().includes(q) || (tx.noBukti || '').toLowerCase().includes(q) || (v.nama || '').toLowerCase().includes(q) || (tx.rekening || '').toLowerCase().includes(q);
    });
    document.getElementById('badge-tx-count').textContent = String(monthTxs.length);
    updateSpjHeaderAndFormula();

    const tbody = document.getElementById('spj-tx-tbody');
    if (!tbody) return;
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="py-6 text-center text-slate-400 italic">Belum ada transaksi SPJ pada bulan ini. Klik "+ Transaksi Baru" atau Import BKU ARKAS lalu klik "Kirim ke SPJ".</td></tr>';
        return;
    }
    const cur = getActiveTransaction();
    tbody.innerHTML = list.map((tx, idx) => {
        const tot = calcTxTotals(tx);
        const v = getVendor(tx.vendorId);
        const isSel = Boolean(cur && cur.id === tx.id);
        return `
        <tr onclick="selectTransactionById('${esc(tx.id)}')" class="cursor-pointer transition ${isSel ? 'bg-emerald-50/90' : 'bg-white hover:bg-blue-50/40'}">
            <td class="py-1.5 px-2 text-center">
                <button type="button" onclick="event.stopPropagation(); selectTransactionById('${esc(tx.id)}')" class="w-full py-1 px-2 rounded font-bold cursor-pointer ${isSel ? 'bg-[#107c41] text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}">#${idx + 1}</button>
            </td>
            <td class="py-1.5 px-2 text-center font-bold text-blue-700">${esc(tx.noBukti)}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap">
                <div>${esc(tx.tanggal)}</div>
                <div class="text-[10px] font-semibold text-emerald-700">${esc(formatMonthKeyLabel(getTxMonthKey(tx)))}</div>
            </td>
            <td class="py-1.5 px-2 font-mono text-[11px] text-center">${esc(tx.rekening || '-')}</td>
            <td class="py-1.5 px-2 font-semibold">${esc(v.nama)}</td>
            <td class="py-1.5 px-2">${esc(tx.uraian)}</td>
            <td class="py-1.5 px-2 text-right font-bold text-slate-900 whitespace-nowrap">${fmtRp(tot.bruto)}</td>
            <td class="py-1.5 px-2 text-right font-semibold text-rose-600 whitespace-nowrap">${fmtRp(tot.pajak)}</td>
            <td class="py-1.5 px-2 text-center whitespace-nowrap" onclick="event.stopPropagation()">
                <button type="button" onclick="previewSingleTx('${esc(tx.id)}','kwitansi')" class="px-1.5 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-700 cursor-pointer mr-0.5" title="Cetak Kuitansi"><i class="fa-solid fa-receipt"></i></button>
                <button type="button" onclick="previewSingleTx('${esc(tx.id)}','paket_lengkap')" class="px-1.5 py-1 rounded bg-indigo-100 hover:bg-indigo-200 text-indigo-700 cursor-pointer mr-0.5" title="Cetak Paket Lengkap (5 Dokumen)"><i class="fa-solid fa-print"></i></button>
                <button type="button" onclick="deleteTx('${esc(tx.id)}')" class="px-1.5 py-1 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>`;
    }).join('');
}

function createBlankQuickTx() {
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
        tx.tglBast = baseIso;
        tx.tglKwitansi = baseIso;
        tx.tanggal = baseIso;
        tx.bulanKey = getMonthKeyFromIso(baseIso);
        toast('Semua tanggal SP, BAST/SHP & Kuitansi disamakan.', 'success');
    } else {
        const dt = parseIsoDateLocal(baseIso) || new Date();
        dt.setDate(dt.getDate() - 1);
        const prevIso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        tx.tglPesanan = prevIso;
        tx.tglBast = baseIso;
        tx.tglKwitansi = baseIso;
        tx.tanggal = baseIso;
        tx.bulanKey = getMonthKeyFromIso(baseIso);
        toast(`Tanggal Pesanan diatur H-1 (${fmtDateId(prevIso)}) sebelum Terima/Bayar.`, 'success');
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
        return;
    }
    emptyEl.classList.add('hidden');
    contEl.classList.remove('hidden');

    populateArkasRekeningDatalist();
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    setTxt('du-active-bnu-badge', tx.noBukti || 'BNU');

    const vSel = document.getElementById('du-vendor-select');
    if (vSel) {
        vSel.innerHTML = appState.vendors.map(v => `<option value="${esc(v.id)}" ${v.id === tx.vendorId ? 'selected' : ''}>${esc(v.nama)}</option>`).join('');
    }
    const v = getVendor(tx.vendorId);
    setVal('du-v-nama', v.nama === '-' ? '' : v.nama);
    setVal('du-v-pimpinan', v.pimpinan === '-' ? '' : v.pimpinan);
    setVal('du-v-jabatan', v.jabatan || 'Direktur');
    setVal('du-v-alamat', v.alamat === '-' ? '' : v.alamat);
    setVal('du-v-alamat-surat', v.alamatSurat || sc.kecamatan || '');
    setVal('du-v-telp', v.telp || '');
    setVal('du-v-npwp', v.npwp === '-' ? '' : v.npwp);

    const tInfo = getBosTahapFromIso(tx.tglPesanan || tx.tanggal);
    const noShpVal = tx.noShp || (tx.noBast ? tx.noBast.replace(/BAST/i, 'SHP') : '');
    setVal('du-no-urut', tx.noUrut || String(appState.activeTxIndex + 1));
    setVal('du-kode-kat', tx.kodeKategori || 'operasional');
    setVal('du-bos-tahap', tx.kodeTahap || tInfo.kode);
    setVal('du-lama', tx.lamaPengerjaan || '1 Hari');
    setVal('du-tgl-pesanan', tx.tglPesanan || tx.tanggal);
    setVal('du-tgl-bast', tx.tglBast || tx.tanggal);
    setVal('du-tgl-kwitansi', tx.tglKwitansi || tx.tanggal);
    setVal('du-no-pesanan', tx.noPesanan || '');
    setVal('du-no-bast', tx.noBast || '');
    setVal('du-no-shp', noShpVal);
    setTxt('du-ringkasan-nomor', `SP: ${tx.noPesanan || '-'}  •  BAST: ${tx.noBast || '-'}  •  SHP: ${noShpVal || '-'}`);

    setVal('du-nobukti', tx.noBukti || '');
    setVal('du-jenis', tx.jenis || 'Belanja Barang');
    setVal('du-rekening', tx.rekening || '');
    setTxt('du-rekening-nama', getArkasRekeningName(tx.rekening) || 'Kode rekening belum ada di kamus (tetap dapat dicetak)');
    setVal('du-program', tx.program || '08.04.13.');
    setVal('du-tahap-label', tx.tahapLabel || tInfo.label);
    setVal('du-uraian', tx.uraian || '');
    setVal('du-sumber', tx.sumberDana || sc.sumberDana || 'Bantuan Operasional Sekolah (BOS)');
    setVal('du-uraian-kwitansi', tx.uraianKwitansi || buildAutoSpjNarrative(tx));
    setVal('du-biaya-kirim', Number(tx.biayaKirim) || 0);

    const cbG = document.getElementById('du-cetak-gambar');
    if (cbG) cbG.checked = tx.cetakLampiranGambar !== false;
    setVal('du-photo-layout', String(tx.photoLayout || '2'));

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
    if (field === 'noPesanan' || field === 'noBast' || field === 'noShp') {
        const rnEl = document.getElementById('du-ringkasan-nomor');
        if (rnEl) rnEl.textContent = `SP: ${tx.noPesanan || '-'}  •  BAST: ${tx.noBast || '-'}  •  SHP: ${tx.noShp || '-'}`;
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

function renderActiveTxItemsTable() {
    const tx = getActiveTransaction();
    const tbody = document.getElementById('du-items-tbody');
    if (!tx || !tbody) return;
    tbody.innerHTML = (tx.items || []).map((it, idx) => {
        const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
        return `
        <tr class="bg-white">
            <td class="p-1 text-center font-semibold text-slate-500">${idx + 1}</td>
            <td class="p-0"><input type="text" value="${esc(it.nama)}" oninput="updateActiveTxItem(${idx},'nama',this.value)" class="excel-cell-input font-medium"></td>
            <td class="p-0"><input type="number" min="0" step="0.5" value="${esc(it.vol)}" oninput="updateActiveTxItem(${idx},'vol',parseFloat(this.value)||0)" class="excel-cell-input text-center font-bold"></td>
            <td class="p-0"><input type="text" value="${esc(it.satuan)}" oninput="updateActiveTxItem(${idx},'satuan',this.value)" class="excel-cell-input text-center"></td>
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
    if (tx.items.length <= 1) { toast('Minimal harus ada 1 rincian barang/jasa.', 'error'); return; }
    tx.items.splice(idx, 1);
    saveState();
    renderActiveTxItemsTable();
    updateActiveTxItemSummary();
    renderTransactionsTable();
    renderSpjActivePrintSheets();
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
    const totalWithShip = tot.bruto + (Number(tx.biayaKirim) || 0);
    const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setT('du-items-total', fmtRp(tot.bruto));
    setT('du-items-terbilang', terbilangRp(totalWithShip));
    setT('du-sum-pajak', fmtRp(tot.pajak));
    setT('du-sum-netto', fmtRp(tot.netto));
    updateSpjHeaderAndFormula();
}

function renderSpjActivePrintSheets() {
    const tx = getActiveTransaction();
    const map = {
        'render-spj-kuitansi-single': buildKwitansiDoc,
        'render-spj-nota-single': buildInvoiceDoc,
        'render-spj-bast-single': buildBastDoc,
        'render-spj-shp-single': buildShpDoc,
        'render-spj-gambar-single': buildLampiranGambarDoc,
        'render-spj-sp-single': buildNotaPesananDoc,
        'render-spj-modela2-single': buildModelA2Doc
    };
    Object.entries(map).forEach(([id, fn]) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = tx ? fn(tx, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada transaksi SPJ.</div>';
    });
}

function printCurrentSpjSheet() {
    const tx = getActiveTransaction();
    if (!tx) { toast('Belum ada transaksi SPJ.', 'error'); return; }
    if (appState.activeSpjSheet === 'utama') switchSpjSheet('kuitansi');
    const s = appState.activeSpjSheet;
    const map = {
        kuitansi: [buildKwitansiDoc, 'Kuitansi BOSP'],
        nota: [buildInvoiceDoc, 'Nota Rekanan'],
        bast: [buildBastDoc, 'BAST'],
        shp: [buildShpDoc, 'Surat Hasil Pemeriksaan'],
        gambar: [buildLampiranGambarDoc, 'Lampiran Gambar SHP'],
        sp: [buildNotaPesananDoc, 'Surat Pesanan (SP)'],
        modela2: [buildModelA2Doc, 'Model A2']
    };
    const [fn, label] = map[s] || map.kuitansi;
    executePrintDirect(fn(tx), 'portrait', `${label} - ${tx.noBukti}`);
}

function printActiveTxPaket5() {
    const tx = getActiveTransaction();
    if (!tx) { toast('Belum ada transaksi SPJ.', 'error'); return; }
    previewSingleTx(tx.id, 'paket_lengkap');
}

function previewSingleTx(txId, docType = 'paket_lengkap') {
    const tx = appState.transactions.find(t => t.id === txId);
    if (!tx) return;
    let html = '';
    let label = '';
    if (docType === 'paket_lengkap') {
        html = buildNotaPesananDoc(tx) + buildBastDoc(tx) + buildShpDoc(tx) + (tx.cetakLampiranGambar !== false ? buildLampiranGambarDoc(tx) : '') + buildInvoiceDoc(tx) + buildKwitansiDoc(tx);
        label = `Paket Lengkap SPJ (SP, BAST, SHP${tx.cetakLampiranGambar !== false ? ' + Gambar' : ''}, Nota, Kuitansi) - ${tx.noBukti} (${appState.paperSize} Portrait)`;
    } else {
        const map = { kwitansi: buildKwitansiDoc, modela2: buildModelA2Doc, nota: buildNotaPesananDoc, bast: buildBastDoc, shp: buildShpDoc, gambar: buildLampiranGambarDoc, invoice: buildInvoiceDoc };
        const names = { kwitansi: 'Kuitansi BOSP', modela2: 'Model A2', nota: 'Surat Pesanan (SP)', bast: 'BAST', shp: 'SHP', gambar: 'Lampiran Gambar (Setelah SHP)', invoice: 'Nota Rekanan' };
        html = (map[docType] || buildKwitansiDoc)(tx);
        label = `${names[docType] || 'Dokumen'} - ${tx.noBukti} (${appState.paperSize} Portrait)`;
    }
    showUniversalPreview(html, 'portrait', label);
}
