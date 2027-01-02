// ==================== MODAL FORM SPJ, EKSPOR & PENYEDIA / TOKO ====================
function openPickDraftModal() {
    const modal = document.getElementById('modal-pick-draft');
    const masterCb = modal?.querySelector('thead input[type="checkbox"]');
    if (masterCb) masterCb.checked = false;

    const filteredDrafts = getFilteredDrafts();
    const tbody = document.getElementById('pick-draft-tbody');
    if (filteredDrafts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada draf BKU pada bulan yang dipilih.</td></tr>';
    } else {
        tbody.innerHTML = filteredDrafts.map(d => `
            <tr class="hover:bg-blue-50/40">
                <td class="py-2 px-2 text-center"><input type="checkbox" class="pick-draft-cb w-4 h-4 accent-blue-600 cursor-pointer" value="${esc(d.id)}" onchange="updatePickDraftInfo()"></td>
                <td class="py-2 px-2 whitespace-nowrap">${esc(d.tanggal)} <span class="text-[10px] text-emerald-700 font-semibold">(${esc(formatMonthKeyLabel(getDraftMonthKey(d)))})</span></td>
                <td class="py-2 px-2 font-bold text-blue-700">${esc(d.noBukti)}</td>
                <td class="py-2 px-2 font-mono text-[11px]">${esc(d.rekening)}</td>
                <td class="py-2 px-2">${esc(d.uraian)}</td>
                <td class="py-2 px-2 text-right font-bold">${fmtRp(d.jumlah)}</td>
            </tr>`).join('');
    }
    updatePickDraftInfo();
    modal.classList.remove('hidden');
}

function updatePickDraftInfo() {
    document.getElementById('pick-draft-info').textContent = `Dipilih: ${document.querySelectorAll('.pick-draft-cb:checked').length} baris`;
}

let activeTxPrefillExtra = null;

function proceedPickedDrafts() {
    const ids = Array.from(document.querySelectorAll('.pick-draft-cb:checked')).map(cb => cb.value);
    if (ids.length === 0) { toast('Centang minimal 1 baris BKU.', 'error'); return; }
    const picked = appState.drafts.filter(d => ids.includes(d.id));
    closeModal('modal-pick-draft');
    const first = picked[0];
    openTxFormModal(null, {
        jenis: first.jenis || 'Belanja Barang',
        noBukti: first.noBukti,
        program: first.kodeKegiatan || '08.04.13.',
        tanggal: first.tanggal,
        rekening: first.rekening,
        uraian: picked.length === 1 ? first.uraian : picked.map(p => p.uraian).slice(0, 3).join(', '),
        items: picked.map(p => ({ nama: p.uraian, vol: 1, satuan: 'paket', harga: p.jumlah }))
    });
}

function renderVendorDropdown(selectedId = '') {
    const sel = document.getElementById('f-penyedia');
    if (!sel) return;
    sel.innerHTML = appState.vendors.map(v => `<option value="${esc(v.id)}" ${v.id === selectedId ? 'selected' : ''}>${esc(v.nama)}</option>`).join('');
}

function openTxFormModal(txId = null, prefill = null) {
    editingTxId = txId;
    activeTxPrefillExtra = prefill || null;
    const existing = txId ? appState.transactions.find(t => t.id === txId) : null;
    const today = new Date().toISOString().slice(0, 10);

    document.getElementById('tx-form-title').innerHTML = existing
        ? '<i class="fa-solid fa-pen-to-square mr-1.5 text-amber-300"></i>Edit Transaksi SPJ BOS'
        : '<i class="fa-solid fa-file-circle-plus mr-1.5 text-emerald-300"></i>Tambah Transaksi SPJ BOS';

    renderVendorDropdown(existing?.vendorId || appState.vendors[0]?.id || '');
    document.getElementById('f-jenis').value = existing?.jenis || prefill?.jenis || 'Belanja Barang';
    document.getElementById('f-nobukti').value = existing?.noBukti || prefill?.noBukti || ('BNU' + (85 + appState.transactions.length + 1));
    const tgl = existing?.tanggal || prefill?.tanggal || today;
    document.getElementById('f-tanggal').value = tgl;
    document.getElementById('f-sumber').value = existing?.sumberDana || appState.school.sumberDana || 'Bantuan Operasional Sekolah (BOS)';
    document.getElementById('f-rekening').value = existing?.rekening || prefill?.rekening || '5.1.02.01.01.0024';
    document.getElementById('f-uraian').value = existing?.uraian || prefill?.uraian || '';

    document.getElementById('f-tgl-pesanan').value = existing?.tglPesanan || tgl;
    document.getElementById('f-no-pesanan').value = existing?.noPesanan || '';
    document.getElementById('f-tgl-bast').value = existing?.tglBast || tgl;
    document.getElementById('f-no-bast').value = existing?.noBast || '';
    document.getElementById('f-tgl-kwitansi').value = existing?.tglKwitansi || tgl;
    document.getElementById('f-no-kwitansi').value = existing?.noKwitansi || '';
    if (!existing) autoFillDocNumbers();

    formItems = existing ? JSON.parse(JSON.stringify(existing.items || []))
        : (prefill?.items ? JSON.parse(JSON.stringify(prefill.items)) : [{ nama: '', vol: 1, satuan: 'paket', harga: 0 }]);
    formTaxes = existing ? JSON.parse(JSON.stringify(existing.taxes || [])) : [];

    renderFormItems();
    renderFormTaxes();
    recalcFormSummary();
    document.getElementById('modal-tx-form').classList.remove('hidden');
}

function autoFillDocNumbers() {
    const idxNum = String(appState.transactions.length + 1);
    const idxPad = idxNum.padStart(2, '0');
    const tgl = document.getElementById('f-tanggal').value || new Date().toISOString().slice(0, 10);
    const yr = (tgl || appState.school.tahun || '2026').slice(0, 4);
    const rom = toRomanMonth(tgl);
    const tahapInfo = getBosTahapFromIso(tgl);
    document.getElementById('f-no-pesanan').value = `${idxNum}/operasional/${tahapInfo.kode}/${rom}/${yr}`;
    document.getElementById('f-no-bast').value = `${idxNum}//BAST/operasional/${tahapInfo.kode}/${rom}/${yr}`;
    document.getElementById('f-no-kwitansi').value = `${idxPad}/KW/BOS/${yr}`;
}

function renderFormItems() {
    const tbody = document.getElementById('form-items-tbody');
    tbody.innerHTML = formItems.map((it, idx) => {
        const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
        return `
        <tr>
            <td class="p-1"><input type="text" value="${esc(it.nama)}" oninput="formItems[${idx}].nama=this.value" class="w-full px-2 py-1.5 rounded border border-slate-200 outline-none"></td>
            <td class="p-1"><input type="number" min="0" step="0.5" value="${esc(it.vol)}" oninput="formItems[${idx}].vol=parseFloat(this.value)||0; recalcFormSummary(); document.getElementById('fit-jml-${idx}').textContent=fmtRp(Math.round(formItems[${idx}].vol*formItems[${idx}].harga))" class="w-full px-1.5 py-1.5 rounded border border-slate-200 text-center outline-none"></td>
            <td class="p-1"><input type="text" value="${esc(it.satuan)}" oninput="formItems[${idx}].satuan=this.value" class="w-full px-1.5 py-1.5 rounded border border-slate-200 text-center outline-none"></td>
            <td class="p-1"><input type="number" min="0" value="${esc(it.harga)}" oninput="formItems[${idx}].harga=parseFloat(this.value)||0; recalcFormSummary(); document.getElementById('fit-jml-${idx}').textContent=fmtRp(Math.round(formItems[${idx}].vol*formItems[${idx}].harga))" class="w-full px-2 py-1.5 rounded border border-slate-200 text-right outline-none"></td>
            <td id="fit-jml-${idx}" class="p-2 text-right font-bold whitespace-nowrap">${fmtRp(jml)}</td>
            <td class="p-1 text-center"><button type="button" onclick="formItems.splice(${idx},1); renderFormItems(); recalcFormSummary();" class="text-rose-600 cursor-pointer"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
}

function addFormItemRow() { formItems.push({ nama: '', vol: 1, satuan: 'buah', harga: 0 }); renderFormItems(); }

function calcFormBruto() {
    return formItems.reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
}

function calcTaxNominalByType(jenis) {
    const bruto = calcFormBruto();
    if (bruto <= 0) return 0;
    const hasPpn = formTaxes.some(t => t.jenis === 'PPN 11%');
    const dpp11 = Math.round(bruto / 1.11);
    if (jenis === 'PPN 11%') return Math.max(0, bruto - dpp11);
    if (jenis === 'PPh 22 (1.5%)') return Math.round((hasPpn ? dpp11 : bruto) * 0.015);
    if (jenis === 'PPh 23 (2%)') return Math.round((hasPpn ? dpp11 : bruto) * 0.02);
    if (jenis === 'PPh 21 (5%)' || jenis === 'PPh 21') return Math.round(bruto * 0.05);
    if (jenis === 'Pajak Daerah (10%)' || jenis === 'Pajak Daerah') return Math.max(0, bruto - Math.round(bruto / 1.10));
    return 0;
}

function renderFormTaxes() {
    const box = document.getElementById('form-taxes-list');
    if (formTaxes.length === 0) { box.innerHTML = '<div class="text-[11px] text-slate-400 italic">Tidak ada potongan pajak.</div>'; return; }
    box.innerHTML = formTaxes.map((t, idx) => `
        <div class="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200">
            <select onchange="onFormTaxTypeChange(${idx}, this.value)" class="col-span-5 rounded-lg border border-slate-300 p-1.5 bg-white">
                <option value="PPN 11%" ${t.jenis === 'PPN 11%' ? 'selected' : ''}>PPN 11%</option>
                <option value="PPh 22 (1.5%)" ${t.jenis === 'PPh 22 (1.5%)' ? 'selected' : ''}>PPh 22 (1.5%)</option>
                <option value="PPh 23 (2%)" ${t.jenis === 'PPh 23 (2%)' ? 'selected' : ''}>PPh 23 (2%)</option>
                <option value="PPh 21 (5%)" ${(t.jenis === 'PPh 21 (5%)' || t.jenis === 'PPh 21') ? 'selected' : ''}>PPh 21 (5%)</option>
                <option value="Pajak Daerah (10%)" ${(t.jenis === 'Pajak Daerah (10%)' || t.jenis === 'Pajak Daerah') ? 'selected' : ''}>Pajak Daerah (10%)</option>
            </select>
            <input type="number" min="0" id="ftax-nom-${idx}" value="${esc(t.nominal)}" oninput="formTaxes[${idx}].nominal=parseFloat(this.value)||0; recalcFormSummary();" class="col-span-4 rounded-lg border border-slate-300 p-1.5 text-right font-bold">
            <button type="button" onclick="autoCalcTaxRow(${idx})" class="col-span-2 px-2 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-[11px] cursor-pointer" title="Hitung otomatis dari Bruto/DPP">Hitung</button>
            <button type="button" onclick="formTaxes.splice(${idx},1); renderFormTaxes(); recalcFormSummary();" class="col-span-1 text-rose-600 text-center cursor-pointer" title="Hapus pajak"><i class="fa-solid fa-trash"></i></button>
        </div>`).join('');
}

function onFormTaxTypeChange(idx, val) {
    if (!formTaxes[idx]) return;
    formTaxes[idx].jenis = val;
    autoCalcTaxRow(idx);
}

function autoCalcTaxRow(idx) {
    if (!formTaxes[idx]) return;
    const nom = calcTaxNominalByType(formTaxes[idx].jenis);
    formTaxes[idx].nominal = nom;
    const inp = document.getElementById(`ftax-nom-${idx}`);
    if (inp) inp.value = nom;
    recalcFormSummary();
}

function addFormTaxRow() {
    const defaultType = formTaxes.some(t => t.jenis === 'PPN 11%') ? 'PPh 22 (1.5%)' : 'PPN 11%';
    const row = { jenis: defaultType, nominal: 0 };
    formTaxes.push(row);
    row.nominal = calcTaxNominalByType(defaultType);
    renderFormTaxes();
    recalcFormSummary();
}

function recalcFormSummary() {
    const bruto = calcFormBruto();
    const pajak = formTaxes.reduce((s, t) => s + Math.round(Number(t.nominal) || 0), 0);
    document.getElementById('f-sum-bruto').textContent = fmtRp(bruto);
    document.getElementById('f-sum-pajak').textContent = fmtRp(pajak);
    document.getElementById('f-sum-netto').textContent = fmtRp(bruto - pajak);
}

function saveTxForm() {
    const uraian = document.getElementById('f-uraian').value.trim();
    if (!uraian) { toast('Uraian belanja wajib diisi.', 'error'); return; }
    const cleanItems = formItems.filter(it => it.nama && it.nama.trim());
    if (cleanItems.length === 0) { toast('Minimal harus ada 1 rincian barang/jasa.', 'error'); return; }

    const existing = editingTxId ? appState.transactions.find(t => t.id === editingTxId) : null;
    const tgl = document.getElementById('f-tanggal').value;
    const yr = (tgl || appState.school.tahun || '2026').slice(0, 4);
    const rom = toRomanMonth(tgl);
    const tahapInfo = getBosTahapFromIso(tgl);
    const noBast = document.getElementById('f-no-bast').value.trim();
    const defaultIdxStr = String((editingTxId && existing?.noUrut) || (appState.transactions.length + 1));

    const txData = {
        id: editingTxId || ('tx-' + Date.now()),
        bulanKey: getMonthKeyFromIso(tgl),
        jenis: document.getElementById('f-jenis').value,
        noBukti: document.getElementById('f-nobukti').value.trim() || 'BNU01',
        program: existing?.program || activeTxPrefillExtra?.program || '08.04.13.',
        tanggal: tgl,
        sumberDana: document.getElementById('f-sumber').value.trim(),
        tahapLabel: existing?.tahapLabel || tahapInfo.label,
        rekening: document.getElementById('f-rekening').value.trim(),
        vendorId: document.getElementById('f-penyedia').value,
        uraian,
        uraianKwitansi: existing?.uraianKwitansi || '',
        noUrut: existing?.noUrut || defaultIdxStr,
        kodeKategori: existing?.kodeKategori || 'operasional',
        kodeTahap: existing?.kodeTahap || tahapInfo.kode,
        lamaPengerjaan: existing?.lamaPengerjaan || '1 Hari',
        tglPesanan: document.getElementById('f-tgl-pesanan').value,
        noPesanan: document.getElementById('f-no-pesanan').value.trim(),
        tglBast: document.getElementById('f-tgl-bast').value,
        noBast,
        noShp: existing?.noShp || (noBast ? noBast.replace(/BAST/i, 'SHP') : `${defaultIdxStr}//SHP/operasional/${tahapInfo.kode}/${rom}/${yr}`),
        tglKwitansi: document.getElementById('f-tgl-kwitansi').value,
        noKwitansi: document.getElementById('f-no-kwitansi').value.trim(),
        biayaKirim: Number(existing?.biayaKirim) || 0,
        cetakLampiranGambar: existing ? (existing.cetakLampiranGambar !== false) : true,
        photoLayout: existing?.photoLayout || '2',
        photos: Array.isArray(existing?.photos) ? existing.photos : [],
        items: cleanItems,
        taxes: formTaxes.filter(t => Number(t.nominal) > 0)
    };
    if (editingTxId) {
        const i = appState.transactions.findIndex(t => t.id === editingTxId);
        if (i >= 0) {
            appState.transactions[i] = txData;
            appState.activeTxIndex = i;
        }
    } else {
        appState.transactions.push(txData);
        appState.activeTxIndex = appState.transactions.length - 1;
    }
    activeTxPrefillExtra = null;
    if (typeof syncSpjTxTaxesToPajakRekap === 'function') syncSpjTxTaxesToPajakRekap(txData);
    saveState();
    renderAllMonthBars();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    closeModal('modal-tx-form');
    toast('Transaksi SPJ tersimpan!', 'success');
}

function deleteTx(id) {
    appState.transactions = appState.transactions.filter(t => t.id !== id);
    if (appState.activeTxIndex >= appState.transactions.length) {
        appState.activeTxIndex = Math.max(0, appState.transactions.length - 1);
    }
    saveState();
    renderAllMonthBars();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    toast('Transaksi SPJ dihapus.', 'info');
}

function exportSpjToExcel() {
    if (typeof XLSX === 'undefined') { toast('Library Excel belum siap (periksa koneksi internet).', 'error'); return; }
    const wb = XLSX.utils.book_new();
    const txs = getFilteredTransactions();
    const mtgs = getFilteredMeetings();
    const pers = getFilteredHonorPeriods();
    const activePer = getActiveHonorPeriod();
    const perRecs = (activePer && Array.isArray(activePer.recipients)) ? activePer.recipients : appState.honorRecipients;

    const txRows = [['No', 'Bulan', 'Jenis Belanja', 'Tanggal', 'No. Bukti', 'Kode Rekening', 'Penyedia', 'Uraian', 'Bruto (Rp)', 'Pajak (Rp)', 'Netto (Rp)']];
    txs.forEach((tx, i) => {
        const t = calcTxTotals(tx);
        txRows.push([i + 1, formatMonthKeyLabel(getTxMonthKey(tx)), tx.jenis, tx.tanggal, tx.noBukti, tx.rekening, getVendor(tx.vendorId).nama, tx.uraian, t.bruto, t.pajak, t.netto]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(txRows), 'Transaksi_SPJ_BOS');

    const itemRows = [['No', 'No. Bukti', 'Tanggal', 'Penyedia', 'Nama Barang / Jasa', 'Volume', 'Satuan', 'Harga Satuan (Rp)', 'Jumlah (Rp)']];
    let itemIdx = 1;
    txs.forEach(tx => {
        const vName = getVendor(tx.vendorId).nama;
        (tx.items || []).forEach(it => {
            const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
            itemRows.push([itemIdx++, tx.noBukti, tx.tanggal, vName, it.nama, Number(it.vol) || 0, it.satuan, Number(it.harga) || 0, jml]);
        });
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(itemRows), 'Rincian_Item_SPJ');

    const konsRows = [['No', 'No. BNU', 'Program', 'Kode Rekening', 'Tgl. Kegiatan', 'Tgl. Lunas Bayar', 'Waktu', 'Tempat', 'Jenis Kegiatan / Acara', 'Jumlah Peserta', 'Cetak Notulen']];
    mtgs.forEach((m, i) => {
        konsRows.push([i + 1, m.nomorBnu, m.program, m.kodeKegiatan, m.tanggal, m.tanggalLunas || m.tanggal, m.waktu, m.tempat || '', m.agenda, Number(m.jumlahPeserta) || 0, m.cetakResume !== false ? 'Ya' : 'Tidak']);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(konsRows), 'Konsumsi_Rapat');

    const honorRows = [
        ['DAFTAR PERIODE HONORARIUM'],
        ['No', 'No. BNU', 'Program', 'Kode Rekening', 'Bulan / Tahun', 'Tgl. Lunas Bayar', 'Uraian Pembayaran']
    ];
    pers.forEach((p, i) => {
        honorRows.push([i + 1, p.nomorBnu, p.program, p.kodeRekening, p.bulanTahun, p.tanggalLunas, p.uraian]);
    });
    honorRows.push([]);
    honorRows.push([`DATABASE PENERIMA HONORARIUM (${activePer?.bulanTahun || 'Aktif'})`]);
    honorRows.push(['No', 'Aktif', 'Nama Lengkap & Gelar', 'NUPTK / NIK', 'Jabatan', 'Vol', 'Satuan', 'Tarif (Rp)', 'PPh (%)', 'Bruto (Rp)', 'PPh 21 (Rp)', 'Netto (Rp)']);
    perRecs.forEach((r, i) => {
        const c = calcHonorRecipient(r);
        honorRows.push([i + 1, r.aktif ? 'Ya' : 'Tidak', r.nama, r.nuptk, r.jabatan, Number(r.volume) || 0, r.satuan, Number(r.tarif) || 0, Number(r.pphPersen) || 0, c.bruto, c.pajak, c.netto]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(honorRows), 'Honorarium');

    const empRows = [['No', 'Hadir', 'Nama Lengkap & Gelar', 'NIP / NUPTK', 'Jabatan', 'Gol. / Ruang']];
    appState.employees.forEach((e, i) => {
        empRows.push([i + 1, e.hadir ? 'Ya' : 'Tidak', e.nama, e.nip, e.jabatan, e.golongan]);
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(empRows), 'Master_Pegawai');

    const suffix = appState.activeMonth && appState.activeMonth !== 'all' ? '_' + formatMonthKeyLabel(appState.activeMonth).replace(/\s+/g, '_') : '';
    XLSX.writeFile(wb, `SPJ_BOS_Terpadu_${(appState.school.sekolah || 'Sekolah').replace(/\s+/g, '_')}${suffix}.xlsx`);
    toast('File Excel (5 sheet lengkap) berhasil diunduh!', 'success');
}

// ==================== PENYEDIA ====================
function renderVendorsTable() {
    const tbody = document.getElementById('spj-vendor-tbody');
    if (!tbody) return;
    const list = appState.vendors || [];
    tbody.innerHTML = list.length === 0
        ? '<tr><td colspan="5" class="py-6 text-center text-slate-400 italic">Belum ada data penyedia / toko. Klik <strong>Tambah Penyedia</strong>.</td></tr>'
        : list.map(v => {
            const jenis = v.jenisPenyedia || (typeof guessVendorJenisPenyedia === 'function' ? guessVendorJenisPenyedia(v.nama) : 'Perorangan');
            const badgeCls = jenis === 'Badan Usaha'
                ? 'inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold spj-theme-badge'
                : 'inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/90';
            return `
        <tr>
            <td class="py-2.5 px-3 align-middle">
                <div class="font-bold text-slate-900 leading-snug">${esc(v.nama)}</div>
                <span class="${badgeCls}">${esc(jenis)}</span>
            </td>
            <td class="py-2.5 px-3 align-middle text-slate-800">${esc(v.pimpinan)} <span class="text-[11px] text-slate-500">(${esc(v.jabatan || 'Direktur')})</span></td>
            <td class="py-2.5 px-3 align-middle text-slate-800">${esc(v.alamat)}${v.linkSiplah ? `<div class="mt-0.5"><a href="${esc(v.linkSiplah)}" target="_blank" rel="noopener" class="text-[11px] text-[#0d5da6] hover:underline break-all">${esc(v.linkSiplah)}</a></div>` : ''}</td>
            <td class="py-2.5 px-3 align-middle tabular-nums text-slate-800">${esc(v.npwp || '-')}${v.telp && v.telp !== '-' ? `<div class="text-[11px] text-slate-500 mt-0.5">HP: ${esc(v.telp)}</div>` : ''}</td>
            <td class="py-2.5 px-3 align-middle text-center whitespace-nowrap">
                <button type="button" onclick="openVendorModal('${esc(v.id)}')" class="spj-vendor-edit-btn w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer mr-1 transition" title="Edit Penyedia"><i class="fa-solid fa-pen text-[11px]"></i></button>
                <button type="button" onclick="deleteVendor('${esc(v.id)}')" class="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 inline-flex items-center justify-center cursor-pointer transition" title="Hapus Penyedia"><i class="fa-solid fa-trash text-[11px]"></i></button>
            </td>
        </tr>`;
        }).join('');
    if (typeof renderListrikConfigFields === 'function') renderListrikConfigFields();
}

function openVendorModal(vendorId = null) {
    editingVendorId = vendorId || null;
    const existing = vendorId ? appState.vendors.find(v => v.id === vendorId) : null;
    document.getElementById('vendor-modal-title').innerHTML = existing
        ? '<i class="fa-solid fa-pen-to-square mr-1.5"></i>Edit Penyedia / Toko'
        : '<i class="fa-solid fa-store mr-1.5"></i>Tambah Penyedia / Toko';
    document.getElementById('v-nama').value = existing?.nama || '';
    document.getElementById('v-pimpinan').value = existing?.pimpinan || '';
    const jabEl = document.getElementById('v-jabatan');
    if (jabEl) jabEl.value = existing?.jabatan || (existing ? 'Direktur' : '');
    document.getElementById('v-alamat').value = existing?.alamat || '';
    const alSuratEl = document.getElementById('v-alamat-surat');
    if (alSuratEl) alSuratEl.value = existing?.alamatSurat || '';
    const telpEl = document.getElementById('v-telp');
    if (telpEl) telpEl.value = existing?.telp || '';
    document.getElementById('v-npwp').value = existing?.npwp || '';
    const jnsEl = document.getElementById('v-jenis-penyedia');
    if (jnsEl) jnsEl.value = existing?.jenisPenyedia || (typeof guessVendorJenisPenyedia === 'function' ? guessVendorJenisPenyedia(existing?.nama || '') : 'Perorangan');
    const linkEl = document.getElementById('v-link-siplah');
    if (linkEl) linkEl.value = existing?.linkSiplah || '';
    document.getElementById('modal-vendor').classList.remove('hidden');
}

function saveNewVendor() {
    const nama = document.getElementById('v-nama').value.trim();
    if (!nama) { toast('Nama penyedia wajib diisi.', 'error'); return; }
    const alamat = document.getElementById('v-alamat').value.trim() || '-';
    const payload = {
        id: editingVendorId || ('v-' + Date.now()),
        nama,
        pimpinan: document.getElementById('v-pimpinan').value.trim() || nama,
        jabatan: (document.getElementById('v-jabatan')?.value || '').trim() || 'Direktur',
        alamat,
        alamatSurat: (document.getElementById('v-alamat-surat')?.value || '').trim() || alamat,
        telp: (document.getElementById('v-telp')?.value || '').trim() || '-',
        npwp: document.getElementById('v-npwp').value.trim() || '-',
        jenisPenyedia: document.getElementById('v-jenis-penyedia')?.value || (typeof guessVendorJenisPenyedia === 'function' ? guessVendorJenisPenyedia(nama) : 'Perorangan'),
        linkSiplah: (document.getElementById('v-link-siplah')?.value || '').trim()
    };
    if (editingVendorId) {
        const idx = appState.vendors.findIndex(x => x.id === editingVendorId);
        if (idx >= 0) appState.vendors[idx] = payload;
    } else {
        appState.vendors.push(payload);
    }
    saveState({ immediate: true });
    renderVendorsTable();
    renderVendorDropdown(payload.id);
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    closeModal('modal-vendor');
    toast(editingVendorId ? 'Data penyedia diperbarui!' : 'Penyedia ditambahkan!', 'success');
}

function deleteVendor(id) {
    appState.vendors = (appState.vendors || []).filter(v => v.id !== id);
    saveState({ immediate: true });
    renderVendorsTable();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
}
