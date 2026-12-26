// ==================== CETAK RESMI F4/A4: PAKET PEMELIHARAAN TERPADU ====================
function _fmtMaintTitle(pkg) {
    const kode = String(pkg?.kodePaket || '').trim();
    const nama = String(pkg?.namaPaket || '').trim();
    if (!kode) return nama || '-';
    if (!nama) return kode;
    return nama.toUpperCase().startsWith(kode.toUpperCase()) ? nama : `${kode} — ${nama}`;
}

function _getMaintMetaHeaderHtml(pkg) {
    const sc = appState.school || {};
    const noBnu = typeof getMaintPkgNoBnu === 'function' ? getMaintPkgNoBnu(pkg) : (pkg.noBukti || '-');
    return `
    <table class="plain" style="margin-bottom:8px; font-size:9pt;">
        <tr>
            <td style="width:120px;">Kode / Nama Paket</td>
            <td style="width:10px;">:</td>
            <td class="bold">${esc(_fmtMaintTitle(pkg))}</td>
            <td style="width:110px;">Tahun Anggaran</td>
            <td style="width:10px;">:</td>
            <td class="bold">${esc(pkg.tahun || sc.tahun || '2027')}</td>
        </tr>
        <tr>
            <td>No. BNU</td><td>:</td><td class="bold" style="font-family:monospace;">${esc(noBnu)}</td>
            <td>Kode Kegiatan</td><td>:</td><td class="bold">${esc(pkg.program || '05.08.01.')}</td>
        </tr>
        <tr>
            <td>Lokasi Pekerjaan</td><td>:</td><td>${esc(pkg.lokasi || '-')}</td>
            <td>Status Paket</td><td>:</td><td>${esc(pkg.status || 'Rencana RAB')}</td>
        </tr>
        <tr>
            <td>Jadwal Pelaksanaan</td><td>:</td><td colspan="4">${esc(fmtDateId(pkg.tglMulai))} s.d. ${esc(fmtDateId(pkg.tglSelesai))}</td>
        </tr>
    </table>`;
}

function _getMaintSignBlockHtml(pkg) {
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const tgl = pkg.tglSelesai || pkg.tglMulai || '';
    return `
    <div class="sig-grid-2" style="margin-top:18px; font-size:9.2pt;">
        <div>
            <div>Mengetahui / Menyetujui,</div>
            <div>Kepala ${esc(sc.sekolah || 'Sekolah')}</div>
            <div class="sig-space"></div>
            <div class="bold underline">${esc(ks.nama)}</div>
            <div>${esc(fmtNip(ks.nip))}</div>
        </div>
        <div>
            <div>${esc(sc.kecamatan || '')}, ${esc(fmtDateId(tgl))}</div>
            <div>Bendahara BOSP</div>
            <div class="sig-space"></div>
            <div class="bold underline">${esc(bend.nama)}</div>
            <div>${esc(fmtNip(bend.nip))}</div>
        </div>
    </div>`;
}

function buildMaintRekapDocHtml(pkg, extraClass = '') {
    if (!pkg) return '<div class="p-6 text-center text-slate-500">Belum ada paket pemeliharaan dipilih.</div>';
    const tot = calcMaintenancePackageTotals(pkg);
    return `
    <div class="doc-page is-portrait ${extraClass}">
        ${buildKopHtml()}
        <div class="doc-title">REKAPITULASI PAKET PEMELIHARAAN SEKOLAH</div>
        <div class="doc-subtitle">PEMISAHAN BELANJA OPERASI DAN BELANJA MODAL — TA ${esc(pkg.tahun || appState.school?.tahun || '2027')}</div>
        ${_getMaintMetaHeaderHtml(pkg)}
        <table class="tbl" style="font-size:9.2pt;">
            <thead>
                <tr>
                    <th style="width:36px;">No</th>
                    <th>Komponen Rincian Biaya</th>
                    <th style="width:130px;">Klasifikasi ARKAS</th>
                    <th style="width:130px;">Jumlah (Rp)</th>
                </tr>
            </thead>
            <tbody>
                <tr><td class="text-center">1</td><td>Upah Tukang / Tenaga Kerja (${(pkg.tukangItems || []).length} baris)</td><td class="text-center">Belanja Operasi</td><td class="text-right">${fmtRp(tot.upahBruto)}</td></tr>
                <tr><td class="text-center">2</td><td>Bahan Bangunan &amp; Barjas — Tabel Barjas (${(pkg.barjasItems || []).length} item)</td><td class="text-center">Belanja Operasi</td><td class="text-right">${fmtRp(tot.barjasTotal)}</td></tr>
                <tr><td class="text-center">3</td><td>Konsumsi Pekerja (${(pkg.konsumsiItems || []).length} baris)</td><td class="text-center">Belanja Operasi</td><td class="text-right">${fmtRp(tot.konsumsiTotal)}</td></tr>
                <tr style="background:#f1f5f9;"><td colspan="3" class="text-right bold">Sub-Total Belanja Operasi (5.1.*)</td><td class="text-right bold">${fmtRp(tot.totalOperasi)}</td></tr>
                <tr><td class="text-center">4</td><td>Peralatan &amp; Aset — Tabel Modal (${(pkg.modalItems || []).length} item)</td><td class="text-center">Belanja Modal (5.2.*)</td><td class="text-right">${fmtRp(tot.modalTotal)}</td></tr>
                <tr style="background:#e2e8f0;"><td colspan="3" class="text-right bold" style="font-size:9.8pt;">TOTAL NILAI PAKET (OPERASI + MODAL)</td><td class="text-right bold" style="font-size:9.8pt;">${fmtRp(tot.grandTotal)}</td></tr>
                ${tot.paguRab > 0 ? `
                <tr><td colspan="3" class="text-right">Pagu Rencana Anggaran (RAB)</td><td class="text-right">${fmtRp(tot.paguRab)}</td></tr>
                <tr><td colspan="3" class="text-right bold">${tot.selisihRab < 0 ? 'Kelebihan dari RAB' : 'Sisa Pagu RAB'}</td><td class="text-right bold">${fmtRp(Math.abs(tot.selisihRab))}</td></tr>` : ''}
            </tbody>
        </table>
        <div class="terbilang-box" style="margin-bottom:10px;">Terbilang: ${esc(terbilangRp(tot.grandTotal))}</div>
        ${pkg.keterangan ? `<div style="font-size:8.8pt; margin-bottom:8px;"><strong>Catatan:</strong> ${esc(pkg.keterangan)}</div>` : ''}
        ${_getMaintSignBlockHtml(pkg)}
    </div>`;
}

function _renderMaintItemPrintRows(items, emptyTxt) {
    if (!items.length) return `<tr><td colspan="7" class="text-center italic">${emptyTxt}</td></tr>`;
    return items.map((it, i) => `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td>${esc(it.nama)}${it.penyedia ? `<div style="font-size:7.6pt; color:#475569;">${esc(it.penyedia)}</div>` : ''}</td>
            <td class="text-center" style="font-size:7.8pt; font-family:monospace;">${esc(it.rekening || '-')}</td>
            <td class="text-center" style="font-family:monospace;">${esc(it.noBukti || '-')}</td>
            <td class="text-center">${esc(it.vol)} ${esc(it.satuan)}</td>
            <td class="text-right">${fmtRp(it.harga, false)}</td>
            <td class="text-right bold">${fmtRp(Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), false)}</td>
        </tr>`).join('');
}

function buildMaintBarjasModalDocHtml(pkg, extraClass = '') {
    if (!pkg) return '';
    const tot = calcMaintenancePackageTotals(pkg);
    return `
    <div class="doc-page is-portrait ${extraClass}">
        ${buildKopHtml()}
        <div class="doc-title">LAMPIRAN RINCIAN BAHAN BANGUNAN &amp; BARJAS</div>
        <div class="doc-subtitle">${esc(_fmtMaintTitle(pkg))} &mdash; BELANJA OPERASI (TABEL BARJAS)</div>
        ${_getMaintMetaHeaderHtml(pkg)}

        <table class="tbl" style="font-size:8.5pt;">
            <thead>
                <tr>
                    <th style="width:28px;">No</th>
                    <th>Nama Bahan / Barang / Jasa</th>
                    <th style="width:94px;">Rekening</th>
                    <th style="width:60px;">BNU</th>
                    <th style="width:68px;">Vol</th>
                    <th style="width:76px;">Harga Sat</th>
                    <th style="width:86px;">Jumlah (Rp)</th>
                </tr>
            </thead>
            <tbody>
                ${_renderMaintItemPrintRows(pkg.barjasItems || [], 'Tidak ada rincian bahan / barjas pada paket ini.')}
                <tr style="background:#f1f5f9;"><td colspan="6" class="text-right bold">Total Rincian Bahan / Barjas (Operasi)</td><td class="text-right bold">${fmtRp(tot.barjasTotal, false)}</td></tr>
            </tbody>
        </table>
        <div class="terbilang-box" style="margin-bottom:8px;">Terbilang: ${esc(terbilangRp(tot.barjasTotal))}</div>
        ${_getMaintSignBlockHtml(pkg)}
    </div>`;
}

function buildMaintModalDocHtml(pkg, extraClass = '') {
    if (!pkg) return '';
    const tot = calcMaintenancePackageTotals(pkg);
    return `
    <div class="doc-page is-portrait ${extraClass}">
        ${buildKopHtml()}
        <div class="doc-title">LAMPIRAN RINCIAN PERALATAN &amp; ASET (BELANJA MODAL)</div>
        <div class="doc-subtitle">${esc(_fmtMaintTitle(pkg))} &mdash; BELANJA MODAL 5.2.* (TABEL MODAL)</div>
        ${_getMaintMetaHeaderHtml(pkg)}

        <table class="tbl" style="font-size:8.5pt;">
            <thead>
                <tr>
                    <th style="width:28px;">No</th>
                    <th>Nama Barang Modal / Aset</th>
                    <th style="width:94px;">Rekening</th>
                    <th style="width:60px;">BNU</th>
                    <th style="width:68px;">Vol</th>
                    <th style="width:76px;">Harga Sat</th>
                    <th style="width:86px;">Jumlah (Rp)</th>
                </tr>
            </thead>
            <tbody>
                ${_renderMaintItemPrintRows(pkg.modalItems || [], 'Tidak ada belanja modal terkait pada paket ini.')}
                <tr style="background:#f1f5f9;"><td colspan="6" class="text-right bold">Total Belanja Modal (5.2.*)</td><td class="text-right bold">${fmtRp(tot.modalTotal, false)}</td></tr>
            </tbody>
        </table>
        <div class="terbilang-box" style="margin-bottom:8px;">Terbilang: ${esc(terbilangRp(tot.modalTotal))}</div>
        ${_getMaintSignBlockHtml(pkg)}
    </div>`;
}

function buildMaintTukangDocHtml(pkg, extraClass = '') {
    if (!pkg) return '';
    const tot = calcMaintenancePackageTotals(pkg);
    const items = pkg.tukangItems || [];
    const activeDates = typeof getMaintActiveCheckDates === 'function' ? getMaintActiveCheckDates(pkg) : [];
    const hasDates = activeDates.length > 0;
    const compactFont = activeDates.length > 16 ? '7.2pt' : (activeDates.length > 10 ? '7.9pt' : '8.4pt');
    const dayColW = activeDates.length > 16 ? '18px' : (activeDates.length > 10 ? '21px' : '25px');

    const totalCols = 3 + (hasDates ? activeDates.length : 0) + 7;
    const rows = items.length ? items.map((r, i) => {
        const no = i + 1;
        const odd = no % 2 === 1;
        const dSet = new Set(typeof getMaintTukangEffectiveDates === 'function' ? getMaintTukangEffectiveDates(r, pkg) : []);
        const effVol = Array.isArray(r.hadirDates) ? dSet.size : (Number(r.vol) || 0);
        const bruto = Math.round(effVol * (Number(r.tarif) || 0));
        const pph = Math.round(bruto * ((Number(r.pphPersen) || 0) / 100));
        const dateCells = hasDates
            ? activeDates.map(d => `<td class="text-center" style="padding:2px 1px; font-weight:${dSet.has(d) ? 'bold' : 'normal'};">${dSet.has(d) ? '✓' : '-'}</td>`).join('')
            : '';
        return `
        <tr>
            <td class="text-center">${no}</td>
            <td class="bold">${esc(r.nama)}</td>
            <td class="text-center">${esc(r.keahlian || '-')}</td>
            ${dateCells}
            <td class="text-center bold" style="white-space:nowrap;">${effVol} Hari</td>
            <td class="text-right">${fmtRp(r.tarif, false)}</td>
            <td class="text-right">${fmtRp(bruto, false)}</td>
            <td class="text-right">${fmtRp(pph, false)}</td>
            <td class="text-right bold">${fmtRp(bruto - pph, false)}</td>
            <td class="ttd-l"><div style="height:32px;">${odd ? no + '.' : ''}</div></td>
            <td class="ttd-r"><div style="height:32px;">${!odd ? no + '.' : ''}</div></td>
        </tr>`;
    }).join('') : `<tr><td colspan="${totalCols}" class="text-center italic">Belum ada rincian upah tukang pada paket ini.</td></tr>`;

    const theadHtml = hasDates ? `
        <thead>
            <tr>
                <th rowspan="2" style="width:26px;">No</th>
                <th rowspan="2" style="min-width:115px;">Nama Tukang / Pekerja</th>
                <th rowspan="2" style="min-width:90px;">Keahlian / Peran</th>
                <th colspan="${activeDates.length}">Daftar Hadir (Tanggal)</th>
                <th rowspan="2" style="width:46px;">Jml</th>
                <th rowspan="2" style="width:68px;">Upah/Hari</th>
                <th rowspan="2" style="width:72px;">Bruto (Rp)</th>
                <th rowspan="2" style="width:46px;">PPh 21</th>
                <th rowspan="2" style="width:74px;">Diterima (Rp)</th>
                <th rowspan="2" colspan="2" style="width:112px;">Tanda Tangan</th>
            </tr>
            <tr>
                ${activeDates.map(d => `<th style="width:${dayColW}; padding:2px 1px;">${d}</th>`).join('')}
            </tr>
        </thead>` : `
        <thead>
            <tr>
                <th style="width:28px;">No</th>
                <th>Nama Tukang / Pekerja</th>
                <th>Keahlian / Peran</th>
                <th style="width:62px;">Jml Hari</th>
                <th style="width:74px;">Upah/Hari</th>
                <th style="width:78px;">Bruto (Rp)</th>
                <th style="width:52px;">PPh 21</th>
                <th style="width:80px;">Diterima (Rp)</th>
                <th colspan="2" style="width:118px;">Tanda Tangan</th>
            </tr>
        </thead>`;
    const sumLabelSpan = 3 + (hasDates ? activeDates.length : 0) + 2;

    return `
    <div class="doc-page is-landscape ${extraClass}" style="page:landscape-page; font-size:8.6pt; padding:9mm 10mm;">
        ${buildKopHtml()}
        <div class="doc-title">DAFTAR PENERIMAAN UPAH TUKANG / TENAGA KERJA PEMELIHARAAN</div>
        <div class="doc-subtitle">${esc(_fmtMaintTitle(pkg))}</div>
        ${_getMaintMetaHeaderHtml(pkg)}
        <table class="tbl" style="font-size:${compactFont}; width:100%;">
            ${theadHtml}
            <tbody>
                ${rows}
                <tr style="background:#f8fafc;">
                    <td colspan="${sumLabelSpan}" class="text-center bold">JUMLAH</td>
                    <td class="text-right bold">${fmtRp(tot.upahBruto, false)}</td>
                    <td class="text-right bold">${fmtRp(tot.upahPajak, false)}</td>
                    <td class="text-right bold">${fmtRp(tot.upahNetto, false)}</td>
                    <td colspan="2"></td>
                </tr>
            </tbody>
        </table>
        <div class="terbilang-box" style="margin-bottom:8px;">Terbilang: ${esc(terbilangRp(tot.upahNetto))}</div>
        <div class="sig-grid-2" style="margin-top:10px; font-size:8.9pt;">
            <div>
                <div>Mengetahui / Menyetujui,</div>
                <div>Kepala ${esc(appState.school?.sekolah || 'Sekolah')}</div>
                <div class="sig-space" style="height:40px;"></div>
                <div class="bold underline">${esc(getKepalaSekolahForPrint().nama)}</div>
                <div>${esc(fmtNip(getKepalaSekolahForPrint().nip))}</div>
            </div>
            <div>
                <div>${esc(appState.school?.kecamatan || '')}, ${esc(fmtDateId(pkg.tglSelesai || pkg.tglMulai || ''))}</div>
                <div>Bendahara BOSP</div>
                <div class="sig-space" style="height:40px;"></div>
                <div class="bold underline">${esc(getBendaharaForPrint().nama)}</div>
                <div>${esc(fmtNip(getBendaharaForPrint().nip))}</div>
            </div>
        </div>
    </div>`;
}

function buildMaintHadirDocHtml(pkg, extraClass = '') {
    if (!pkg) return '';
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const items = pkg.tukangItems || [];
    const noBnu = typeof getMaintPkgNoBnu === 'function' ? getMaintPkgNoBnu(pkg) : (pkg.noBukti || '-');
    const activeDates = typeof getMaintActiveCheckDates === 'function' ? getMaintActiveCheckDates(pkg) : [];
    const cols = activeDates.length ? activeDates : Array.from({ length: 31 }, (_, i) => i + 1);
    const dtM = parseIsoDateLocal(pkg.tglMulai);
    const blnLabel = dtM ? `${NAMA_BULAN[dtM.getMonth()]} ${dtM.getFullYear()}` : (pkg.tahun || sc.tahun || '2026');
    const fontSz = cols.length > 20 ? '7.5pt' : (cols.length > 12 ? '8.2pt' : '9pt');
    const dayW = cols.length > 20 ? '19px' : (cols.length > 12 ? '24px' : '32px');

    const rowsHtml = items.length ? items.map((r, i) => {
        const dSet = new Set(typeof getMaintTukangEffectiveDates === 'function' ? getMaintTukangEffectiveDates(r, pkg) : []);
        return `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td class="bold">${esc(r.nama)}</td>
            <td class="text-center">${esc(r.keahlian || 'Tukang')}</td>
            ${cols.map(d => `<td class="text-center" style="padding:4px 1px; font-weight:${dSet.has(d) ? 'bold' : 'normal'};">${dSet.has(d) ? '✓' : ''}</td>`).join('')}
            <td class="text-center bold">${dSet.size} Hari</td>
        </tr>`;
    }).join('') : `<tr><td colspan="${cols.length + 4}" class="text-center italic">Belum ada data tukang / pekerja pada paket ini.</td></tr>`;

    return `
    <div class="doc-page is-landscape ${extraClass}" style="page:landscape-page; font-size:9pt; padding:10mm 11mm;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:12.5pt;">DAFTAR HADIR TUKANG DAN PEKERJA</div>
        <div class="doc-subtitle" style="margin-bottom:4px;">${esc(_fmtMaintTitle(pkg))}</div>
        <div class="text-center" style="font-size:9pt; margin-bottom:10px;">
            Bulan : <strong>${esc(blnLabel)}</strong> &nbsp;|&nbsp; No. BNU : <strong style="font-family:monospace;">${esc(noBnu)}</strong> &nbsp;|&nbsp; Lokasi : <strong>${esc(pkg.lokasi || '-')}</strong>
        </div>
        <table class="tbl" style="font-size:${fontSz}; width:100%;">
            <thead>
                <tr style="background:#f1f5f9;">
                    <th rowspan="2" style="width:32px;">No.</th>
                    <th rowspan="2" style="min-width:155px;">Nama</th>
                    <th rowspan="2" style="min-width:120px;">Jabatan</th>
                    <th colspan="${cols.length}">Tanggal</th>
                    <th rowspan="2" style="width:60px;">Jml Hadir</th>
                </tr>
                <tr style="background:#f8fafc;">
                    ${cols.map(d => `<th style="width:${dayW}; padding:3px 1px;">${d}</th>`).join('')}
                </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
        </table>
        <div class="sig-right" style="margin-top:20px; font-size:9.2pt;">
            <div style="width:36%; text-align:center;">
                <div>${esc(sc.kecamatan || sc.kota || '')}, ${esc(fmtDateId(pkg.tglSelesai || pkg.tglMulai || ''))}</div>
                <div>Kepala Sekolah</div>
                <div class="sig-space" style="height:46px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div>${esc(fmtNip(ks.nip))}</div>
            </div>
        </div>
    </div>`;
}

function buildMaintFotoDocHtml(pkg, extraClass = '') {
    if (!pkg) return '';
    const photos = pkg.photos || [];
    const cnt = photos.length;
    let bodyHtml = '';

    if (cnt === 0) {
        bodyHtml = `<div style="border:1px dashed #64748b; padding:36px; text-align:center; font-style:italic;">Belum ada foto dokumentasi yang diunggah.</div>`;
    } else if (cnt === 1) {
        bodyHtml = `
        <div style="display:flex; justify-content:center; width:100%; margin-bottom:10px;">
            <div class="doc-photo-card" style="width:78%; max-width:520px;">
                <div class="doc-photo-slot" style="height:360px; padding:8px;">
                    <img src="${esc(photos[0].dataUrl)}" alt="Foto dokumentasi 1" class="fit-contain">
                </div>
            </div>
        </div>`;
    } else {
        const slotH = cnt === 2 ? 260 : (cnt <= 4 ? 225 : 195);
        const cards = photos.map((ph, idx) => {
            const isOddLast = (cnt % 2 === 1) && (idx === cnt - 1);
            const cardStyle = isOddLast ? 'grid-column:1 / -1; width:calc(50% - 4px); margin:0 auto;' : '';
            return `
            <div class="doc-photo-card" style="${cardStyle}">
                <div class="doc-photo-slot" style="height:${slotH}px; padding:6px;">
                    <img src="${esc(ph.dataUrl)}" alt="Foto dokumentasi ${idx + 1}" class="fit-contain">
                </div>
            </div>`;
        }).join('');
        bodyHtml = `<div class="doc-photo-grid-2">${cards}</div>`;
    }

    return `
    <div class="doc-page is-portrait ${extraClass}">
        ${buildKopHtml()}
        <div class="doc-title">LAMPIRAN FOTO DOKUMENTASI PEMELIHARAAN</div>
        <div class="doc-subtitle">${esc(_fmtMaintTitle(pkg))}</div>
        ${_getMaintMetaHeaderHtml(pkg)}
        ${bodyHtml}
        ${_getMaintSignBlockHtml(pkg)}
    </div>`;
}

function renderMaintActivePrintSheets() {
    const pkg = getActiveMaintPkg();
    const wrap = (html, orient) => {
        const cls = (appState.paperSize || 'F4').toLowerCase();
        return `<div class="preview-paper ${cls} ${orient}">${html}</div>`;
    };
    const r = document.getElementById('render-maint-rekap-single');
    const b = document.getElementById('render-maint-barjas-single');
    const m = document.getElementById('render-maint-modal-single');
    const t = document.getElementById('render-maint-tukang-single');
    const h = document.getElementById('render-maint-hadir-single');
    const f = document.getElementById('render-maint-foto-single');
    if (r) r.innerHTML = wrap(buildMaintRekapDocHtml(pkg), 'portrait');
    if (b) b.innerHTML = wrap(buildMaintBarjasModalDocHtml(pkg), 'portrait');
    if (m) m.innerHTML = wrap(buildMaintModalDocHtml(pkg), 'portrait');
    if (t) t.innerHTML = wrap(buildMaintTukangDocHtml(pkg), 'landscape');
    if (h) h.innerHTML = wrap(buildMaintHadirDocHtml(pkg), 'landscape');
    if (f) f.innerHTML = wrap(buildMaintFotoDocHtml(pkg), 'portrait');
}

function printCurrentMaintSheet() {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Belum ada paket pemeliharaan dipilih.', 'error'); return; }
    const s = appState.activeMaintSheet || 'rekap';
    if (s === 'barjas') executePrintDirect(buildMaintBarjasModalDocHtml(pkg), 'portrait', `Rincian Bahan Barjas ${pkg.kodePaket}`);
    else if (s === 'modal') executePrintDirect(buildMaintModalDocHtml(pkg), 'portrait', `Rincian Belanja Modal ${pkg.kodePaket}`);
    else if (s === 'tukang') executePrintDirect(buildMaintTukangDocHtml(pkg), 'landscape', `Upah Tukang ${pkg.kodePaket}`);
    else if (s === 'hadir') executePrintDirect(buildMaintHadirDocHtml(pkg), 'landscape', `Daftar Hadir Tukang ${pkg.kodePaket}`);
    else if (s === 'foto') executePrintDirect(buildMaintFotoDocHtml(pkg), 'portrait', `Foto Dokumentasi ${pkg.kodePaket}`);
    else executePrintDirect(buildMaintRekapDocHtml(pkg), 'portrait', `Rekap Paket ${pkg.kodePaket}`);
}

function printFullMaintPackage() {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Belum ada paket pemeliharaan dipilih.', 'error'); return; }
    const parts = [
        buildMaintRekapDocHtml(pkg, 'print-page-break'),
        buildMaintBarjasModalDocHtml(pkg, 'print-page-break')
    ];
    if ((pkg.modalItems || []).length > 0) {
        parts.push(buildMaintModalDocHtml(pkg, 'print-page-break'));
    }
    parts.push(
        buildMaintTukangDocHtml(pkg, 'print-page-break'),
        buildMaintHadirDocHtml(pkg, 'print-page-break'),
        buildMaintFotoDocHtml(pkg)
    );
    executePrintDirect(parts.join(''), 'mixed', `Paket Pemeliharaan Lengkap ${pkg.kodePaket}`);
    toast('Cetak Paket Lengkap dibuka: Rekap, Bahan/Barjas' + ((pkg.modalItems || []).length > 0 ? ', Belanja Modal' : '') + ' & Foto = Portrait; Upah & Daftar Hadir Tukang = Landscape.', 'info');
}
