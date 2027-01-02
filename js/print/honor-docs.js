// --- DOKUMEN PEMBAYARAN TAGIHAN LISTRIK (PLN) & LAMPIRAN STRUK RESMI (TERPISAH DARI HONOR) ---
function buildListrikBuktiDocHtml(per, extraClass = '') {
    const sc = appState.school || {};
    const lCfg = appState.listrikConfig || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const recs = (Array.isArray(per?.recipients) ? per.recipients : (appState.listrikRecipients || [])).filter(r => r.aktif !== false);
    const totals = getActiveHonorTotals(recs);
    const tglDok = per?.tanggal || per?.tanggalLunas || '';
    const tglLunas = per?.tanggalLunas || per?.tanggal || '';
    const idPel = (lCfg.idPelanggan || '').trim() || (recs[0]?.nuptk && recs[0].nuptk !== '-' ? recs[0].nuptk : '-');
    const namaPel = (lCfg.namaPelanggan || sc.sekolah || '-').trim();
    const tarifDaya = (lCfg.tarifDaya || 'S-2 / 2200 VA').trim();
    const jenisLayanan = (lCfg.jenisLayanan || 'Pascabayar').trim();
    const vendor = lCfg.vendorId ? (appState.vendors || []).find(v => v.id === lCfg.vendorId) : null;
    const kanalBayar = (lCfg.kanalBayar || (vendor ? `Transfer Manual — ${vendor.nama}` : 'Bank BJB / Loket Resmi PLN')).trim();
    const alamatAgen = vendor && vendor.alamat && vendor.alamat !== '-' ? ` • ${vendor.alamat}` : '';
    const showTtdPenerima = Boolean(lCfg.tampilTtdPenerima);
    const terbilangStr = typeof terbilangId === 'function' ? `${terbilangId(totals.netto)} Rupiah` : fmtRp(totals.netto);

    const rowsHtml = recs.map((r, idx) => {
        const c = calcHonorRecipient(r);
        return `
        <tr>
            <td class="text-center">${idx + 1}</td>
            <td class="bold" style="padding:5px 6px;">${esc(r.nama || 'Tagihan Listrik PLN')}</td>
            <td class="text-center font-mono" style="padding:5px 5px; overflow-wrap:anywhere;">${esc((r.nuptk && r.nuptk !== '-') ? r.nuptk : idPel)}</td>
            <td class="text-center" style="padding:5px 5px;">${esc(r.jabatan || jenisLayanan)}</td>
            <td class="text-center">${esc(r.volume || 1)} ${esc(r.satuan || 'Bulan')}</td>
            <td class="text-right bold" style="padding:5px 6px;">${fmtRp(c.netto, false)}</td>
        </tr>`;
    }).join('');

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.8pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:12.5pt; margin-bottom:2px;">BUKTI PEMBAYARAN TAGIHAN LISTRIK (PLN)</div>
        <div class="doc-subtitle" style="margin-bottom:10px; font-weight:bold;">BELANJA LANGGANAN DAYA DAN JASA LISTRIK &bull; ${esc((per?.bulanTahun || '-').toUpperCase())}</div>

        <table class="plain" style="margin-bottom:8px; font-size:9.4pt;">
            <tr>
                <td style="width:155px; padding:2px 0;">Nomor Bukti (BNU)</td><td style="width:12px;">:</td><td class="bold" style="width:36%;">${esc(per?.nomorBnu || '-')}</td>
                <td style="width:125px; padding:2px 0;">Kode Program</td><td style="width:12px;">:</td><td>${esc(per?.program || '06.07.01.')}</td>
            </tr>
            <tr>
                <td style="padding:2px 0;">Sumber Dana</td><td>:</td><td>${esc(sc.sumberDana || 'Bantuan Operasional Satuan Pendidikan (BOSP)')}</td>
                <td style="padding:2px 0;">Kode Rekening</td><td>:</td><td class="bold font-mono">${esc(per?.kodeRekening || '5.1.02.02.01.0061')}</td>
            </tr>
            <tr>
                <td style="padding:2px 0;">Tahun Anggaran</td><td>:</td><td>${esc(sc.tahun || '2026')}</td>
                <td style="padding:2px 0;">Tanggal Bayar</td><td>:</td><td>${esc(fmtDateId(tglDok, false))}</td>
            </tr>
        </table>

        <table class="tbl" style="margin-bottom:10px; font-size:9.2pt;">
            <thead><tr style="background:#f1f5f9;"><th colspan="4" style="text-align:left; padding:5px 8px;">IDENTITAS PELANGGAN / METERAN LISTRIK SEKOLAH (PT. PLN PERSERO)</th></tr></thead>
            <tbody>
                <tr>
                    <td style="width:24%; background:#f8fafc;">ID Pelanggan / No. Meter</td>
                    <td style="width:26%;" class="bold font-mono">${esc(idPel)}</td>
                    <td style="width:22%; background:#f8fafc;">Tarif / Daya</td>
                    <td style="width:28%;" class="bold">${esc(tarifDaya)}</td>
                </tr>
                <tr>
                    <td style="background:#f8fafc;">Nama Pelanggan</td>
                    <td class="bold">${esc(namaPel)}</td>
                    <td style="background:#f8fafc;">Jenis Layanan</td>
                    <td>${esc(jenisLayanan)}</td>
                </tr>
                <tr>
                    <td style="background:#f8fafc;">Loket / Kanal Pembayaran</td>
                    <td colspan="3"><strong>${esc(kanalBayar)}</strong>${esc(alamatAgen)}</td>
                </tr>
            </tbody>
        </table>

        <table class="tbl" style="margin-bottom:8px; font-size:9.2pt;">
            <thead>
                <tr style="background:#f1f5f9;">
                    <th style="width:6%;">No</th>
                    <th style="width:32%;">Uraian Pembayaran Listrik</th>
                    <th style="width:20%;">ID Pel / No. Token / Ref</th>
                    <th style="width:16%;">Layanan / kWh</th>
                    <th style="width:11%;">Volume</th>
                    <th style="width:15%;">Jumlah (Rp)</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml || '<tr><td colspan="6" class="text-center italic">Belum ada rincian tagihan listrik aktif.</td></tr>'}
                <tr style="background:#f8fafc;">
                    <td colspan="5" class="text-right bold" style="padding:5px 8px;">JUMLAH TOTAL PEMBAYARAN LISTRIK (PLN)</td>
                    <td class="text-right bold" style="padding:5px 6px;">${fmtRp(totals.netto, false)}</td>
                </tr>
            </tbody>
        </table>

        <div style="border:1px solid #000; background:#f8fafc; padding:6px 10px; font-size:9.2pt; margin-bottom:14px;">
            <strong>Terbilang :</strong> <em># ${esc(terbilangStr)} #</em>
        </div>

        <div style="font-size:9pt; margin-bottom:14px; line-height:1.4;">
            Pembayaran langganan daya dan jasa listrik tersebut di atas telah dilakukan secara lunas untuk menunjang operasional kegiatan belajar mengajar di <strong>${esc(sc.sekolah || '-')}</strong>. Bukti transfer bank dan/atau struk/resi resmi pembayaran dari PT. PLN (Persero) / loket pembayaran terlampir sebagai bagian tak terpisahkan dari SPJ ini.
        </div>

        ${showTtdPenerima ? `
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-top:16px; font-size:9pt; line-height:1.3;">
            <div style="text-align:center;">
                <div>Mengetahui / Menyetujui,</div>
                <div>Kepala Sekolah,</div>
                <div class="sig-space" style="height:58px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div class="bold">${esc(ks.nip)}</div>
            </div>
            <div style="text-align:center;">
                <div>Yang Menerima / Agen Bayar,</div>
                <div class="bold">${esc(vendor ? vendor.nama : 'Loket / Agen Pembayaran')}</div>
                <div class="sig-space" style="height:58px;"></div>
                <div class="bold underline">${esc(vendor && vendor.pimpinan && vendor.pimpinan !== '-' ? vendor.pimpinan : '.........................................')}</div>
                <div style="font-size:8pt; color:#475569;">(Tanda Tangan &amp; Cap Asli)</div>
            </div>
            <div style="text-align:center;">
                <div>${esc(sc.kecamatan || '')}${sc.kecamatan ? ', ' : ''}${esc(fmtDateId(tglDok, true))}</div>
                <div>Dibayar Lunas Tgl. ${esc(fmtDateId(tglLunas, true))}</div>
                <div>Bendahara BOS,</div>
                <div class="sig-space" style="height:44px;"></div>
                <div class="bold underline">${esc(bend.nama)}</div>
                <div class="bold">${esc(bend.nip)}</div>
            </div>
        </div>` : `
        <div class="sig-grid-2" style="margin-top:16px; font-size:9.5pt; line-height:1.3;">
            <div style="text-align:center;">
                <div>Mengetahui / Menyetujui,</div>
                <div>Kepala Sekolah,</div>
                <div class="sig-space" style="height:58px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div class="bold">${esc(ks.nip)}</div>
            </div>
            <div style="text-align:center;">
                <div>${esc(sc.kecamatan || '')}${sc.kecamatan ? ', ' : ''}${esc(fmtDateId(tglDok, true))}</div>
                <div>Dibayar Lunas Tgl. ${esc(fmtDateId(tglLunas, true))}</div>
                <div>Bendahara BOS,</div>
                <div class="sig-space" style="height:44px;"></div>
                <div class="bold underline">${esc(bend.nama)}</div>
                <div class="bold">${esc(bend.nip)}</div>
            </div>
        </div>`}
    </div>`;
}

function buildListrikStrukDocHtml(per, extraClass = '') {
    const sc = appState.school || {};
    const lCfg = appState.listrikConfig || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const photos = Array.isArray(per?.strukPhotos) ? per.strukPhotos.filter(p => p && p.dataUrl) : [];
    const layout = ['1', '2', '4'].includes(String(per?.strukLayout || '2')) ? String(per?.strukLayout || '2') : '2';
    const totals = getActiveHonorTotals(per?.recipients || []);
    const tglLunas = per?.tanggalLunas || per?.tanggal || '';
    const idPel = (lCfg.idPelanggan || '').trim() || '-';
    const vendor = lCfg.vendorId ? (appState.vendors || []).find(v => v.id === lCfg.vendorId) : null;
    const kanalBayar = (lCfg.kanalBayar || (vendor ? `Transfer Manual — ${vendor.nama}` : 'Bank BJB / Loket Resmi PLN')).trim();
    const hasTransferCtx = Boolean(vendor) || photos.some(p => /transfer|bjb|bank|agen|toko|nota/i.test(String(p.caption || '')));
    const lampTitle = hasTransferCtx
        ? 'LAMPIRAN BUKTI TRANSFER &amp; STRUK PEMBAYARAN LISTRIK (PLN)'
        : 'LAMPIRAN BUKTI STRUK / RESI PEMBAYARAN LISTRIK (PLN)';

    let gridHtml = '';
    if (photos.length === 0) {
        gridHtml = `<div style="border:1.5px dashed #64748b; padding:38px 18px; text-align:center; font-size:9pt; font-style:italic; color:#475569; background:#f8fafc; margin:12px 0;">Belum ada bukti transfer atau foto struk PLN yang diunggah pada periode ini.<br>Unggah bukti transfer bank (Bank BJB / m-Banking) dan/atau foto struk PLN asli pada tab <strong>Data Pembayaran Listrik</strong>.</div>`;
    } else {
        const hPx = layout === '1' ? 420 : (layout === '2' ? 235 : 185);
        const gridCols = layout === '4' ? 'grid-template-columns:1fr 1fr;' : 'grid-template-columns:1fr;';
        const cards = photos.map((ph, idx) => `
            <div style="border:1px solid #000; background:#fff; padding:6px; page-break-inside:avoid; break-inside:avoid;">
                <div style="height:${hPx}px; display:flex; align-items:center; justify-content:center; overflow:hidden; background:#fff;">
                    <img src="${esc(ph.dataUrl)}" alt="Bukti Pembayaran Listrik ${idx + 1}" style="max-width:100%; max-height:100%; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto; ${ph.enhanceReadability ? 'filter:contrast(1.24) brightness(1.04);' : ''}">
                </div>
                <div style="border-top:1px solid #cbd5e1; margin-top:5px; padding-top:4px; font-size:8.4pt; text-align:center; font-weight:bold;">
                    ${esc(ph.caption || `Bukti Pembayaran Listrik PLN #${idx + 1} (${per?.bulanTahun || '-'})`)}
                </div>
            </div>`).join('');
        gridHtml = `<div style="display:grid; ${gridCols} gap:10px; margin:10px 0;">${cards}</div>`;
    }

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.5pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:12pt; margin-bottom:2px;">${lampTitle}</div>
        <div class="doc-subtitle" style="margin-bottom:8px; font-weight:bold;">${esc((per?.bulanTahun || '-').toUpperCase())} &bull; NO. BUKTI: ${esc(per?.nomorBnu || '-')}</div>

        <table class="tbl" style="margin-bottom:8px; font-size:8.8pt;">
            <tr>
                <td style="width:22%; background:#f8fafc;">ID Pelanggan PLN</td>
                <td style="width:28%;" class="bold font-mono">${esc(idPel)}</td>
                <td style="width:22%; background:#f8fafc;">Jumlah Dibayar</td>
                <td style="width:28%;" class="bold">${fmtRp(totals.netto)}</td>
            </tr>
            <tr>
                <td style="background:#f8fafc;">Tarif / Daya</td>
                <td>${esc(lCfg.tarifDaya || 'S-2 / 2200 VA')} (${esc(lCfg.jenisLayanan || 'Pascabayar')})</td>
                <td style="background:#f8fafc;">Kode Rekening</td>
                <td class="font-mono">${esc(per?.kodeRekening || '5.1.02.02.01.0061')}</td>
            </tr>
            <tr>
                <td style="background:#f8fafc;">Loket / Kanal Bayar</td>
                <td colspan="3">${esc(kanalBayar)}</td>
            </tr>
        </table>

        ${gridHtml}

        <div class="sig-grid-2" style="margin-top:12px; font-size:9.2pt; line-height:1.3;">
            <div style="text-align:center;">
                <div>Mengetahui,</div>
                <div>Kepala Sekolah,</div>
                <div class="sig-space" style="height:52px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div class="bold">${esc(ks.nip)}</div>
            </div>
            <div style="text-align:center;">
                <div>${esc(sc.kecamatan || '')}${sc.kecamatan ? ', ' : ''}${esc(fmtDateId(tglLunas, false))}</div>
                <div>Bendahara BOS,</div>
                <div class="sig-space" style="height:52px;"></div>
                <div class="bold underline">${esc(bend.nama)}</div>
                <div class="bold">${esc(bend.nip)}</div>
            </div>
        </div>
    </div>`;
}

// --- 3 DOKUMEN HONORARIUM / UPAH TUKANG (DUKUNG SLIDER TATA LETAK + LOGO OFFSET + DATA TERPISAH) ---
function buildHonorDaftarDocHtml(per, extraClass = '', modeOverride = null) {
    const modeCfg = getPayModeConfig(modeOverride);
    if (modeCfg.mode === 'listrik') {
        return buildListrikBuktiDocHtml(per, extraClass);
    }
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const perRecs = Array.isArray(per?.recipients) ? per.recipients : (appState[modeCfg.recKey] || []);
    const activeRecs = perRecs.filter(r => r.aktif);
    const totals = getActiveHonorTotals(perRecs);
    const cfg = appState.layout?.honor?.daftar || getDefaultLayout().honor.daftar;
    const tglDok = per?.tanggal || per?.tanggalLunas || '';
    const tglLunas = per?.tanggalLunas || per?.tanggal || '';

    const isKuota = modeCfg.mode === 'kuota';

    const rows = activeRecs.map((r, i) => {
        const no = i + 1, odd = no % 2 === 1;
        if (isKuota) {
            return `<tr>
                <td class="text-center">${no}</td>
                <td class="bold" style="padding:4px 6px; white-space:normal; overflow-wrap:anywhere; word-break:break-word;">${esc(r.nama)}</td>
                <td class="text-center" style="padding:4px 5px; white-space:normal; overflow-wrap:anywhere; word-break:break-word;">${esc(r.nuptk || '-')}</td>
                <td class="text-center" style="padding:4px 5px; white-space:normal; overflow-wrap:anywhere; word-break:break-word;">${esc(r.jabatan)}</td>
                <td class="ttd-l"><div style="height:${cfg.rowH || 36}px;">${odd ? no + '.' : ''}</div></td>
                <td class="ttd-r"><div style="height:${cfg.rowH || 36}px;">${!odd ? no + '.' : ''}</div></td>
            </tr>`;
        }
        const c = calcHonorRecipient(r);
        return `<tr>
            <td class="text-center">${no}</td>
            <td class="bold" style="padding:4px 4px;">${esc(r.nama)}</td>
            <td class="text-center" style="padding:4px 3.5px; overflow-wrap:anywhere;">${esc(r.nuptk || '-')}</td>
            <td class="text-center" style="padding:4px 3.5px; overflow-wrap:anywhere;">${esc(r.jabatan)}</td>
            <td class="text-center">${esc(r.volume)}</td>
            <td class="text-center" style="padding:4px 3.5px;">${esc(r.satuan)}</td>
            <td class="text-right">${fmtRp(r.tarif, false)}</td>
            <td class="text-right">${fmtRp(c.bruto, false)}</td>
            <td class="text-right">${fmtRp(c.pajak, false)}</td>
            <td class="text-right bold">${fmtRp(c.netto, false)}</td>
            <td class="ttd-l"><div style="height:${cfg.rowH || 36}px;">${odd ? no + '.' : ''}</div></td>
            <td class="ttd-r"><div style="height:${cfg.rowH || 36}px;">${!odd ? no + '.' : ''}</div></td>
        </tr>`;
    }).join('');

    const tableHtml = isKuota
        ? `<table class="tbl fixed-tbl" style="font-size:${cfg.font || 9}pt;">
                <colgroup>
                    <col style="width:5%;">
                    <col style="width:27%;">
                    <col style="width:21%;">
                    <col style="width:21%;">
                    <col style="width:13%;">
                    <col style="width:13%;">
                </colgroup>
                <thead><tr><th>No</th><th>${esc(modeCfg.colNama)}</th><th>${esc(modeCfg.colId)}</th><th>${esc(modeCfg.colJabatan)}</th><th colspan="2">Tanda Tangan</th></tr></thead>
                <tbody>${rows || '<tr><td colspan="6" class="text-center italic">Belum ada penerima pulsa / kuota internet aktif.</td></tr>'}</tbody>
            </table>`
        : `<table class="tbl fixed-tbl" style="font-size:${cfg.font || 9}pt;">
                <colgroup>
                    <col style="width:3%;">
                    <col style="width:14%;">
                    <col style="width:14%;">
                    <col style="width:14.5%;">
                    <col style="width:4.5%;">
                    <col style="width:6.5%;">
                    <col style="width:7.5%;">
                    <col style="width:7.5%;">
                    <col style="width:6%;">
                    <col style="width:8.5%;">
                    <col style="width:7%;">
                    <col style="width:7%;">
                </colgroup>
                <thead><tr><th>No</th><th>${esc(modeCfg.colNama)}</th><th>${esc(modeCfg.colId)}</th><th>${esc(modeCfg.colJabatan)}</th><th>${esc(modeCfg.colVol)}</th><th>Sat</th><th>${esc(modeCfg.colTarif)}</th><th>Bruto (Rp)</th><th>PPh 21</th><th>Diterima (Rp)</th><th colspan="2">Tanda Tangan</th></tr></thead>
                <tbody>${rows || `<tr><td colspan="12" class="text-center italic">Belum ada penerima ${modeCfg.mode === 'tukang' ? 'upah tukang' : (modeCfg.mode === 'ekskul' ? 'honor pembina ekskul' : 'honorarium')} aktif.</td></tr>`}<tr style="background:#f8fafc;"><td colspan="7" class="text-center bold">JUMLAH</td><td class="text-right bold">${fmtRp(totals.bruto, false)}</td><td class="text-right bold">${fmtRp(totals.pajak, false)}</td><td class="text-right bold">${fmtRp(totals.netto, false)}</td><td colspan="2"></td></tr></tbody>
            </table>
            <div class="terbilang-box">Terbilang: ${esc(terbilangRp(totals.netto))}</div>`;

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-size:${cfg.font || 9}pt;">
        ${buildKopHtml(cfg.tableW || 100)}
        <div style="width:${cfg.tableW || 100}%; margin:0 auto;">
            <div class="doc-title">${esc(modeCfg.docTitleDaftar)}</div>
            <div class="doc-subtitle">BULAN ${esc((per.bulanTahun || '').toUpperCase())}</div>
            <div class="flex-between" style="margin-bottom:8px; font-size:${cfg.font || 9}pt;">
                <table class="plain" style="width:auto;">
                    <tr><td style="width:95px;">Nomor BNU</td><td>: <strong>${esc(per.nomorBnu)}</strong></td></tr>
                    <tr><td>Nama Sekolah</td><td>: ${esc(sc.sekolah)}</td></tr>
                    <tr><td>Kecamatan</td><td>: ${esc(sc.kecamatan)}</td></tr>
                </table>
                <table class="plain" style="width:auto;">
                    <tr><td style="width:95px;">Program</td><td>: ${esc(per.program)}</td></tr>
                    <tr><td>Kode Rekening</td><td>: ${esc(per.kodeRekening)}</td></tr>
                    <tr><td>Sumber Dana</td><td>: ${esc(sc.sumberDana)}</td></tr>
                </table>
            </div>
            ${tableHtml}
            <div class="sig-grid-2" style="font-size:${cfg.font || 9}pt;">
                <div>
                    <div>&nbsp;</div>
                    <div>Mengetahui/Menyetujui</div>
                    <div>Kepala Sekolah,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div class="bold">${esc(ks.nip)}</div>
                </div>
                <div>
                    <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(tglDok))}</div>
                    <div>Dibayar Lunas Tgl. ${esc(fmtDateId(tglLunas))}</div>
                    <div>Bendahara BOS,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(bend.nama)}</div>
                    <div class="bold">${esc(bend.nip)}</div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildHonorKwitansiDocHtml(per, extraClass = '', modeOverride = null) {
    const modeCfg = getPayModeConfig(modeOverride);
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const perRecs = Array.isArray(per?.recipients) ? per.recipients : (appState[modeCfg.recKey] || []);
    const activeRecs = perRecs.filter(r => r.aktif);
    const totals = getActiveHonorTotals(perRecs);
    const cfg = appState.layout?.honor?.kwitansi || getDefaultLayout().honor.kwitansi;
    const penerima = activeRecs.length === 0 ? '-' : (activeRecs.length === 1 ? activeRecs[0].nama : `${activeRecs[0]?.nama || '-'}, dkk (${totals.count} Orang)`);
    const tglDok = per?.tanggal || per?.tanggalLunas || '';
    const tglLunas = per?.tanggalLunas || per?.tanggal || '';

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:${cfg.font || 10.5}pt;">
        ${buildKopHtml(cfg.tableW || 100)}
        <div style="width:${cfg.tableW || 100}%; margin:0 auto;">
            <div class="flex-between" style="margin-bottom:10px; font-size:9pt;">
                <div><div><strong>Nomor BNU</strong> : ${esc(per.nomorBnu)}</div><div><strong>Program</strong> : ${esc(per.program)}</div></div>
                <div class="text-right"><div><strong>Kode Rekening</strong> : ${esc(per.kodeRekening)}</div><div><strong>Tahun Anggaran</strong> : ${esc((tglDok || tglLunas || sc.tahun).slice(0, 4))}</div></div>
            </div>
            <div class="doc-title" style="letter-spacing:3px; margin-bottom:14px;">K W I T A N S I</div>
            <table class="plain" style="margin-bottom:14px; font-size:${cfg.font || 10.5}pt;">
                <tr><td style="width:140px;">Sudah Terima Dari</td><td style="width:12px;">:</td><td class="bold">Bendahara BOSP ${esc(sc.sekolah)}</td></tr>
                <tr><td>Banyaknya Uang</td><td>:</td><td><div class="terbilang-box">${esc(terbilangRp(totals.netto))}</div></td></tr>
                <tr><td>Untuk Pembayaran</td><td>:</td><td>${esc(per.uraian)} sesuai daftar penerimaan terlampir (${totals.count} orang penerima).</td></tr>
            </table>
            <div class="flex-between" style="border-top:2px solid #000; border-bottom:2px solid #000; padding:8px 10px; margin-bottom:18px; align-items:center;">
                <div><span class="bold" style="margin-right:8px;">JUMLAH DITERIMA (NETTO)</span><span style="font-size:13pt; font-weight:bold;">${fmtRp(totals.netto)}</span></div>
                <span style="font-size:9pt;">Lunas dibayar tanggal ${esc(fmtDateId(tglLunas))}</span>
            </div>
            <div class="sig-grid-3" style="font-size:${Math.max(8.5, (cfg.font || 10.5) - 1)}pt;">
                <div>
                    <div>&nbsp;</div>
                    <div>Mengetahui/Menyetujui,</div>
                    <div>Kepala Sekolah</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </div>
                <div>
                    <div>Lunas Dibayar,</div>
                    <div>Tgl. ${esc(fmtDateId(tglLunas))}</div>
                    <div>Bendahara BOS</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(bend.nama)}</div>
                    <div>${esc(bend.nip)}</div>
                </div>
                <div>
                    <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(tglDok))}</div>
                    <div>Yang Menerima,</div>
                    <div>&nbsp;</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(penerima)}</div>
                    <div>Daftar Terlampir</div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildHonorRekapDocHtml(extraClass = '', modeOverride = null) {
    const modeCfg = getPayModeConfig(modeOverride);
    const filteredPeriods = getFilteredPeriodsByMode(modeCfg.mode);
    const modeEmptyLabel = modeCfg.mode === 'tukang' ? 'upah tukang' : (modeCfg.mode === 'ekskul' ? 'honor pembina ekskul' : (modeCfg.mode === 'kuota' ? 'pulsa / kuota internet' : 'honorarium'));
    if (filteredPeriods.length === 0) return `<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada periode ${modeEmptyLabel} pada bulan ini.</div>`;
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const cfg = appState.layout?.honor?.rekap || getDefaultLayout().honor.rekap;
    let grandBruto = 0, grandPajak = 0, grandNetto = 0;
    const rows = filteredPeriods.map((p, i) => {
        const pt = getActiveHonorTotals(p.recipients || appState[modeCfg.recKey]);
        grandBruto += pt.bruto;
        grandPajak += pt.pajak;
        grandNetto += pt.netto;
        return `<tr><td class="text-center">${i + 1}</td><td class="bold">${esc(p.bulanTahun)}</td><td class="text-center">${esc(p.nomorBnu)}</td><td class="text-center">${esc(fmtDateId(p.tanggalLunas || p.tanggal))}</td><td>${esc(p.uraian)}</td><td class="text-center">${pt.count} Org</td><td class="text-right">${fmtRp(pt.bruto, false)}</td><td class="text-right">${fmtRp(pt.pajak, false)}</td><td class="text-right bold">${fmtRp(pt.netto, false)}</td></tr>`;
    }).join('');
    const n = filteredPeriods.length;
    const lastPer = filteredPeriods[n - 1];
    const lastTglDok = lastPer?.tanggal || lastPer?.tanggalLunas || '';
    const lastTglLunas = lastPer?.tanggalLunas || lastPer?.tanggal || '';

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-size:${cfg.font || 9.5}pt;">
        ${buildKopHtml(cfg.tableW || 100)}
        <div style="width:${cfg.tableW || 100}%; margin:0 auto;">
            <div class="doc-title">${modeCfg.docTitleRekap}</div>
            <div class="doc-subtitle">${esc(sc.sekolah)} (${n} PERIODE PEMBAYARAN - ${esc(formatMonthKeyLabel(appState.activeMonth || 'all').toUpperCase())})</div>
            <table class="tbl" style="font-size:${cfg.font || 9.5}pt;">
                <thead><tr><th style="width:32px;">No</th><th style="width:110px;">Bulan</th><th style="width:75px;">No. BNU</th><th style="width:105px;">Tgl. Lunas Bayar</th><th>Uraian Pembayaran</th><th style="width:75px;">Penerima</th><th style="width:105px;">Bruto (Rp)</th><th style="width:85px;">PPh 21</th><th style="width:110px;">Netto (Rp)</th></tr></thead>
                <tbody>${rows}<tr style="background:#f8fafc;"><td colspan="6" class="text-center bold">TOTAL</td><td class="text-right bold">${fmtRp(grandBruto, false)}</td><td class="text-right bold">${fmtRp(grandPajak, false)}</td><td class="text-right bold">${fmtRp(grandNetto, false)}</td></tr></tbody>
            </table>
            <div class="terbilang-box">Total: ${esc(terbilangRp(grandNetto))}</div>
            <div class="sig-grid-2" style="font-size:${cfg.font || 9.5}pt;">
                <div>
                    <div>&nbsp;</div>
                    <div>Mengetahui/Menyetujui</div>
                    <div>Kepala Sekolah,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div class="bold">${esc(ks.nip)}</div>
                </div>
                <div>
                    <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(lastTglDok))}</div>
                    <div>Dibayar Lunas Tgl. ${esc(fmtDateId(lastTglLunas))}</div>
                    <div>Bendahara BOS,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(bend.nama)}</div>
                    <div class="bold">${esc(bend.nip)}</div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildEkskulJadwalDocHtml(per, extraClass = '') {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const tglDok = per?.tanggal || per?.tanggalLunas || '';
    const tglLunas = per?.tanggalLunas || per?.tanggal || '';
    const schedules = Array.isArray(per?.schedules) ? per.schedules : [];
    let totalSiswa = 0;
    let totalHadir = 0;
    const summaryMap = new Map();

    const rows = schedules.map((s, idx) => {
        const jmlSiswa = Number(s.jumlahSiswa) || 0;
        const status = s.status || 'Hadir';
        const isHadir = status === 'Hadir';
        totalSiswa += jmlSiswa;
        if (isHadir) totalHadir++;
        const pKey = `${(s.pembinaNama || '-').trim().toUpperCase()}||${(s.bidang || '-').trim().toUpperCase()}`;
        const prev = summaryMap.get(pKey) || { nama: s.pembinaNama || '-', bidang: s.bidang || '-', total: 0, hadir: 0 };
        prev.total++;
        if (isHadir) prev.hadir++;
        summaryMap.set(pKey, prev);

        return `<tr>
            <td class="text-center">${idx + 1}</td>
            <td>${esc(s.hari || fmtHariId(s.tanggal))}, ${esc(fmtDateId(s.tanggal))}</td>
            <td class="text-center">${esc(s.waktu || '-')}</td>
            <td class="text-center">${esc(s.bidang || '-')}</td>
            <td class="bold">${esc(s.pembinaNama || '-')}</td>
            <td>${esc(s.materi || '-')}</td>
            <td class="text-center">${jmlSiswa}</td>
            <td class="text-center bold">${esc(status)}</td>
            <td style="padding:2px 4px;"><div style="height:20px;">${idx + 1}.</div></td>
        </tr>`;
    }).join('');

    const summaryItems = Array.from(summaryMap.values())
        .map(it => `${esc(it.nama)} (${esc(it.bidang)}: ${it.hadir}/${it.total} Hadir)`)
        .join(' &bull; ');

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-size:8.8pt;">
        ${buildKopHtml(100)}
        <div style="width:100%; margin:0 auto;">
            <div class="doc-title">JADWAL DAN DAFTAR KEHADIRAN PEMBINA EKSTRAKURIKULER</div>
            <div class="doc-subtitle">BULAN ${esc((per?.bulanTahun || '').toUpperCase())}</div>
            <div class="flex-between" style="margin-bottom:8px; font-size:8.6pt;">
                <table class="plain" style="width:auto;">
                    <tr><td style="width:95px;">Nomor BNU</td><td>: <strong>${esc(per?.nomorBnu || '-')}</strong></td></tr>
                    <tr><td>Nama Sekolah</td><td>: ${esc(sc.sekolah)}</td></tr>
                    <tr><td>Kecamatan</td><td>: ${esc(sc.kecamatan)}</td></tr>
                </table>
                <table class="plain" style="width:auto;">
                    <tr><td style="width:105px;">Program</td><td>: ${esc(per?.program || '03.03.13.')}</td></tr>
                    <tr><td>Kode Rekening</td><td>: ${esc(per?.kodeRekening || '5.1.02.02.01.0029')}</td></tr>
                    <tr><td>Sumber Dana</td><td>: ${esc(sc.sumberDana)}</td></tr>
                </table>
            </div>
            <table class="tbl fixed-tbl" style="font-size:8.3pt;">
                <thead>
                    <tr>
                        <th style="width:4%;">No</th>
                        <th style="width:14%;">Hari / Tanggal</th>
                        <th style="width:10%;">Waktu</th>
                        <th style="width:14%;">Bidang Ekstrakurikuler</th>
                        <th style="width:17%;">Nama Pembina</th>
                        <th style="width:22%;">Materi / Uraian Kegiatan</th>
                        <th style="width:5%;">Siswa</th>
                        <th style="width:6%;">Status</th>
                        <th style="width:8%;">Paraf</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows || '<tr><td colspan="9" class="text-center italic">Belum ada jadwal kehadiran pembina pada periode ini.</td></tr>'}
                    <tr style="background:#f8fafc;">
                        <td colspan="6" class="text-center bold">REKAPITULASI KEHADIRAN BULAN ${esc((per?.bulanTahun || '').toUpperCase())}</td>
                        <td class="text-center bold">${totalSiswa}</td>
                        <td class="text-center bold">${totalHadir}/${schedules.length}</td>
                        <td class="text-center bold">Hadir</td>
                    </tr>
                </tbody>
            </table>
            ${summaryItems ? `<div class="terbilang-box" style="margin-top:6px; font-size:8.2pt; font-style:normal;"><strong>Rekap Kehadiran per Pembina:</strong> ${summaryItems}</div>` : ''}
            <div class="sig-grid-2" style="margin-top:14px; font-size:8.8pt;">
                <div>
                    <div>&nbsp;</div>
                    <div>Mengetahui/Menyetujui,</div>
                    <div>Kepala Sekolah,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div class="bold">${esc(ks.nip)}</div>
                </div>
                <div>
                    <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(tglDok))}</div>
                    <div>Dibayar Lunas Tgl. ${esc(fmtDateId(tglLunas))}</div>
                    <div>Bendahara BOS / Koordinator,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(bend.nama)}</div>
                    <div class="bold">${esc(bend.nip)}</div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildEkskulFotoDocHtml(per, extraClass = '') {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const tglDok = per?.tanggal || per?.tanggalLunas || '';
    const tglLunas = per?.tanggalLunas || per?.tanggal || '';
    const perRecs = Array.isArray(per?.recipients) ? per.recipients : (appState.ekskulRecipients || []);
    const activeRecs = perRecs.filter(r => r.aktif);
    const pembinaListStr = activeRecs.length
        ? activeRecs.map(r => `${r.nama} (${r.jabatan || 'Pembina'})`).join(', ')
        : 'Pembina Ekstrakurikuler';
    const photos = Array.isArray(per?.photos) ? per.photos : [];
    const layout = String(per?.photoLayout || '2');
    let photosHtml = '';

    if (photos.length > 0) {
        const isGrid = layout === '4' || photos.length >= 3;
        const slotH = isGrid ? 148 : (layout === '1' && photos.length === 1 ? 205 : 165);
        const maxImgH = slotH - 14;
        const wrapCls = isGrid ? 'doc-photo-grid-2' : 'doc-photo-stack';
        const wrapStyle = isGrid
            ? 'display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; width:100%; margin-bottom:10px;'
            : 'display:flex; flex-direction:column; gap:9px; width:76%; max-width:460px; margin:0 auto 10px auto;';
        photosHtml = `<div class="${wrapCls}" style="${wrapStyle}">` + photos.map((ph, idx) => `
            <div class="doc-photo-card" style="border:1px solid #000; background:#fff; min-width:0; page-break-inside:avoid; break-inside:avoid;">
                <div class="doc-photo-slot" style="height:${slotH}px; padding:6px 8px; display:flex; align-items:center; justify-content:center; background:#fff; overflow:hidden;">
                    <img src="${esc(ph.dataUrl || '')}" class="fit-contain" alt="Foto Kegiatan ${idx + 1}" style="max-width:96%; max-height:${maxImgH}px; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto;">
                </div>
                <div style="border-top:1px solid #000; padding:4px 6px; background:#f8fafc; text-align:center; font-size:8.3pt;">
                    <div style="font-weight:bold;">Foto ${idx + 1}: ${esc(ph.caption || 'Dokumentasi Kegiatan Ekstrakurikuler')}</div>
                    <div style="font-size:7.8pt; color:#334155;">Bidang: ${esc(ph.bidang || '-')} &bull; Pembina: ${esc(ph.pembina || '-')} &bull; Tanggal: ${esc(fmtDateId(ph.tanggal || per?.tanggalLunas))}</div>
                </div>
            </div>`).join('') + `</div>`;
    } else {
        const hint1 = activeRecs[0]?.jabatan || 'Kegiatan Ekstrakurikuler 1';
        const hint2 = activeRecs[1]?.jabatan || per?.uraian || 'Kegiatan Ekstrakurikuler 2';
        photosHtml = `
        <div class="doc-photo-stack" style="display:flex; flex-direction:column; gap:10px; width:76%; max-width:460px; margin:0 auto 12px auto;">
            <div style="border:1.5px dashed #475569; height:152px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:#f8fafc; padding:10px;">
                <div class="bold" style="font-size:9.5pt; color:#475569;">FOTO KEGIATAN EKSTRAKURIKULER 1</div>
                <div style="font-size:8.2pt; color:#64748b; margin-top:4px;">(${esc(hint1)} &mdash; Upload foto di Bagian H)</div>
            </div>
            <div style="border:1.5px dashed #475569; height:152px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:#f8fafc; padding:10px;">
                <div class="bold" style="font-size:9.5pt; color:#475569;">FOTO KEGIATAN EKSTRAKURIKULER 2</div>
                <div style="font-size:8.2pt; color:#64748b; margin-top:4px;">(${esc(hint2)})</div>
            </div>
        </div>`;
    }

    return `
    <div class="doc-page is-portrait ${extraClass}">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:11.5pt;">DOKUMENTASI FOTO KEGIATAN EKSTRAKURIKULER</div>
        <div class="doc-subtitle">Lampiran SPJ Honorarium Pembina Ekstrakurikuler &bull; BNU ${esc(per?.nomorBnu || '-')} (${esc(per?.bulanTahun || '-')})</div>
        <table class="tbl" style="font-size:8.6pt; margin-bottom:10px;">
            <tr><td style="width:170px;" class="bold">Uraian Kegiatan</td><td>${esc(per?.uraian || '-')}</td></tr>
            <tr><td class="bold">Nomor BNU / Kode Rekening</td><td><strong>${esc(per?.nomorBnu || '-')}</strong> &nbsp;/&nbsp; ${esc(per?.kodeRekening || '5.1.02.02.01.0013')}</td></tr>
            <tr><td class="bold">Pembina Ekstrakurikuler</td><td>${esc(pembinaListStr)}</td></tr>
        </table>
        ${photosHtml}
        <div class="sig-grid-2" style="font-size:9pt; margin-top:10px;">
            <div>
                <div>&nbsp;</div>
                <div>Mengetahui/Menyetujui,</div>
                <div>Kepala ${esc(sc.sekolah)}</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div class="bold">${esc(ks.nip)}</div>
            </div>
            <div>
                <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(tglDok))}</div>
                <div>Dibayar Lunas Tgl. ${esc(fmtDateId(tglLunas))}</div>
                <div>Bendahara BOS / Koordinator Ekskul,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(bend.nama)}</div>
                <div class="bold">${esc(bend.nip)}</div>
            </div>
        </div>
    </div>`;
}

// ==================== SHEET 3 DATA PENDUKUNG: REGISTER PENUTUPAN KAS, BA PEMERIKSAAN KAS, PENGADUAN & KRITIK-SARAN ====================
function updateBukuPembantuConfig(field, val) {
    const cfg = ensurePajakState();
    cfg['buku_' + field] = val;
    if (field === 'bulan') {
        cfg.buku_tglTutupCustom = '';
    }
    saveState();
    renderBukuPembantuView();
}

function _formatEndOfMonthIso(yearNum, month1Based) {
    const dt = new Date(yearNum, month1Based, 0);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function _formatBaKasOpeningSentence(tglIso) {
    const dt = parseIsoDateLocal(tglIso) || new Date();
    const hariStr = NAMA_HARI[dt.getDay()] || 'Senin';
    const tglTerbilang = (typeof terbilangNum === 'function' ? terbilangNum(dt.getDate()) : String(dt.getDate()))
        .replace(/\s+/g, ' ').trim().toLowerCase();
    const bulanNama = NAMA_BULAN[dt.getMonth()] || 'Januari';
    const thnRaw = (typeof terbilangNum === 'function' ? terbilangNum(dt.getFullYear()) : String(dt.getFullYear()))
        .replace(/\s+/g, ' ').trim().toLowerCase();
    const tahunTerbilang = thnRaw ? (thnRaw.charAt(0).toUpperCase() + thnRaw.slice(1)) : String(dt.getFullYear());
    return `Pada hari ini ${hariStr} tanggal ${tglTerbilang} bulan ${bulanNama} tahun ${tahunTerbilang}. Yang bertanda tangan di bawah ini, kami Kepala Sekolah yang ditunjuk berdasarkan Surat Keputusan Nomor :`;
}

function _resolveJenjangLongName(sekolahNama, jenjangCfg) {
    const code = String(jenjangCfg || (typeof detectSchoolJenjang === 'function' ? detectSchoolJenjang(sekolahNama) : 'SD') || 'SD').trim().toUpperCase();
    const map = {
        'SD': 'Sekolah Dasar',
        'SMP': 'Sekolah Menengah Pertama',
        'MI': 'Madrasah Ibtidaiyah',
        'MTS': 'Madrasah Tsanawiyah',
        'SMA': 'Sekolah Menengah Atas',
        'SMK': 'Sekolah Menengah Kejuruan',
        'PAUD/TK': 'Taman Kanak-Kanak / PAUD',
        'SLB': 'Sekolah Luar Biasa'
    };
    return map[code] || 'Sekolah Dasar';
}

function _formatPejabatSkWilayah(kotaRaw) {
    const s = String(kotaRaw || 'Bandung Barat').replace(/\s+/g, ' ').trim();
    if (/^kota\s+/i.test(s)) return `Wali Kota ${s.replace(/^kota\s+/i, '').trim()}`;
    return `Bupati ${s.replace(/^(?:kabupaten|kab\.?)\s+/i, '').trim()}`;
}

function _stripNipPrefix(nipStr) {
    const s = String(nipStr || '').trim();
    if (!s || s === '-' || /^NIP\.?\s*-?$/i.test(s)) return '-';
    return s.replace(/^NIP\.?\s*/i, '').trim() || '-';
}

function decomposeCashDenominations(amount) {
    let rem = Math.max(0, Math.round(Number(amount) || 0));
    const kertas = [100000, 50000, 20000, 10000, 5000, 2000, 1000].map(nom => {
        const lbr = Math.floor(rem / nom);
        rem -= lbr * nom;
        return { nom, qty: lbr, sub: lbr * nom };
    });
    const logam = [1000, 500, 200, 100].map(nom => {
        const kpg = Math.floor(rem / nom);
        rem -= kpg * nom;
        return { nom, qty: kpg, sub: kpg * nom };
    });
    const subKertas = kertas.reduce((s, d) => s + d.sub, 0);
    const subLogam = logam.reduce((s, d) => s + d.sub, 0);
    return { kertas, logam, subKertas, subLogam, totalFisik: subKertas + subLogam, sisaReceh: rem };
}

function _computeMonthlyKasMap(ledgerRows, yr, yrNum, selBulan, customDateIso) {
    let bankBal = 0;
    let tunaiBal = 0;
    let pajakBal = 0;
    const byMonth = {};

    for (let m = 1; m <= 12; m++) {
        const mk = `${yr}-${String(m).padStart(2, '0')}`;
        const mRows = ledgerRows.filter(r => r.bulanKey === mk);
        const bankOpen = bankBal;
        const tunaiOpen = tunaiBal;
        const pajakOpen = pajakBal;
        const openTotal = bankOpen + tunaiOpen + pajakOpen;

        let janSaldoAwal = 0;
        let terimaBaru = 0;
        let pengBelanja = 0;
        let pajakIn = 0;
        let pajakOut = 0;
        let txCount = 0;

        mRows.forEach(r => {
            const u = String(r.uraian || '').trim();
            const bnu = String(r.noBukti || '').trim().toUpperCase();
            const pen = Math.round(Number(r.penerimaan) || 0);
            const peng = Math.round(Number(r.pengeluaran) || 0);
            const rt = r.rowType || '';

            if (rt === 'saldo_awal' || /^saldo\s+(bank|tunai|kas|awal|bulan)/i.test(u)) {
                if (m === 1 && pen > 0 && bankBal === 0 && tunaiBal === 0 && pajakBal === 0) {
                    if (/tunai/i.test(u)) tunaiBal += pen;
                    else bankBal += pen;
                    janSaldoAwal += pen;
                }
                return;
            }

            if (rt === 'pajak') {
                pajakIn += pen;
                pajakOut += peng;
                pajakBal += (pen - peng);
                if (pen > 0 || peng > 0) txCount++;
                return;
            }

            if (rt === 'mutasi_kas') {
                if (/tarik\s+tunai/i.test(u) || (peng > 0 && pen === 0 && !/setor\s+tunai/i.test(u))) {
                    bankBal -= peng;
                } else if (/pergeseran\s+uang/i.test(u) || (pen > 0 && peng === 0 && !/setor\s+tunai/i.test(u))) {
                    tunaiBal += pen;
                } else if (/setor\s+tunai/i.test(u)) {
                    if (peng > 0) tunaiBal -= peng;
                    if (pen > 0) bankBal += pen;
                }
                return;
            }

            if (rt === 'terima_dana' || rt === 'penerimaan_dana' || rt === 'bunga_bank') {
                bankBal += (pen - peng);
                terimaBaru += pen;
                pengBelanja += peng;
                if (pen > 0 || peng > 0) txCount++;
                return;
            }

            if (/^BPU/i.test(bnu)) {
                tunaiBal += (pen - peng);
            } else if (pen > 0 || peng > 0) {
                bankBal += (pen - peng);
            }
            terimaBaru += pen;
            pengBelanja += peng;
            if (pen > 0 || peng > 0) txCount++;
        });

        const netPajakIn = Math.max(0, pajakIn - pajakOut);
        const netPajakOut = Math.max(0, pajakOut - pajakIn);
        const totalPenerimaan = openTotal + janSaldoAwal + terimaBaru + netPajakIn;
        const totalPengeluaran = pengBelanja + netPajakOut;
        const saldoBuku = totalPenerimaan - totalPengeluaran;

        const denoms = decomposeCashDenominations(tunaiBal);
        const subKertas = denoms.subKertas;
        const subLogam = denoms.subLogam;
        const subBankPajak = bankBal + pajakBal;
        const saldoKasB = subKertas + subLogam + subBankPajak;
        const perbedaanAB = saldoBuku - saldoKasB;

        const lastBkuRow = mRows.length > 0 ? mRows[mRows.length - 1] : null;
        const bkuClose = lastBkuRow ? Math.round(Number(lastBkuRow.saldo) || 0) : (bankBal + tunaiBal + pajakBal);
        const tglTutupAutoIso = _formatEndOfMonthIso(yrNum, m);
        const tglTutupLaluIso = _formatEndOfMonthIso(yrNum, m - 1);
        const tglTutupIso = (mk === selBulan && /^\d{4}-\d{2}-\d{2}$/.test(customDateIso))
            ? customDateIso
            : tglTutupAutoIso;

        byMonth[mk] = {
            mk,
            monthIdx: m - 1,
            monthName: NAMA_BULAN[m - 1],
            bankOpen, bankClose: bankBal,
            tunaiOpen, tunaiClose: tunaiBal,
            pajakOpen, pajakClose: pajakBal,
            openTotal,
            terimaBaru,
            totalPenerimaan,
            totalPengeluaran,
            saldoBuku,
            denoms,
            subKertas,
            subLogam,
            subBankPajak,
            saldoKasB,
            perbedaanAB,
            bkuClose,
            txCount,
            tglTutupAutoIso,
            tglTutupIso,
            tglTutupLaluIso,
            baKalimatPembuka: _formatBaKasOpeningSentence(tglTutupIso)
        };
    }
    return byMonth;
}

function computeBukuPembantuAndBaKasData() {
    const cfg = ensurePajakState();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const yrNum = parseInt(yr, 10) || 2026;
    const jenisBuku = ['register', 'bakas', 'pengaduan', 'kritik'].includes(cfg.buku_jenisBuku)
        ? cfg.buku_jenisBuku
        : 'register';
    const sumberDana = ['BOS REGULER', 'SILPA REGULER', 'BOS KINERJA'].includes(cfg.buku_sumberDana)
        ? cfg.buku_sumberDana
        : 'BOS REGULER';

    const ledgerAll = (appState.bkuLedger || []).filter(r => String(r.bulanKey || '').startsWith(yr + '-'));
    const workedMonths = [];
    for (let m = 1; m <= 12; m++) {
        const mk = `${yr}-${String(m).padStart(2, '0')}`;
        if (ledgerAll.some(r => r.bulanKey === mk)) workedMonths.push(mk);
    }

    const defaultMonth = workedMonths.length > 0 ? workedMonths[workedMonths.length - 1] : `${yr}-01`;
    let selBulan = String(cfg.buku_bulan || '').trim();
    if (!new RegExp(`^${yr}-(0[1-9]|1[0-2])$`).test(selBulan)) {
        selBulan = defaultMonth;
    }

    const customDateIso = String(cfg.buku_tglTutupCustom || '').trim();
    const activeLedger = sumberDana === 'BOS REGULER'
        ? ledgerAll
        : (sumberDana === 'SILPA REGULER'
            ? ledgerAll.filter(r => /silpa/i.test(`${r.sumberDana || ''} ${r.uraian || ''}`))
            : ledgerAll.filter(r => /kinerja/i.test(`${r.sumberDana || ''} ${r.uraian || ''}`)));

    const byMonth = _computeMonthlyKasMap(activeLedger, yr, yrNum, selBulan, customDateIso);
    const byMonthBosReguler = sumberDana === 'BOS REGULER'
        ? byMonth
        : _computeMonthlyKasMap(ledgerAll, yr, yrNum, selBulan, customDateIso);
    const byMonthSilpa = sumberDana === 'SILPA REGULER'
        ? byMonth
        : _computeMonthlyKasMap(
            ledgerAll.filter(r => /silpa/i.test(`${r.sumberDana || ''} ${r.uraian || ''}`)),
            yr, yrNum, selBulan, customDateIso
        );

    return { yr, yrNum, jenisBuku, sumberDana, selBulan, workedMonths, byMonth, byMonthBosReguler, byMonthSilpa, cfg };
}

function buildBukuPembantuOrBaKasDocHtml(extraClass = '', forcedJenis = '') {
    const data = computeBukuPembantuAndBaKasData();
    const { yr, jenisBuku, sumberDana, selBulan, byMonth, cfg } = data;
    const activeJenis = ['register', 'bakas', 'pengaduan', 'kritik'].includes(forcedJenis) ? forcedJenis : jenisBuku;
    const mObj = byMonth[selBulan] || byMonth[`${yr}-01`];
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const sekolahUp = String(sc.sekolah || 'SD NEGERI CIPTAGUMATI').trim().toUpperCase();
    const kecUp = String(sc.kecamatan || 'CIKALONGWETAN').replace(/^kecamatan\s+/i, '').trim().toUpperCase();
    const kotaClean = String(sc.kota || 'Bandung Barat').replace(/^(?:kabupaten|kab\.?)\s+/i, '').trim();
    const bulanUp = mObj.monthName.toUpperCase();
    const tglTutupId = fmtDateId(mObj.tglTutupIso);
    const tglTutupLaluId = fmtDateId(mObj.tglTutupLaluIso);
    const skKepsekRaw = String(cfg.buku_skKepsek || '').trim();
    const skBendRaw = String(cfg.buku_skBendahara || '').trim();
    const pejabatWilayah = _formatPejabatSkWilayah(sc.kota || 'Bandung Barat');
    const jenjangLong = _resolveJenjangLongName(sc.sekolah, cfg.jenjang);

    // 1. REGISTER PENUTUPAN KAS (PORTRAIT)
    if (activeJenis === 'register') {
        const kertasRows = mObj.denoms.kertas.map((d, idx) => `
            <tr>
                <td style="width:24px; padding:2px 2px; vertical-align:middle;">${idx === 0 ? '1.' : ''}</td>
                <td style="width:142px; padding:2px 4px;">Lembaran uang kertas</td>
                <td style="width:94px; padding:2px 4px; text-align:right; white-space:nowrap;">Rp ${fmtRp(d.nom, false)},-</td>
                <td style="width:46px; padding:2px 6px; text-align:right;">${d.qty}</td>
                <td style="width:92px; padding:2px 4px;">Lembar</td>
                <td style="width:28px; padding:2px 2px; text-align:right;">Rp</td>
                <td style="width:108px; padding:2px 4px; text-align:right; white-space:nowrap;">${fmtRp(d.sub, false)}</td>
            </tr>`).join('');

        const logamRows = mObj.denoms.logam.map((d, idx) => `
            <tr>
                <td style="padding:2px 2px; vertical-align:middle;">${idx === 0 ? '2.' : ''}</td>
                <td style="padding:2px 4px;">Keping uang logam</td>
                <td style="padding:2px 4px; text-align:right; white-space:nowrap;">Rp ${fmtRp(d.nom, false)},-</td>
                <td style="padding:2px 6px; text-align:right;">${d.qty}</td>
                <td style="padding:2px 4px;">Keping</td>
                <td style="padding:2px 2px; text-align:right;">Rp</td>
                <td style="padding:2px 4px; text-align:right; white-space:nowrap;">${fmtRp(d.sub, false)}</td>
            </tr>`).join('');

        const penjelasanHtml = mObj.perbedaanAB === 0
            ? `<span style="display:inline-block; width:100%; border-bottom:1px dotted #000;">&nbsp;</span>`
            : `<span>disebabkan tidak ada pecahan uang Rp ${fmtRp(Math.abs(mObj.perbedaanAB), false)} rupiah pada saat transaksi.</span>`;

        return `
        <div class="doc-page is-portrait ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; font-size:9.3pt; color:#000; line-height:1.38; padding:14mm 16mm;">
            <div style="text-align:center; font-weight:bold; font-size:10.8pt; line-height:1.4; margin-bottom:12px;">
                <div>REGISTER PENUTUPAN KAS</div>
                <div>${esc(sumberDana)}</div>
                <div>PERIODE : BULAN ${esc(bulanUp)} ${esc(yr)}</div>
            </div>

            <table style="width:100%; border-collapse:collapse; font-size:9.2pt; margin-bottom:10px;">
                <tr>
                    <td style="width:230px; padding:2.5px 4px;">Tanggal Penutupan Kas</td>
                    <td style="width:14px; text-align:center;">:</td>
                    <td colspan="3" style="padding:2.5px 4px;">${esc(tglTutupId)}</td>
                </tr>
                <tr>
                    <td style="padding:2.5px 4px;">Nama Penutup Kas (Pemegang kas)</td>
                    <td style="text-align:center;">:</td>
                    <td colspan="3" style="padding:2.5px 4px; font-weight:bold;">${esc(bend.nama)}</td>
                </tr>
                <tr>
                    <td style="padding:2.5px 4px;">Tanggal penutupan Kas yang lalu</td>
                    <td style="text-align:center;">:</td>
                    <td colspan="3" style="padding:2.5px 4px;">${esc(tglTutupLaluId)}</td>
                </tr>
                <tr>
                    <td style="padding:2.5px 4px;">Jumlah Total Penerimaan (D)</td>
                    <td style="text-align:center;">:</td>
                    <td style="width:28px; padding:2.5px 2px 2.5px 4px;">Rp</td>
                    <td style="width:130px; padding:2.5px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.totalPenerimaan, false)},-</td>
                    <td></td>
                </tr>
                <tr>
                    <td style="padding:2.5px 4px;">Jumlah Total Pengeluaran (K)</td>
                    <td style="text-align:center;">:</td>
                    <td style="padding:2.5px 2px 2.5px 4px;">Rp</td>
                    <td style="padding:2.5px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.totalPengeluaran, false)},-</td>
                    <td></td>
                </tr>
                <tr>
                    <td style="padding:2.5px 4px; font-weight:bold;">Saldo Buku (A = D - K)</td>
                    <td style="text-align:center; font-weight:bold;">:</td>
                    <td style="padding:2.5px 2px 2.5px 4px; font-weight:bold; border-top:1px solid #000;">Rp</td>
                    <td style="padding:2.5px 4px; text-align:right; font-weight:bold; border-top:1px solid #000; white-space:nowrap;">${fmtRp(mObj.saldoBuku, false)},-</td>
                    <td></td>
                </tr>
                <tr>
                    <td style="padding:2.5px 4px; font-weight:bold;">Saldo Kas ( B )</td>
                    <td style="text-align:center; font-weight:bold;">:</td>
                    <td style="padding:2.5px 2px 2.5px 4px; font-weight:bold;">Rp</td>
                    <td style="padding:2.5px 4px; text-align:right; font-weight:bold; white-space:nowrap;">${fmtRp(mObj.saldoKasB, false)},-</td>
                    <td></td>
                </tr>
            </table>

            <div style="margin:6px 0 4px 24px; font-size:9.2pt;">Saldo Kas B terdiri dari :</div>

            <table style="width:100%; border-collapse:collapse; font-size:9pt;">
                ${kertasRows}
                <tr style="font-weight:bold;">
                    <td colspan="4" style="padding:3px 4px;"></td>
                    <td style="padding:3px 4px;">Sub Jumlah (1)</td>
                    <td style="padding:3px 2px; text-align:right; border-top:1px solid #000;">Rp</td>
                    <td style="padding:3px 4px; text-align:right; border-top:1px solid #000; white-space:nowrap;">${fmtRp(mObj.subKertas, false)}</td>
                </tr>
                <tr><td colspan="7" style="height:6px;"></td></tr>
                ${logamRows}
                <tr style="font-weight:bold;">
                    <td colspan="4" style="padding:3px 4px;"></td>
                    <td style="padding:3px 4px;">Sub Jumlah (2)</td>
                    <td style="padding:3px 2px; text-align:right; border-top:1px solid #000;">Rp</td>
                    <td style="padding:3px 4px; text-align:right; border-top:1px solid #000; white-space:nowrap;">${fmtRp(mObj.subLogam, false)}</td>
                </tr>
                <tr><td colspan="7" style="height:7px;"></td></tr>
                <tr>
                    <td style="padding:3px 2px;">3.</td>
                    <td colspan="3" style="padding:3px 4px;">Saldo Bank, Surat Berharga, dll.</td>
                    <td style="padding:3px 4px; font-weight:bold;">Sub Jumlah (3)</td>
                    <td style="padding:3px 2px; text-align:right; font-weight:bold;">Rp</td>
                    <td style="padding:3px 4px; text-align:right; font-weight:bold; white-space:nowrap;">${fmtRp(mObj.subBankPajak, false)}</td>
                </tr>
                <tr><td colspan="7" style="height:6px;"></td></tr>
                <tr style="font-weight:bold;">
                    <td colspan="4" style="padding:3.5px 4px;"></td>
                    <td style="padding:3.5px 4px;">Jumlah ( 1 + 2 + 3 )</td>
                    <td style="padding:3.5px 2px; text-align:right; border-top:1px solid #000; border-bottom:3px double #000;">Rp</td>
                    <td style="padding:3.5px 4px; text-align:right; border-top:1px solid #000; border-bottom:3px double #000; white-space:nowrap;">${fmtRp(mObj.saldoKasB, false)}</td>
                </tr>
                <tr><td colspan="7" style="height:6px;"></td></tr>
                <tr style="font-weight:bold;">
                    <td></td>
                    <td colspan="4" style="padding:3px 4px;">Perbedaan (A - B)</td>
                    <td style="padding:3px 2px; text-align:right;">Rp</td>
                    <td style="padding:3px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.perbedaanAB, false)}</td>
                </tr>
            </table>

            <table style="width:100%; border-collapse:collapse; font-size:9pt; margin-top:8px;">
                <tr>
                    <td style="width:24px;"></td>
                    <td style="width:142px; padding:3px 4px; vertical-align:top;">Penjelasan Perbedaan</td>
                    <td style="width:12px; padding:3px 2px; vertical-align:top;">:</td>
                    <td style="padding:3px 4px; vertical-align:top;">${penjelasanHtml}</td>
                </tr>
            </table>

            <table style="width:100%; border-collapse:collapse; margin-top:22px; font-size:9.2pt;">
                <tr>
                    <td style="width:52%; padding-left:24px; vertical-align:top;">
                        <div>&nbsp;</div>
                        <div>Yang diperiksa,</div>
                        <div>Bendahara/Pemegang Kas,</div>
                        <div style="height:64px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div>
                        <div>${esc(bend.nip)}</div>
                    </td>
                    <td style="width:48%; padding-left:18px; vertical-align:top;">
                        <div>Tanggal : ${esc(tglTutupId)}</div>
                        <div>Yang memeriksa,</div>
                        <div>Kepala Sekolah,</div>
                        <div style="height:64px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                        <div>${esc(ks.nip)}</div>
                    </td>
                </tr>
            </table>
        </div>`;
    }

    // 2. BERITA ACARA PEMERIKSAAN KAS (PORTRAIT)
    if (activeJenis === 'bakas') {
        const skKepsekClean = skKepsekRaw ? (skKepsekRaw.endsWith('.') ? skKepsekRaw : skKepsekRaw + '.') : '';
        const skKepsekHtml = skKepsekClean
            ? `<strong>${esc(skKepsekClean)}</strong>`
            : `<span style="display:inline-block; min-width:250px; border-bottom:1px dotted #000;">&nbsp;</span>.`;
        const skBendHtml = skBendRaw
            ? `<strong>${esc(skBendRaw)}</strong>`
            : `<span style="display:inline-block; min-width:200px; border-bottom:1px dotted #000;">&nbsp;</span>`;

        return `
        <div class="doc-page is-portrait ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; font-size:9.6pt; color:#000; line-height:1.5; padding:16mm 18mm;">
            <div style="text-align:center; font-weight:bold; font-size:11pt; line-height:1.42; margin-bottom:18px;">
                <div>BERITA ACARA PEMERIKSAAN KAS</div>
                <div>${esc(sumberDana)}</div>
                <div>PERIODE : BULAN ${esc(bulanUp)} ${esc(yr)}</div>
            </div>

            <p style="text-align:justify; margin:0 0 12px;">
                ${esc(mObj.baKalimatPembuka)} ${skKepsekHtml}
            </p>

            <table style="width:100%; border-collapse:collapse; margin:0 0 12px 24px; font-size:9.5pt;">
                <tr>
                    <td style="width:110px; padding:2px 4px;">Nama</td>
                    <td style="width:14px;">:</td>
                    <td style="font-weight:bold;">${esc(ks.nama)}</td>
                </tr>
                <tr>
                    <td style="padding:2px 4px;">Jabatan</td>
                    <td>:</td>
                    <td>Kepala Sekolah</td>
                </tr>
            </table>

            <p style="margin:0 0 10px;">melakukan pemeriksaan kas kepada:</p>

            <table style="width:100%; border-collapse:collapse; margin:0 0 12px 24px; font-size:9.5pt;">
                <tr>
                    <td style="width:110px; padding:2px 4px;">Nama</td>
                    <td style="width:14px;">:</td>
                    <td style="font-weight:bold;">${esc(bend.nama)}</td>
                </tr>
                <tr>
                    <td style="padding:2px 4px;">Jabatan</td>
                    <td>:</td>
                    <td>Bendahara</td>
                </tr>
            </table>

            <p style="text-align:justify; margin:0 0 12px;">
                yang berdasarkan Surat Keputusan ${esc(pejabatWilayah)} Nomor : ${skBendHtml} ditunjuk sebagai Bendahara Bantuan Operasional Sekolah Tingkat ${esc(jenjangLong)} Tahun Anggaran ${esc(yr)}.
            </p>

            <p style="text-align:justify; margin:0 0 10px;">
                Berdasarkan pemeriksaan kas serta bukti-bukti dalam pengurusan itu, kami menemui kenyataan sebagai berikut:
            </p>

            <p style="margin:0 0 6px;">Jumlah uang yang dihitung dihadapan Bendahara/Pemegang Kas adalah :</p>

            <table style="width:100%; border-collapse:collapse; font-size:9.5pt; margin-bottom:18px;">
                <tr>
                    <td style="width:28px; padding:3px 4px;">a)</td>
                    <td style="padding:3px 4px;">Uang kertas bank, uang logam</td>
                    <td style="width:32px; padding:3px 2px; text-align:right;">Rp</td>
                    <td style="width:130px; padding:3px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.subKertas + mObj.subLogam, false)}</td>
                </tr>
                <tr>
                    <td style="padding:3px 4px;">b)</td>
                    <td style="padding:3px 4px;">Saldo Bank</td>
                    <td style="padding:3px 2px; text-align:right;">Rp</td>
                    <td style="padding:3px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.bankClose, false)}</td>
                </tr>
                <tr>
                    <td style="padding:3px 4px;">c)</td>
                    <td style="padding:3px 4px;">Surat berharga, dll.</td>
                    <td style="padding:3px 2px; text-align:right;">Rp</td>
                    <td style="padding:3px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.pajakClose, false)}</td>
                </tr>
                <tr style="font-weight:bold;">
                    <td></td>
                    <td style="padding:4px 4px; text-align:right; padding-right:24px;">Jumlah</td>
                    <td style="padding:4px 2px; text-align:right; border-top:1px solid #000;">Rp</td>
                    <td style="padding:4px 4px; text-align:right; border-top:1px solid #000; white-space:nowrap;">${fmtRp(mObj.saldoKasB, false)}</td>
                </tr>
                <tr><td colspan="4" style="height:10px;"></td></tr>
                <tr>
                    <td colspan="2" style="padding:3.5px 4px;">Saldo uang menurut Kas Umum</td>
                    <td style="padding:3.5px 2px; text-align:right;">Rp</td>
                    <td style="padding:3.5px 4px; text-align:right; white-space:nowrap;">${fmtRp(mObj.saldoBuku, false)}</td>
                </tr>
                <tr style="font-weight:bold;">
                    <td colspan="2" style="padding:4px 4px;">Perbedaan antara saldo Kas dan saldo Buku</td>
                    <td style="padding:4px 2px; text-align:right; border-top:1px solid #000; border-bottom:3px double #000;">Rp</td>
                    <td style="padding:4px 4px; text-align:right; border-top:1px solid #000; border-bottom:3px double #000; white-space:nowrap;">${fmtRp(mObj.perbedaanAB, false)}</td>
                </tr>
            </table>

            <table style="width:100%; border-collapse:collapse; margin-top:26px; font-size:9.5pt;">
                <tr>
                    <td style="width:52%; padding-left:20px; vertical-align:top;">
                        <div>&nbsp;</div>
                        <div>Bendahara/Pemegang Kas,</div>
                        <div style="height:68px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div>
                        <div>${esc(bend.nip)}</div>
                    </td>
                    <td style="width:48%; padding-left:18px; vertical-align:top;">
                        <div>Tanggal : ${esc(tglTutupId)}</div>
                        <div>Kepala Sekolah,</div>
                        <div style="height:68px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                        <div>${esc(ks.nip)}</div>
                    </td>
                </tr>
            </table>
        </div>`;
    }

    const dottedFullRows = (count, heightPx = 17) => Array.from({ length: count }, () =>
        `<tr><td></td><td colspan="3" style="height:${heightPx}px; border-bottom:1px dotted #000;">&nbsp;</td></tr>`
    ).join('');
    const showCapNihil = cfg.buku_capNihil !== false;
    const buildNihilOverlaySvg = (vbHeight, yBottom, textY, deg) => showCapNihil ? `
        <svg viewBox="0 0 600 ${vbHeight}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; overflow:visible;">
            <line x1="18" y1="${yBottom}" x2="546" y2="20" stroke="#d96b1f" stroke-width="1.8" />
            <g transform="translate(262, ${textY}) rotate(${deg})">
                <text x="0" y="0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="500" letter-spacing="18" fill="#000000">NIHIL</text>
            </g>
        </svg>` : '';

    // 3. LEMBAR PENCATATAN PENGADUAN MASYARAKAT (PORTRAIT)
    if (activeJenis === 'pengaduan') {
        return `
        <div class="doc-page is-portrait ${extraClass}" style="font-family:'Times New Roman', Times, serif; font-size:9.3pt; color:#000; line-height:1.35; padding:12mm 16mm;">
            <div style="text-align:center; font-size:10.3pt; line-height:1.4; padding-bottom:6px; border-bottom:1.5px solid #000; margin-bottom:12px;">
                <div>LEMBAR PENCATATAN PENGADUAN MASYARAKAT</div>
                <div>DANA ${esc(sumberDana)} TAHUN ANGGARAN ${esc(yr)}</div>
                <div style="font-weight:bold;">${esc(sekolahUp)} KECAMATAN ${esc(kecUp)}</div>
                <div>PERIODE : BULAN ${esc(bulanUp)} TAHUN ${esc(yr)}</div>
            </div>

            <div style="position:relative;">
            <table style="width:100%; border-collapse:collapse; font-size:9.2pt;">
                <tr>
                    <td style="width:22px; padding:2px 2px;">1</td>
                    <td colspan="3" style="padding:2px 2px;">Identitas Pengadu</td>
                </tr>
                <tr>
                    <td></td>
                    <td style="width:168px; padding:2px 2px 2px 10px;">a. Nama</td>
                    <td style="width:12px; padding:2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td></td>
                    <td style="padding:2px 2px 2px 10px;">b. Alamat</td>
                    <td style="padding:2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td></td>
                    <td></td>
                    <td></td>
                    <td style="height:17px; border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td style="padding:3px 2px 2px;">2</td>
                    <td style="padding:3px 2px 2px;">Tanggal Terima Pengaduan</td>
                    <td style="padding:3px 2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td style="padding:3px 2px 2px;">3</td>
                    <td colspan="3" style="padding:3px 2px 2px;">Lokasi Kejadian</td>
                </tr>
                <tr>
                    <td></td>
                    <td style="padding:2px 2px 2px 10px;">a. RT/RW/Dusun</td>
                    <td style="padding:2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td></td>
                    <td style="padding:2px 2px 2px 10px;">b. Kelurahan</td>
                    <td style="padding:2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td></td>
                    <td style="padding:2px 2px 2px 10px;">c. Kabupaten/Kota</td>
                    <td style="padding:2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td></td>
                    <td style="padding:2px 2px 2px 10px;">d. Provinsi</td>
                    <td style="padding:2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td style="padding:4px 2px 1px;">4</td>
                    <td colspan="3" style="padding:4px 2px 1px;">Uraian Pengaduan:</td>
                </tr>
                ${dottedFullRows(4, 16)}
                <tr>
                    <td style="padding:4px 2px 2px;">5</td>
                    <td style="padding:4px 2px 2px;">Tanggal Penyelidikan Dilakukan</td>
                    <td style="padding:4px 2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td style="padding:3px 2px 2px;">6</td>
                    <td style="padding:3px 2px 2px;">Penyelidik</td>
                    <td style="padding:3px 2px 2px;">:</td>
                    <td style="border-bottom:1px dotted #000;">&nbsp;</td>
                </tr>
                <tr>
                    <td style="padding:4px 2px 1px;">7</td>
                    <td colspan="3" style="padding:4px 2px 1px;">Temuan:</td>
                </tr>
                ${dottedFullRows(4, 16)}
                <tr>
                    <td style="padding:4px 2px 1px;">8</td>
                    <td colspan="3" style="padding:4px 2px 1px;">Keputusan/Rekomendasi:</td>
                </tr>
                ${dottedFullRows(3, 16)}
                <tr>
                    <td style="padding:4px 2px 1px;">9</td>
                    <td colspan="3" style="padding:4px 2px 1px;">Pelaksanaan Keputusan</td>
                </tr>
                ${dottedFullRows(3, 16)}
                <tr>
                    <td style="padding:4px 2px 1px;">10</td>
                    <td colspan="3" style="padding:4px 2px 1px;">Tanggal pemberitahuan kepada Pengadu tentang keputusan/dan pelaksanaan keputusan :</td>
                </tr>
                ${dottedFullRows(1, 16)}
                <tr>
                    <td style="padding:4px 2px 1px;">11</td>
                    <td colspan="3" style="padding:4px 2px 1px;">Dokumen yang diterima:</td>
                </tr>
                ${dottedFullRows(3, 16)}
            </table>
            ${buildNihilOverlaySvg(660, 646, 316, -49.8)}
            </div>

            <table style="width:100%; border-collapse:collapse; margin-top:16px; font-size:9.3pt;">
                <tr>
                    <td style="width:58%;"></td>
                    <td style="width:42%; vertical-align:top;">
                        <div>${esc(kotaClean)}, ${esc(tglTutupId)}</div>
                        <div>MELAPORKAN:</div>
                        <div>Kepala Sekolah,</div>
                        <div style="height:56px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                        <div>${esc(ks.nip)}</div>
                    </td>
                </tr>
            </table>
        </div>`;
    }

    // 4. LEMBAR PENCATATAN PERTANYAAN/KRITIK/SARAN (PORTRAIT)
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-family:'Times New Roman', Times, serif; font-size:9.6pt; color:#000; line-height:1.42; padding:14mm 16mm;">
        <div style="text-align:center; font-size:10.5pt; line-height:1.42; padding-bottom:6px; border-bottom:1.5px solid #000; margin-bottom:14px;">
            <div>LEMBAR PENCATATAN PERTANYAAN/KRITIK/SARAN</div>
            <div>DANA ${esc(sumberDana)} TAHUN ANGGARAN ${esc(yr)}</div>
            <div style="font-weight:bold;">${esc(sekolahUp)} KECAMATAN ${esc(kecUp)}</div>
            <div style="font-weight:bold;">PERIODE : BULAN ${esc(bulanUp)} TAHUN ${esc(yr)}</div>
        </div>

        <div style="position:relative;">
        <table style="width:100%; border-collapse:collapse; font-size:9.5pt;">
            <tr>
                <td style="width:22px; padding:3px 2px;">1</td>
                <td colspan="3" style="padding:3px 2px;">Identitas Penanya/Pemberi Saran</td>
            </tr>
            <tr>
                <td></td>
                <td style="width:210px; padding:3px 2px 3px 10px;">a. Nama</td>
                <td style="width:12px; padding:3px 2px;">:</td>
                <td style="border-bottom:1px dotted #000;">&nbsp;</td>
            </tr>
            <tr>
                <td></td>
                <td style="padding:3px 2px 3px 10px;">b. Alamat</td>
                <td style="padding:3px 2px;">:</td>
                <td style="border-bottom:1px dotted #000;">&nbsp;</td>
            </tr>
            <tr>
                <td></td>
                <td></td>
                <td></td>
                <td style="height:20px; border-bottom:1px dotted #000;">&nbsp;</td>
            </tr>
            <tr>
                <td style="padding:5px 2px 3px;">2</td>
                <td style="padding:5px 2px 3px;">Tanggal Penerimaan Pertanyaan/Saran</td>
                <td style="padding:5px 2px 3px;">:</td>
                <td style="border-bottom:1px dotted #000;">&nbsp;</td>
            </tr>
            <tr>
                <td style="padding:6px 2px 2px;">3</td>
                <td colspan="3" style="padding:6px 2px 2px;">Uraian Pertanyaan/Saran:</td>
            </tr>
            ${dottedFullRows(9, 20)}
            <tr>
                <td style="padding:6px 2px 3px;">4</td>
                <td style="padding:6px 2px 3px;">Penerima Pertanyaan/Saran</td>
                <td style="padding:6px 2px 3px;">:</td>
                <td style="border-bottom:1px dotted #000;">&nbsp;</td>
            </tr>
            <tr>
                <td style="padding:6px 2px 2px;">5</td>
                <td colspan="3" style="padding:6px 2px 2px;">Tindak Lanjut Saran:</td>
            </tr>
            ${dottedFullRows(7, 20)}
        </table>
        ${buildNihilOverlaySvg(580, 566, 276, -46.0)}
        </div>

        <table style="width:100%; border-collapse:collapse; margin-top:20px; font-size:9.5pt;">
            <tr>
                <td style="width:58%;"></td>
                <td style="width:42%; vertical-align:top;">
                    <div>${esc(kotaClean)}, ${esc(tglTutupId)}</div>
                    <div>MELAPORKAN:</div>
                    <div>Kepala Sekolah,</div>
                    <div style="height:60px;"></div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </td>
            </tr>
        </table>
    </div>`;
}

function renderBukuPembantuView() {
    const data = computeBukuPembantuAndBaKasData();
    const { yr, jenisBuku, sumberDana, selBulan, workedMonths, byMonth, cfg } = data;

    ['register', 'bakas', 'pengaduan', 'kritik'].forEach(k => {
        const b = document.getElementById('buku-sub-' + k);
        if (!b) return;
        b.className = k === jenisBuku
            ? 'h-8 px-3 rounded-lg text-xs font-semibold bg-[#0d5da6] text-white cursor-pointer transition'
            : 'h-8 px-3 rounded-lg text-xs font-medium text-slate-700 hover:bg-white cursor-pointer transition';
    });

    const sdEl = document.getElementById('buku-sumber-dana');
    if (sdEl && sdEl.value !== sumberDana) sdEl.value = sumberDana;

    const selEl = document.getElementById('buku-pembantu-bulan');
    if (selEl) {
        const opts = [];
        for (let m = 1; m <= 12; m++) {
            const mk = `${yr}-${String(m).padStart(2, '0')}`;
            const has = workedMonths.includes(mk);
            opts.push(`<option value="${esc(mk)}" ${selBulan === mk ? 'selected' : ''}>${esc(NAMA_BULAN[m - 1])} ${esc(yr)}${has ? ' (Ada Transaksi BKU)' : ' (Nihil)'}</option>`);
        }
        selEl.innerHTML = opts.join('');
    }

    const inpSkKs = document.getElementById('buku-sk-kepsek');
    if (inpSkKs && document.activeElement !== inpSkKs) inpSkKs.value = cfg.buku_skKepsek || '';
    const inpSkBend = document.getElementById('buku-sk-bendahara');
    if (inpSkBend && document.activeElement !== inpSkBend) inpSkBend.value = cfg.buku_skBendahara || '';
    const inpTglCustom = document.getElementById('buku-tgl-tutup-custom');
    if (inpTglCustom && document.activeElement !== inpTglCustom) inpTglCustom.value = cfg.buku_tglTutupCustom || '';
    const chkNihil = document.getElementById('buku-cap-nihil');
    if (chkNihil) chkNihil.checked = cfg.buku_capNihil !== false;

    const mObj = byMonth[selBulan] || byMonth[`${yr}-01`];
    const isKlop = mObj.perbedaanAB === 0 && Math.abs(mObj.saldoBuku - mObj.bkuClose) === 0;
    const cardsEl = document.getElementById('buku-pembantu-summary-cards');
    if (cardsEl) {
        cardsEl.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="rounded-xl border border-slate-200 bg-white p-3.5">
                <div class="text-[11px] font-semibold text-slate-500">Total Penerimaan (D) — ${esc(mObj.monthName)}</div>
                <div class="text-base font-bold text-slate-900 tabular-nums mt-0.5">${fmtRp(mObj.totalPenerimaan)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Saldo lalu ${fmtRp(mObj.openTotal)} • Baru ${fmtRp(mObj.terimaBaru)}</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-3.5">
                <div class="text-[11px] font-semibold text-slate-500">Total Pengeluaran (K) — ${esc(mObj.monthName)}</div>
                <div class="text-base font-bold text-slate-900 tabular-nums mt-0.5">${fmtRp(mObj.totalPengeluaran)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Tutup kas: ${esc(fmtDateId(mObj.tglTutupIso))}</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-3.5">
                <div class="text-[11px] font-semibold text-slate-500">Saldo Kas (B) • Bank &amp; Tunai</div>
                <div class="text-base font-bold text-slate-900 tabular-nums mt-0.5">${fmtRp(mObj.saldoKasB)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Bank ${fmtRp(mObj.bankClose)} • Tunai ${fmtRp(mObj.tunaiClose)}</div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-3.5">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-slate-500 truncate">Saldo BKU (A)</span>
                    <span class="px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap ${isKlop ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'} text-[10px] font-bold">${isKlop ? '100% KLOP' : 'CEK SELISIH'}</span>
                </div>
                <div class="text-base font-bold text-slate-900 tabular-nums mt-0.5">${fmtRp(mObj.saldoBuku)}</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Perbedaan (A - B): ${fmtRp(mObj.perbedaanAB)}</div>
            </div>
        </div>`;
    }

    const prevEl = document.getElementById('render-buku-pembantu-preview');
    if (prevEl) prevEl.innerHTML = buildBukuPembantuOrBaKasDocHtml('doc-screen-card');
}

function printBukuPembantuDoc() {
    const { yr, jenisBuku, selBulan } = computeBukuPembantuAndBaKasData();
    const labelMap = {
        register: 'Register_Penutupan_Kas',
        bakas: 'BA_Pemeriksaan_Kas',
        pengaduan: 'Lbr_Pengaduan_Masyarakat',
        kritik: 'Lbr_Kritik_Saran'
    };
    const title = `${labelMap[jenisBuku] || 'Register_Kas'}_${selBulan}_${yr}`;
    executePrintDirect(buildBukuPembantuOrBaKasDocHtml(), 'portrait', title);
}

function printPaketRegisterKas4Doc() {
    const { yr, selBulan } = computeBukuPembantuAndBaKasData();
    const htmlAll = ['register', 'bakas', 'pengaduan', 'kritik']
        .map(k => buildBukuPembantuOrBaKasDocHtml('', k))
        .join('');
    executePrintDirect(htmlAll, 'portrait', `Paket_4_Dokumen_Kas_${selBulan}_${yr}`);
}

async function exportBukuPembantuToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat. Jalankan Siapkan_Mode_Offline.bat saat online atau periksa koneksi.', 'error');
        return;
    }
    try {
        const data = computeBukuPembantuAndBaKasData();
        const { yr, sumberDana, selBulan, byMonth, byMonthBosReguler, byMonthSilpa, cfg } = data;
        const mObj = byMonth[selBulan] || byMonth[`${yr}-01`];
        const sc = appState.school || {};
        const ks = getKepalaSekolahForPrint();
        const bend = getBendaharaForPrint();
        const ksNipClean = _stripNipPrefix(ks.nip);
        const bendNipClean = _stripNipPrefix(bend.nip);
        const sekolahUp = String(sc.sekolah || 'SD NEGERI CIPTAGUMATI').trim().toUpperCase();
        const kecUp = String(sc.kecamatan || 'CIKALONGWETAN').replace(/^kecamatan\s+/i, '').trim().toUpperCase();
        const kotaClean = String(sc.kota || 'Bandung Barat').replace(/^(?:kabupaten|kab\.?)\s+/i, '').trim();
        const pejabatWilayah = _formatPejabatSkWilayah(sc.kota || 'Bandung Barat');
        const jenjangLong = _resolveJenjangLongName(sc.sekolah, cfg.jenjang);
        const skKepsek = String(cfg.buku_skKepsek || '').trim() || '.............................................................';
        const skBend = String(cfg.buku_skBendahara || '').trim() || '.............................................................';
        const paperCode = typeof getExcelPaperCode === 'function' ? getExcelPaperCode() : 9;
        const thin = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        const topThin = { top: { style: 'thin' } };
        const topThinBottomDouble = { top: { style: 'thin' }, bottom: { style: 'double' } };
        const rpFmt = '"Rp"#,##0;"Rp"(#,##0);"Rp"0';
        const wb = new ExcelJS.Workbook();

        // SHEET 1: Data (12 bulan BOS REGULER + 12 bulan SILPA REGULER)
        const wsData = wb.addWorksheet('Data', {
            views: [{ state: 'frozen', ySplit: 8 }],
            pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
        });
        wsData.columns = [
            { width: 5 }, { width: 13 }, { width: 18 }, { width: 18 },
            { width: 16 }, { width: 16 }, { width: 16 }, { width: 14 },
            { width: 13 }, { width: 16 }, { width: 24 }, { width: 22 },
            { width: 32 }, { width: 24 }, { width: 22 }, { width: 32 }, { width: 64 }
        ];
        wsData.getCell('A2').value = 'DATA SEKOLAH'; wsData.getCell('A2').font = { name: 'Arial', size: 10, bold: true };
        wsData.getCell('A3').value = 'NPSN'; wsData.mergeCells('C3:D3'); wsData.getCell('C3').value = String(sc.npsn || '-');
        wsData.getCell('A4').value = 'SEKOLAH'; wsData.mergeCells('C4:D4'); wsData.getCell('C4').value = sekolahUp;
        wsData.getCell('A5').value = 'KECAMATAN'; wsData.mergeCells('C5:D5'); wsData.getCell('C5').value = kecUp;
        [3, 4, 5].forEach(r => {
            wsData.getCell(r, 1).font = { name: 'Arial', size: 9.5, bold: true };
            wsData.getCell(r, 3).font = { name: 'Arial', size: 9.5, bold: true };
        });

        const dataHeaders = [
            'No', 'Bulan', 'Tanggal Penutupan Bulan lalu', 'Tanggal Penutupan Bulan berjalan',
            'Jumlah Penerimaan', 'Jumlah Pengeluaran', 'Saldo Bank', 'Saldo Kas', 'Saldo Pajak',
            'Jumlah Saldo Kas', 'Nama Kepsek', 'NIP Kepsek', 'No. SK & Tanggal KS',
            'Nama Bendahara', 'NIP', 'No. SK & Tanggal Bendahara', 'Berita Acara'
        ];
        const writeDataTable = (titleRow, titleText, mapSource) => {
            wsData.getCell(titleRow, 1).value = titleText;
            wsData.getCell(titleRow, 1).font = { name: 'Arial', size: 10, bold: true };
            const hdrRow = titleRow + 1;
            dataHeaders.forEach((h, i) => {
                const c = wsData.getCell(hdrRow, i + 1);
                c.value = h;
                c.font = { name: 'Arial', size: 9, bold: true };
                c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
                c.border = thin;
            });
            for (let m = 1; m <= 12; m++) {
                const mk = `${yr}-${String(m).padStart(2, '0')}`;
                const mo = mapSource[mk];
                const rn = hdrRow + m;
                const vals = [
                    m, mo.monthName.toUpperCase(), fmtDateId(mo.tglTutupLaluIso), fmtDateId(mo.tglTutupIso),
                    mo.totalPenerimaan, mo.totalPengeluaran, mo.bankClose, mo.tunaiClose, mo.pajakClose,
                    { formula: `G${rn}+H${rn}+I${rn}` },
                    ks.nama, ksNipClean, skKepsek, bend.nama, bendNipClean, skBend, mo.baKalimatPembuka
                ];
                vals.forEach((v, i) => {
                    const c = wsData.getCell(rn, i + 1);
                    c.value = v;
                    c.font = { name: 'Arial', size: 9 };
                    c.border = thin;
                    if (i === 0) c.alignment = { horizontal: 'center' };
                    if (i >= 4 && i <= 9) { c.numFmt = '#,##0'; c.alignment = { horizontal: 'right' }; }
                });
            }
        };
        writeDataTable(7, 'DATA SALDO BOS REGULER', byMonthBosReguler);
        writeDataTable(22, 'DATA SALDO SILPA BOS REGULER', byMonthSilpa);

        // SHEET 2: Register Kas
        const wsReg = wb.addWorksheet('Register Kas', {
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        wsReg.columns = [
            { width: 3 }, { width: 5 }, { width: 22 }, { width: 15 },
            { width: 4 }, { width: 8 }, { width: 16 }, { width: 20 }
        ];
        wsReg.mergeCells('B2:H2'); wsReg.getCell('B2').value = 'REGISTER PENUTUPAN KAS';
        wsReg.mergeCells('B3:H3'); wsReg.getCell('B3').value = sumberDana;
        wsReg.mergeCells('B4:H4'); wsReg.getCell('B4').value = `PERIODE : BULAN ${mObj.monthName.toUpperCase()} ${yr}`;
        [2, 3, 4].forEach(r => { wsReg.getCell(r, 2).font = { name: 'Arial', size: 11, bold: true }; wsReg.getCell(r, 2).alignment = { horizontal: 'center' }; });

        const metaRows = [
            [6, 'Tanggal Penutupan Kas', fmtDateId(mObj.tglTutupIso), false],
            [7, 'Nama Penutup Kas (Pemegang kas)', bend.nama, false],
            [8, 'Tanggal penutupan Kas yang lalu', fmtDateId(mObj.tglTutupLaluIso), false],
            [9, 'Jumlah Total Penerimaan (D)', mObj.totalPenerimaan, true],
            [10, 'Jumlah Total Pengeluaran (K)', mObj.totalPengeluaran, true],
            [11, 'Saldo Buku (A = D - K)', { formula: 'F9-F10' }, true],
            [12, 'Saldo Kas ( B )', { formula: 'H22+H28+H30' }, true]
        ];
        metaRows.forEach(([rn, lbl, val, isRp]) => {
            wsReg.mergeCells(rn, 2, rn, 4);
            wsReg.getCell(rn, 2).value = lbl;
            wsReg.getCell(rn, 2).font = { name: 'Arial', size: 9.5, bold: rn >= 11 };
            wsReg.getCell(rn, 5).value = ':';
            wsReg.getCell(rn, 5).alignment = { horizontal: 'center' };
            wsReg.mergeCells(rn, 6, rn, 8);
            const vc = wsReg.getCell(rn, 6);
            vc.value = val;
            vc.font = { name: 'Arial', size: 9.5, bold: rn >= 11 || rn === 7 };
            if (isRp) { vc.numFmt = rpFmt; vc.alignment = { horizontal: 'right' }; }
        });

        wsReg.getCell('C14').value = 'Saldo Kas B terdiri dari :'; wsReg.getCell('C14').font = { name: 'Arial', size: 9.5 };
        mObj.denoms.kertas.forEach((d, idx) => {
            const rn = 15 + idx;
            if (idx === 0) wsReg.getCell(rn, 2).value = '1.';
            wsReg.getCell(rn, 3).value = 'Lembaran uang kertas';
            wsReg.getCell(rn, 4).value = d.nom; wsReg.getCell(rn, 4).numFmt = rpFmt; wsReg.getCell(rn, 4).alignment = { horizontal: 'right' };
            wsReg.mergeCells(rn, 5, rn, 6);
            wsReg.getCell(rn, 5).value = d.qty; wsReg.getCell(rn, 5).numFmt = '#,##0'; wsReg.getCell(rn, 5).alignment = { horizontal: 'right' };
            wsReg.getCell(rn, 7).value = 'Lembar';
            wsReg.getCell(rn, 8).value = { formula: `D${rn}*E${rn}` }; wsReg.getCell(rn, 8).numFmt = rpFmt; wsReg.getCell(rn, 8).alignment = { horizontal: 'right' };
            for (let c = 2; c <= 8; c++) wsReg.getCell(rn, c).font = { name: 'Arial', size: 9.5 };
        });
        wsReg.getCell('G22').value = 'Sub Jumlah (1)'; wsReg.getCell('G22').font = { name: 'Arial', size: 9.5, bold: true };
        wsReg.getCell('H22').value = { formula: 'SUM(H15:H21)' }; wsReg.getCell('H22').numFmt = rpFmt; wsReg.getCell('H22').font = { name: 'Arial', size: 9.5, bold: true }; wsReg.getCell('H22').border = topThin;

        mObj.denoms.logam.forEach((d, idx) => {
            const rn = 24 + idx;
            if (idx === 0) wsReg.getCell(rn, 2).value = '2.';
            wsReg.getCell(rn, 3).value = 'Keping uang logam';
            wsReg.getCell(rn, 4).value = d.nom; wsReg.getCell(rn, 4).numFmt = rpFmt; wsReg.getCell(rn, 4).alignment = { horizontal: 'right' };
            wsReg.mergeCells(rn, 5, rn, 6);
            wsReg.getCell(rn, 5).value = d.qty; wsReg.getCell(rn, 5).numFmt = '#,##0'; wsReg.getCell(rn, 5).alignment = { horizontal: 'right' };
            wsReg.getCell(rn, 7).value = 'Keping';
            wsReg.getCell(rn, 8).value = { formula: `D${rn}*E${rn}` }; wsReg.getCell(rn, 8).numFmt = rpFmt; wsReg.getCell(rn, 8).alignment = { horizontal: 'right' };
            for (let c = 2; c <= 8; c++) wsReg.getCell(rn, c).font = { name: 'Arial', size: 9.5 };
        });
        wsReg.getCell('G28').value = 'Sub Jumlah (2)'; wsReg.getCell('G28').font = { name: 'Arial', size: 9.5, bold: true };
        wsReg.getCell('H28').value = { formula: 'SUM(H24:H27)' }; wsReg.getCell('H28').numFmt = rpFmt; wsReg.getCell('H28').font = { name: 'Arial', size: 9.5, bold: true }; wsReg.getCell('H28').border = topThin;

        wsReg.getCell('B30').value = '3.'; wsReg.mergeCells('C30:F30'); wsReg.getCell('C30').value = 'Saldo Bank, Surat Berharga, dll.';
        wsReg.getCell('G30').value = 'Sub Jumlah (3)'; wsReg.getCell('G30').font = { name: 'Arial', size: 9.5, bold: true };
        wsReg.getCell('H30').value = mObj.subBankPajak; wsReg.getCell('H30').numFmt = rpFmt; wsReg.getCell('H30').font = { name: 'Arial', size: 9.5, bold: true };

        wsReg.getCell('G32').value = 'Jumlah ( 1 + 2 + 3 )'; wsReg.getCell('G32').font = { name: 'Arial', size: 9.5, bold: true };
        wsReg.getCell('H32').value = { formula: 'SUM(H22,H28,H30)' }; wsReg.getCell('H32').numFmt = rpFmt; wsReg.getCell('H32').font = { name: 'Arial', size: 9.5, bold: true }; wsReg.getCell('H32').border = topThinBottomDouble;

        wsReg.mergeCells('C34:G34'); wsReg.getCell('C34').value = 'Perbedaan (A - B)'; wsReg.getCell('C34').font = { name: 'Arial', size: 9.5, bold: true };
        wsReg.getCell('H34').value = { formula: 'F11-F12' }; wsReg.getCell('H34').numFmt = rpFmt; wsReg.getCell('H34').font = { name: 'Arial', size: 9.5, bold: true };

        wsReg.getCell('C36').value = 'Penjelasan Perbedaan'; wsReg.mergeCells('D36:H36');
        wsReg.getCell('D36').value = { formula: 'IF(H34=0,": ...............................................................................................................",": disebabkan tidak ada pecahan uang Rp "&TEXT(ABS(H34),"#,##0")&" rupiah pada saat transaksi.")' };

        wsReg.getCell('G38').value = 'Tanggal :'; wsReg.getCell('H38').value = fmtDateId(mObj.tglTutupIso);
        wsReg.getCell('C39').value = 'Yang diperiksa,'; wsReg.getCell('H39').value = 'Yang memeriksa,';
        wsReg.getCell('C40').value = 'Bendahara/Pemegang Kas,'; wsReg.getCell('H40').value = 'Kepala Sekolah,';
        wsReg.getCell('C45').value = bend.nama; wsReg.getCell('C45').font = { name: 'Arial', size: 9.5, bold: true, underline: true };
        wsReg.getCell('C46').value = bend.nip;
        wsReg.getCell('H45').value = ks.nama; wsReg.getCell('H45').font = { name: 'Arial', size: 9.5, bold: true, underline: true };
        wsReg.getCell('H46').value = ks.nip;

        // SHEET 3: BA_Pemeriksaan Kas
        const wsBa = wb.addWorksheet('BA_Pemeriksaan Kas', {
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        wsBa.columns = [{ width: 3 }, { width: 5 }, { width: 18 }, { width: 36 }, { width: 22 }];
        wsBa.mergeCells('B2:E2'); wsBa.getCell('B2').value = 'BERITA ACARA PEMERIKSAAN KAS';
        wsBa.mergeCells('B3:E3'); wsBa.getCell('B3').value = sumberDana;
        wsBa.mergeCells('B4:E4'); wsBa.getCell('B4').value = `PERIODE : BULAN ${mObj.monthName.toUpperCase()} ${yr}`;
        [2, 3, 4].forEach(r => { wsBa.getCell(r, 2).font = { name: 'Arial', size: 11, bold: true }; wsBa.getCell(r, 2).alignment = { horizontal: 'center' }; });

        wsBa.mergeCells('B6:E7');
        wsBa.getCell('B6').value = `${mObj.baKalimatPembuka} ${skKepsek}`;
        wsBa.getCell('B6').alignment = { wrapText: true, vertical: 'top' };
        wsBa.getRow(6).height = 24; wsBa.getRow(7).height = 20;

        wsBa.getCell('C9').value = 'Nama'; wsBa.mergeCells('D9:E9'); wsBa.getCell('D9').value = `: ${ks.nama}`; wsBa.getCell('D9').font = { name: 'Arial', size: 10, bold: true };
        wsBa.getCell('C10').value = 'Jabatan'; wsBa.mergeCells('D10:E10'); wsBa.getCell('D10').value = ': Kepala Sekolah';
        wsBa.mergeCells('B12:E12'); wsBa.getCell('B12').value = 'melakukan pemeriksaan kas kepada:';
        wsBa.getCell('C14').value = 'Nama'; wsBa.mergeCells('D14:E14'); wsBa.getCell('D14').value = `: ${bend.nama}`; wsBa.getCell('D14').font = { name: 'Arial', size: 10, bold: true };
        wsBa.getCell('C15').value = 'Jabatan'; wsBa.mergeCells('D15:E15'); wsBa.getCell('D15').value = ': Bendahara';

        wsBa.mergeCells('B17:E18');
        wsBa.getCell('B17').value = `yang berdasarkan Surat Keputusan ${pejabatWilayah} Nomor : ${skBend} ditunjuk sebagai Bendahara Bantuan Operasional Sekolah Tingkat ${jenjangLong} Tahun Anggaran ${yr}.`;
        wsBa.getCell('B17').alignment = { wrapText: true, vertical: 'top' };
        wsBa.getRow(17).height = 22; wsBa.getRow(18).height = 22;

        wsBa.mergeCells('B20:E20'); wsBa.getCell('B20').value = 'Berdasarkan pemeriksaan kas serta bukti-bukti dalam pengurusan itu, kami menemui kenyataan sebagai berikut:';
        wsBa.mergeCells('B22:E22'); wsBa.getCell('B22').value = 'Jumlah uang yang dihitung dihadapan Bendahara/Pemegang Kas adalah :';

        wsBa.getCell('B23').value = 'a)'; wsBa.mergeCells('C23:D23'); wsBa.getCell('C23').value = 'Uang kertas bank, uang logam'; wsBa.getCell('E23').value = mObj.subKertas + mObj.subLogam;
        wsBa.getCell('B24').value = 'b)'; wsBa.mergeCells('C24:D24'); wsBa.getCell('C24').value = 'Saldo Bank'; wsBa.getCell('E24').value = mObj.bankClose;
        wsBa.getCell('B25').value = 'c)'; wsBa.mergeCells('C25:D25'); wsBa.getCell('C25').value = 'Surat berharga, dll.'; wsBa.getCell('E25').value = mObj.pajakClose;
        wsBa.getCell('D26').value = 'Jumlah'; wsBa.getCell('D26').alignment = { horizontal: 'right' }; wsBa.getCell('D26').font = { name: 'Arial', size: 10, bold: true };
        wsBa.getCell('E26').value = { formula: 'SUM(E23:E25)' }; wsBa.getCell('E26').font = { name: 'Arial', size: 10, bold: true }; wsBa.getCell('E26').border = topThin;
        wsBa.mergeCells('B28:D28'); wsBa.getCell('B28').value = 'Saldo uang menurut Kas Umum'; wsBa.getCell('E28').value = mObj.saldoBuku;
        wsBa.mergeCells('B29:D29'); wsBa.getCell('B29').value = 'Perbedaan antara saldo Kas dan saldo Buku'; wsBa.getCell('B29').font = { name: 'Arial', size: 10, bold: true };
        wsBa.getCell('E29').value = { formula: 'E28-E26' }; wsBa.getCell('E29').font = { name: 'Arial', size: 10, bold: true }; wsBa.getCell('E29').border = topThinBottomDouble;
        [23, 24, 25, 26, 28, 29].forEach(r => { wsBa.getCell(r, 5).numFmt = rpFmt; wsBa.getCell(r, 5).alignment = { horizontal: 'right' }; });

        wsBa.getCell('E31').value = `Tanggal : ${fmtDateId(mObj.tglTutupIso)}`;
        wsBa.getCell('C32').value = 'Bendahara/Pemegang Kas,'; wsBa.getCell('E32').value = 'Kepala Sekolah,';
        wsBa.getCell('C37').value = bend.nama; wsBa.getCell('C37').font = { name: 'Arial', size: 10, bold: true, underline: true };
        wsBa.getCell('C38').value = bend.nip;
        wsBa.getCell('E37').value = ks.nama; wsBa.getCell('E37').font = { name: 'Arial', size: 10, bold: true, underline: true };
        wsBa.getCell('E38').value = ks.nip;

        // SHEET 4: Lbr. Pengaduan Masyarakat
        const wsPng = wb.addWorksheet('Lbr. Pengaduan Masyarakat', {
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        wsPng.columns = [{ width: 5 }, { width: 32 }, { width: 42 }, { width: 26 }];
        const dotsShort = ': ............................................................................................................';
        const dotsLong = '..........................................................................................................................................................';
        [
            'LEMBAR PENCATATAN PENGADUAN MASYARAKAT',
            `DANA ${sumberDana} TAHUN ANGGARAN ${yr}`,
            `${sekolahUp} KECAMATAN ${kecUp}`,
            `PERIODE : BULAN ${mObj.monthName.toUpperCase()} TAHUN ${yr}`
        ].forEach((txt, idx) => {
            const rn = 2 + idx;
            wsPng.mergeCells(rn, 1, rn, 4);
            wsPng.getCell(rn, 1).value = txt;
            wsPng.getCell(rn, 1).font = { name: 'Arial', size: 10, bold: true };
            wsPng.getCell(rn, 1).alignment = { horizontal: 'center' };
        });
        const pngRows = [
            ['1', 'Identitas Pengadu', ''],
            ['', 'a. Nama', dotsShort],
            ['', 'b. Alamat', dotsShort],
            ['', '', '  ............................................................................................................'],
            ['2', 'Tanggal Terima Pengaduan', dotsShort],
            ['3', 'Lokasi Kejadian', ''],
            ['', 'a. RT/RW/Dusun', dotsShort],
            ['', 'b. Kelurahan', dotsShort],
            ['', 'c. Kabupaten/Kota', dotsShort],
            ['', 'd. Provinsi', dotsShort],
            ['4', 'Uraian Pengaduan:', ''],
            ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, ''],
            ['5', 'Tanggal Penyelidikan Dilakukan', dotsShort],
            ['6', 'Penyelidik', dotsShort],
            ['7', 'Temuan:', ''],
            ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, ''],
            ['8', 'Keputusan/Rekomendasi:', ''],
            ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, ''],
            ['9', 'Pelaksanaan Keputusan', ''],
            ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, ''],
            ['10', 'Tanggal pemberitahuan kepada Pengadu tentang keputusan/dan pelaksanaan keputusan :', ''],
            ['', dotsLong, ''],
            ['11', 'Dokumen yang diterima:', ''],
            ['', dotsLong, ''], ['', dotsLong, ''], ['', dotsLong, '']
        ];
        pngRows.forEach((row, idx) => {
            const rn = 7 + idx;
            if (row[0]) wsPng.getCell(rn, 1).value = row[0];
            if (row[1]) wsPng.getCell(rn, 2).value = row[1];
            if (row[2]) { wsPng.mergeCells(rn, 3, rn, 4); wsPng.getCell(rn, 3).value = row[2]; }
            wsPng.getRow(rn).font = { name: 'Arial', size: 9.5 };
        });
        wsPng.getCell('D44').value = `${kotaClean}, ${fmtDateId(mObj.tglTutupIso)}`;
        wsPng.getCell('D45').value = 'MELAPORKAN:'; wsPng.getCell('D45').font = { name: 'Arial', size: 9.5, bold: true };
        wsPng.getCell('D46').value = 'Kepala Sekolah,';
        wsPng.getCell('D51').value = ks.nama; wsPng.getCell('D51').font = { name: 'Arial', size: 9.5, bold: true, underline: true };
        wsPng.getCell('D52').value = ks.nip;

        // SHEET 5: Lbr. Kritik-Saran
        const wsKrt = wb.addWorksheet('Lbr. Kritik-Saran', {
            pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 }
        });
        wsKrt.columns = [{ width: 5 }, { width: 34 }, { width: 40 }, { width: 26 }];
        [
            'LEMBAR PENCATATAN PERTANYAAN/KRITIK/SARAN',
            `DANA ${sumberDana} TAHUN ANGGARAN ${yr}`,
            `${sekolahUp} KECAMATAN ${kecUp}`,
            `PERIODE : BULAN ${mObj.monthName.toUpperCase()} TAHUN ${yr}`
        ].forEach((txt, idx) => {
            const rn = 2 + idx;
            wsKrt.mergeCells(rn, 1, rn, 4);
            wsKrt.getCell(rn, 1).value = txt;
            wsKrt.getCell(rn, 1).font = { name: 'Arial', size: 10, bold: true };
            wsKrt.getCell(rn, 1).alignment = { horizontal: 'center' };
        });
        const krtRows = [
            ['1', 'Identitas Penanya/Pemberi Saran', ''],
            ['', 'a. Nama', dotsShort],
            ['', 'b. Alamat', dotsShort],
            ['', '', '  ............................................................................................................'],
            ['2', 'Tanggal Penerimaan Pertanyaan/Saran', dotsShort],
            ['3', 'Uraian Pertanyaan/Saran:', ''],
            ...Array.from({ length: 9 }, () => ['', dotsLong, '']),
            ['4', 'Penerima Pertanyaan/Saran', dotsShort],
            ['5', 'Tindak Lanjut Saran:', ''],
            ...Array.from({ length: 7 }, () => ['', dotsLong, ''])
        ];
        krtRows.forEach((row, idx) => {
            const rn = 7 + idx;
            if (row[0]) wsKrt.getCell(rn, 1).value = row[0];
            if (row[1]) wsKrt.getCell(rn, 2).value = row[1];
            if (row[2]) { wsKrt.mergeCells(rn, 3, rn, 4); wsKrt.getCell(rn, 3).value = row[2]; }
            wsKrt.getRow(rn).font = { name: 'Arial', size: 9.5 };
        });
        wsKrt.getCell('D34').value = `${kotaClean}, ${fmtDateId(mObj.tglTutupIso)}`;
        wsKrt.getCell('D35').value = 'MELAPORKAN:'; wsKrt.getCell('D35').font = { name: 'Arial', size: 9.5, bold: true };
        wsKrt.getCell('D36').value = 'Kepala Sekolah,';
        wsKrt.getCell('D41').value = ks.nama; wsKrt.getCell('D41').font = { name: 'Arial', size: 9.5, bold: true, underline: true };
        wsKrt.getCell('D42').value = ks.nip;

        // Sisipkan garis diagonal + tulisan "N I H I L" pada Sheet 4 & Sheet 5 bila cap NIHIL aktif
        if (cfg.buku_capNihil !== false && typeof document !== 'undefined') {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 720;
                canvas.height = 720;
                const ctx2d = canvas.getContext('2d');
                if (ctx2d) {
                    ctx2d.clearRect(0, 0, 720, 720);
                    ctx2d.strokeStyle = '#d96b1f';
                    ctx2d.lineWidth = 2.4;
                    ctx2d.beginPath();
                    ctx2d.moveTo(24, 696);
                    ctx2d.lineTo(668, 24);
                    ctx2d.stroke();
                    ctx2d.save();
                    ctx2d.translate(318, 336);
                    ctx2d.rotate(-Math.atan2(672, 644));
                    ctx2d.fillStyle = '#000000';
                    ctx2d.font = '500 68px Arial, Helvetica, sans-serif';
                    ctx2d.textAlign = 'center';
                    ctx2d.textBaseline = 'alphabetic';
                    const spaced = 'N  I  H  I  L';
                    ctx2d.fillText(spaced, 0, 0);
                    ctx2d.restore();
                    const base64Png = canvas.toDataURL('image/png');
                    const imgId = wb.addImage({ base64: base64Png, extension: 'png' });
                    wsPng.addImage(imgId, { tl: { col: 0.25, row: 7.2 }, ext: { width: 520, height: 560 } });
                    wsKrt.addImage(imgId, { tl: { col: 0.25, row: 7.2 }, ext: { width: 520, height: 470 } });
                }
            } catch (_e) { /* abaikan bila canvas tidak tersedia */ }
        }

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Register_BA_Kas_Pengaduan_Kritik_${selBulan}_${yr}.xlsx`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('Workbook Excel 5 Sheet (Data, Register Kas, BA Pemeriksaan Kas, Pengaduan & Kritik-Saran) berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel Register & BA Kas: ' + err.message, 'error');
    }
}
