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

function _maintAngkaKeKata(n) {
    const num = Math.max(0, Math.round(Number(n) || 0));
    if (typeof terbilang === 'function') {
        const raw = String(terbilang(num) || '').trim();
        if (raw) return raw.replace(/\b\w/g, ch => ch.toUpperCase());
    }
    const dasar = ['Nol', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
    if (num < 12) return dasar[num];
    if (num < 20) return `${dasar[num - 10]} Belas`;
    if (num < 100) return `${dasar[Math.floor(num / 10)]} Puluh${num % 10 ? ' ' + dasar[num % 10] : ''}`;
    return String(num);
}

function _getMaintSpkSchoolCode() {
    const cfgCode = String(appState.transporConfig?.kodeSekolahSurat || '').trim();
    if (cfgCode) return cfgCode.toUpperCase();
    const nm = String(appState.school?.sekolah || 'SDN').toUpperCase().replace(/^SD\s+NEGERI\s+/i, '').replace(/^SDN\s+/i, '').trim();
    return `SDN-${nm.replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'SEK'}`;
}

function _getMaintSpkPrefix() {
    const scName = String(appState.school?.sekolah || '').toUpperCase();
    if (/\b(SMP|MTS)\b/.test(scName)) return '421.3';
    if (/\b(TK|PAUD|RA)\b/.test(scName)) return '421.1';
    return '421.2';
}

function _computeMaintSpkDateIso(pkg) {
    const tglM = String(pkg?.tglMulai || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(tglM)) {
        if (typeof findPreviousWorkingDay === 'function') return findPreviousWorkingDay(tglM, 1);
        return tglM;
    }
    return `${pkg?.tahun || appState.school?.tahun || '2026'}-01-10`;
}

function _computeMaintSpkSeqNum(pkg) {
    const list = typeof getMaintPackages === 'function' ? getMaintPackages() : [];
    const idx = list.findIndex(p => p.id === pkg?.id);
    return String((idx >= 0 ? idx : 0) + 1).padStart(3, '0');
}

function _computeMaintSpkSignature(pkg) {
    const tuk = (pkg?.tukangItems || []).map(it => {
        const dCnt = Array.isArray(it.hadirDates) ? it.hadirDates.length : (Number(it.vol) || 0);
        return `${it.nama}|${it.keahlian}|${dCnt}|${it.tarif}`;
    }).join(';');
    return `${pkg?.kodePaket}|${pkg?.namaPaket}|${pkg?.lokasi}|${pkg?.tglMulai}|${pkg?.tglSelesai}|${pkg?.tahun}|${tuk}`;
}

function _computeMaintEffectiveWorkDays(pkg) {
    const activeDates = typeof getMaintActiveCheckDates === 'function' ? getMaintActiveCheckDates(pkg) : [];
    if (activeDates.length > 0) return activeDates.length;
    const maxVol = (pkg?.tukangItems || []).reduce((mx, it) => Math.max(mx, Math.round(Number(it.vol) || 0)), 0);
    if (maxVol > 0) return maxVol;
    const d1 = parseIsoDateLocal(pkg?.tglMulai);
    const d2 = parseIsoDateLocal(pkg?.tglSelesai);
    if (d1 && d2 && d2 >= d1) {
        return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) + 1);
    }
    return 5;
}

function buildSmartMaintSpkData(pkg, pihak2IdxOverride = null) {
    const sc = appState.school || {};
    const items = Array.isArray(pkg?.tukangItems) ? pkg.tukangItems : [];
    const pickIdx = (typeof pihak2IdxOverride === 'number' && pihak2IdxOverride >= 0 && pihak2IdxOverride < items.length)
        ? pihak2IdxOverride
        : 0;
    const leadTukang = items[pickIdx] || null;
    const tglSpkIso = _computeMaintSpkDateIso(pkg);
    const rom = typeof toRomanMonth === 'function' ? toRomanMonth(tglSpkIso) : 'I';
    const yr = String(tglSpkIso || pkg?.tahun || sc.tahun || '2026').slice(0, 4);
    const seq = _computeMaintSpkSeqNum(pkg);
    const nomorSpk = `${_getMaintSpkPrefix()}/SPK-${seq}/${_getMaintSpkSchoolCode()}/${rom}/${yr}`;

    const cleanNamaPaket = String(pkg?.namaPaket || 'Pemeliharaan Ringan Sarana & Prasarana Sekolah')
        .replace(/^PKT-\d+\s*[—–-]\s*/i, '')
        .trim() || 'Pemeliharaan Sarana & Prasarana Sekolah';

    const jmlHariKerja = _computeMaintEffectiveWorkDays(pkg);
    const tglMulaiStr = pkg?.tglMulai ? fmtDateId(pkg.tglMulai, false) : '-';
    const tglSelesaiStr = pkg?.tglSelesai ? fmtDateId(pkg.tglSelesai, false) : tglMulaiStr;
    const waktuPelaksanaan = `${jmlHariKerja} (${_maintAngkaKeKata(jmlHariKerja)}) Hari Kerja, tanggal ${tglMulaiStr} s.d. ${tglSelesaiStr}`;

    const lokasiPekerjaan = pkg?.lokasi && !String(pkg.lokasi).toUpperCase().includes(String(sc.sekolah || '').toUpperCase())
        ? `${sc.sekolah || 'Sekolah'}, ${pkg.lokasi}`
        : (pkg?.lokasi || sc.alamat || sc.sekolah || '-');

    const rows = items.length > 0
        ? items.map(it => {
            const dates = typeof getMaintTukangEffectiveDates === 'function' ? getMaintTukangEffectiveDates(it, pkg) : [];
            const effVol = Array.isArray(it.hadirDates) ? dates.length : Math.max(1, Math.round(Number(it.vol) || 1));
            const roleTxt = String(it.keahlian || 'Pekerjaan Pemeliharaan').trim();
            const namaTxt = String(it.nama || '').trim();
            const uraian = namaTxt
                ? `${roleTxt} — ${cleanNamaPaket} (${namaTxt})`
                : `${roleTxt} — ${cleanNamaPaket}`;
            return {
                uraian,
                vol: effVol,
                satuan: 'Hari',
                tarif: Math.round(Number(it.tarif) || 0)
            };
        })
        : [{ uraian: cleanNamaPaket, vol: jmlHariKerja, satuan: 'Hari', tarif: 150000 }];

    const alamatDefault = [sc.kecamatan ? `Kec. ${sc.kecamatan}` : '', sc.kota ? `Kab. ${sc.kota}` : ''].filter(Boolean).join(', ') || '-';
    const prevSpk = pkg?.spk && typeof pkg.spk === 'object' ? pkg.spk : {};

    return {
        nomorSpk,
        tanggalSpkIso: tglSpkIso,
        pihak2Index: pickIdx,
        pihak2Nama: leadTukang?.nama || prevSpk.pihak2Nama || '[Nama Lengkap Tukang / Pekerja]',
        pihak2Nik: prevSpk.pihak2Nik || '-',
        pihak2Keahlian: leadTukang?.keahlian || 'Tukang Bangunan / Pemeliharaan Sarana Sekolah',
        pihak2Alamat: prevSpk.pihak2Alamat || alamatDefault,
        pihak2Hp: prevSpk.pihak2Hp || '-',
        namaPekerjaan: cleanNamaPaket,
        lokasiPekerjaan,
        waktuPelaksanaan,
        sumberDana: `Dana BOSP / RKAS Tahun Anggaran ${pkg?.tahun || sc.tahun || '2026'}`,
        rows,
        ketentuan: [
            'Pihak Kedua wajib melaksanakan seluruh pekerjaan dengan baik, rapi, dan sesuai jangka waktu yang telah ditetapkan.',
            'Bahan/material pemeliharaan disediakan oleh Pihak Pertama (Sekolah) sesuai kebutuhan pekerjaan.',
            'Pembayaran upah kerja dilakukan oleh Pihak Pertama sesuai daftar hadir dan hasil pemeriksaan pekerjaan yang diterima dengan baik.',
            'Hal-hal lain yang belum diatur dalam Surat Perintah Kerja ini akan diselesaikan secara musyawarah mufakat.'
        ],
        penutup: 'Demikian Surat Perintah Kerja (SPK) ini dibuat untuk dilaksanakan dengan penuh rasa tanggung jawab.',
        autoGenerated: true,
        _syncedSignature: _computeMaintSpkSignature(pkg)
    };
}

function ensureMaintSpkData(pkg) {
    if (!pkg) return null;
    const sig = _computeMaintSpkSignature(pkg);
    if (!pkg.spk || typeof pkg.spk !== 'object' || !Array.isArray(pkg.spk.rows)) {
        pkg.spk = buildSmartMaintSpkData(pkg);
        return pkg.spk;
    }
    if (pkg.spk.autoGenerated && pkg.spk._syncedSignature && pkg.spk._syncedSignature !== sig) {
        const preservedNik = pkg.spk.pihak2Nik;
        const preservedAlamat = pkg.spk.pihak2Alamat;
        const preservedHp = pkg.spk.pihak2Hp;
        const preservedIdx = pkg.spk.pihak2Index;
        pkg.spk = buildSmartMaintSpkData(pkg, preservedIdx);
        if (preservedNik && preservedNik !== '-') pkg.spk.pihak2Nik = preservedNik;
        if (preservedAlamat) pkg.spk.pihak2Alamat = preservedAlamat;
        if (preservedHp && preservedHp !== '-') pkg.spk.pihak2Hp = preservedHp;
    }
    return pkg.spk;
}

function buildMaintSpkDocHtml(pkg, extraClass = '', editable = false) {
    if (!pkg) return '<div class="p-6 text-center text-slate-500">Belum ada paket pemeliharaan dipilih.</div>';
    const spk = ensureMaintSpkData(pkg);
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const ce = (field) => editable ? ` contenteditable="true" onblur="saveMaintSpkInlineField('${field}', this.innerText)"` : '';
    const rows = Array.isArray(spk.rows) ? spk.rows : [];
    const totalUpah = rows.reduce((s, r) => s + Math.round((Number(r.vol) || 0) * (Number(r.tarif) || 0)), 0);
    const tglStr = fmtDateId(spk.tanggalSpkIso || pkg.tglMulai || '', false);
    const kec = sc.kecamatan || sc.kota || '';

    const rowsHtml = rows.length ? rows.map((r, i) => {
        const jml = Math.round((Number(r.vol) || 0) * (Number(r.tarif) || 0));
        return `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td${editable ? ` contenteditable="true" onblur="updateMaintSpkRowCell(${i},'uraian',this.innerText)"` : ''}>${esc(r.uraian)}</td>
            <td class="text-center" style="white-space:nowrap;"${editable ? ` contenteditable="true" onblur="updateMaintSpkRowCell(${i},'vol',this.innerText)"` : ''}>${esc(r.vol)} ${esc(r.satuan || 'Hari')}</td>
            <td class="text-right" style="white-space:nowrap;"${editable ? ` contenteditable="true" onblur="updateMaintSpkRowCell(${i},'tarif',this.innerText)"` : ''}>${fmtRp(r.tarif, false)}</td>
            <td class="text-right bold" style="white-space:nowrap;">${fmtRp(jml, false)}</td>
        </tr>`;
    }).join('') : '<tr><td colspan="5" class="text-center italic">Belum ada rincian pekerjaan tukang.</td></tr>';

    const rowControls = editable ? `
        <div class="no-print" style="display:flex; gap:6px; margin:6px 0 8px 0; font-family:Inter,sans-serif;">
            <button type="button" onclick="addMaintSpkRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:11px; font-weight:700; cursor:pointer;">+ Tambah Uraian Pekerjaan</button>
            <button type="button" onclick="removeLastMaintSpkRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #fecdd3; background:#fff1f2; color:#be123c; font-size:11px; font-weight:700; cursor:pointer;">&minus; Hapus Baris Terakhir</button>
        </div>` : '';

    const ketentuanList = Array.isArray(spk.ketentuan) ? spk.ketentuan : [];
    const ketentuanHtml = ketentuanList.map((kt, idx) => `
        <tr>
            <td style="width:20px; vertical-align:top;">${idx + 1}.</td>
            <td style="text-align:justify;"${editable ? ` contenteditable="true" onblur="updateMaintSpkKetentuan(${idx}, this.innerText)"` : ''}>${esc(kt)}</td>
        </tr>`).join('');

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:10pt; line-height:1.42;">
        <!--SPK_KOP_START-->${buildKopHtml()}<!--SPK_KOP_END-->
        <div class="doc-title" style="margin-bottom:2px; font-size:12pt;">SURAT PERINTAH KERJA (SPK)</div>
        <div class="doc-subtitle" style="margin-bottom:12px; font-size:10pt;">Nomor : <span${ce('nomorSpk')}>${esc(spk.nomorSpk)}</span></div>

        <div style="margin-bottom:6px;">Yang bertanda tangan di bawah ini:</div>
        <table class="plain" style="margin-bottom:6px; font-size:10pt;">
            <tr><td style="width:145px;">Nama</td><td style="width:14px;">:</td><td class="bold">${esc(ks.nama)}</td></tr>
            <tr><td>NIP</td><td>:</td><td>${esc(fmtNip(ks.nip).replace(/^NIP\.?\s*/i, '') || '-')}</td></tr>
            <tr><td>Jabatan</td><td>:</td><td>Kepala ${esc(sc.sekolah || 'Sekolah')}</td></tr>
            <tr><td>Alamat</td><td>:</td><td>${esc(sc.alamat || '-')}</td></tr>
        </table>
        <div style="text-align:justify; margin-bottom:8px;">
            Selanjutnya disebut sebagai <strong>PIHAK PERTAMA</strong> (Pemberi Kerja), dengan ini memberikan perintah kerja kepada:
        </div>

        <table class="plain" style="margin-bottom:6px; font-size:10pt;">
            <tr><td style="width:145px;">Nama</td><td style="width:14px;">:</td><td class="bold"${ce('pihak2Nama')}>${esc(spk.pihak2Nama)}</td></tr>
            <tr><td>NIK / No. KTP</td><td>:</td><td${ce('pihak2Nik')}>${esc(spk.pihak2Nik || '-')}</td></tr>
            <tr><td>Pekerjaan / Keahlian</td><td>:</td><td${ce('pihak2Keahlian')}>${esc(spk.pihak2Keahlian)}</td></tr>
            <tr><td>Alamat</td><td>:</td><td${ce('pihak2Alamat')}>${esc(spk.pihak2Alamat || '-')}</td></tr>
            <tr><td>No. HP / WhatsApp</td><td>:</td><td${ce('pihak2Hp')}>${esc(spk.pihak2Hp || '-')}</td></tr>
        </table>
        <div style="text-align:justify; margin-bottom:8px;">
            Selanjutnya disebut sebagai <strong>PIHAK KEDUA</strong> (Pelaksana Pekerjaan), untuk melaksanakan pekerjaan pemeliharaan sarana dan prasarana sekolah dengan rincian sebagai berikut:
        </div>

        <table class="plain" style="margin-bottom:10px; font-size:10pt;">
            <tr><td style="width:145px;">Nama Pekerjaan</td><td style="width:14px;">:</td><td class="bold"${ce('namaPekerjaan')}>${esc(spk.namaPekerjaan)}</td></tr>
            <tr><td>Lokasi Pekerjaan</td><td>:</td><td${ce('lokasiPekerjaan')}>${esc(spk.lokasiPekerjaan)}</td></tr>
            <tr><td>Waktu Pelaksanaan</td><td>:</td><td${ce('waktuPelaksanaan')}>${esc(spk.waktuPelaksanaan)}</td></tr>
            <tr><td>Sumber Dana</td><td>:</td><td${ce('sumberDana')}>${esc(spk.sumberDana)}</td></tr>
        </table>

        <table class="tbl" style="font-size:9.3pt; margin-bottom:6px;">
            <thead>
                <tr>
                    <th style="width:30px;">No</th>
                    <th>Uraian Pekerjaan Pemeliharaan</th>
                    <th style="width:86px;">Volume / Hari</th>
                    <th style="width:94px;">Upah Satuan (Rp)</th>
                    <th style="width:102px;">Jumlah Upah (Rp)</th>
                </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
        </table>
        ${rowControls}

        <div style="margin:6px 0 10px 0; font-size:10pt;">
            <strong>Total Nilai Upah &nbsp;: &nbsp;${esc(fmtRp(totalUpah))},- (${esc(terbilangRp(totalUpah))})</strong>
        </div>

        <div class="bold" style="margin-bottom:4px;">Ketentuan Pelaksanaan:</div>
        <table class="plain" style="margin-bottom:8px; font-size:9.8pt;">
            ${ketentuanHtml}
        </table>

        <div style="text-align:justify; margin-bottom:14px;"${ce('penutup')}>${esc(spk.penutup)}</div>

        <!--SPK_SIG_START--><div class="sig-grid-2" style="margin-top:16px; font-size:10pt;">
            <div>
                <div style="margin-bottom:4px;">&nbsp;</div>
                <div class="bold">PIHAK KEDUA</div>
                <div>Pelaksana Pekerjaan,</div>
                <div class="sig-space" style="height:50px;"></div>
                <div class="bold underline">${esc(spk.pihak2Nama)}</div>
                <div style="font-size:9pt;">${esc(spk.pihak2Keahlian)}</div>
            </div>
            <div>
                <div style="margin-bottom:4px;">${esc(kec)}, ${esc(tglStr)}</div>
                <div class="bold">PIHAK PERTAMA</div>
                <div>Kepala ${esc(sc.sekolah || 'Sekolah')},</div>
                <div class="sig-space" style="height:50px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div>${esc(fmtNip(ks.nip))}</div>
            </div>
        </div><!--SPK_SIG_END-->
    </div>`;
}

function renderMaintSpkSheet() {
    const pkg = getActiveMaintPkg();
    const el = document.getElementById('render-maint-spk-single');
    if (!el) return;
    if (!pkg) {
        el.innerHTML = '<div class="p-6 text-center bg-white rounded-xl text-xs text-slate-500">Belum ada paket pemeliharaan dipilih.</div>';
        return;
    }
    const spk = ensureMaintSpkData(pkg);
    const setVal = (id, v) => { const inp = document.getElementById(id); if (inp && document.activeElement !== inp) inp.value = v ?? ''; };
    setVal('mspk-nomor', spk.nomorSpk);
    setVal('mspk-tanggal', spk.tanggalSpkIso);
    setVal('mspk-nik', spk.pihak2Nik);
    setVal('mspk-hp', spk.pihak2Hp);
    setVal('mspk-alamat', spk.pihak2Alamat);

    const sel = document.getElementById('mspk-pihak2-select');
    if (sel) {
        const items = Array.isArray(pkg.tukangItems) ? pkg.tukangItems : [];
        if (items.length > 0) {
            sel.innerHTML = items.map((it, idx) => `<option value="${idx}" ${idx === (spk.pihak2Index || 0) ? 'selected' : ''}>${esc(it.nama)} (${esc(it.keahlian || 'Tukang')})</option>`).join('');
            sel.disabled = false;
        } else {
            sel.innerHTML = '<option value="0">(Belum ada data tukang di paket)</option>';
            sel.disabled = true;
        }
    }

    const cls = (appState.paperSize || 'F4').toLowerCase();
    el.innerHTML = `<div class="preview-paper ${cls} portrait">${buildMaintSpkDocHtml(pkg, '', true)}</div>`;
}

function updateMaintSpkQuickField(field, val) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    if (field === 'tanggalSpkIso') {
        spk.tanggalSpkIso = val;
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(val || ''))) {
            const parts = String(spk.nomorSpk || '').split('/');
            if (parts.length >= 5) {
                parts[parts.length - 2] = typeof toRomanMonth === 'function' ? toRomanMonth(val) : parts[parts.length - 2];
                parts[parts.length - 1] = val.slice(0, 4);
                spk.nomorSpk = parts.join('/');
            }
        }
    } else {
        spk[field] = String(val || '').trim();
    }
    spk.autoGenerated = false;
    saveState();
    renderMaintSpkSheet();
}

function selectMaintSpkPihak2(idxStr) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    const idx = parseInt(idxStr, 10) || 0;
    const it = (pkg.tukangItems || [])[idx];
    if (!it) return;
    spk.pihak2Index = idx;
    spk.pihak2Nama = it.nama || spk.pihak2Nama;
    spk.pihak2Keahlian = it.keahlian || 'Tukang Bangunan / Pemeliharaan Sarana Sekolah';
    spk.autoGenerated = false;
    saveState();
    renderMaintSpkSheet();
}

function regenerateMaintSpkAuto() {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Pilih paket pemeliharaan terlebih dahulu.', 'error'); return; }
    const curIdx = pkg.spk?.pihak2Index || 0;
    pkg.spk = buildSmartMaintSpkData(pkg, curIdx);
    saveState();
    renderMaintSpkSheet();
    toast(`SPK (${pkg.spk.nomorSpk}) berhasil disusun otomatis mengikuti Rincian Upah Tukang!`, 'success');
}

function saveMaintSpkInlineField(field, val) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    const txt = String(val || '').replace(/\r/g, '').trim();
    if (spk[field] === txt) return;
    spk[field] = txt;
    spk.autoGenerated = false;
    saveState();
    if (field === 'nomorSpk') { const el = document.getElementById('mspk-nomor'); if (el) el.value = txt; }
    if (field === 'pihak2Nik') { const el = document.getElementById('mspk-nik'); if (el) el.value = txt; }
    if (field === 'pihak2Hp') { const el = document.getElementById('mspk-hp'); if (el) el.value = txt; }
    if (field === 'pihak2Alamat') { const el = document.getElementById('mspk-alamat'); if (el) el.value = txt; }
}

function updateMaintSpkRowCell(rowIdx, prop, val) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    const row = spk.rows?.[rowIdx];
    if (!row) return;
    const clean = String(val || '').replace(/\r/g, '').trim();
    if (prop === 'vol') {
        const m = clean.match(/(\d+(?:[.,]\d+)?)/);
        row.vol = m ? Math.max(0, parseFloat(m[1].replace(',', '.'))) : 0;
    } else if (prop === 'tarif') {
        row.tarif = Math.max(0, parseInt(clean.replace(/[^\d]/g, ''), 10) || 0);
    } else {
        row.uraian = clean;
    }
    spk.autoGenerated = false;
    saveState();
    renderMaintSpkSheet();
}

function addMaintSpkRow() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    if (!Array.isArray(spk.rows)) spk.rows = [];
    const defTarif = pkg.tukangItems?.[0]?.tarif || 150000;
    spk.rows.push({ uraian: 'Pekerjaan perbaikan tambahan', vol: 1, satuan: 'Hari', tarif: Number(defTarif) || 150000 });
    spk.autoGenerated = false;
    saveState();
    renderMaintSpkSheet();
}

function removeLastMaintSpkRow() {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    if (!Array.isArray(spk.rows) || spk.rows.length <= 1) {
        toast('Minimal harus tersisa 1 baris uraian pekerjaan pada SPK.', 'info');
        return;
    }
    spk.rows.pop();
    spk.autoGenerated = false;
    saveState();
    renderMaintSpkSheet();
}

function updateMaintSpkKetentuan(idx, val) {
    const pkg = getActiveMaintPkg();
    if (!pkg) return;
    const spk = ensureMaintSpkData(pkg);
    if (!Array.isArray(spk.ketentuan) || idx < 0 || idx >= spk.ketentuan.length) return;
    spk.ketentuan[idx] = String(val || '').replace(/\r/g, '').trim();
    spk.autoGenerated = false;
    saveState();
}

function buildMaintSpkWordHtml(pkg) {
    const spk = ensureMaintSpkData(pkg);
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const kec = sc.kecamatan || sc.kota || '';
    const tglStr = fmtDateId(spk.tanggalSpkIso || pkg.tglMulai || '', false);
    const paperSizeMap = { F4: '21.5cm 33.0cm', A4: '21.0cm 29.7cm', Legal: '21.6cm 35.6cm', Letter: '21.6cm 27.9cm' };
    const pageSz = paperSizeMap[appState.paperSize] || paperSizeMap.F4;

    const kopTable = typeof _buildWordCompatibleKopTable === 'function'
        ? _buildWordCompatibleKopTable()
        : `<div style="text-align:center; font-weight:bold; font-size:13pt; border-bottom:2pt double #000; padding-bottom:6pt; margin-bottom:10pt;">${esc(sc.sekolah || '')}</div>`;

    const wordSig = `
    <table style="width:100%; border-collapse:collapse; margin-top:20pt; font-size:10pt;">
        <tr>
            <td style="width:48%; text-align:center; vertical-align:top;">
                <div>&nbsp;</div>
                <div style="font-weight:bold;">PIHAK KEDUA</div>
                <div>Pelaksana Pekerjaan,</div>
                <div style="height:46pt;">&nbsp;</div>
                <div style="font-weight:bold; text-decoration:underline;">${esc(spk.pihak2Nama)}</div>
                <div style="font-size:9pt;">${esc(spk.pihak2Keahlian)}</div>
            </td>
            <td style="width:4%;"></td>
            <td style="width:48%; text-align:center; vertical-align:top;">
                <div>${esc(kec)}, ${esc(tglStr)}</div>
                <div style="font-weight:bold;">PIHAK PERTAMA</div>
                <div>Kepala ${esc(sc.sekolah || 'Sekolah')},</div>
                <div style="height:46pt;">&nbsp;</div>
                <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                <div>${esc(fmtNip(ks.nip))}</div>
            </td>
        </tr>
    </table>`;

    let inner = buildMaintSpkDocHtml(pkg, '', false);
    inner = inner.replace(/<!--SPK_KOP_START-->[\s\S]*?<!--SPK_KOP_END-->/, kopTable);
    inner = inner.replace(/<!--SPK_SIG_START-->[\s\S]*?<!--SPK_SIG_END-->/, wordSig);

    const css = `
        @page WordSection1 { size: ${pageSz}; margin: 1.5cm 1.8cm 1.6cm 1.8cm; }
        div.WordSection1 { page: WordSection1; }
        body { font-family: 'Times New Roman', Times, serif; font-size: 10pt; line-height: 1.4; color: #000000; }
        .doc-title { text-align: center; font-weight: bold; text-transform: uppercase; font-size: 12pt; text-decoration: underline; margin-top: 4pt; }
        .doc-subtitle { text-align: center; font-size: 10pt; margin-bottom: 10pt; }
        .bold { font-weight: bold; }
        .italic { font-style: italic; }
        .underline { text-decoration: underline; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        table.plain { width: 100%; border-collapse: collapse; }
        table.plain td { vertical-align: top; padding: 2pt 2pt; border: none; font-family: 'Times New Roman', Times, serif; font-size: 10pt; }
        table.tbl { width: 100%; border-collapse: collapse; margin-top: 6pt; margin-bottom: 6pt; }
        table.tbl th, table.tbl td { border: 1pt solid #000000; padding: 4pt 5pt; vertical-align: middle; font-family: 'Times New Roman', Times, serif; font-size: 9.5pt; }
        table.tbl th { background-color: #f1f5f9; font-weight: bold; text-align: center; }
    `;
    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>SPK ${esc(pkg.kodePaket || '')}</title><style>${css}</style></head>
<body><div class="WordSection1">${inner}</div></body>
</html>`;
}

function exportMaintSpkToWord() {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Belum ada paket pemeliharaan dipilih.', 'error'); return; }
    try {
        const html = buildMaintSpkWordHtml(pkg);
        const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
        const safeKode = String(pkg.kodePaket || 'PKT').replace(/[^A-Za-z0-9_-]+/g, '_');
        const safeSc = String(appState.school?.sekolah || 'Sekolah').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 24);
        const fileName = `SPK_Tukang_${safeKode}_${safeSc}.doc`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast(`Berhasil mengunduh ${fileName}!`, 'success');
    } catch (err) {
        toast('Gagal mengekspor SPK ke Word: ' + (err?.message || err), 'error');
    }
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
    const f = document.getElementById('render-maint-foto-single');
    if (r) r.innerHTML = wrap(buildMaintRekapDocHtml(pkg), 'portrait');
    if (b) b.innerHTML = wrap(buildMaintBarjasModalDocHtml(pkg), 'portrait');
    if (m) m.innerHTML = wrap(buildMaintModalDocHtml(pkg), 'portrait');
    if (t) t.innerHTML = wrap(buildMaintTukangDocHtml(pkg), 'landscape');
    if (typeof renderMaintSpkSheet === 'function') renderMaintSpkSheet();
    if (f) f.innerHTML = wrap(buildMaintFotoDocHtml(pkg), 'portrait');
}

function printCurrentMaintSheet() {
    const pkg = getActiveMaintPkg();
    if (!pkg) { toast('Belum ada paket pemeliharaan dipilih.', 'error'); return; }
    const s = appState.activeMaintSheet || 'rekap';
    if (s === 'barjas') executePrintDirect(buildMaintBarjasModalDocHtml(pkg), 'portrait', `Rincian Bahan Barjas ${pkg.kodePaket}`);
    else if (s === 'modal') executePrintDirect(buildMaintModalDocHtml(pkg), 'portrait', `Rincian Belanja Modal ${pkg.kodePaket}`);
    else if (s === 'tukang' || s === 'hadir') executePrintDirect(buildMaintTukangDocHtml(pkg), 'landscape', `Upah Tukang ${pkg.kodePaket}`);
    else if (s === 'spk') executePrintDirect(buildMaintSpkDocHtml(pkg, '', false), 'portrait', `SPK Tukang ${pkg.kodePaket}`);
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
    parts.push(buildMaintTukangDocHtml(pkg, 'print-page-break'));
    if ((pkg.tukangItems || []).length > 0) {
        parts.push(buildMaintSpkDocHtml(pkg, 'print-page-break', false));
    }
    parts.push(buildMaintFotoDocHtml(pkg));
    executePrintDirect(parts.join(''), 'mixed', `Paket Pemeliharaan Lengkap ${pkg.kodePaket}`);
    toast('Cetak Paket Lengkap dibuka: Rekap, Bahan/Barjas' + ((pkg.modalItems || []).length > 0 ? ', Belanja Modal' : '') + ((pkg.tukangItems || []).length > 0 ? ', SPK Tukang' : '') + ' & Foto = Portrait; Rincian Upah Tukang = Landscape.', 'info');
}
