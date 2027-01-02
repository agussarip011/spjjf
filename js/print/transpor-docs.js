// --- 5 DOKUMEN TRANSPOR & SPPD OTOMATIS ---
function buildTransporBuktiDoc(tr, extraClass = '') {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const tot = calcTransporTotals(tr);
    const pts = Array.isArray(tr.participants) ? tr.participants : [];
    const rows = pts.map((p, i) => {
        const no = i + 1;
        const odd = no % 2 === 1;
        const jml = Math.round((Number(p.volume) || 0) * (Number(p.tarif) || 0));
        return `<tr>
            <td class="text-center">${no}</td>
            <td class="bold">${esc(p.nama)}</td>
            <td class="text-center">${esc(p.jabatan)}</td>
            <td class="text-center">${esc(p.volume)}</td>
            <td class="text-center">${esc(p.satuan || 'Perjalanan')}</td>
            <td class="text-right">${fmtRp(p.tarif, false)}</td>
            <td class="text-right bold">${fmtRp(jml, false)}</td>
            <td class="ttd-l" style="width:9%;"><div style="height:26px;">${odd ? no : ''}</div></td>
            <td class="ttd-r" style="width:9%;"><div style="height:26px;">${!odd ? no : ''}</div></td>
        </tr>`;
    }).join('');
    const logoKiriHtml = sc.logoKiri ? `<img src="${sc.logoKiri}" alt="Logo Pemda" style="max-height:58px; max-width:58px; object-fit:contain;">` : '';
    const logoKananHtml = sc.logoKanan ? `<img src="${sc.logoKanan}" alt="Logo Sekolah" style="max-height:58px; max-width:58px; object-fit:contain;">` : '';

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-size:9.5pt;">
        <div class="text-center bold" style="font-size:11pt; margin-bottom:2px;">${esc(tr.judulDaftar || 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS BENDAHARA KE BANK')}</div>
        <div class="text-center bold" style="font-size:10.5pt; margin-bottom:10px;">${esc(fmtBulanTahun(tr.tanggal) || '')}</div>

        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:10px; font-size:8.8pt;">
            <div style="width:62px; text-align:center; flex-shrink:0;">${logoKiriHtml}</div>
            <table class="plain" style="flex:1; min-width:0;">
                <tr><td style="width:95px; padding:1px 0;">Nomor</td><td style="width:10px; padding:1px 0;">:</td><td style="padding:1px 0;" class="bold">${esc(tr.nomorBnu || '-')}</td></tr>
                <tr><td style="padding:1px 0;">Nama Sekolah</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;" class="bold">${esc(sc.sekolah)}</td></tr>
                <tr><td style="padding:1px 0;">Kecamatan</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;">${esc(sc.kecamatan)}</td></tr>
                <tr><td style="padding:1px 0;">Kabupaten</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;">${esc(sc.kota)}</td></tr>
            </table>
            <table class="plain" style="flex:1.15; min-width:0;">
                <tr><td style="width:110px; padding:1px 0;">Program</td><td style="width:10px; padding:1px 0;">:</td><td style="padding:1px 0;">${esc(tr.program || '07 Pengembangan Standar Pembiayaan')}</td></tr>
                <tr><td style="padding:1px 0;">Kegiatan</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;">${esc(tr.kegiatan || 'Transpor Perjalanan Dinas')}</td></tr>
                <tr><td style="padding:1px 0;">Kode Rekening</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;" class="bold">${esc(tr.kodeRekening || '5.1.02.04.01.0003')}</td></tr>
                <tr><td style="padding:1px 0;">Kode Penggunaan</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;">${esc(tr.kodePenggunaan || 'Administrasi Kegiatan Sekolah')}</td></tr>
            </table>
            <div style="width:62px; text-align:center; flex-shrink:0;">${logoKananHtml}</div>
        </div>

        <table class="tbl" style="font-size:9pt;">
            <thead>
                <tr>
                    <th style="width:32px;">NO</th>
                    <th>NAMA PTK</th>
                    <th style="width:110px;">JABATAN</th>
                    <th style="width:55px;">VOLUME</th>
                    <th style="width:75px;">SATUAN</th>
                    <th style="width:92px;">UNIT COST (Rp)</th>
                    <th style="width:92px;">JUMLAH (Rp)</th>
                    <th colspan="2" style="width:18%;">TANDA TANGAN</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
                <tr style="background:#f8fafc;">
                    <td colspan="6" class="text-center bold">JUMLAH</td>
                    <td class="text-right bold">${fmtRp(tot.total, false)}</td>
                    <td colspan="2"></td>
                </tr>
            </tbody>
        </table>

        <div class="sig-grid-2" style="margin-top:16px; font-size:9.2pt;">
            <div>
                <div>Mengetahui/Menyetujui</div>
                <div>Kepala Sekolah,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div class="bold">${esc(ks.nip)}</div>
            </div>
            <div>
                <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(tr.tanggal))}</div>
                <div>Dibayar Lunas Tgl. ${esc(fmtTanggalDash(tr.tanggal))}</div>
                <div>Bendahara BOS,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(bend.nama)}</div>
                <div class="bold">${esc(bend.nip)}</div>
            </div>
        </div>
    </div>`;
}

function buildTransporKwitansiDoc(tr, extraClass = '') {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const tot = calcTransporTotals(tr);
    const pts = Array.isArray(tr.participants) ? tr.participants : [];
    const penerima = pts.length <= 1 ? (pts[0]?.nama || bend.nama) : `${pts[0]?.nama || bend.nama}, dkk (${pts.length} Orang)`;

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:10pt;">
        ${buildKopHtml()}
        <div class="flex-between" style="margin-bottom:10px; font-size:9pt;">
            <div>
                <div><strong>Nomor BNU</strong> : ${esc(tr.nomorBnu || '-')}</div>
                <div><strong>Program</strong> : ${esc(tr.program || '-')}</div>
            </div>
            <div class="text-right">
                <div><strong>Kode Rekening</strong> : ${esc(tr.kodeRekening || '5.1.02.04.01.0003')}</div>
                <div><strong>Tahun Anggaran</strong> : ${esc((tr.tanggal || sc.tahun).slice(0, 4))}</div>
            </div>
        </div>
        <div class="doc-title" style="letter-spacing:3px; margin-bottom:14px;">K W I T A N S I</div>
        <table class="plain" style="margin-bottom:14px;">
            <tr><td style="width:140px; padding:3px 0;" class="bold">Sudah Terima Dari</td><td style="width:12px;">:</td><td>Bendahara BOSP ${esc(sc.sekolah)}</td></tr>
            <tr><td style="padding:3px 0;" class="bold">Banyaknya Uang</td><td>:</td><td><div class="terbilang-box">${esc(terbilangRp(tot.total))}</div></td></tr>
            <tr><td style="padding:3px 0;" class="bold">Untuk Pembayaran</td><td>:</td><td style="text-align:justify;">Pembayaran ${esc(tr.kegiatan || 'Transpor Perjalanan Dinas')} (${esc(tr.maksud || '-')}) bulan ${esc(formatMonthKeyLabel(getTransporMonthKey(tr)))} sesuai SPT/SPPD Nomor ${esc(tr.nomorSpt || '-')} dan daftar penerima terlampir (${tot.count} orang penerima).</td></tr>
        </table>
        <div class="flex-between" style="border-top:2px solid #000; border-bottom:2px solid #000; padding:8px 10px; margin-bottom:18px; align-items:center;">
            <span class="bold">JUMLAH UANG</span>
            <span style="font-size:13pt; font-weight:bold;">${fmtRp(tot.total)}</span>
        </div>
        <div class="sig-grid-3" style="font-size:9pt;">
            <div><div>Mengetahui/Menyetujui,</div><div>Kepala Sekolah</div><div class="sig-space"></div><div class="bold underline">${esc(ks.nama)}</div><div>${esc(ks.nip)}</div></div>
            <div><div>Lunas Dibayar,</div><div>Bendahara BOS</div><div class="sig-space"></div><div class="bold underline">${esc(bend.nama)}</div><div>${esc(bend.nip)}</div></div>
            <div><div>${esc(sc.kecamatan)}, ${esc(fmtDateId(tr.tanggal))}</div><div>Yang Menerima,</div><div class="sig-space"></div><div class="bold underline">${esc(penerima)}</div><div>Daftar Terlampir</div></div>
        </div>
    </div>`;
}

function _getTripsForPrint(tr) {
    if (typeof getNormalizedSppdTrips === 'function') return getNormalizedSppdTrips(tr);
    return Array.isArray(tr?.sppdTrips) && tr.sppdTrips.length > 0 ? tr.sppdTrips : [tr];
}

function _getTripParticipantsForPrint(tr, trip) {
    if (typeof getParticipantsForSppdTrip === 'function') return getParticipantsForSppdTrip(tr, trip);
    return Array.isArray(tr?.participants) ? tr.participants : [];
}

function buildSingleTransporSptPage(tr, trip, extraClass = '', tripIdx = 0, totalTrips = 1) {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const rawPts = _getTripParticipantsForPrint(tr, trip);
    const pts = rawPts.length ? rawPts : [{ nama: ks.nama, nip: ks.nip, pangkat: '-', jabatan: 'KEPALA SEKOLAH' }];
    const tglBerangkat = trip.tanggal || tr.tanggal;
    const tglSurat = trip.tanggalSurat || tglBerangkat;
    const tglPulang = trip.tanggalKembali || tglBerangkat;
    const tglMulai = fmtDateId(tglBerangkat);
    const tglKembali = fmtDateId(tglPulang);
    const rentangTgl = (tglPulang && tglPulang !== tglBerangkat) ? `${tglMulai} s.d. ${tglKembali}` : tglMulai;
    const tujuan = trip.tempatTujuan ?? tr.tempatTujuan ?? '-';
    const maksud = trip.maksud ?? tr.maksud ?? '';
    const nomorSpt = trip.nomorSpt || tr.nomorSpt || '-';

    const kepadaRows = pts.map((p, idx) => `
        <tr>
            <td style="width:24px; vertical-align:top; padding:3px 0;" class="bold">${idx + 1}.</td>
            <td style="width:70px; padding:3px 0;">Nama</td><td style="width:10px; padding:3px 0;">:</td><td style="padding:3px 0;" class="bold">${esc(p.nama)}</td>
        </tr>
        <tr><td></td><td style="padding:1px 0;">NIP</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;">${esc(String(p.nip || '-').replace(/^NIP\.?\s*/i, ''))}</td></tr>
        <tr><td></td><td style="padding:1px 0;">Pangkat</td><td style="padding:1px 0;">:</td><td style="padding:1px 0;">${esc(p.pangkat || '-')}</td></tr>
        <tr><td></td><td style="padding:1px 0 8px 0;">Jabatan</td><td style="padding:1px 0 8px 0;">:</td><td style="padding:1px 0 8px 0;">${esc(p.jabatan || '-')}</td></tr>
    `).join('');

    const isPreview = String(extraClass).includes('paper-sheet');
    const dividerHtml = (isPreview && totalTrips > 1)
        ? `<div class="no-print max-w-[210mm] mx-auto ${tripIdx > 0 ? 'mt-5' : ''} mb-2 px-3 py-1.5 rounded-lg bg-[#0d5da6] text-white text-xs font-bold flex items-center justify-between"><span><i class="fa-solid fa-file-signature mr-1.5"></i>SPT #${tripIdx + 1} dari ${totalTrips} &mdash; ${esc(tujuan || '(Tujuan belum diisi)')}</span><span class="font-mono text-[11px] opacity-90">${esc(rentangTgl)}</span></div>`
        : '';

    return `${dividerHtml}
    <div class="doc-page is-portrait ${extraClass}" style="font-size:10pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="letter-spacing:1.5px; text-decoration:underline; margin-bottom:2px;">SURAT PERINTAH TUGAS</div>
        <div class="doc-subtitle" style="margin-bottom:14px;">NOMOR : ${esc(nomorSpt)}</div>

        <div class="text-center bold" style="margin-bottom:12px; letter-spacing:1px;">MEMERINTAHKAN :</div>

        <table class="plain" style="margin-bottom:14px; font-size:9.8pt;">
            <tr>
                <td style="width:26px; vertical-align:top; padding:3px 0;" class="bold">I.</td>
                <td style="width:65px; vertical-align:top; padding:3px 0;" class="bold">Kepada</td>
                <td style="width:12px; vertical-align:top; padding:3px 0;">:</td>
                <td style="padding:0;">
                    <table class="plain" style="width:100%;">${kepadaRows}</table>
                </td>
            </tr>
            <tr>
                <td style="vertical-align:top; padding:4px 0;" class="bold">II.</td>
                <td style="vertical-align:top; padding:4px 0;" class="bold">Untuk</td>
                <td style="vertical-align:top; padding:4px 0;">:</td>
                <td style="padding:4px 0;" class="bold">${esc(tujuan || '-')} ${maksud ? `<span style="font-weight:normal;">(${esc(maksud)})</span>` : ''}</td>
            </tr>
            <tr>
                <td style="vertical-align:top; padding:5px 0;" class="bold">III.</td>
                <td colspan="3" style="padding:5px 0;">Tugas tersebut dilaksanakan dari tanggal <strong>${esc(rentangTgl)}</strong>.</td>
            </tr>
            <tr>
                <td style="vertical-align:top; padding:5px 0;" class="bold">IV.</td>
                <td colspan="3" style="padding:5px 0; text-align:left;">Kepada para pihak yang terkait dengan pelaksanaan tugas ini diharapkan bantuannya.</td>
            </tr>
            <tr>
                <td style="vertical-align:top; padding:5px 0;" class="bold">V.</td>
                <td colspan="3" style="padding:5px 0; text-align:left;">Selesai melaksanakan tugas tersebut agar segera melaporkan hasil pelaksanaan tugasnya. Demikian untuk dilaksanakan sebagaimana mestinya.</td>
            </tr>
        </table>

        <div class="sig-right" style="margin-top:18px; font-size:9.8pt;">
            <div style="width:260px;">
                <table class="plain" style="margin-bottom:8px;">
                    <tr><td style="width:95px;">Dikeluarkan di</td><td style="width:10px;">:</td><td class="bold">${esc(sc.kecamatan)}</td></tr>
                    <tr><td>Pada tanggal</td><td>:</td><td class="bold">${esc(fmtDateId(tglSurat))}</td></tr>
                </table>
                <div class="text-center" style="margin-top:6px;">
                    <div class="bold">KEPALA SEKOLAH</div>
                    <div class="bold">${esc(sc.sekolah)}</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildTransporSptDoc(tr, extraClass = '') {
    const trips = _getTripsForPrint(tr);
    return trips.map((trip, idx) => {
        const cls = idx < trips.length - 1 ? `${extraClass} print-page-break`.trim() : extraClass;
        return buildSingleTransporSptPage(tr, trip, cls, idx, trips.length);
    }).join('');
}

function buildSingleTransporSppdPage(tr, trip, extraClass = '', tripIdx = 0, totalTrips = 1) {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const rawPts = _getTripParticipantsForPrint(tr, trip);
    const pts = rawPts.length ? rawPts : [{ nama: ks.nama, nip: ks.nip, pangkat: '-', jabatan: 'KEPALA SEKOLAH' }];
    const utama = pts[0];
    const pengikut = pts.slice(1);
    const pengikutHtml = pengikut.length
        ? pengikut.map((p, i) => `<div>${i + 1}. ${esc(p.nama)} <span style="font-style:italic;">(${esc(p.jabatan || '-')})</span></div>`).join('')
        : '<div class="italic">- (Tidak ada pengikut) -</div>';
    const tglBerangkat = trip.tanggal || tr.tanggal;
    const tglSurat = trip.tanggalSurat || tglBerangkat;
    const tglPulang = trip.tanggalKembali || tglBerangkat;
    const lama = trip.lamaPerjalanan || (typeof countTransporTripDays === 'function' ? `${countTransporTripDays(tglBerangkat, tglPulang)} Hari` : (tr.lamaPerjalanan || '1 Hari'));
    const tujuan = trip.tempatTujuan ?? tr.tempatTujuan ?? '-';
    const maksud = trip.maksud ?? tr.maksud ?? '-';
    const nomorSppd = trip.nomorSppd || trip.nomorSpt || tr.nomorSppd || tr.nomorSpt || '-';

    const isPreview = String(extraClass).includes('paper-sheet');
    const dividerHtml = (isPreview && totalTrips > 1)
        ? `<div class="no-print max-w-[210mm] mx-auto ${tripIdx > 0 ? 'mt-5' : ''} mb-2 px-3 py-1.5 rounded-lg bg-[#0d5da6] text-white text-xs font-bold flex items-center justify-between"><span><i class="fa-solid fa-passport mr-1.5"></i>SPPD Depan #${tripIdx + 1} dari ${totalTrips} &mdash; ${esc(tujuan || '(Tujuan belum diisi)')}</span><span class="font-mono text-[11px] opacity-90">${esc(lama)}</span></div>`
        : '';

    return `${dividerHtml}
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.3pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="letter-spacing:1px; text-decoration:underline; margin-bottom:2px;">SURAT PERINTAH PERJALANAN DINAS</div>
        <div class="doc-subtitle" style="margin-bottom:10px;">Nomor : ${esc(nomorSppd)}</div>

        <table class="tbl" style="font-size:9pt; margin-bottom:12px;">
            <tbody>
                <tr>
                    <td style="width:28px;" class="text-center bold">1.</td>
                    <td style="width:42%;">Pejabat Berwenang Yang Memberi Perintah</td>
                    <td colspan="2" class="bold">KEPALA SEKOLAH</td>
                </tr>
                <tr>
                    <td class="text-center bold">2.</td>
                    <td>Nama / NIP Pegawai yang diperintah</td>
                    <td colspan="2"><div class="bold">${esc(utama.nama)}</div><div>NIP. ${esc(String(utama.nip || '-').replace(/^NIP\.?\s*/i, ''))}</div></td>
                </tr>
                <tr>
                    <td class="text-center bold">3.</td>
                    <td>Pangkat dan Golongan<br>Jabatan / Instansi<br>Tingkat Biaya Perjalanan Dinas</td>
                    <td colspan="2">${esc(utama.pangkat || '-')}<br>${esc(utama.jabatan || '-')} / ${esc(sc.sekolah)}<br>-</td>
                </tr>
                <tr>
                    <td class="text-center bold">4.</td>
                    <td>Maksud mengadakan perjalanan Dinas</td>
                    <td colspan="2">${esc(maksud || '-')}</td>
                </tr>
                <tr>
                    <td class="text-center bold">5.</td>
                    <td>Alat angkut yang dipergunakan</td>
                    <td colspan="2">${esc(tr.alatAngkut || 'Kendaraan Umum')}</td>
                </tr>
                <tr>
                    <td class="text-center bold">6.</td>
                    <td>a. Tempat Berangkat<br>b. Tempat Tujuan</td>
                    <td colspan="2">${esc(tr.tempatBerangkat || sc.sekolah)}<br><strong>${esc(tujuan || '-')}</strong></td>
                </tr>
                <tr>
                    <td class="text-center bold">7.</td>
                    <td>a. Lamanya perjalanan dinas<br>b. Tanggal berangkat<br>c. Tanggal harus Kembali</td>
                    <td colspan="2">${esc(lama)}<br>${esc(fmtDateId(tglBerangkat))}<br>${esc(fmtDateId(tglPulang))}</td>
                </tr>
                <tr>
                    <td class="text-center bold">8.</td>
                    <td>Pengikut : Nama / Keterangan</td>
                    <td colspan="2">${pengikutHtml}</td>
                </tr>
                <tr>
                    <td class="text-center bold">9.</td>
                    <td>Pembebanan Anggaran<br>a. Instansi<br>b. Mata Anggaran</td>
                    <td colspan="2"><br>${esc(tr.instansiAnggaran || 'Satuan Kerja Perangkat Daerah')}<br>${esc(tr.mataAnggaran || 'BOS APBN')}</td>
                </tr>
            </tbody>
        </table>

        <div class="sig-right" style="margin-top:12px; font-size:9.3pt;">
            <div style="width:260px;">
                <table class="plain" style="margin-bottom:6px;">
                    <tr><td style="width:95px;">Dikeluarkan di</td><td style="width:10px;">:</td><td class="bold">${esc(sc.kecamatan)}</td></tr>
                    <tr><td>Pada tanggal</td><td>:</td><td class="bold">${esc(fmtDateId(tglSurat))}</td></tr>
                </table>
                <div class="text-center" style="margin-top:6px;">
                    <div class="bold">KEPALA SEKOLAH</div>
                    <div class="bold">${esc(sc.sekolah)}</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </div>
            </div>
        </div>
    </div>`;
}

function buildTransporSppdDoc(tr, extraClass = '') {
    const trips = _getTripsForPrint(tr);
    return trips.map((trip, idx) => {
        const cls = idx < trips.length - 1 ? `${extraClass} print-page-break`.trim() : extraClass;
        return buildSingleTransporSppdPage(tr, trip, cls, idx, trips.length);
    }).join('');
}

function buildSingleTransporVisumPage(tr, trip, extraClass = '', tripIdx = 0, totalTrips = 1) {
    const sc = appState.school;
    const ks = getKepalaSekolahForPrint();
    const berangkat = tr.tempatBerangkat || sc.sekolah;
    const tujuan = trip.tempatTujuan ?? tr.tempatTujuan ?? '-';
    const tglPergi = fmtDateId(trip.tanggal || tr.tanggal);
    const tglPulang = fmtDateId(trip.tanggalKembali || trip.tanggal || tr.tanggalKembali || tr.tanggal);

    const rawStamp = typeof trip.visumStamp === 'string' ? trip.visumStamp.trim() : '';
    const stampUrl = (typeof isValidVisumStampUrl === 'function'
        ? isValidVisumStampUrl(rawStamp)
        : Boolean(rawStamp && (rawStamp.startsWith('data:image/') || rawStamp.startsWith('blob:') || rawStamp.includes('data_lokal/media/') || rawStamp.startsWith('/media/') || /^https?:\/\//i.test(rawStamp))))
        ? rawStamp
        : '';
    const stampSize = Number.isFinite(Number(trip.visumStampSize)) ? Math.max(40, Math.min(260, Number(trip.visumStampSize))) : 120;
    const stampThick = Number.isFinite(Number(trip.visumStampThickness)) ? Math.max(-5, Math.min(5, Math.round(Number(trip.visumStampThickness)))) : 0;
    const stampOffX = Number.isFinite(Number(trip.visumStampOffsetX)) ? Math.max(-100, Math.min(100, Number(trip.visumStampOffsetX))) : 0;
    const stampOffY = Number.isFinite(Number(trip.visumStampOffsetY)) ? Math.max(-80, Math.min(80, Number(trip.visumStampOffsetY))) : 0;
    const useBlend = trip.visumStampBlend !== false || stampThick !== 0;
    const stampBlend = useBlend ? 'mix-blend-mode:multiply;' : '';
    const filterId = `visum-ink-${String(tr.id || 'tr').replace(/[^a-zA-Z0-9_-]/g, '')}-t${tripIdx}-${stampThick < 0 ? 'm' + Math.abs(stampThick) : 'p' + stampThick}`;
    let svgFilterHtml = '';
    let filterStyle = '';
    if (stampUrl && stampThick !== 0) {
        if (stampThick > 0) {
            const rad = (stampThick * 0.35).toFixed(2);
            const slope = (1 + stampThick * 0.14).toFixed(2);
            const intercept = (-stampThick * 0.08).toFixed(2);
            svgFilterHtml = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;"><defs><filter id="${filterId}" color-interpolation-filters="sRGB"><feFlood flood-color="#ffffff" result="bg"/><feComposite in="SourceGraphic" in2="bg" operator="over" result="flat"/><feMorphology in="flat" operator="erode" radius="${rad}" result="thick"/><feComponentTransfer in="thick"><feFuncR type="linear" slope="${slope}" intercept="${intercept}"/><feFuncG type="linear" slope="${slope}" intercept="${intercept}"/><feFuncB type="linear" slope="${slope}" intercept="${intercept}"/></feComponentTransfer></filter></defs></svg>`;
        } else {
            const lvl = Math.abs(stampThick);
            const rad = (lvl * 0.25).toFixed(2);
            const exp = Math.max(0.45, 1 - lvl * 0.10).toFixed(2);
            svgFilterHtml = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;"><defs><filter id="${filterId}" color-interpolation-filters="sRGB"><feFlood flood-color="#ffffff" result="bg"/><feComposite in="SourceGraphic" in2="bg" operator="over" result="flat"/><feMorphology in="flat" operator="dilate" radius="${rad}" result="thin"/><feComponentTransfer in="thin"><feFuncR type="gamma" amplitude="1" exponent="${exp}" offset="0"/><feFuncG type="gamma" amplitude="1" exponent="${exp}" offset="0"/><feFuncB type="gamma" amplitude="1" exponent="${exp}" offset="0"/></feComponentTransfer></filter></defs></svg>`;
        }
        filterStyle = `filter:url(#${filterId});`;
    }
    const buildStampBlock = (show) => {
        if (!stampUrl || !show) return '';
        return `<div style="position:absolute; left:50%; top:94px; transform:translate(calc(-50% + ${stampOffX}px), calc(-50% + ${stampOffY}px)); pointer-events:none; z-index:3; width:${stampSize}px; line-height:0;"><img src="${esc(stampUrl)}" alt="TTD dan Cap Visum" style="display:block; width:100%; height:auto; object-fit:contain; ${stampBlend} ${filterStyle}"></div>`;
    };

    const tdNo = 'border:none; padding:1.5px 2px; vertical-align:top;';
    const renderKvTable = (rom, labelW, rows) => {
        const body = rows.map((r, idx) => `
            <tr>
                <td style="${tdNo} width:28px;">${idx === 0 ? esc(rom) : ''}</td>
                <td style="${tdNo} width:${labelW}px;">${esc(r[0])}</td>
                ${r.length > 1 ? `<td style="${tdNo} width:12px; text-align:center;">:</td><td style="${tdNo}">${esc(r[1])}</td>` : ''}
            </tr>`).join('');
        return `<table style="width:100%; border-collapse:collapse; font-size:9pt;">${body}</table>`;
    };

    const renderEmptySectionRow = (rom) => `
        <tr>
            <td style="width:50%; height:115px; vertical-align:top; padding:8px 12px;">
                ${renderKvTable(rom, 92, [['Tiba di'], ['Pada Tanggal']])}
            </td>
            <td style="width:50%; height:115px; vertical-align:top; padding:8px 12px;">
                ${renderKvTable(rom, 92, [['Berangkat dari'], ['Ke'], ['Pada Tanggal']])}
            </td>
        </tr>`;

    const isPreview = String(extraClass).includes('paper-sheet');
    const dividerHtml = (isPreview && totalTrips > 1)
        ? `<div class="no-print max-w-[210mm] mx-auto ${tripIdx > 0 ? 'mt-5' : ''} mb-2 px-3 py-1.5 rounded-lg bg-[#0d5da6] text-white text-xs font-bold flex items-center justify-between"><span><i class="fa-solid fa-stamp mr-1.5"></i>SPPD Visum #${tripIdx + 1} dari ${totalTrips} &mdash; ${esc(tujuan || '(Tujuan belum diisi)')}</span><span class="font-mono text-[11px] opacity-90">${esc(tglPergi)}</span></div>`
        : '';

    return `${dividerHtml}
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9pt;">
        ${svgFilterHtml}
        <table class="tbl fixed-tbl" style="font-size:9pt; margin-bottom:0;">
            <colgroup><col style="width:50%;"><col style="width:50%;"></colgroup>
            <tbody>
                <tr>
                    <td colspan="2" style="vertical-align:top; padding:10px 12px 14px 12px;">
                        ${renderKvTable('I.', 98, [
                            ['Berangkat dari', berangkat],
                            ['Ke', tujuan],
                            ['Pada Tanggal', tglPergi]
                        ])}
                        <div style="margin-top:16px; margin-left:42%; width:280px; text-align:center; line-height:1.35;">
                            <div class="bold">KEPALA SEKOLAH</div>
                            <div class="bold">${esc(sc.sekolah)}</div>
                            <div style="height:60px;"></div>
                            <div class="bold">${esc(ks.nama)}</div>
                            <div class="bold">${esc(ks.nip)}</div>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td style="width:50%; height:155px; vertical-align:top; padding:8px 12px; overflow:visible;">
                        <div style="position:relative; height:139px; overflow:visible;">
                            <div style="position:relative; z-index:2;">
                                ${renderKvTable('II.', 92, [
                                    ['Tiba di', tujuan],
                                    ['Pada Tanggal', tglPergi]
                                ])}
                            </div>
                            ${buildStampBlock(trip.visumStampLeft !== false)}
                        </div>
                    </td>
                    <td style="width:50%; height:155px; vertical-align:top; padding:8px 12px; overflow:visible;">
                        <div style="position:relative; height:139px; overflow:visible;">
                            <div style="position:relative; z-index:2;">
                                ${renderKvTable('II.', 92, [
                                    ['Berangkat dari', tujuan],
                                    ['Ke', berangkat],
                                    ['Pada Tanggal', tglPulang]
                                ])}
                            </div>
                            ${buildStampBlock(trip.visumStampRight !== false)}
                        </div>
                    </td>
                </tr>
                ${renderEmptySectionRow('III.')}
                ${renderEmptySectionRow('IV.')}
                <tr>
                    <td colspan="2" style="vertical-align:top; padding:10px 12px 18px 12px;">
                        ${renderKvTable('V.', 98, [
                            ['Tiba di', berangkat],
                            ['Pada Tanggal', tglPulang]
                        ])}
                        <div style="margin-top:10px; padding-left:32px; line-height:1.45; text-align:left;">
                            Telah diperiksa dengan keterangan bahwa perjalanan tersebut atas perintahnya dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya
                        </div>
                        <div style="margin-top:22px; margin-left:42%; width:280px; text-align:center; line-height:1.35;">
                            <div class="bold">JABATAN</div>
                            <div class="bold">KEPALA SEKOLAH</div>
                            <div style="height:64px;"></div>
                            <div class="bold">${esc(ks.nama)}</div>
                            <div class="bold">${esc(ks.nip)}</div>
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
}

function buildTransporVisumDoc(tr, extraClass = '') {
    const trips = _getTripsForPrint(tr);
    return trips.map((trip, idx) => {
        const cls = idx < trips.length - 1 ? `${extraClass} print-page-break`.trim() : extraClass;
        return buildSingleTransporVisumPage(tr, trip, cls, idx, trips.length);
    }).join('');
}

function buildTransporFullPaketHtml(tr) {
    const trips = _getTripsForPrint(tr);
    let html = buildTransporBuktiDoc(tr, 'print-page-break');
    trips.forEach((trip, idx) => {
        const isLast = idx === trips.length - 1;
        html += buildSingleTransporSptPage(tr, trip, 'print-page-break', idx, trips.length);
        html += buildSingleTransporSppdPage(tr, trip, 'print-page-break', idx, trips.length);
        html += buildSingleTransporVisumPage(tr, trip, isLast ? '' : 'print-page-break', idx, trips.length);
    });
    return html;
}

// ==================== CETAK & EKSPOR EXCEL REKAP RINCIAN PEMBAYARAN PAJAK ====================
function getRekapPajakPeriodMeta() {
    const cfg = ensurePajakState();
    const yr = typeof getBkuAnnualYear === 'function' ? getBkuAnnualYear() : (appState.school?.tahun || '2026');
    const pf = cfg.periodeFilter || 'all';
    if (pf === 'smt1') {
        return {
            year: yr,
            periodSubtitle: `JANUARI s/d JUNI ${yr}`,
            defaultSignDate: `Juni ${yr}`,
            monthIndices: [0, 1, 2, 3, 4, 5]
        };
    }
    if (pf === 'smt2') {
        return {
            year: yr,
            periodSubtitle: `JULI s/d DESEMBER ${yr}`,
            defaultSignDate: `Desember ${yr}`,
            monthIndices: [6, 7, 8, 9, 10, 11]
        };
    }
    if (pf === 'active_month' && appState.activeMonth && appState.activeMonth !== 'all') {
        const mIdx = Math.max(0, Math.min(11, parseInt(appState.activeMonth.slice(5, 7), 10) - 1));
        const blnName = (NAMA_BULAN[mIdx] || 'JANUARI').toUpperCase();
        return {
            year: yr,
            periodSubtitle: `BULAN ${blnName} ${yr}`,
            defaultSignDate: `${NAMA_BULAN[mIdx] || 'Desember'} ${yr}`,
            monthIndices: [mIdx]
        };
    }
    return {
        year: yr,
        periodSubtitle: `JANUARI s/d DESEMBER ${yr}`,
        defaultSignDate: `Desember ${yr}`,
        monthIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    };
}

function _formatPajakDateDisplay(isoStr) {
    const s = String(isoStr || '').trim();
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s) && typeof fmtDateId === 'function') {
        return fmtDateId(s, false);
    }
    return s;
}

function _parseIsoToExcelUtcDate(isoStr) {
    const s = String(isoStr || '').trim();
    if (!s) return null;
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return s;
    const y = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10);
    const d = parseInt(m[3], 10);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return s;
    return new Date(Date.UTC(y, mo - 1, d));
}

function buildRekapPajakStructuredRows() {
    const cfg = ensurePajakState();
    const list = getFilteredPajakItems();
    const meta = getRekapPajakPeriodMeta();
    const sc = appState.school || {};
    const namaSekolah = String(sc.sekolah || 'SDN CIPTAGUMATI').trim().toUpperCase();
    const jenjang = typeof detectSchoolJenjang === 'function' ? detectSchoolJenjang(namaSekolah) : 'SD';
    const rows = [];
    let rowNo = 0;

    meta.monthIndices.forEach(mIdx => {
        const mm = String(mIdx + 1).padStart(2, '0');
        const mk = `${meta.year}-${mm}`;
        const monthName = (NAMA_BULAN[mIdx] || '').toUpperCase();
        const mItems = list.filter(it => it.bulanKey === mk);

        if (mItems.length > 0) {
            mItems.forEach(it => {
                rowNo++;
                const nom = Math.round(Number(it.nominalPajak) || 0);
                const pph21 = it.jenisPajak === 'pph21' ? nom : 0;
                const pph22 = it.jenisPajak === 'pph22' ? nom : 0;
                const pph23 = (!it.jenisPajak || it.jenisPajak === 'pph23') ? nom : 0;
                const ppn = it.jenisPajak === 'ppn' ? nom : 0;
                const totalPajak = pph21 + pph22 + pph23 + ppn;
                const tglBayar = String(it.tanggalBayar || '').trim();
                const tglNtpn = typeof it.tanggalNtpn === 'string' ? it.tanggalNtpn.trim() : tglBayar;
                rows.push({
                    no: String(rowNo),
                    namaSekolah,
                    jenjang,
                    bulan: monthName,
                    uraian: it.uraianPajak || '',
                    nilaiBelanja: Math.round(Number(it.nilaiBelanja) || 0),
                    pph21,
                    pph22,
                    pph23,
                    ppn,
                    totalPajak,
                    tanggalBayar: tglBayar,
                    tanggalNtpn: tglNtpn,
                    ntpn: it.ntpn || '',
                    kodeBilling: it.kodeBilling || '',
                    keterangan: it.keterangan || '',
                    isEmptyMonth: false
                });
            });
        } else if (cfg.tampilBulanKosong === true) {
            rows.push({
                no: '',
                namaSekolah,
                jenjang,
                bulan: monthName,
                uraian: '',
                nilaiBelanja: 0,
                pph21: 0,
                pph22: 0,
                pph23: 0,
                ppn: 0,
                totalPajak: 0,
                tanggalBayar: '',
                tanggalNtpn: '',
                ntpn: '',
                kodeBilling: '',
                keterangan: '',
                isEmptyMonth: true
            });
        }
    });
    return { rows, tot: computePajakTotals(list), meta, cfg, namaSekolah, jenjang };
}

function resolvePajakSignDate(rows, cfg, meta) {
    const manual = String(cfg?.tanggalTtd || '').trim();
    if (manual) return manual;
    const bulkIso = String(cfg?.bulkDateIso || (typeof document !== 'undefined' ? (document.getElementById('pajak-bulk-date')?.value || '') : '') || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(bulkIso)) return _formatPajakDateDisplay(bulkIso);
    const rowDates = (rows || [])
        .map(r => String(r?.tanggalBayar || r?.tanggalNtpn || '').trim())
        .filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s))
        .sort();
    if (rowDates.length > 0) return _formatPajakDateDisplay(rowDates[rowDates.length - 1]);
    return meta?.defaultSignDate || '';
}

function buildRekapPajakDocHtml(extraClass = '') {
    const { rows, tot, meta, cfg } = buildRekapPajakStructuredRows();
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const kotaTtd = (cfg.kotaTtd || sc.kota || 'BANDUNG BARAT').toUpperCase();
    const tglTtd = resolvePajakSignDate(rows, cfg, meta);

    const bdr = 'border:1px solid #000; padding:3px 3px; vertical-align:middle; white-space:normal; overflow-wrap:break-word; word-break:normal; line-height:1.25;';
    const bdrCode = 'border:1px solid #000; padding:3px 2.5px; vertical-align:middle; white-space:normal; overflow-wrap:anywhere; line-height:1.2; font-family:monospace; font-size:6.2pt;';
    const bdrDate = 'border:1px solid #000; padding:3px 2px; vertical-align:middle; white-space:nowrap; line-height:1.25; font-size:6.3pt;';
    const bdrNum = 'border:1px solid #000; padding:3px 3px; vertical-align:middle; white-space:nowrap; font-variant-numeric:tabular-nums; line-height:1.25;';
    const hdrBg = 'background:#a6a6a6;';
    const bodyRowsHtml = rows.length > 0 ? rows.map(r => `
        <tr>
            <td style="${bdr} text-align:center;">${esc(r.no)}</td>
            <td style="${bdr} text-align:left;">${esc(r.namaSekolah)}</td>
            <td style="${bdr} text-align:center;">${esc(r.jenjang)}</td>
            <td style="${bdr} text-align:left; font-weight:${r.bulan ? 'bold' : 'normal'};">${esc(r.bulan)}</td>
            <td style="${bdr} text-align:left;">${esc(r.uraian)}</td>
            <td style="${bdrNum} text-align:right;">${r.nilaiBelanja > 0 ? fmtRp(r.nilaiBelanja, false) : ''}</td>
            <td style="${bdrNum} text-align:right;">${r.pph21 > 0 ? fmtRp(r.pph21, false) : ''}</td>
            <td style="${bdrNum} text-align:right;">${r.pph22 > 0 ? fmtRp(r.pph22, false) : ''}</td>
            <td style="${bdrNum} text-align:right;">${r.pph23 > 0 ? fmtRp(r.pph23, false) : ''}</td>
            <td style="${bdrNum} text-align:right;">${r.ppn > 0 ? fmtRp(r.ppn, false) : ''}</td>
            <td style="${bdrNum} text-align:right; font-weight:bold;">${!r.isEmptyMonth ? (r.totalPajak > 0 ? fmtRp(r.totalPajak, false) : '-') : ''}</td>
            <td style="${bdrDate} text-align:center;">${esc(_formatPajakDateDisplay(r.tanggalBayar))}</td>
            <td style="${bdrDate} text-align:center;">${esc(_formatPajakDateDisplay(r.tanggalNtpn))}</td>
            <td style="${bdrCode} text-align:center; font-weight:bold;">${esc(r.ntpn)}</td>
            <td style="${bdrCode} text-align:center;">${esc(r.kodeBilling)}</td>
            <td style="${bdr} text-align:center; font-weight:${r.keterangan ? 'bold' : 'normal'};">${esc(r.keterangan)}</td>
        </tr>`).join('') : `
        <tr>
            <td colspan="16" style="${bdr} text-align:center; color:#64748b; font-style:italic; padding:10px;">Belum ada data pajak pada periode ini.</td>
        </tr>`;

    const colNumHtml = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
        .map(n => `<th style="${bdr} ${hdrBg} text-align:center; font-size:6.8pt; font-style:italic; font-weight:bold;">${n}</th>`)
        .join('');

    const periodInfoHtml = (cfg.periodeFilter && cfg.periodeFilter !== 'all')
        ? `<span style="font-weight:bold;">Periode : ${esc(meta.periodSubtitle)}</span>`
        : '<span>&nbsp;</span>';

    return `
    <div class="doc-page is-landscape ${extraClass}" style="font-family:Arial, Helvetica, sans-serif; color:#000; font-size:7.2pt; padding:8mm 8mm; box-sizing:border-box;">
        <div style="font-weight:bold; font-size:10.5pt; text-align:left; line-height:1.3; margin-bottom:4px;">
            RINCIAN PAJAK SEKOLAH &nbsp;TA ${esc(meta.year)}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:12px; font-size:7.5pt; margin-bottom:4px;">
            <div style="min-width:0;">${periodInfoHtml}</div>
            <div style="text-align:right; max-width:52%; white-space:normal; overflow-wrap:break-word; line-height:1.25;">Catatan : tanggal diisi dengan format tanggal</div>
        </div>

        <table style="width:100%; table-layout:fixed; border-collapse:collapse; font-size:6.7pt;">
            <thead>
                <tr style="${hdrBg} font-weight:bold;">
                    <th rowspan="2" style="${bdr} ${hdrBg} width:2.1%; text-align:center;">NO</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:7.7%; text-align:center;">Nama Sekolah</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:4.3%; padding:3px 2px; text-align:center;">Jenjang</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:6.0%; text-align:center;">BULAN PAJAK</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:14.5%; text-align:center;">URAIAN PAJAK</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:5.6%; text-align:center;">NILAI BELANJA</th>
                    <th colspan="4" style="${bdr} ${hdrBg} text-align:center;">JUMLAH/JENIS SETORAN PAJAK</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:4.8%; text-align:center;">Total</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:8.5%; text-align:center;">TANGGAL BAYAR</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:8.5%; text-align:center;">TANGGAL NTPN</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:8.8%; text-align:center;">NTPN</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:8.1%; text-align:center;">NOMOR KODE BILLING</th>
                    <th rowspan="2" style="${bdr} ${hdrBg} width:6.7%; padding:3px 2px; text-align:center;">KETERANGAN</th>
                </tr>
                <tr style="${hdrBg} font-weight:bold;">
                    <th style="${bdr} ${hdrBg} width:3.5%; text-align:center;">PPh 21</th>
                    <th style="${bdr} ${hdrBg} width:3.5%; text-align:center;">PPh 22</th>
                    <th style="${bdr} ${hdrBg} width:3.9%; text-align:center;">PPh 23</th>
                    <th style="${bdr} ${hdrBg} width:3.5%; text-align:center;">PPN</th>
                </tr>
                <tr>${colNumHtml}</tr>
            </thead>
            <tbody>
                ${bodyRowsHtml}
                <tr style="font-weight:bold; background:#ffffff;">
                    <td colspan="6" style="${bdr} text-align:center;">Total</td>
                    <td style="${bdrNum} text-align:right;">${tot.pph21 > 0 ? fmtRp(tot.pph21, false) : '-'}</td>
                    <td style="${bdrNum} text-align:right;">${tot.pph22 > 0 ? fmtRp(tot.pph22, false) : '-'}</td>
                    <td style="${bdrNum} text-align:right;">${tot.pph23 > 0 ? fmtRp(tot.pph23, false) : '-'}</td>
                    <td style="${bdrNum} text-align:right;">${tot.ppn > 0 ? fmtRp(tot.ppn, false) : '-'}</td>
                    <td style="${bdrNum} text-align:right;">${tot.totalPajak > 0 ? fmtRp(tot.totalPajak, false) : '-'}</td>
                    <td style="${bdr}"></td>
                    <td style="${bdr}"></td>
                    <td style="${bdr}"></td>
                    <td style="${bdr}"></td>
                    <td style="${bdr}"></td>
                </tr>
            </tbody>
        </table>

        <div style="margin-top:10px; font-size:8.4pt; font-weight:bold;">
            Ket : Pajak yang di bayar oleh sekolah (tidak dari SIPLAH)
        </div>

        <table class="plain" style="width:100%; border-collapse:collapse; margin-top:16px; font-size:8.8pt; page-break-inside:avoid;">
            <tbody>
                <tr>
                    <td style="width:50%; text-align:center; vertical-align:top; border:none;">
                        <div>&nbsp;</div>
                        <div style="font-weight:bold;">MENGETAHUI,</div>
                        <div style="font-weight:bold;">KEPALA SEKOLAH</div>
                        <div style="height:52px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                        <div style="font-weight:bold;">${esc(ks.nip)}</div>
                    </td>
                    <td style="width:50%; text-align:center; vertical-align:top; border:none;">
                        <div>${esc(kotaTtd)}, ${esc(tglTtd)}</div>
                        <div>&nbsp;</div>
                        <div style="font-weight:bold;">BENDAHARA BOS</div>
                        <div style="height:52px;"></div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div>
                        <div style="font-weight:bold;">${esc(bend.nip)}</div>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>`;
}

function renderRekapPajakPreviewOnly() {
    const el = document.getElementById('render-rekap-pajak-preview');
    if (!el) return;
    el.innerHTML = buildRekapPajakDocHtml('doc-screen-card');
}

function printRekapPajakDoc() {
    const { meta } = buildRekapPajakStructuredRows();
    executePrintDirect(buildRekapPajakDocHtml(), 'landscape', `Rincian_Pajak_Sekolah_TA_${meta.year}`);
}

async function exportRekapPajakToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat. Periksa koneksi internet.', 'error');
        return;
    }
    try {
        toast('Menyusun file Excel Rincian Pajak Sekolah (Sheet SD_SMP)...', 'info');
        const { rows, tot, meta, cfg } = buildRekapPajakStructuredRows();
        const sc = appState.school || {};
        const ks = getKepalaSekolahForPrint();
        const bend = getBendaharaForPrint();
        const kotaTtd = (cfg.kotaTtd || sc.kota || 'BANDUNG BARAT').toUpperCase();
        const tglTtd = resolvePajakSignDate(rows, cfg, meta);
        const paperCode = typeof getExcelPaperCode === 'function' ? getExcelPaperCode() : 9;
        const thinBorder = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA6A6A6' } };
        const ACC_FMT = '_(* #,##0_);_(* (#,##0);_(* "-"_);_(@_)';
        const DATE_FMT = 'dd mmmm yyyy';

        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('SD_SMP', {
            views: [{ showGridLines: true }],
            pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
        });
        ws.columns = [
            { width: 5 },   // A: NO
            { width: 28 },  // B: Nama Sekolah
            { width: 9 },   // C: Jenjang
            { width: 13 },  // D: BULAN PAJAK
            { width: 44 },  // E: URAIAN PAJAK
            { width: 15 },  // F: NILAI BELANJA
            { width: 12 },  // G: PPh 21
            { width: 12 },  // H: PPh 22
            { width: 12 },  // I: PPh 23
            { width: 12 },  // J: PPN
            { width: 14 },  // K: Total
            { width: 19 },  // L: TANGGAL BAYAR
            { width: 19 },  // M: TANGGAL NTPN
            { width: 20 },  // N: NTPN
            { width: 20 },  // O: NOMOR KODE BILLING
            { width: 16 }   // P: KETERANGAN
        ];

        // Row 1: Judul templat resmi SD_SMP
        const titleCell = ws.getCell(1, 1);
        titleCell.value = `RINCIAN PAJAK SEKOLAH  TA ${meta.year}`;
        titleCell.font = { name: 'Arial', size: 11, bold: true };
        titleCell.alignment = { horizontal: 'left', vertical: 'middle' };
        ws.getRow(1).height = 20;

        // Row 2: Periode (bila difilter) & Catatan format tanggal di atas kolom L (TANGGAL BAYAR)
        if (cfg.periodeFilter && cfg.periodeFilter !== 'all') {
            const perCell = ws.getCell(2, 1);
            perCell.value = `Periode : ${meta.periodSubtitle}`;
            perCell.font = { name: 'Arial', size: 9.5, bold: true, italic: true };
            perCell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
        ws.mergeCells(2, 12, 2, 16);
        const noteCell = ws.getCell(2, 12);
        noteCell.value = 'Catatan : tanggal diisi dengan format tanggal';
        noteCell.font = { name: 'Arial', size: 9.5 };
        noteCell.alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };
        ws.getRow(2).height = 18;

        // Rows 3-5: Header 16 Kolom persis templat SD_SMP
        const h1 = 3, h2 = 4, h3 = 5;
        const singleHeaders = [
            [1, 'NO'],
            [2, 'Nama Sekolah'],
            [3, 'Jenjang'],
            [4, 'BULAN PAJAK'],
            [5, 'URAIAN PAJAK'],
            [6, 'NILAI BELANJA'],
            [11, 'Total'],
            [12, 'TANGGAL BAYAR'],
            [13, 'TANGGAL NTPN'],
            [14, 'NTPN'],
            [15, 'NOMOR KODE BILLING'],
            [16, 'KETERANGAN']
        ];
        singleHeaders.forEach(([col, txt]) => {
            ws.mergeCells(h1, col, h2, col);
            ws.getCell(h1, col).value = txt;
        });
        ws.mergeCells(h1, 7, h1, 10);
        ws.getCell(h1, 7).value = 'JUMLAH/JENIS SETORAN PAJAK';
        ['PPh 21', 'PPh 22', 'PPh 23', 'PPN'].forEach((sub, i) => {
            ws.getCell(h2, 7 + i).value = sub;
        });

        ws.getRow(h1).height = 22;
        ws.getRow(h2).height = 20;
        ws.getRow(h3).height = 17;
        for (let c = 1; c <= 16; c++) {
            [h1, h2].forEach(r => {
                const cell = ws.getCell(r, c);
                cell.font = { name: 'Arial', size: 9.5, bold: true };
                cell.fill = headerFill;
                cell.border = thinBorder;
                cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            });
            const numCell = ws.getCell(h3, c);
            numCell.value = c;
            numCell.font = { name: 'Arial', size: 8.5, italic: true, bold: true };
            numCell.fill = headerFill;
            numCell.border = thinBorder;
            numCell.alignment = { horizontal: 'center', vertical: 'middle' };
        }

        const startRow = 6;
        const dataRows = rows.length > 0 ? rows : [{
            no: '', namaSekolah: '', jenjang: '', bulan: '', uraian: '',
            nilaiBelanja: 0, pph21: 0, pph22: 0, pph23: 0, ppn: 0, totalPajak: 0,
            tanggalBayar: '', tanggalNtpn: '', ntpn: '', kodeBilling: '', keterangan: '', isEmptyMonth: true
        }];

        dataRows.forEach((r, idx) => {
            const rn = startRow + idx;
            const tglBayarVal = _parseIsoToExcelUtcDate(r.tanggalBayar);
            const tglNtpnVal = _parseIsoToExcelUtcDate(r.tanggalNtpn);
            const vals = [
                r.no ? Number(r.no) : '',
                r.namaSekolah || '',
                r.jenjang || '',
                r.bulan || '',
                r.uraian || '',
                r.nilaiBelanja > 0 ? r.nilaiBelanja : null,
                r.pph21 > 0 ? r.pph21 : null,
                r.pph22 > 0 ? r.pph22 : null,
                r.pph23 > 0 ? r.pph23 : null,
                r.ppn > 0 ? r.ppn : null,
                !r.isEmptyMonth ? { formula: `SUM(G${rn}:J${rn})`, result: r.totalPajak } : null,
                tglBayarVal,
                tglNtpnVal,
                r.ntpn || '',
                r.kodeBilling || '',
                r.keterangan || ''
            ];
            vals.forEach((v, cIdx) => {
                const col = cIdx + 1;
                const cell = ws.getCell(rn, col);
                cell.value = v;
                cell.font = { name: 'Arial', size: 9.5, bold: (col === 4 && Boolean(v)) || col === 11 };
                cell.border = thinBorder;
                if (col >= 6 && col <= 11) {
                    cell.numFmt = ACC_FMT;
                    cell.alignment = { horizontal: 'right', vertical: 'middle' };
                } else if (col === 12 || col === 13) {
                    cell.numFmt = DATE_FMT;
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: false };
                } else if (col === 14 || col === 15) {
                    cell.numFmt = '@';
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                } else if ([1, 3, 16].includes(col)) {
                    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                } else {
                    cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                }
            });
        });

        const endDataRow = Math.max(startRow, startRow + dataRows.length - 1);
        const totRow = endDataRow + 1;
        ws.mergeCells(totRow, 1, totRow, 6);
        ws.getCell(totRow, 1).value = 'Total';
        ws.getCell(totRow, 1).alignment = { horizontal: 'center', vertical: 'middle' };
        const sumCols = [
            [7, 'G', tot.pph21],
            [8, 'H', tot.pph22],
            [9, 'I', tot.pph23],
            [10, 'J', tot.ppn],
            [11, 'K', tot.totalPajak]
        ];
        sumCols.forEach(([col, letCol, resVal]) => {
            const c = ws.getCell(totRow, col);
            c.value = { formula: `SUM(${letCol}${startRow}:${letCol}${endDataRow})`, result: resVal };
            c.numFmt = ACC_FMT;
            c.alignment = { horizontal: 'right', vertical: 'middle' };
        });
        for (let c = 1; c <= 16; c++) {
            const cell = ws.getCell(totRow, c);
            cell.font = { name: 'Arial', size: 9.5, bold: true };
            cell.border = thinBorder;
        }
        ws.getRow(totRow).height = 20;

        const ketRow = totRow + 2;
        ws.getCell(ketRow, 1).value = 'Ket : Pajak yang di bayar oleh sekolah (tidak dari SIPLAH)';
        ws.getCell(ketRow, 1).font = { name: 'Arial', size: 10, bold: true };

        const sigRow = ketRow + 2;
        const setSigCenter = (rowNum, startCol, endCol, val, opts = {}) => {
            ws.mergeCells(rowNum, startCol, rowNum, endCol);
            const cell = ws.getCell(rowNum, startCol);
            cell.value = val;
            cell.font = { name: 'Arial', size: 9.5, bold: Boolean(opts.bold), underline: Boolean(opts.underline) };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
        };
        setSigCenter(sigRow, 12, 16, `${kotaTtd}, ${tglTtd}`, { bold: false });
        setSigCenter(sigRow + 1, 2, 5, 'MENGETAHUI,', { bold: true });
        setSigCenter(sigRow + 2, 2, 5, 'KEPALA SEKOLAH', { bold: true });
        setSigCenter(sigRow + 2, 12, 16, 'BENDAHARA BOS', { bold: true });
        setSigCenter(sigRow + 6, 2, 5, ks.nama, { bold: true, underline: true });
        setSigCenter(sigRow + 7, 2, 5, ks.nip, { bold: true });
        setSigCenter(sigRow + 6, 12, 16, bend.nama, { bold: true, underline: true });
        setSigCenter(sigRow + 7, 12, 16, bend.nip, { bold: true });

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const cleanSek = (sc.sekolah || 'SDN_CIPTAGUMATI').replace(/[^a-zA-Z0-9_-]/g, '_');
        a.download = `Rincian_Pajak_BOS_TA_${meta.year}_${cleanSek}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('File Excel Rincian Pajak Sekolah (SD_SMP .xlsx) berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel Pajak: ' + err.message, 'error');
    }
}
