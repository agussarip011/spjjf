// --- 3 DOKUMEN KONSUMSI RAPAT (DUKUNG MULTI-HARI OTOMATIS HARI PERTAMA..KE-N DALAM 1 KALI PRINT) ---
const HARI_KE_WORDS = [
    '', 'HARI PERTAMA', 'HARI KEDUA', 'HARI KETIGA', 'HARI KEEMPAT',
    'HARI KELIMA', 'HARI KEENAM', 'HARI KETUJUH', 'HARI KEDELAPAN',
    'HARI KESEMBILAN', 'HARI KESEPULUH'
];

function getHariKeLabel(dayNum) {
    return HARI_KE_WORDS[dayNum] || `HARI KE-${dayNum}`;
}

function cleanCombinedKonsumsiAgenda(agendaText) {
    const raw = String(agendaText || '').trim();
    if (!raw) return 'Kegiatan Rapat Sekolah';
    const cleaned = raw
        .replace(/^konsumsi\s*\(\s*(makan|makanan|snack|kudapan)\s*\)\s*/i, '')
        .replace(/^beban\s+makanan\s+dan\s+minuman\s+rapat\s*-\s*jamuan\s+(makan|snack)\s+box\s*/i, 'Jamuan Tamu Rapat Sekolah ')
        .replace(/^beban\s+makanan\s+dan\s+minuman\s+jamuan\s+tamu\s*-\s*jamuan\s+(makan|snack)\s+box\s*/i, 'Jamuan Tamu Kegiatan Sekolah ')
        .trim();
    return cleaned ? (cleaned[0].toUpperCase() + cleaned.slice(1)) : raw;
}

function formatKonsumsiCompSummary(meta) {
    if (!meta) return '';
    if (meta.participantMode === 'tukang') return `${meta.tukangCount} Pekerja / Tukang Pemeliharaan`;
    if (meta.participantMode === 'tamu_only') return `${meta.tamuCount} Tamu (${meta.ketTamu})`;
    return `${meta.guruCount} Guru/PTK${meta.tamuCount > 0 ? ` + ${meta.tamuCount} Tamu (${meta.ketTamu})` : ' Internal'}`;
}

function formatNotulenPesertaLabel(pesertaCount, meta) {
    const cnt = Number(pesertaCount) || 0;
    if (meta && meta.participantMode === 'tukang') {
        return `${cnt} Orang (Pekerja / Tukang Pemeliharaan)`;
    }
    if (meta && (meta.isKonsumsiTamu || meta.participantMode === 'tamu_only')) {
        const comp = formatKonsumsiCompSummary(meta);
        return comp ? `${cnt} Orang (${comp})` : `${cnt} Orang`;
    }
    return `${cnt} Orang`;
}

function buildPenerimaKonsumsiHtml(m, extraClass = '') {
    const sc = appState.school;
    const peserta = getMeetingParticipants(m);
    const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(m) : {
        isSnack: false, jenisLabel: 'Makan', hargaSatuan: 30000, totalPorsi: peserta.length,
        jumlahPeserta: peserta.length, volumePerOrang: 1, guruCount: peserta.length, tamuCount: 0,
        tukangCount: 0, participantMode: 'guru_plus_tamu', ketTamu: 'Narasumber / Pengawas Pembina', nominal: m?.nominal || 0
    };
    const mode = 'pisah';
    const isCombined = false;
    const snackMeta = null;

    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const cfg = appState.layout?.konsumsi?.hadir || getDefaultLayout().konsumsi.hadir;
    // Upgrade halus untuk state lama yang masih memakai default TTD lama (32px / 32%) agar kotak TTD guru lebih lega
    const isOldDefaultWidths = Number(cfg.ttd) === 32 && Number(cfg.vol) === 7 && Number(cfg.sat) === 8;
    const effTtdW = isOldDefaultWidths ? 36 : Number(cfg.ttd || 36);
    const effGolW = isOldDefaultWidths ? 9 : Number(cfg.gol || 9);
    const effVolW = isOldDefaultWidths ? 6 : Number(cfg.vol || 6);
    const effSatW = isOldDefaultWidths ? 7 : Number(cfg.sat || 7);
    const effNamaW = isOldDefaultWidths ? 23 : Number(cfg.nama || 23);
    const halfTtd = (effTtdW / 2).toFixed(1);
    const offset = typeof sc.logoOffset === 'number' ? sc.logoOffset : 4;
    const lk = sc.logoKiri ? `<img src="${sc.logoKiri}" alt="Logo Pemda">` : '';
    const kr = sc.logoKanan ? `<img src="${sc.logoKanan}" alt="Logo Sekolah">` : '';

    const totalDays = Math.max(1, Number(meta.volumePerOrang) || 1);
    const baseTitle = isCombined
        ? `Konsumsi (Makan & Snack) ${cleanCombinedKonsumsiAgenda(m.agenda)}`
        : (m.agenda || 'Konsumsi Kegiatan Sekolah');

    // Penyesuaian otomatis 1 halaman Landscape (A4/F4) dengan kotak TTD lebih lega untuk tanda tangan guru
    const rowCount = Math.max(1, peserta.length);
    const rawUserRowH = Number(cfg.rowH) || 36;
    const desiredRowH = rawUserRowH === 32 ? 36 : rawUserRowH;
    const userFont = Number(cfg.font) || 9;
    const maxSafeRowH = rowCount > 7 ? Math.max(18, Math.floor((445 / rowCount) - 5)) : desiredRowH;
    const effRowH = Math.min(desiredRowH, maxSafeRowH);
    const effFont = rowCount >= 14 ? Math.min(userFont, 8) : (rowCount >= 11 ? Math.min(userFont, 8.5) : userFont);
    const effSigSpace = rowCount >= 13 ? 42 : (rowCount >= 10 ? 50 : 56);

    const rowsHtml = peserta.map((p, i) => {
        const no = i + 1, odd = no % 2 === 1;
        const namaHtml = p.nama
            ? `<span class="bold">${esc(p.nama)}</span>`
            : `<span style="color:#334155; font-style:italic;">.............................................. (${esc(p.statusLabel || 'Tamu')})</span>`;
        const jabText = p.isGuest
            ? `${p.jabatan || 'Tamu / Narasumber'} (${p.statusLabel || 'Tamu'})`
            : (p.jabatan || (p.nama ? '-' : ''));

        if (isCombined && snackMeta) {
            return `<tr>
                <td class="text-center">${no}</td>
                <td>${namaHtml}</td>
                <td>${esc(jabText)}</td>
                <td class="text-center">${esc(p.golongan || '-')}</td>
                <td class="text-center">1 Porsi</td>
                <td class="text-center">1 Porsi</td>
                <td class="ttd-l" style="width:${halfTtd}%;"><div style="height:${effRowH}px;">${odd ? no : ''}</div></td>
                <td class="ttd-r" style="width:${halfTtd}%;"><div style="height:${effRowH}px;">${!odd ? no : ''}</div></td>
            </tr>`;
        }
        return `<tr>
            <td class="text-center">${no}</td>
            <td>${namaHtml}</td>
            <td>${esc(jabText)}</td>
            <td class="text-center">${esc(p.golongan || '-')}</td>
            <td class="text-center">1</td>
            <td class="text-center">Porsi</td>
            <td class="ttd-l" style="width:${halfTtd}%;"><div style="height:${effRowH}px;">${odd ? no : ''}</div></td>
            <td class="ttd-r" style="width:${halfTtd}%;"><div style="height:${effRowH}px;">${!odd ? no : ''}</div></td>
        </tr>`;
    }).join('');

    const dayDates = typeof getKonsumsiMultiDayDates === 'function' ? getKonsumsiMultiDayDates(m, totalDays) : [m.tanggal];
    const pagesHtml = [];
    for (let day = 1; day <= totalDays; day++) {
        const dayIso = dayDates[day - 1] || m.tanggal;
        const dayTitle = totalDays > 1 ? `${baseTitle} ${getHariKeLabel(day)}` : baseTitle;
        const pageBreakCls = (day < totalDays && !extraClass.includes('print-page-break'))
            ? `${extraClass} print-page-break mb-6`
            : `${extraClass}${day < totalDays ? ' mb-6' : ''}`;

        pagesHtml.push(`
        <div class="doc-page is-landscape kons-hadir-compact ${pageBreakCls}" style="font-size:${effFont}pt;">
            <div class="kop-wrap kons-kop" style="width:${cfg.tableW || 100}%; margin-left:auto; margin-right:auto; padding-left:${offset}%; padding-right:${offset}%;">
                <div class="kop-logo">${lk}</div>
                <div class="kop-text">
                    <div class="kop-l1">DAFTAR BUKTI PENERIMA KONSUMSI KEGIATAN</div>
                    <div class="kop-l2" style="max-width:94%; margin:2px auto;">${esc(dayTitle)}</div>
                    <div style="font-size:9.5pt; font-weight:bold;">${esc(fmtBulanTahun(dayIso))}</div>
                </div>
                <div class="kop-logo">${kr}</div>
            </div>
            <div class="flex-between" style="width:${cfg.tableW || 100}%; margin:0 auto 5px auto; padding:0 6%; font-size:${effFont}pt;">
                <table class="plain" style="width:auto;">
                    <tr><td style="width:92px;">Nomor</td><td>: <strong>${esc(m.nomorBnu)}</strong></td></tr>
                    <tr><td>Nama Sekolah</td><td>: ${esc(sc.sekolah)}</td></tr>
                    <tr><td>Kecamatan</td><td>: ${esc(sc.kecamatan)}</td></tr>
                    <tr><td>Kabupaten</td><td>: ${esc(sc.kota)}</td></tr>
                </table>
                <table class="plain" style="width:auto;">
                    <tr><td style="width:92px;">Program</td><td>: ${esc(m.program)}</td></tr>
                    <tr><td>Kode Rekening</td><td>: ${esc(m.kodeKegiatan)}</td></tr>
                </table>
            </div>
            <table class="tbl fixed-tbl" style="width:${cfg.tableW || 100}%; margin-left:auto; margin-right:auto; font-size:${effFont}pt;">
                <thead>
                    <tr>
                        <th style="width:${cfg.no || 4}%;">No</th>
                        <th style="width:${effNamaW}%;">Nama</th>
                        <th style="width:${cfg.jabatan || 15}%;">Jabatan</th>
                        <th style="width:${effGolW}%;">Gol. / Ruang</th>
                        ${isCombined && snackMeta
                            ? `<th style="width:${effVolW}%;">Makan</th><th style="width:${effSatW}%;">Snack</th>`
                            : `<th style="width:${effVolW}%;">Volume</th><th style="width:${effSatW}%;">Satuan</th>`}
                        <th colspan="2" style="width:${effTtdW}%;">Tanda Tangan</th>
                    </tr>
                    <tr style="font-size:7.5pt; font-style:italic;">
                        <th>1</th><th>2</th><th>3</th><th></th><th>4</th><th>5</th><th colspan="2">8</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml || '<tr><td colspan="8" class="text-center italic">Belum ada peserta hadir.</td></tr>'}
                    ${isCombined && snackMeta
                        ? `<tr style="background:#f8fafc;"><td colspan="4" class="bold">JUMLAH</td><td class="text-center bold">${peserta.length} Porsi</td><td class="text-center bold">${peserta.length} Porsi</td><td colspan="2"></td></tr>`
                        : `<tr style="background:#f8fafc;"><td colspan="4" class="bold">JUMLAH</td><td class="text-center bold">${peserta.length}</td><td class="text-center bold">Porsi</td><td colspan="2"></td></tr>`}
                </tbody>
            </table>
            <div class="sig-grid-2" style="max-width:780px; margin:8px auto 0 auto; font-size:${effFont}pt; line-height:1.25;">
                <div style="text-align:center;">
                    <div>Mengetahui/Menyetujui</div>
                    <div>Kepala Sekolah,</div>
                    <div class="sig-space" style="height:${effSigSpace}px;"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div class="bold">${esc(ks.nip)}</div>
                </div>
                <div style="text-align:center;">
                    <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(dayIso, true))}</div>
                    <div>Dibayar Lunas Tgl. ${esc(fmtDateId(m.tanggalLunas || m.tanggal, true))}</div>
                    <div>Bendahara BOS,</div>
                    <div class="sig-space" style="height:${Math.max(32, effSigSpace - 12)}px;"></div>
                    <div class="bold underline">${esc(bend.nama)}</div>
                    <div class="bold">${esc(bend.nip)}</div>
                </div>
            </div>
        </div>`);
    }
    return pagesHtml.join('');
}

function buildDaftarHadirKegiatanHtml(m, extraClass = '') {
    const peserta = getMeetingParticipants(m);
    const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(m) : { volumePerOrang: 1 };
    const totalDays = Math.max(1, Number(meta.volumePerOrang) || 1);
    const ks = getKepalaSekolahForPrint();
    const cfg = appState.layout?.konsumsi?.kegiatan || getDefaultLayout().konsumsi.kegiatan;
    const kegRowH = Number(cfg.rowH) === 36 ? 42 : (Number(cfg.rowH) || 42);
    const kegTtdW = Number(cfg.ttd) === 28 ? 31 : (Number(cfg.ttd) || 31);
    const halfTtd = (kegTtdW / 2).toFixed(1);

    const rows = peserta.map((p, i) => {
        const no = i + 1, odd = no % 2 === 1;
        const namaCell = p.nama
            ? esc(p.nama)
            : `<span style="color:#334155; font-style:italic;">............................................ (${esc(p.statusLabel || 'Tamu')})</span>`;
        const jabCell = p.isGuest
            ? `${esc(p.jabatan || 'Tamu / Narasumber')} (${esc(p.statusLabel || 'Tamu')})`
            : esc(p.jabatan || '-');
        return `<tr>
            <td class="text-center">${no}</td>
            <td>${namaCell}</td>
            <td class="text-center">${esc(p.nip || '-')}</td>
            <td class="text-center">${jabCell}</td>
            <td class="ttd-l" style="width:${halfTtd}%;"><div style="height:${kegRowH}px;">${odd ? no : ''}</div></td>
            <td class="ttd-r" style="width:${halfTtd}%;"><div style="height:${kegRowH}px;">${!odd ? no : ''}</div></td>
        </tr>`;
    }).join('');

    const sc = appState.school || {};
    const dayDates = typeof getKonsumsiMultiDayDates === 'function' ? getKonsumsiMultiDayDates(m, totalDays) : [m.tanggal];
    const pagesHtml = [];
    for (let day = 1; day <= totalDays; day++) {
        const dayIso = dayDates[day - 1] || m.tanggal;
        const dayAgenda = totalDays > 1 ? `${m.agenda} ${getHariKeLabel(day)}` : m.agenda;
        const pageBreakCls = (day < totalDays && !extraClass.includes('print-page-break'))
            ? `${extraClass} print-page-break mb-6`
            : `${extraClass}${day < totalDays ? ' mb-6' : ''}`;

        pagesHtml.push(`
        <div class="doc-page is-portrait ${pageBreakCls}" style="font-size:${cfg.font || 9.5}pt;">
            ${buildKopHtml(cfg.tableW || 100)}
            <div class="doc-title" style="margin-bottom:10px; text-decoration:none;">DAFTAR HADIR KEGIATAN</div>
            <table class="tbl" style="width:${cfg.tableW || 100}%; margin:0 auto 10px auto; font-size:${cfg.font || 9.5}pt;">
                <tr><td style="width:28%;">Jenis Kegiatan</td><td class="bold">${esc(dayAgenda)}</td></tr>
                <tr><td>Hari</td><td>${esc(fmtHariId(dayIso))}</td></tr>
                <tr><td>Tanggal</td><td>${esc(fmtDateId(dayIso, false))}</td></tr>
                <tr><td>Waktu</td><td>${esc(m.waktu)}</td></tr>
                <tr><td>Acara</td><td>${esc(dayAgenda)}</td></tr>
            </table>
            <table class="tbl fixed-tbl" style="width:${cfg.tableW || 100}%; margin:0 auto; font-size:${cfg.font || 9.5}pt;">
                <thead>
                    <tr>
                        <th style="width:6%;">No</th>
                        <th style="width:${Number(cfg.ttd) === 28 ? 25 : (cfg.nama || 25)}%;">Nama</th>
                        <th style="width:${Number(cfg.ttd) === 28 ? 22 : (cfg.nip || 22)}%;">NIP/NUPTK</th>
                        <th style="width:${cfg.jabatan || 16}%;">Jabatan</th>
                        <th colspan="2" style="width:${kegTtdW}%;">Tanda Tangan</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
            <div class="sig-right" style="width:${cfg.tableW || 100}%; margin:14px auto 0 auto; font-size:${cfg.font || 9.5}pt;">
                <div style="text-align:center;">
                    <div>${esc(sc.kecamatan || '')}${sc.kecamatan ? ', ' : ''}${esc(fmtDateId(dayIso, false))}</div>
                    <div>Kepala Sekolah,</div>
                    <div class="sig-space"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </div>
            </div>
        </div>`);
    }
    return pagesHtml.join('');
}

function buildResumeRapatHtml(m, extraClass = '', showSkipNotice = false) {
    const sc = appState.school;
    const peserta = getMeetingParticipants(m);
    const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(m) : null;
    const pesertaLabel = formatNotulenPesertaLabel(peserta.length, meta);
    const cleanAcara = cleanCombinedKonsumsiAgenda(m.agenda);
    const ks = getKepalaSekolahForPrint();
    const notulis = getNotulisForPrint(m);
    const cfg = appState.layout?.konsumsi?.resume || getDefaultLayout().konsumsi.resume;
    const skipNotice = (showSkipNotice && m.cetakResume === false)
        ? `<div class="no-print" style="margin-bottom:12px; padding:10px 12px; border-radius:8px; background:#fffbeb; border:1px solid #fcd34d; color:#78350f; font-family:Inter,sans-serif; font-size:12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span><strong>Status: Tidak Ikut Dicetak di Cetak Banyak</strong> (Notulen &amp; Daftar Hadir Kegiatan cukup 1 lembar per kegiatan/BNU).</span>
            <button type="button" onclick="updateMeetingField('${esc(m.id)}','cetakResume',true); renderKonsumsiTable();" style="padding:4px 10px; border-radius:6px; background:#d97706; color:#fff; font-weight:700; border:0; cursor:pointer;">Aktifkan Cetak Resume</button>
           </div>`
        : '';

    const dateRange = typeof formatKonsumsiDateRange === 'function'
        ? formatKonsumsiDateRange(m)
        : { hariTanggalLabel: fmtDateId(m.tanggal, true), lastIso: m.tanggal };

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:${cfg.font || 10.5}pt;">
        ${skipNotice}
        ${buildKopHtml()}
        <div class="doc-title" style="margin-bottom:12px;">NOTULEN / RESUME RAPAT</div>
        <table class="plain" style="margin-bottom:12px; font-size:${cfg.font || 10.5}pt;">
            <tr><td style="width:140px;">Hari / Tanggal</td><td style="width:12px;">:</td><td class="bold">${esc(dateRange.hariTanggalLabel)}</td></tr>
            <tr><td>Waktu</td><td>:</td><td>${esc(m.waktu)}</td></tr>
            <tr><td>Tempat</td><td>:</td><td>${esc(m.tempat)}</td></tr>
            <tr><td>Pimpinan Rapat</td><td>:</td><td>${esc(ks.nama)} (Kepala Sekolah)</td></tr>
            <tr><td>Notulis Rapat</td><td>:</td><td>${esc(notulis.nama)}</td></tr>
            <tr><td>Jumlah Peserta</td><td>:</td><td class="bold">${esc(pesertaLabel)}</td></tr>
            <tr><td>Acara / Kegiatan</td><td>:</td><td class="bold">${esc(cleanAcara)}</td></tr>
        </table>
        <div class="bold" style="border-top:1px solid #000; padding-top:8px; margin-bottom:6px;">Jalannya Rapat / Pembahasan &amp; Keputusan:</div>
        <div class="resume-box" style="min-height:${cfg.boxH || 240}px; font-size:${cfg.font || 10.5}pt;">${esc(m.resume || '(Belum ada uraian notulen. Klik "Buat Resume Otomatis" di atas.)')}</div>
        <div class="sig-grid-2" style="font-size:${cfg.font || 10.5}pt;">
            <div><div>Mengetahui,</div><div>Kepala Sekolah,</div><div class="sig-space"></div><div class="bold underline">${esc(ks.nama)}</div><div>${esc(ks.nip)}</div></div>
            <div><div>${esc(sc.kecamatan)}, ${esc(fmtDateId(dateRange.lastIso, false))}</div><div>Notulis Rapat,</div><div class="sig-space"></div><div class="bold underline">${esc(notulis.nama)}</div><div>${esc(notulis.nip)}</div></div>
        </div>
    </div>`;
}

// --- 4. LAMPIRAN DOKUMENTASI KEGIATAN (KOLASE 1-4 FOTO ADAPTIF & KETERANGAN) ---
const KONSUMSI_GRID_LABELS = [
    'Grid 1 (Kiri Atas)',
    'Grid 2 (Kanan Atas)',
    'Grid 3 (Kiri Bawah)',
    'Grid 4 (Kanan Bawah)'
];

function getKonsumsiPhotoSlotLabel(count, idx) {
    if (count === 1) return 'Foto 1 (Tengah Utama)';
    if (count === 2) return idx === 0 ? 'Foto 1 (Atas)' : 'Foto 2 (Bawah)';
    if (count === 3) {
        if (idx === 0) return 'Foto 1 (Kiri Atas)';
        if (idx === 1) return 'Foto 2 (Kanan Atas)';
        return 'Foto 3 (Tengah Bawah)';
    }
    return KONSUMSI_GRID_LABELS[idx] || `Foto ${idx + 1}`;
}

function getKonsumsiPhotoCount(m) {
    const n = parseInt(m?.photoCount, 10);
    return [1, 2, 3, 4].includes(n) ? n : 4;
}

function getDefaultKonsumsiGridCaptions(m) {
    const cleanAcara = cleanCombinedKonsumsiAgenda(m?.agenda);
    const pesertaCount = getMeetingParticipants(m).length;
    return [
        `Pembukaan & Arahan Kepala Sekolah (${cleanAcara})`,
        `Pemaparan Materi & Diskusi Peserta Kegiatan`,
        `Pelaksanaan Kegiatan & Pembagian Konsumsi (${m?.nomorBnu || '-'})`,
        `Dokumentasi Bersama Peserta Kegiatan (${pesertaCount} Orang)`
    ];
}

function ensureKonsumsiPhotoGrid(m) {
    if (!m) return [];
    const defCaps = getDefaultKonsumsiGridCaptions(m);
    if (!Array.isArray(m.photoGrid) || m.photoGrid.length !== 4) {
        const old = Array.isArray(m.photoGrid) ? m.photoGrid : [];
        m.photoGrid = [0, 1, 2, 3].map(idx => ({
            dataUrl: typeof old[idx]?.dataUrl === 'string' ? old[idx].dataUrl : '',
            caption: (typeof old[idx]?.caption === 'string' && old[idx].caption.trim()) ? old[idx].caption : defCaps[idx]
        }));
    }
    m.photoCount = getKonsumsiPhotoCount(m);
    if (m.photoFit !== 'contain' && m.photoFit !== 'cover-crop') m.photoFit = 'contain';
    const rawBoxH = parseInt(m.photoBoxH, 10);
    m.photoBoxH = [135, 150, 170].includes(rawBoxH) ? rawBoxH : 150;
    return m.photoGrid;
}

function syncKonsumsiPhotoGridToPair(m) {
    if (!m || typeof findPairedConsumptionMeetings !== 'function') return;
    const copy = JSON.parse(JSON.stringify(ensureKonsumsiPhotoGrid(m)));
    const count = getKonsumsiPhotoCount(m);
    findPairedConsumptionMeetings(m).forEach(other => {
        other.photoGrid = JSON.parse(JSON.stringify(copy));
        other.photoCount = count;
        other.photoFit = m.photoFit || 'contain';
        other.photoBoxH = m.photoBoxH || 150;
    });
}

function updateKonsumsiPhotoCount(count) {
    const m = getActiveMeeting();
    if (!m) return;
    const n = parseInt(count, 10);
    if (![1, 2, 3, 4].includes(n)) return;
    ensureKonsumsiPhotoGrid(m);
    m.photoCount = n;
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    renderKonsumsiActivePrintSheets();
    toast(`Tata letak dokumentasi diatur menjadi ${n} Foto.`, 'success');
}

function renderKonsumsiPhotoGridEditor() {
    const container = document.getElementById('konsumsi-foto-grid-editor');
    if (!container) return;
    const m = getActiveMeeting();
    if (!m) {
        container.innerHTML = '<div class="col-span-2 py-4 text-center text-xs text-slate-400 italic">Pilih kegiatan rapat terlebih dahulu.</div>';
        return;
    }
    const grid = ensureKonsumsiPhotoGrid(m);
    const count = getKonsumsiPhotoCount(m);
    const fitSel = document.getElementById('sel-konsumsi-photo-fit');
    if (fitSel) fitSel.value = m.photoFit || 'contain';
    const sizeSel = document.getElementById('sel-konsumsi-photo-size');
    if (sizeSel) sizeSel.value = String(m.photoBoxH || 150);

    [1, 2, 3, 4].forEach(n => {
        const btn = document.getElementById(`btn-kfoto-count-${n}`);
        if (!btn) return;
        const active = n === count;
        btn.className = active
            ? 'px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition bg-[#0d5da6] text-white shadow-2xs'
            : 'px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition text-slate-700 hover:bg-white';
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const multiLbl = document.getElementById('lbl-konsumsi-multi-foto');
    if (multiLbl) {
        multiLbl.textContent = count === 1 ? 'Unggah 1 Foto' : `Unggah ${count} Foto Sekaligus`;
    }

    container.innerHTML = grid.slice(0, count).map((slot, idx) => {
        const hasImg = Boolean(slot.dataUrl);
        const slotLabel = getKonsumsiPhotoSlotLabel(count, idx);
        const spanClass = count === 1
            ? 'sm:col-span-2'
            : (count === 3 && idx === 2 ? 'sm:col-span-2 sm:w-1/2 sm:mx-auto' : '');
        return `
        <div class="${spanClass} rounded-xl border ${hasImg ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200 bg-slate-50/70'} p-2.5 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold ${hasImg ? 'bg-[#107c41] text-white' : 'bg-slate-200 text-slate-700'}">
                    <i class="fa-solid fa-image mr-1"></i>${esc(slotLabel)}
                </span>
                <div class="flex items-center gap-1">
                    <label class="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-300 text-slate-700 hover:text-[#0d5da6] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs transition">
                        <i class="fa-solid fa-upload text-[10px]"></i>
                        <span>${hasImg ? 'Ganti Foto' : 'Pilih Foto'}</span>
                        <input type="file" accept="image/*" onchange="handleKonsumsiSingleGridPhoto(${idx}, this)" class="hidden">
                    </label>
                    ${hasImg ? `<button type="button" onclick="clearKonsumsiGridPhoto(${idx})" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[11px] font-bold cursor-pointer" title="Hapus Foto ${idx + 1}"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                </div>
            </div>
            <div class="flex items-center gap-2.5">
                <div class="w-16 h-12 rounded-lg border border-slate-300 bg-white overflow-hidden shrink-0 flex items-center justify-center p-0.5">
                    ${hasImg
                        ? `<img src="${esc(slot.dataUrl)}" alt="Thumb ${idx + 1}" class="max-w-full max-h-full object-contain">`
                        : `<i class="fa-regular fa-image text-slate-300 text-lg"></i>`}
                </div>
                <div class="flex-1 min-w-0">
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Keterangan Foto ${idx + 1}:</label>
                    <input type="text" value="${esc(slot.caption)}" oninput="updateKonsumsiGridCaption(${idx}, this.value)" placeholder="Tulis keterangan Foto ${idx + 1}..." class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:border-[#107c41] outline-none">
                </div>
            </div>
        </div>`;
    }).join('');
}

function handleKonsumsiSingleGridPhoto(gridIdx, inp) {
    const m = getActiveMeeting();
    const file = inp?.files?.[0];
    if (!m || !file) return;
    if (!file.type.startsWith('image/')) {
        toast('Pilih file gambar (.jpg / .png / .webp).', 'error');
        inp.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
        compressTxPhotoDataUrl(ev.target.result, (compressedUrl) => {
            const grid = ensureKonsumsiPhotoGrid(m);
            if (grid[gridIdx]) grid[gridIdx].dataUrl = compressedUrl;
            syncKonsumsiPhotoGridToPair(m);
            saveState();
            renderKonsumsiActivePrintSheets();
            toast(`${getKonsumsiPhotoSlotLabel(getKonsumsiPhotoCount(m), gridIdx)} berhasil dipasang!`, 'success');
        });
    };
    reader.readAsDataURL(file);
    inp.value = '';
}

function handleKonsumsiMultiPhotoUpload(inp) {
    const m = getActiveMeeting();
    if (!m || !inp?.files || inp.files.length === 0) return;
    const files = Array.from(inp.files).filter(f => f.type.startsWith('image/')).slice(0, 4);
    if (files.length === 0) {
        toast('Pilih file gambar (.jpg / .png / .webp).', 'error');
        inp.value = '';
        return;
    }
    const grid = ensureKonsumsiPhotoGrid(m);
    const wasAllEmpty = grid.every(s => !s.dataUrl);
    if (wasAllEmpty) {
        m.photoCount = files.length;
    } else if (files.length > getKonsumsiPhotoCount(m)) {
        m.photoCount = files.length;
    }
    const activeLimit = getKonsumsiPhotoCount(m);
    let done = 0;
    files.forEach((f, idx) => {
        const reader = new FileReader();
        reader.onload = ev => {
            compressTxPhotoDataUrl(ev.target.result, (compressedUrl) => {
                // Cari slot kosong pertama dalam batas jumlah foto aktif, atau timpa sesuai urutan
                let targetIdx = grid.findIndex((s, sIdx) => sIdx < activeLimit && !s.dataUrl && sIdx >= idx);
                if (targetIdx < 0) targetIdx = Math.min(idx, activeLimit - 1);
                grid[targetIdx].dataUrl = compressedUrl;
                done++;
                if (done === files.length) {
                    syncKonsumsiPhotoGridToPair(m);
                    saveState();
                    renderKonsumsiActivePrintSheets();
                    toast(`${files.length} foto berhasil dipasang (Tata letak ${activeLimit} Foto)!`, 'success');
                }
            });
        };
        reader.readAsDataURL(f);
    });
    inp.value = '';
}

function updateKonsumsiGridCaption(gridIdx, val) {
    const m = getActiveMeeting();
    if (!m) return;
    const grid = ensureKonsumsiPhotoGrid(m);
    if (!grid[gridIdx]) return;
    grid[gridIdx].caption = val;
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    const capEl = document.getElementById(`kons-print-grid-cap-${gridIdx}`);
    if (capEl) {
        capEl.innerHTML = `<strong>Foto ${gridIdx + 1}:</strong> ${esc(val || '-')}`;
    } else {
        const elF = document.getElementById('render-konsumsi-foto-single');
        if (elF) elF.innerHTML = buildDokumentasiKonsumsiHtml(m, 'paper-sheet');
    }
}

function autoFillKonsumsiGridCaptions() {
    const m = getActiveMeeting();
    if (!m) return;
    const grid = ensureKonsumsiPhotoGrid(m);
    const defCaps = getDefaultKonsumsiGridCaptions(m);
    grid.forEach((slot, idx) => { slot.caption = defCaps[idx]; });
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    renderKonsumsiActivePrintSheets();
    toast(`Keterangan foto telah diisi otomatis sesuai kegiatan rapat!`, 'success');
}

function clearKonsumsiGridPhoto(gridIdx) {
    const m = getActiveMeeting();
    if (!m) return;
    const grid = ensureKonsumsiPhotoGrid(m);
    if (grid[gridIdx]) grid[gridIdx].dataUrl = '';
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    renderKonsumsiActivePrintSheets();
    toast(`Foto ${gridIdx + 1} dihapus.`, 'info');
}

function clearAllKonsumsiGridPhotos() {
    const m = getActiveMeeting();
    if (!m) return;
    const grid = ensureKonsumsiPhotoGrid(m);
    grid.forEach(slot => { slot.dataUrl = ''; });
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    renderKonsumsiActivePrintSheets();
    toast('Seluruh foto dokumentasi telah dikosongkan.', 'info');
}

function updateKonsumsiPhotoFit(val) {
    const m = getActiveMeeting();
    if (!m) return;
    m.photoFit = val === 'cover-crop' ? 'cover-crop' : 'contain';
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    renderKonsumsiActivePrintSheets();
}

function updateKonsumsiPhotoBoxHeight(val) {
    const m = getActiveMeeting();
    if (!m) return;
    const h = parseInt(val, 10);
    m.photoBoxH = [135, 150, 170].includes(h) ? h : 150;
    syncKonsumsiPhotoGridToPair(m);
    saveState();
    renderKonsumsiActivePrintSheets();
}

function buildDokumentasiKonsumsiHtml(m, extraClass = '') {
    const sc = appState.school;
    const peserta = getMeetingParticipants(m);
    const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(m) : null;
    const pesertaLabel = formatNotulenPesertaLabel(peserta.length, meta);
    const cleanAcara = cleanCombinedKonsumsiAgenda(m.agenda);
    const ks = getKepalaSekolahForPrint();
    const grid = ensureKonsumsiPhotoGrid(m);
    const photoCount = getKonsumsiPhotoCount(m);
    const isCover = m.photoFit === 'cover-crop';
    const baseBoxH = [135, 150, 170].includes(Number(m.photoBoxH)) ? Number(m.photoBoxH) : 150;
    // Skala tinggi kotak proporsional agar 1 atau 2 foto tampil lega & pas 1 halaman cetak Portrait
    const slotH = photoCount === 1
        ? Math.round(baseBoxH * 2.05)
        : (photoCount === 2 ? Math.round(baseBoxH * 1.18) : baseBoxH);
    const innerMaxH = Math.max(96, slotH - 14);
    const defCaps = getDefaultKonsumsiGridCaptions(m);

    const gridCellsHtml = grid.slice(0, photoCount).map((slot, idx) => {
        const capText = (slot.caption && slot.caption.trim()) ? slot.caption.trim() : defCaps[idx];
        const imgStyle = isCover
            ? 'width:100%; height:100%; object-fit:cover; display:block; border-radius:2px;'
            : `max-width:96%; max-height:${innerMaxH}px; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto;`;
        const imgContent = slot.dataUrl
            ? `<img src="${esc(slot.dataUrl)}" class="${isCover ? 'fit-cover' : 'fit-contain'}" alt="Dokumentasi Foto ${idx + 1}" style="${imgStyle}">`
            : `<div style="text-align:center; padding:10px; color:#64748b;">
                <div style="font-weight:bold; font-size:9pt; color:#475569;">FOTO KEGIATAN ${idx + 1}</div>
                <div style="font-size:7.8pt; margin-top:3px;">(Unggah foto di panel atas)</div>
               </div>`;
        let cardLayoutStyle = '';
        if (photoCount === 3 && idx === 2) {
            cardLayoutStyle = 'grid-column:1 / -1; width:calc(50% - 4px); margin:0 auto;';
        }
        return `
        <div class="doc-photo-card" style="${cardLayoutStyle} border:1px solid #000; background:#fff; display:flex; flex-direction:column; min-width:0; page-break-inside:avoid; break-inside:avoid;">
            <div class="doc-photo-slot" style="height:${slotH}px; width:100%; padding:6px 8px; background:#fff; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                ${imgContent}
            </div>
            <div id="kons-print-grid-cap-${idx}" style="border-top:1px solid #000; padding:4px 6px; background:#f8fafc; text-align:center; font-size:8.2pt; line-height:1.3; min-height:31px; display:flex; align-items:center; justify-content:center;">
                <span><strong>Foto ${idx + 1}:</strong> ${esc(capText)}</span>
            </div>
        </div>`;
    }).join('');

    const wrapCls = photoCount <= 2 ? 'doc-photo-stack' : 'doc-photo-grid-2';
    const wrapStyle = photoCount === 1
        ? 'display:flex; flex-direction:column; width:84%; max-width:520px; margin:0 auto 10px auto;'
        : (photoCount === 2
            ? 'display:flex; flex-direction:column; gap:10px; width:76%; max-width:460px; margin:0 auto 10px auto;'
            : 'display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:8px; width:100%; margin-bottom:10px;');

    const fotoDateRange = typeof formatKonsumsiDateRange === 'function'
        ? formatKonsumsiDateRange(m)
        : { hariTanggalLabel: fmtDateId(m.tanggal, true), lastIso: m.tanggal };

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.3pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="margin-bottom:2px;">LAMPIRAN DOKUMENTASI KEGIATAN</div>
        <div class="doc-subtitle" style="margin-bottom:8px; font-weight:bold;">${esc(cleanAcara.toUpperCase())}</div>
        <table class="tbl" style="width:100%; margin:0 auto 8px auto; font-size:8.8pt;">
            <tr><td style="width:24%;" class="bold">Nama Kegiatan</td><td class="bold">${esc(cleanAcara)}</td></tr>
            <tr><td class="bold">Hari / Tanggal</td><td>${esc(fotoDateRange.hariTanggalLabel)} &nbsp;&bull;&nbsp; Waktu: ${esc(m.waktu || '-')}</td></tr>
            <tr><td class="bold">Tempat / Nomor Bukti</td><td>${esc(m.tempat || ('Ruang Guru ' + (sc.sekolah || 'Sekolah')))} &nbsp;&bull;&nbsp; No. BNU: <strong>${esc(m.nomorBnu || '-')}</strong></td></tr>
            <tr><td class="bold">Peserta Kegiatan</td><td>${esc(formatNotulenPesertaLabel(peserta.length, meta))}</td></tr>
        </table>
        <div class="${wrapCls}" data-photo-count="${photoCount}" style="${wrapStyle}">
            ${gridCellsHtml}
        </div>
        <div class="sig-right" style="width:100%; margin:8px auto 0 auto; font-size:9.2pt;">
            <div>
                <div>${esc(sc.kecamatan)}, ${esc(fmtDateId(fotoDateRange.lastIso, false))}</div>
                <div>Kepala Sekolah,</div>
                <div class="sig-space" style="height:44px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div>${esc(ks.nip)}</div>
            </div>
        </div>
    </div>`;
}
