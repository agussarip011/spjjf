// --- DOKUMEN PEMBAYARAN TAGIHAN LISTRIK (PLN) & LAMPIRAN STRUK RESMI (TERPISAH DARI HONOR) ---
function buildListrikBuktiDocHtml(per, extraClass = '') {
    const sc = appState.school || {};
    const lCfg = appState.listrikConfig || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const recs = (Array.isArray(per?.recipients) && per.recipients.length > 0 ? per.recipients : (appState.listrikRecipients || [])).filter(r => r.aktif !== false);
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
    const perRecs = (Array.isArray(per?.recipients) && per.recipients.length > 0) ? per.recipients : appState[modeCfg.recKey];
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
                <td class="bold" style="padding:4px 6px;">${esc(r.nama)}</td>
                <td class="text-center" style="padding:4px 5px; overflow-wrap:anywhere;">${esc(r.nuptk || '-')}</td>
                <td class="text-center" style="padding:4px 5px; overflow-wrap:anywhere;">${esc(r.jabatan)}</td>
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
    const perRecs = (Array.isArray(per?.recipients) && per.recipients.length > 0) ? per.recipients : appState[modeCfg.recKey];
    const activeRecs = perRecs.filter(r => r.aktif);
    const totals = getActiveHonorTotals(perRecs);
    const cfg = appState.layout?.honor?.kwitansi || getDefaultLayout().honor.kwitansi;
    const penerima = activeRecs.length === 1 ? activeRecs[0].nama : `${activeRecs[0]?.nama || '-'}, dkk (${totals.count} Orang)`;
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
    const perRecs = (Array.isArray(per?.recipients) && per.recipients.length > 0) ? per.recipients : (appState.ekskulRecipients || []);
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

// ==================== SHEET 3 DATA PENDUKUNG: BUKU PEMBANTU (BANK, KAS TUNAI, PAJAK) & BERITA ACARA KAS ====================
function updateBukuPembantuConfig(field, val) {
    const cfg = ensurePajakState();
    cfg['buku_' + field] = val;
    saveState();
    renderBukuPembantuView();
}

function computeBukuPembantuAndBaKasData() {
    const cfg = ensurePajakState();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const jenisBuku = cfg.buku_jenisBuku || 'bank';
    const ledgerAll = (appState.bkuLedger || []).filter(r => String(r.bulanKey || '').startsWith(yr + '-'));

    const workedMonths = [];
    for (let m = 1; m <= 12; m++) {
        const mk = `${yr}-${String(m).padStart(2, '0')}`;
        if (ledgerAll.some(r => r.bulanKey === mk)) workedMonths.push(mk);
    }
    const defaultMonth = workedMonths.length > 0 ? workedMonths[workedMonths.length - 1] : `${yr}-01`;
    let selBulan = cfg.buku_bulan || defaultMonth;
    if (jenisBuku === 'bakas' && selBulan === 'all') selBulan = defaultMonth;

    // Peta NTPN per bulan + nominal pajak untuk penautan otomatis di Buku Pembantu Pajak
    const pajakPool = (appState.pajakItems || []).slice();
    const usedPajakIds = new Set();

    let bankBal = 0;
    let tunaiBal = 0;
    let pajakBal = 0;
    const byMonth = {};

    for (let m = 1; m <= 12; m++) {
        const mk = `${yr}-${String(m).padStart(2, '0')}`;
        const mRows = ledgerAll.filter(r => r.bulanKey === mk);
        const bankOpen = bankBal;
        const tunaiOpen = tunaiBal;
        const pajakOpen = pajakBal;
        const bankEntries = [];
        const tunaiEntries = [];
        const pajakEntries = [];

        mRows.forEach(r => {
            const u = String(r.uraian || '').trim();
            const bnu = String(r.noBukti || '').trim().toUpperCase();
            const pen = Math.round(Number(r.penerimaan) || 0);
            const peng = Math.round(Number(r.pengeluaran) || 0);
            const rt = r.rowType || '';

            // Lewati baris saldo pindahan antar bulan kecuali saldo awal murni di Januari sebelum BBU
            if (rt === 'saldo_awal' || /^saldo\s+(bank|tunai|kas|awal|bulan)/i.test(u)) {
                if (m === 1 && pen > 0 && bankBal === 0 && tunaiBal === 0) {
                    if (/tunai/i.test(u)) tunaiBal += pen;
                    else bankBal += pen;
                }
                return;
            }

            if (rt === 'pajak') {
                let jenisCol = 'pph23';
                if (/ppn/i.test(u)) jenisCol = 'ppn';
                else if (/pph\s*(pasal\s*)?21/i.test(u)) jenisCol = 'pph21';
                else if (/pph\s*(pasal\s*)?22/i.test(u)) jenisCol = 'pph22';

                let ntpnStr = '';
                if (peng > 0) {
                    const matchedPjk = pajakPool.filter(p => !usedPajakIds.has(p.id) && p.bulanKey === mk && (p.jenisPajak || 'pph23') === jenisCol);
                    const exact = matchedPjk.find(p => Math.round(Number(p.nominalPajak) || 0) === peng);
                    if (exact) {
                        usedPajakIds.add(exact.id);
                        ntpnStr = exact.ntpn || '';
                    } else if (matchedPjk.length > 0) {
                        let sumAcc = 0;
                        const picked = [];
                        for (const cand of matchedPjk) {
                            if (sumAcc + Math.round(Number(cand.nominalPajak) || 0) <= peng) {
                                sumAcc += Math.round(Number(cand.nominalPajak) || 0);
                                picked.push(cand);
                                if (sumAcc === peng) break;
                            }
                        }
                        picked.forEach(x => usedPajakIds.add(x.id));
                        ntpnStr = Array.from(new Set(picked.map(x => x.ntpn).filter(Boolean))).join(', ');
                    }
                }

                pajakBal += (pen - peng);
                pajakEntries.push({
                    tanggal: r.tanggal,
                    kodeKegiatan: r.program || '',
                    kodeRekening: r.rekening || '',
                    noBukti: r.noBukti || '-',
                    uraian: u + (ntpnStr ? ` (NTPN: ${ntpnStr})` : ''),
                    ntpn: ntpnStr,
                    jenisCol,
                    penerimaan: pen,
                    pengeluaran: peng,
                    saldo: pajakBal
                });
                return;
            }

            if (rt === 'mutasi_kas') {
                if (/tarik\s+tunai/i.test(u) || (peng > 0 && pen === 0 && !/setor\s+tunai/i.test(u))) {
                    bankBal -= peng;
                    bankEntries.push({
                        tanggal: r.tanggal, kodeKegiatan: r.program || '', kodeRekening: r.rekening || '',
                        noBukti: r.noBukti || '-', uraian: u, penerimaan: 0, pengeluaran: peng, saldo: bankBal
                    });
                } else if (/pergeseran\s+uang/i.test(u) || (pen > 0 && peng === 0 && !/setor\s+tunai/i.test(u))) {
                    tunaiBal += pen;
                    tunaiEntries.push({
                        tanggal: r.tanggal, kodeKegiatan: r.program || '', kodeRekening: r.rekening || '',
                        noBukti: r.noBukti || '-', uraian: u, penerimaan: pen, pengeluaran: 0, saldo: tunaiBal
                    });
                } else if (/setor\s+tunai/i.test(u)) {
                    if (peng > 0) {
                        tunaiBal -= peng;
                        tunaiEntries.push({ tanggal: r.tanggal, kodeKegiatan: '', kodeRekening: '', noBukti: r.noBukti || '-', uraian: u, penerimaan: 0, pengeluaran: peng, saldo: tunaiBal });
                    }
                    if (pen > 0) {
                        bankBal += pen;
                        bankEntries.push({ tanggal: r.tanggal, kodeKegiatan: '', kodeRekening: '', noBukti: r.noBukti || '-', uraian: u, penerimaan: pen, pengeluaran: 0, saldo: bankBal });
                    }
                }
                return;
            }

            if (rt === 'penerimaan_dana' || rt === 'bunga_bank') {
                bankBal += (pen - peng);
                bankEntries.push({
                    tanggal: r.tanggal, kodeKegiatan: r.program || '', kodeRekening: r.rekening || '',
                    noBukti: r.noBukti || '-', uraian: u, penerimaan: pen, pengeluaran: peng, saldo: bankBal
                });
                return;
            }

            // Belanja: BPU masuk Kas Tunai, BNU masuk Bank (CMS Non-Tunai)
            if (/^BPU/i.test(bnu)) {
                tunaiBal += (pen - peng);
                tunaiEntries.push({
                    tanggal: r.tanggal, kodeKegiatan: r.program || '', kodeRekening: r.rekening || '',
                    noBukti: r.noBukti || '-', uraian: u, penerimaan: pen, pengeluaran: peng, saldo: tunaiBal
                });
            } else if (pen > 0 || peng > 0) {
                bankBal += (pen - peng);
                bankEntries.push({
                    tanggal: r.tanggal, kodeKegiatan: r.program || '', kodeRekening: r.rekening || '',
                    noBukti: r.noBukti || '-', uraian: u, penerimaan: pen, pengeluaran: peng, saldo: bankBal
                });
            }
        });

        const lastBkuRow = mRows.length > 0 ? mRows[mRows.length - 1] : null;
        const bkuClosing = lastBkuRow ? Math.round(Number(lastBkuRow.saldo) || 0) : (bankBal + tunaiBal);
        byMonth[mk] = {
            mk,
            monthIdx: m - 1,
            monthName: NAMA_BULAN[m - 1],
            bankOpen, bankEntries, bankClose: bankBal,
            tunaiOpen, tunaiEntries, tunaiClose: tunaiBal,
            pajakOpen, pajakEntries, pajakClose: pajakBal,
            bkuClose: bkuClosing,
            lastDate: lastBkuRow?.tanggal || `${mk}-${new Date(parseInt(yr, 10) || 2026, m, 0).getDate()}`
        };
    }

    return { yr, jenisBuku, selBulan, workedMonths, byMonth, cfg };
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
    return { kertas, logam };
}

function buildBukuPembantuOrBaKasDocHtml(extraClass = '') {
    const data = computeBukuPembantuAndBaKasData();
    const { yr, jenisBuku, selBulan, byMonth, cfg } = data;
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const rawKec = String(sc.kecamatan || 'Cikalongwetan').trim();
    const rawKab = String(sc.kota || 'Bandung Barat').trim();
    const namaBank = cfg.buku_namaBank || 'BANK BJB';
    const bdr = 'border:1px solid #000; padding:3.5px 5px; vertical-align:top;';

    // 4. BERITA ACARA PEMERIKSAAN KAS BULANAN (PORTRAIT)
    if (jenisBuku === 'bakas') {
        const mObj = byMonth[selBulan] || byMonth[`${yr}-01`];
        const mIdx = mObj.monthIdx;
        const lastDay = new Date(parseInt(yr, 10) || 2026, mIdx + 1, 0);
        const hariStr = NAMA_HARI[lastDay.getDay()] || 'Senin';
        const tglTutupIso = `${selBulan}-${String(lastDay.getDate()).padStart(2, '0')}`;
        const noBa = (cfg.buku_nomorBa || '').trim() || `421.2/BA-KAS/${ROMAWI_BULAN[mIdx]}/${yr}`;
        const saldoKasTunai = mObj.tunaiClose;
        const saldoBank = mObj.bankClose;
        const totalKas = saldoKasTunai + saldoBank;
        const saldoBku = mObj.bkuClose;
        const selisih = Math.abs(saldoBku - totalKas);
        const denoms = decomposeCashDenominations(saldoKasTunai);

        const kertasRows = denoms.kertas.map(d =>
            `<tr><td style="padding:1.5px 4px;">Uang kertas pecahan Rp ${fmtRp(d.nom, false)}</td><td style="width:75px; text-align:right;">${d.qty} Lembar</td><td style="width:24px; text-align:center;">= Rp</td><td style="width:95px; text-align:right;">${fmtRp(d.sub, false)}</td></tr>`
        ).join('');
        const logamRows = denoms.logam.map(d =>
            `<tr><td style="padding:1.5px 4px;">Uang logam pecahan Rp ${fmtRp(d.nom, false)}</td><td style="text-align:right;">${d.qty} Keping</td><td style="text-align:center;">= Rp</td><td style="text-align:right;">${fmtRp(d.sub, false)}</td></tr>`
        ).join('');

        return `
        <div class="doc-page is-portrait ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; font-size:9.2pt; color:#000; line-height:1.4;">
            ${buildKopHtml()}
            <div style="text-align:center; margin:8px 0 10px;">
                <div style="font-weight:bold; font-size:11pt; text-decoration:underline;">BERITA ACARA PEMERIKSAAN KAS</div>
                <div style="font-size:9pt; font-weight:bold;">Nomor : ${esc(noBa)}</div>
            </div>
            <p style="text-align:justify; margin-bottom:8px;">Pada hari ini <strong>${esc(hariStr)}</strong> tanggal <strong>${esc(fmtDateId(tglTutupIso))}</strong>, yang bertanda tangan di bawah ini:</p>
            <table style="border-collapse:collapse; margin-left:14px; margin-bottom:8px; font-size:9pt;">
                <tr><td style="width:120px; padding:1px 4px;">Nama</td><td>: <strong>${esc(ks.nama)}</strong></td></tr>
                <tr><td style="padding:1px 4px;">NIP</td><td>: ${esc(ks.nip)}</td></tr>
                <tr><td style="padding:1px 4px;">Jabatan</td><td>: Kepala ${esc(sc.sekolah)}</td></tr>
            </table>
            <p style="text-align:justify; margin-bottom:8px;">Sesuai dengan ketentuan pengelolaan Dana BOSP, telah melakukan pemeriksaan kas setempat pada Bendahara BOSP <strong>${esc(bend.nama)}</strong> (${esc(fmtNip(bend.nip))}). Berdasarkan hasil pemeriksaan bukti-bukti penerimaan dan pengeluaran Bulan <strong>${esc(mObj.monthName)} ${esc(yr)}</strong>, kedapatan posisi kas sebagai berikut:</p>
            <div style="font-weight:bold; margin-bottom:3px;">I. Hasil Pemeriksaan Fisik Kas &amp; Rekening Bank:</div>
            <div style="margin-left:10px; margin-bottom:4px; font-weight:bold; font-size:8.8pt;">A. Uang Kertas dan Uang Logam (Kas Tunai):</div>
            <table style="width:94%; margin-left:18px; border-collapse:collapse; font-size:8.6pt; margin-bottom:6px;">
                ${kertasRows}${logamRows}
                <tr style="font-weight:bold; border-top:1px solid #000;"><td colspan="2" style="padding:3px 4px;">Sub Jumlah Uang Tunai di Brankas</td><td style="text-align:center;">= Rp</td><td style="text-align:right;">${fmtRp(saldoKasTunai, false)}</td></tr>
            </table>
            <table style="width:96%; margin-left:10px; border-collapse:collapse; font-size:9pt; margin-bottom:8px;">
                <tr><td style="padding:2px 4px; font-weight:bold;">B. Saldo Rekening Koran / Buku Bank (${esc(namaBank)}${sc.rekeningSekolah ? ' - Rek. ' + esc(sc.rekeningSekolah) : ''})</td><td style="width:24px; text-align:center; font-weight:bold;">= Rp</td><td style="width:95px; text-align:right; font-weight:bold;">${fmtRp(saldoBank, false)}</td></tr>
                <tr style="border-top:1.5px solid #000; background:#f8fafc;"><td style="padding:4px; font-weight:bold;">JUMLAH KAS HASIL PEMERIKSAAN (A + B)</td><td style="text-align:center; font-weight:bold;">= Rp</td><td style="text-align:right; font-weight:bold;">${fmtRp(totalKas, false)}</td></tr>
                <tr><td style="padding:4px; font-weight:bold;">II. Saldo Menurut Buku Kas Umum (BKU) Bulan ${esc(mObj.monthName)} ${esc(yr)}</td><td style="text-align:center; font-weight:bold;">= Rp</td><td style="text-align:right; font-weight:bold;">${fmtRp(saldoBku, false)}</td></tr>
                <tr style="border-top:1.5px solid #000; border-bottom:1.5px double #000;"><td style="padding:4px; font-weight:bold;">III. Perbedaan / Selisih Kas (Antara Fisik Kas &amp; Saldo BKU)</td><td style="text-align:center; font-weight:bold;">= Rp</td><td style="text-align:right; font-weight:bold;">${fmtRp(selisih, false)} (${selisih === 0 ? 'NIHIL' : 'SELISIH'})</td></tr>
            </table>
            <p style="font-size:8.7pt; margin-bottom:12px;">Penjelasan Selisih Kas : <strong>${selisih === 0 ? 'NIHIL (Saldo Buku Kas Umum sesuai 100% dengan jumlah Saldo Bank dan Kas Tunai).' : 'Periksa mutasi kas/bank.'}</strong></p>
            <table style="width:100%; border-collapse:collapse; margin-top:10px; font-size:9pt; text-align:center;">
                <tr>
                    <td style="width:50%; vertical-align:top;"><div>&nbsp;</div><div>Yang Diperiksa,</div><div style="font-weight:bold;">Bendahara BOSP</div><div style="height:52px;"></div><div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div><div>${esc(fmtNip(bend.nip))}</div></td>
                    <td style="width:50%; vertical-align:top;"><div>${esc(rawKec)}, ${esc(fmtDateId(tglTutupIso))}</div><div>Yang Memeriksa,</div><div style="font-weight:bold;">Kepala ${esc(sc.sekolah)}</div><div style="height:52px;"></div><div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div><div>${esc(fmtNip(ks.nip))}</div></td>
                </tr>
            </table>
        </div>`;
    }

    // 1..3: BUKU PEMBANTU BANK / KAS TUNAI / PAJAK (LANDSCAPE)
    const monthsToInclude = selBulan === 'all'
        ? Object.keys(byMonth).filter(mk => data.workedMonths.includes(mk))
        : [selBulan];
    const firstM = byMonth[monthsToInclude[0]] || byMonth[`${yr}-01`];
    const lastM = byMonth[monthsToInclude[monthsToInclude.length - 1]] || firstM;
    const periodeLabel = selBulan === 'all'
        ? `JANUARI s/d ${lastM.monthName.toUpperCase()} TAHUN ${yr}`
        : `BULAN : ${firstM.monthName.toUpperCase()} TAHUN ${yr}`;

    const docTitle = jenisBuku === 'tunai'
        ? 'BUKU PEMBANTU KAS TUNAI'
        : (jenisBuku === 'pajak' ? 'BUKU PEMBANTU PAJAK' : 'BUKU PEMBANTU BANK');

    const openBal = jenisBuku === 'tunai' ? firstM.tunaiOpen : (jenisBuku === 'pajak' ? firstM.pajakOpen : firstM.bankOpen);
    const entries = [];
    monthsToInclude.forEach(mk => {
        const mo = byMonth[mk];
        if (!mo) return;
        const arr = jenisBuku === 'tunai' ? mo.tunaiEntries : (jenisBuku === 'pajak' ? mo.pajakEntries : mo.bankEntries);
        arr.forEach(e => entries.push(e));
    });

    const totDebit = openBal + entries.reduce((s, e) => s + (e.penerimaan || 0), 0);
    const totKredit = entries.reduce((s, e) => s + (e.pengeluaran || 0), 0);
    const endBal = openBal + entries.reduce((s, e) => s + (e.penerimaan || 0) - (e.pengeluaran || 0), 0);

    const openRowHtml = `
        <tr style="background:#f8fafc; font-weight:bold;">
            <td style="${bdr} text-align:center;">01-${String(firstM.monthIdx + 1).padStart(2, '0')}-${esc(yr)}</td>
            <td style="${bdr} text-align:center;">-</td>
            <td style="${bdr} text-align:center;">-</td>
            <td style="${bdr} text-align:center;">-</td>
            <td style="${bdr}">Saldo Awal ${selBulan === 'all' ? 'Tahun ' + esc(yr) : 'Bulan ' + esc(firstM.monthName) + ' ' + esc(yr)}</td>
            <td style="${bdr} text-align:right;">${fmtRp(openBal, false)}</td>
            <td style="${bdr} text-align:right;">0</td>
            <td style="${bdr} text-align:right;">${fmtRp(openBal, false)}</td>
        </tr>`;

    const rowsHtml = entries.length > 0
        ? entries.map(e => `
        <tr>
            <td style="${bdr} text-align:center; white-space:nowrap;">${esc(fmtTanggalDash(e.tanggal))}</td>
            <td style="${bdr} text-align:center; font-size:7.6pt;">${esc(e.kodeKegiatan || '-')}</td>
            <td style="${bdr} text-align:center; font-size:7.6pt;">${esc(e.kodeRekening || '-')}</td>
            <td style="${bdr} text-align:center; font-weight:bold;">${esc(e.noBukti || '-')}</td>
            <td style="${bdr}">${esc(e.uraian)}</td>
            <td style="${bdr} text-align:right; white-space:nowrap;">${fmtRp(e.penerimaan || 0, false)}</td>
            <td style="${bdr} text-align:right; white-space:nowrap;">${fmtRp(e.pengeluaran || 0, false)}</td>
            <td style="${bdr} text-align:right; font-weight:bold; white-space:nowrap;">${fmtRp(e.saldo || 0, false)}</td>
        </tr>`).join('')
        : `<tr><td colspan="8" style="${bdr} text-align:center; font-style:italic; color:#475569;">Tidak ada transaksi mutasi pada periode ini (NIHIL).</td></tr>`;

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; font-size:8.3pt; color:#000; padding:10mm 12mm;">
        <div style="text-align:center; font-weight:bold; font-size:10.5pt; line-height:1.35; margin-bottom:8px;">
            <div>${esc(docTitle)}</div>
            <div>${esc(periodeLabel)}</div>
        </div>
        <table style="border-collapse:collapse; font-size:8.2pt; margin-bottom:8px; line-height:1.35;">
            <tr><td style="width:110px;">NPSN</td><td>: ${esc(sc.npsn || '20207517')}</td></tr>
            <tr><td>Nama Sekolah</td><td>: <strong>${esc(sc.sekolah || 'SD NEGERI CIPTAGUMATI')}</strong></td></tr>
            <tr><td>Kecamatan / Kab.</td><td>: Kec. ${esc(rawKec)} / Kab. ${esc(rawKab)}</td></tr>
            <tr><td>Sumber Dana</td><td>: ${esc(sc.sumberDana || 'BOSP Reguler')}${jenisBuku === 'bank' ? ' (' + esc(namaBank) + ')' : ''}</td></tr>
        </table>
        <table style="width:100%; border-collapse:collapse; font-size:8pt;">
            <thead>
                <tr style="background:#f1f5f9; font-weight:bold; text-align:center;">
                    <th style="${bdr} width:8.5%;">Tanggal</th>
                    <th style="${bdr} width:8.5%;">Kode Kegiatan</th>
                    <th style="${bdr} width:10.5%;">Kode Rekening</th>
                    <th style="${bdr} width:7.5%;">No. Bukti</th>
                    <th style="${bdr} width:38%;">Uraian</th>
                    <th style="${bdr} width:9%;">Penerimaan (Debit)</th>
                    <th style="${bdr} width:9%;">Pengeluaran (Kredit)</th>
                    <th style="${bdr} width:9%;">Saldo</th>
                </tr>
            </thead>
            <tbody>
                ${openRowHtml}
                ${rowsHtml}
                <tr style="background:#f8fafc; font-weight:bold;">
                    <td colspan="5" style="${bdr} text-align:right;">JUMLAH PENUTUPAN (${esc(periodeLabel)})</td>
                    <td style="${bdr} text-align:right;">${fmtRp(totDebit, false)}</td>
                    <td style="${bdr} text-align:right;">${fmtRp(totKredit, false)}</td>
                    <td style="${bdr} text-align:right;">${fmtRp(endBal, false)}</td>
                </tr>
            </tbody>
        </table>
        <table style="width:100%; border-collapse:collapse; margin-top:14px; font-size:8.6pt;">
            <tr>
                <td style="width:55%; padding-left:50px; vertical-align:top;">
                    <div>Mengetahui,</div>
                    <div style="font-weight:bold;">Kepala Sekolah</div>
                    <div style="height:48px;"></div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                    <div>${esc(fmtNip(ks.nip))}</div>
                </td>
                <td style="width:45%; padding-left:50px; vertical-align:top;">
                    <div>${esc(rawKec)}, ${esc(fmtDateId(lastM.lastDate))}</div>
                    <div style="font-weight:bold;">Bendahara BOSP</div>
                    <div style="height:48px;"></div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div>
                    <div>${esc(fmtNip(bend.nip))}</div>
                </td>
            </tr>
        </table>
    </div>`;
}

function renderBukuPembantuView() {
    const data = computeBukuPembantuAndBaKasData();
    const { yr, jenisBuku, selBulan, workedMonths, byMonth, cfg } = data;

    ['bank', 'tunai', 'pajak', 'bakas'].forEach(k => {
        const b = document.getElementById('buku-sub-' + k);
        if (!b) return;
        b.className = k === jenisBuku
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0d5da6] text-white cursor-pointer transition shadow-2xs'
            : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer transition';
    });

    const selEl = document.getElementById('buku-pembantu-bulan');
    if (selEl) {
        const opts = [];
        if (jenisBuku !== 'bakas') {
            opts.push(`<option value="all" ${selBulan === 'all' ? 'selected' : ''}>1 Tahun Penuh (Jan s/d Des ${esc(yr)})</option>`);
        }
        for (let m = 1; m <= 12; m++) {
            const mk = `${yr}-${String(m).padStart(2, '0')}`;
            const has = workedMonths.includes(mk);
            opts.push(`<option value="${esc(mk)}" ${selBulan === mk ? 'selected' : ''}>${esc(NAMA_BULAN[m - 1])} ${esc(yr)}${has ? ' (Ada Transaksi)' : ' (Nihil)'}</option>`);
        }
        selEl.innerHTML = opts.join('');
    }
    const inpNoBa = document.getElementById('buku-ba-nomor');
    if (inpNoBa && document.activeElement !== inpNoBa) inpNoBa.value = cfg.buku_nomorBa || '';
    const inpBank = document.getElementById('buku-nama-bank');
    if (inpBank && document.activeElement !== inpBank) inpBank.value = cfg.buku_namaBank || 'BANK BJB';

    const refMk = selBulan === 'all' ? (workedMonths[workedMonths.length - 1] || `${yr}-01`) : selBulan;
    const mObj = byMonth[refMk] || byMonth[`${yr}-01`];
    const selisih = Math.abs(mObj.bkuClose - (mObj.bankClose + mObj.tunaiClose));
    const cardsEl = document.getElementById('buku-pembantu-summary-cards');
    if (cardsEl) {
        cardsEl.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div class="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
                <div class="text-[11px] font-bold text-indigo-900">Saldo Buku Pembantu Bank (${esc(mObj.monthName)})</div>
                <div class="text-base font-extrabold text-indigo-800 mt-0.5">${fmtRp(mObj.bankClose)}</div>
                <div class="text-[10px] text-indigo-700">${mObj.bankEntries.length} mutasi bank bulan ini</div>
            </div>
            <div class="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <div class="text-[11px] font-bold text-emerald-900">Saldo Buku Kas Tunai (${esc(mObj.monthName)})</div>
                <div class="text-base font-extrabold text-emerald-800 mt-0.5">${fmtRp(mObj.tunaiClose)}</div>
                <div class="text-[10px] text-emerald-700">${mObj.tunaiEntries.length} transaksi tunai (Tarik Tunai / BPU)</div>
            </div>
            <div class="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                <div class="text-[11px] font-bold text-amber-900">Saldo Buku Pembantu Pajak</div>
                <div class="text-base font-extrabold text-amber-800 mt-0.5">${mObj.pajakClose === 0 ? 'Rp 0 (LUNAS)' : fmtRp(mObj.pajakClose)}</div>
                <div class="text-[10px] text-amber-700">${mObj.pajakEntries.length} baris pungut/setor pajak</div>
            </div>
            <div class="rounded-xl border-2 border-[#0d5da6] bg-blue-50/70 p-3">
                <div class="flex items-center justify-between">
                    <span class="text-[11px] font-bold text-[#0d5da6]">Rekonsiliasi BKU vs Bank+Tunai</span>
                    <span class="px-1.5 py-0.5 rounded-full ${selisih === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'} text-[9px] font-extrabold">${selisih === 0 ? '100% KLOP' : 'SELISIH'}</span>
                </div>
                <div class="text-base font-extrabold text-slate-900 mt-0.5">${fmtRp(mObj.bkuClose)}</div>
                <div class="text-[10px] text-slate-600">Selisih Pemeriksaan Kas: ${fmtRp(selisih)}</div>
            </div>
        </div>`;
    }

    const prevEl = document.getElementById('render-buku-pembantu-preview');
    if (prevEl) prevEl.innerHTML = buildBukuPembantuOrBaKasDocHtml('doc-screen-card');
}

function printBukuPembantuDoc() {
    const { yr, jenisBuku, selBulan } = computeBukuPembantuAndBaKasData();
    const orient = jenisBuku === 'bakas' ? 'portrait' : 'landscape';
    executePrintDirect(buildBukuPembantuOrBaKasDocHtml(), orient, `Buku_Pembantu_${jenisBuku.toUpperCase()}_${selBulan}_${yr}`);
}

async function exportBukuPembantuToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat. Jalankan Siapkan_Mode_Offline.bat saat online atau periksa koneksi.', 'error');
        return;
    }
    try {
        const data = computeBukuPembantuAndBaKasData();
        const { yr, jenisBuku, selBulan, byMonth, workedMonths } = data;
        const sc = appState.school || {};
        const ks = getKepalaSekolahForPrint();
        const bend = getBendaharaForPrint();
        const paperCode = typeof getExcelPaperCode === 'function' ? getExcelPaperCode() : 9;
        const thin = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        const wb = new ExcelJS.Workbook();

        // Buat 4 Sheet sekaligus dalam 1 Workbook (Bank, Kas Tunai, Pajak, BA Kas) agar siap audit!
        const monthsScope = selBulan === 'all' ? workedMonths : [selBulan];
        const addLedgerSheet = (tabName, titleStr, keyOpen, keyEntries) => {
            const ws = wb.addWorksheet(tabName, {
                views: [{ showGridLines: true }],
                pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
            });
            ws.columns = [{ width: 13 }, { width: 13 }, { width: 16 }, { width: 11 }, { width: 48 }, { width: 16 }, { width: 16 }, { width: 16 }];
            const firstM = byMonth[monthsScope[0]] || byMonth[`${yr}-01`];
            ws.mergeCells(1, 1, 1, 8); ws.getCell(1, 1).value = titleStr;
            ws.mergeCells(2, 1, 2, 8); ws.getCell(2, 1).value = `${(sc.sekolah || 'SDN CIPTAGUMATI').toUpperCase()} — PERIODE ${selBulan === 'all' ? 'TAHUN ' + yr : firstM.monthName.toUpperCase() + ' ' + yr}`;
            [1, 2].forEach(r => { ws.getCell(r, 1).font = { name: 'Arial', size: 11, bold: true }; ws.getCell(r, 1).alignment = { horizontal: 'center' }; });

            const hdrs = ['Tanggal', 'Kode Kegiatan', 'Kode Rekening', 'No. Bukti', 'Uraian', 'Penerimaan (Debit)', 'Pengeluaran (Kredit)', 'Saldo'];
            hdrs.forEach((h, i) => {
                const c = ws.getCell(4, i + 1);
                c.value = h; c.font = { name: 'Arial', size: 9.5, bold: true }; c.border = thin;
                c.alignment = { horizontal: 'center', vertical: 'middle' };
            });

            let rn = 5;
            const openVal = firstM[keyOpen] || 0;
            [`01-${String(firstM.monthIdx + 1).padStart(2, '0')}-${yr}`, '-', '-', '-', 'Saldo Awal Periode', openVal, 0, openVal].forEach((v, i) => {
                const c = ws.getCell(rn, i + 1);
                c.value = v; c.font = { name: 'Arial', size: 9, bold: true }; c.border = thin;
                if (i >= 5) c.numFmt = '#,##0';
            });
            rn++;
            monthsScope.forEach(mk => {
                (byMonth[mk]?.[keyEntries] || []).forEach(e => {
                    [fmtTanggalDash(e.tanggal), e.kodeKegiatan || '-', e.kodeRekening || '-', e.noBukti || '-', e.uraian, e.penerimaan || 0, e.pengeluaran || 0, e.saldo || 0].forEach((v, i) => {
                        const c = ws.getCell(rn, i + 1);
                        c.value = v; c.font = { name: 'Arial', size: 9 }; c.border = thin;
                        if (i >= 5) c.numFmt = '#,##0';
                    });
                    rn++;
                });
            });
            ws.mergeCells(rn, 1, rn, 5);
            ws.getCell(rn, 1).value = 'JUMLAH PENUTUPAN';
            ws.getCell(rn, 6).value = { formula: `SUM(F5:F${rn - 1})` };
            ws.getCell(rn, 7).value = { formula: `SUM(G5:G${rn - 1})` };
            ws.getCell(rn, 8).value = { formula: `F${rn}-G${rn}` };
            for (let col = 1; col <= 8; col++) {
                const c = ws.getCell(rn, col);
                c.font = { name: 'Arial', size: 9.5, bold: true }; c.border = thin;
                if (col >= 6) c.numFmt = '#,##0';
            }
            ws.getCell(rn + 3, 2).value = 'Kepala Sekolah'; ws.getCell(rn + 7, 2).value = ks.nama; ws.getCell(rn + 8, 2).value = ks.nip;
            ws.getCell(rn + 3, 6).value = 'Bendahara BOSP'; ws.getCell(rn + 7, 6).value = bend.nama; ws.getCell(rn + 8, 6).value = bend.nip;
        };

        addLedgerSheet('BUKU_BANK', 'BUKU PEMBANTU BANK', 'bankOpen', 'bankEntries');
        addLedgerSheet('BUKU_KAS_TUNAI', 'BUKU PEMBANTU KAS TUNAI', 'tunaiOpen', 'tunaiEntries');
        addLedgerSheet('BUKU_PAJAK', 'BUKU PEMBANTU PAJAK', 'pajakOpen', 'pajakEntries');

        const refMk = selBulan === 'all' ? (workedMonths[workedMonths.length - 1] || `${yr}-01`) : selBulan;
        const mBa = byMonth[refMk] || byMonth[`${yr}-01`];
        const wsBa = wb.addWorksheet('BA_PEMERIKSAAN_KAS', { pageSetup: { paperSize: paperCode, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 1 } });
        wsBa.columns = [{ width: 44 }, { width: 16 }, { width: 8 }, { width: 20 }];
        wsBa.mergeCells('A1:D1'); wsBa.getCell('A1').value = `BERITA ACARA PEMERIKSAAN KAS — ${mBa.monthName.toUpperCase()} ${yr}`;
        wsBa.getCell('A1').font = { name: 'Arial', size: 11, bold: true }; wsBa.getCell('A1').alignment = { horizontal: 'center' };
        const baRows = [
            ['A. Saldo Kas Tunai di Brankas', '', '= Rp', mBa.tunaiClose],
            ['B. Saldo Rekening Koran / Buku Bank', '', '= Rp', mBa.bankClose],
            ['JUMLAH KAS HASIL PEMERIKSAAN (A + B)', '', '= Rp', mBa.tunaiClose + mBa.bankClose],
            ['Saldo Menurut Buku Kas Umum (BKU)', '', '= Rp', mBa.bkuClose],
            ['Selisih Pemeriksaan Kas (NIHIL)', '', '= Rp', Math.abs(mBa.bkuClose - (mBa.tunaiClose + mBa.bankClose))]
        ];
        baRows.forEach((r, idx) => {
            const rn = 4 + idx;
            r.forEach((v, ci) => {
                const c = wsBa.getCell(rn, ci + 1);
                c.value = v; c.font = { name: 'Arial', size: 10, bold: idx >= 2 }; c.border = thin;
                if (ci === 3) c.numFmt = '#,##0';
            });
        });

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Buku_Pembantu_&_BA_Kas_${selBulan}_${yr}.xlsx`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('Workbook Excel 4 Sheet (Buku Bank, Kas Tunai, Pajak & BA Kas) berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel Buku Pembantu: ' + err.message, 'error');
    }
}
