// ==================== GENERATOR PINTAR SURAT UNDANGAN, JADWAL KOMBEL & SPT (MODUL KONSUMSI) ====================
// Terintegrasi otomatis dengan Data Rapat Aktif (getActiveMeeting), Profil Sekolah, Pegawai, Cetak F4/A4, & Ekspor Word (.doc).

const SURAT_KONSUMSI_TPL_META = {
    undangan: {
        label: 'Surat Undangan',
        short: 'Undangan Rapat',
        icon: 'fa-envelope-open-text',
        codeMid: 'UND'
    },
    kombel: {
        label: 'Jadwal Kegiatan Kombel',
        short: 'Jadwal Kombel',
        icon: 'fa-calendar-week',
        codeMid: 'KBL'
    },
    perintah: {
        label: 'Surat Perintah Tugas',
        short: 'SPT Kegiatan',
        icon: 'fa-file-signature',
        codeMid: 'SPT'
    }
};

function _isKombelActivity(cleanAcara, progCode, blueprintKey) {
    const text = String(cleanAcara || '').toLowerCase();
    const code = String(progCode || '').trim();
    if (/\b(kombel|komunitas\s+belajar|kkg|berbagi\s+praktik\s+baik|lokakarya|workshop|iht)\b/.test(text)) return true;
    if (['kombel', 'numerasi', 'literasi', 'refleksi', 'berorientasi_murid', 'asesmen_umpan_balik', 'kurikulum'].includes(blueprintKey)) {
        return code.startsWith('04.06.') || /\b(peningkatan\s+kompetensi|pembelajaran|guru|pendidik|komunitas)\b/.test(text);
    }
    return code.startsWith('04.06.01') || code.startsWith('04.06.02');
}

function _getSchoolShortSuratCode() {
    const cfgCode = String(appState.transporConfig?.kodeSekolahSurat || '').trim();
    if (cfgCode) return cfgCode.toUpperCase();
    const nama = String(appState.school?.sekolah || 'SDN').toUpperCase();
    const clean = nama.replace(/^SD\s+NEGERI\s+/i, '').replace(/^SDN\s+/i, '').trim();
    const abbr = clean.replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'SEK';
    return `SDN-${abbr}`;
}

function _getSuratKlasifikasiPrefix(tplType, blueprintKey) {
    if (tplType === 'perintah') return '800';
    const scName = String(appState.school?.sekolah || '').toUpperCase();
    if (tplType === 'kombel') {
        if (/\b(SMP|MTS)\b/.test(scName)) return '421.3';
        if (/\b(TK|PAUD|RA)\b/.test(scName)) return '421.1';
        return '421.2';
    }
    // Surat Undangan Rapat/Kegiatan
    if (['kombel', 'numerasi', 'literasi', 'refleksi', 'berorientasi_murid', 'asesmen_umpan_balik', 'kurikulum', 'anti_perundungan'].includes(blueprintKey)) {
        if (/\b(SMP|MTS)\b/.test(scName)) return '421.3';
        return '421.2';
    }
    return '005';
}

function _getSequentialSuratIndex(m) {
    const list = Array.isArray(appState.meetings) ? appState.meetings : [];
    const seenKeys = [];
    const curKey = `${getMeetingMonthKey(m)}||${String(m?.nomorBnu || m?.id || '').trim().toUpperCase()}`;
    list.forEach(item => {
        const k = `${getMeetingMonthKey(item)}||${String(item?.nomorBnu || item?.id || '').trim().toUpperCase()}`;
        if (!seenKeys.includes(k)) seenKeys.push(k);
    });
    const pos = seenKeys.indexOf(curKey);
    const num = pos >= 0 ? (pos + 1) : 1;
    return String(num).padStart(3, '0');
}

function _computePreviousWorkingIsoDate(isoDate, daysBack = 2) {
    const raw = String(isoDate || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date().toISOString().slice(0, 10);
    const [y, mo, d] = raw.split('-').map(Number);
    const dt = new Date(y, (mo || 1) - 1, d || 1, 12, 0, 0);
    const pad = n => String(n).padStart(2, '0');
    const toIso = (x) => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    const isSchoolOfficeOpen = (iso, dObj) => {
        if (dObj.getDay() === 0 || dObj.getDay() === 6) return false;
        if (typeof isCalendarSchoolWorkingDay === 'function') {
            return isCalendarSchoolWorkingDay(iso, { allowWeekend: false, allowSchoolBreak: true });
        }
        if (typeof getNonWorkingDayReason === 'function' && getNonWorkingDayReason(iso)) return false;
        return true;
    };
    let remaining = Math.max(1, Number(daysBack) || 1);
    for (let guard = 0; guard < 30 && remaining > 0; guard++) {
        dt.setDate(dt.getDate() - 1);
        if (isSchoolOfficeOpen(toIso(dt), dt)) remaining--;
    }
    return toIso(dt);
}

function buildSmartNomorSuratKonsumsi(m, tplType, tglSuratIso, blueprintKey = '') {
    const prefix = _getSuratKlasifikasiPrefix(tplType, blueprintKey);
    const mid = SURAT_KONSUMSI_TPL_META[tplType]?.codeMid || 'UND';
    const seq = _getSequentialSuratIndex(m);
    const scCode = _getSchoolShortSuratCode();
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(String(tglSuratIso || '')) ? tglSuratIso : (m?.tanggal || `${appState.school?.tahun || '2026'}-01-01`);
    const rom = typeof toRomanMonth === 'function' ? toRomanMonth(iso) : 'I';
    const yr = String(iso).slice(0, 4) || String(appState.school?.tahun || '2026');
    return `${prefix}/${mid}-${seq}/${scCode}/${rom}/${yr}`;
}

function _getDefaultKetuaKombelEmp(m) {
    const emps = Array.isArray(appState.employees) ? appState.employees : [];
    const ksNama = String(appState.school?.kepsekNama || '').trim().toUpperCase();
    const nonKs = emps.filter(e => {
        const nm = String(e.nama || '').trim().toUpperCase();
        const jb = String(e.jabatan || '').toUpperCase();
        return nm !== ksNama && !jb.includes('KEPALA SEKOLAH');
    });
    const guruSenior = nonKs.find(e => /GURU/i.test(String(e.jabatan || '')) && e.nip && e.nip !== '-')
        || nonKs.find(e => /GURU/i.test(String(e.jabatan || '')))
        || nonKs[0]
        || emps[0];
    if (!guruSenior) return { id: '', nama: 'Ketua Komunitas Belajar', nip: 'NIP. -' };
    return {
        id: guruSenior.id || '',
        nama: guruSenior.nama || 'Ketua Komunitas Belajar',
        nip: (guruSenior.nip && guruSenior.nip !== '-') ? `NIP. ${guruSenior.nip}` : 'NIP. -'
    };
}

function _deriveStartTimeForSurat(m, isKombel = false) {
    const paired = typeof findPairedConsumptionMeetings === 'function' ? findPairedConsumptionMeetings(m) : [];
    const all = [m, ...paired].filter(Boolean);
    const candidates = all.map(x => String(x.waktu || '').trim()).filter(Boolean);
    // Untuk kegiatan Komunitas Belajar (Kombel), jadwal default dimulai 12.30 WIB s.d. Selesai
    if (isKombel) {
        const isGenericDefaultTime = (w) => /^(08|09|10|12)[:.](00|30)\s*(wib\s*)?(s\/d|s\.d\.?|sampai|-)\s*(selesai|\d{1,2}[:.]\d{2})/i.test(String(w || '').trim());
        const customTime = candidates.find(w => w && !isGenericDefaultTime(w));
        if (!customTime) return '12.30 WIB s.d. Selesai';
        return customTime;
    }
    // Ambil jam paling awal (misal Snack 09.00/10.00 daripada Makan 12.30)
    let best = candidates[0] || '08.00 WIB s.d. selesai';
    let bestMinutes = 9999;
    candidates.forEach(w => {
        const match = w.match(/(\d{1,2})[:.](\d{2})/);
        if (match) {
            const mins = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
            if (mins < bestMinutes) {
                bestMinutes = mins;
                best = w;
            }
        }
    });
    if (/^\d{1,2}[:.]\d{2}\s*s\/d/i.test(best) && !/wib/i.test(best)) {
        best = best.replace(/^(\d{1,2}[:.]\d{2})\s*s\/d\s*/i, '$1 WIB s.d. ');
    }
    return best;
}

function _buildSmartKombelSessions(blueprintKey, cleanAcara, ksNama, ketuaNama, notulisNama, variantIdx = 0) {
    const v = Math.abs(Number(variantIdx) || 0) % 3;
    const map = {
        numerasi: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan, Doa, dan Pengarahan Kebijakan Penguatan Numerasi', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Bedah Rapor Pendidikan: Indikator Numerasi & Pemetaan Miskonsepsi Berhitung', narasumber: ketuaNama, ket: 'Diskusi Kelompok' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Lokakarya Penyusunan Soal Cerita Kontekstual & Media Peraga Numerasi per Fase', narasumber: 'Guru Kelas / Tim Kombel', ket: 'Praktik & Produk' },
                { waktu: '15.00 - Selesai', materi: 'Penyusunan Rencana Tindak Lanjut (RTL), Dokumentasi & Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
            ],
            [
                { waktu: '12.30 - 12.45 WIB', materi: 'Registrasi, Pembukaan & Pengantar Program Numerasi Sekolah', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Pleno' },
                { waktu: '12.45 - 13.40 WIB', materi: 'Berbagi Praktik Baik: Pembelajaran Matematika Berbasis Pemecahan Masalah Nyata', narasumber: ketuaNama, ket: 'Paparan & Tanya Jawab' },
                { waktu: '13.40 - 13.55 WIB', materi: 'Istirahat / Coffee Break', narasumber: 'Panitia', ket: '-' },
                { waktu: '13.55 - 14.55 WIB', materi: 'Penyusunan Bank Soal Asesmen Formatif Numerasi Fase A, B, dan C', narasumber: 'Kelompok Guru Fase A–C', ket: 'Kerja Kelompok' },
                { waktu: '14.55 - Selesai', materi: 'Presentasi Hasil, Kesepakatan Jadwal Penerapan Kelas & Penutup', narasumber: notulisNama, ket: 'RTL & Dokumentasi' }
            ]
        ],
        literasi: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan, Doa, dan Pengarahan Penguatan Budaya Literasi Sekolah', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Evaluasi Indikator Literasi Rapor Pendidikan & Pemanfaatan Buku Bacaan Bermutu', narasumber: ketuaNama, ket: 'Refleksi Bersama' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Praktik Strategi Membaca Terbimbing (Guided Reading) & Desain Sudut Baca Kelas', narasumber: 'Guru Kelas / Pengelola Perpustakaan', ket: 'Praktik & Produk' },
                { waktu: '15.00 - Selesai', materi: 'Rencana Tindak Lanjut (Jurnal Baca Mingguan), Dokumentasi & Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
            ]
        ],
        refleksi: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan & Penguatan Budaya Refleksi Guru di Satuan Pendidikan', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Pemaparan Jurnal Refleksi Kelas & Identifikasi Tantangan Pembelajaran', narasumber: ketuaNama, ket: 'Diskusi Terbimbing' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Sesi Umpan Balik Sejawat (Peer Reflection) & Perumusan Solusi Pembelajaran', narasumber: 'Seluruh Guru Kelas & Mapel', ket: 'Kolaborasi Tim' },
                { waktu: '15.00 - Selesai', materi: 'Komitmen Observasi Kelas, Rencana Tindak Lanjut (RTL) & Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
            ]
        ],
        berorientasi_murid: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan, Doa & Arahan Pembelajaran Berpusat pada Peserta Didik', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Pemetaan Kesiapan, Minat, dan Profil Belajar Murid (Asesmen Diagnostik)', narasumber: ketuaNama, ket: 'Diskusi Kelompok' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Lokakarya Perancangan Modul Ajar & LKPD Berdiferensiasi (Proses & Produk)', narasumber: 'Guru Kelas Fase A, B & C', ket: 'Praktik & Produk' },
                { waktu: '15.00 - Selesai', materi: 'Uji Petik Rancangan, Rencana Tindak Lanjut (RTL) & Penutup', narasumber: notulisNama, ket: 'Dokumentasi' }
            ]
        ],
        asesmen_umpan_balik: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan & Pengarahan Standar Asesmen Pembelajaran Berpusat pada Murid', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Penyelarasan Tujuan Pembelajaran dengan Rubrik Asesmen Formatif & Sumatif', narasumber: ketuaNama, ket: 'Bedah Dokumen' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Praktik Penyusunan Umpan Balik Deskriptif & Pelaporan Hasil Belajar Komunikatif', narasumber: 'Tim Guru Kelas', ket: 'Praktik Langsung' },
                { waktu: '15.00 - Selesai', materi: 'Finalisasi Instrumen Penilaian, RTL & Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
            ]
        ],
        anti_perundungan: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan & Penguatan Komitmen Sekolah Ramah Anak Bebas Perundungan', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Identifikasi Bentuk Perundungan, Pemetaan Area Rawan & Peran TPPK Sekolah', narasumber: ketuaNama, ket: 'Diskusi Kasus' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Penyusunan SOP Pelaporan Ramah Anak & Kesepakatan Kelas Anti-Perundungan', narasumber: 'Tim TPPK & Wali Kelas', ket: 'Produk SOP' },
                { waktu: '15.00 - Selesai', materi: 'Rencana Sosialisasi ke Murid/Orang Tua, Dokumentasi & Penutup', narasumber: notulisNama, ket: 'RTL & Daftar Hadir' }
            ]
        ],
        kurikulum: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan, Doa & Arahan Penyelarasan Kurikulum Satuan Pendidikan (KSP)', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: 'Telaah Capaian Pembelajaran (CP) & Alur Tujuan Pembelajaran (ATP) per Fase', narasumber: ketuaNama, ket: 'Diskusi Fase A–C' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Penyempurnaan Modul Ajar/RPP & Integrasi Projek Penguatan Profil Pelajar', narasumber: 'Seluruh Pendidik', ket: 'Praktik & Produk' },
                { waktu: '15.00 - Selesai', materi: 'Verifikasi Perangkat Ajar, Rencana Tindak Lanjut (RTL) & Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
            ]
        ],
        kombel: [
            [
                { waktu: '12.30 - 12.50 WIB', materi: 'Pembukaan, Doa, dan Pengarahan Kepala Sekolah', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
                { waktu: '12.50 - 13.45 WIB', materi: `Refleksi Pembelajaran & Identifikasi Masalah Kelas (${cleanAcara})`, narasumber: ketuaNama, ket: 'Diskusi Kelompok' },
                { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
                { waktu: '14.00 - 15.00 WIB', materi: 'Berbagi Praktik Baik & Penyusunan Modul Ajar / Perangkat Pembelajaran', narasumber: 'Guru Kelas / Anggota Kombel', ket: 'Praktik & Produk' },
                { waktu: '15.00 - Selesai', materi: 'Rencana Tindak Lanjut (RTL), Dokumentasi, dan Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
            ],
            [
                { waktu: '12.30 - 12.45 WIB', materi: 'Pembukaan & Penguatan Fokus Belajar Komunitas Semester Berjalan', narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Pleno' },
                { waktu: '12.45 - 13.40 WIB', materi: 'Analisis Kebutuhan Belajar Murid & Bedah Strategi Pembelajaran Aktif', narasumber: ketuaNama, ket: 'Kerja Kelompok' },
                { waktu: '13.40 - 13.55 WIB', materi: 'Istirahat / Coffee Break', narasumber: 'Panitia', ket: '-' },
                { waktu: '13.55 - 14.55 WIB', materi: `Lokakarya Praktik Baik & Penyusunan Media/Instrumen (${cleanAcara})`, narasumber: 'Tim Guru Fase A, B & C', ket: 'Produk Ajar' },
                { waktu: '14.55 - Selesai', materi: 'Refleksi Sesi, Penetapan Jadwal Implementasi Kelas & Penutup', narasumber: notulisNama, ket: 'RTL & Dokumentasi' }
            ]
        ]
    };

    const pool = map[blueprintKey] || [
        [
            { waktu: '12.30 - 12.50 WIB', materi: `Pembukaan, Doa, dan Pengarahan Kepala Sekolah tentang ${cleanAcara}`, narasumber: `Kepala Sekolah (${ksNama})`, ket: 'Seluruh Peserta' },
            { waktu: '12.50 - 13.45 WIB', materi: `Pemaparan Pokok Bahasan & Identifikasi Kebutuhan Pelaksanaan ${cleanAcara}`, narasumber: ketuaNama, ket: 'Diskusi Bersama' },
            { waktu: '13.45 - 14.00 WIB', materi: 'Istirahat / Kudapan (Snack)', narasumber: 'Panitia', ket: '-' },
            { waktu: '14.00 - 15.00 WIB', materi: `Penyusunan Program Kerja, Pembagian Tugas & Rencana Pelaksanaan ${cleanAcara}`, narasumber: 'Tim Pendidik & Tenaga Kependidikan', ket: 'Musyawarah & Produk' },
            { waktu: '15.00 - Selesai', materi: 'Rencana Tindak Lanjut (RTL), Dokumentasi, dan Penutup', narasumber: notulisNama, ket: 'Pengisian Daftar Hadir' }
        ]
    ];
    return JSON.parse(JSON.stringify(pool[v % pool.length]));
}

function _buildSmartUndanganContent(m, c, meta, variantIdx = 0) {
    const v = Math.abs(Number(variantIdx) || 0) % 3;
    const isTamuOnly = meta?.participantMode === 'tamu_only';
    const hasTamu = (meta?.tamuCount || 0) > 0;
    const isKombel = _isKombelActivity(c.cleanAcara, c.progCode, c.blueprintKey);

    let kepada = `Bapak/Ibu Pendidik dan Tenaga Kependidikan\n${c.sekolah}`;
    if (isTamuOnly) {
        kepada = `Bapak/Ibu ${meta.ketTamu || 'Tamu Dinas / Pengawas Pembina'}`;
    } else if (hasTamu) {
        kepada = `Bapak/Ibu Guru/PTK & ${meta.ketTamu || 'Narasumber / Tamu Undangan'}`;
    }

    let perihal = `Undangan ${c.cleanAcara}`;
    if (!/\b(rapat|kegiatan|kombel|komunitas|koordinasi|sosialisasi|evaluasi|pelaksanaan|monitoring)\b/i.test(c.cleanAcara)) {
        perihal = `Undangan Rapat ${c.cleanAcara}`;
    }
    if (isKombel && !/kombel|komunitas/i.test(perihal)) {
        perihal = `Undangan Kegiatan Kombel — ${c.cleanAcara}`;
    }
    if (isTamuOnly && !/undangan|monitoring|jamuan/i.test(c.cleanAcara)) {
        perihal = `Undangan Monitoring & Koordinasi — ${c.cleanAcara}`;
    }

    const agendaMap = {
        numerasi: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', 'Evaluasi capaian numerasi peserta didik berdasarkan Rapor Pendidikan;', 'Lokakarya penyusunan soal cerita kontekstual dan media belajar numerasi;', 'Penyusunan rencana tindak lanjut (RTL) dan penutup.'],
            ['Pembukaan dan doa bersama;', 'Pemetaan kesulitan berhitung murid pada Fase A, B, dan C;', 'Berbagi praktik baik strategi pembelajaran numerasi aplikatif di kelas;', 'Kesepakatan jadwal penerapan dan penutup.']
        ],
        literasi: [
            ['Pembukaan dan sambutan Kepala Sekolah;', 'Evaluasi budaya literasi sekolah dan pemanfaatan koleksi buku bacaan bermutu;', 'Penyusunan strategi membaca terbimbing dan pengelolaan sudut baca kelas;', 'Rencana tindak lanjut jurnal baca mingguan dan penutup.'],
            ['Pembukaan dan pengarahan teknis;', 'Identifikasi kecakapan membaca pemahaman peserta didik per jenjang kelas;', 'Perancangan aktivitas literasi harian dan rotasi buku perpustakaan;', 'Penetapan jadwal pemantauan dan penutup.']
        ],
        refleksi: [
            ['Pembukaan dan pengantar Kepala Sekolah;', 'Pemaparan hasil refleksi pembelajaran kelas dari masing-masing pendidik;', 'Sesi umpan balik sejawat (peer reflection) dan pemecahan kendala belajar;', 'Penyusunan rencana perbaikan pembelajaran dan penutup.']
        ],
        berorientasi_murid: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', 'Pemetaan profil belajar, minat, dan kesiapan peserta didik;', 'Penyusunan skenario pembelajaran berdiferensiasi yang berpusat pada murid;', 'Rencana tindak lanjut penerapan di kelas dan penutup.']
        ],
        asesmen_umpan_balik: [
            ['Pembukaan dan sambutan Kepala Sekolah;', 'Penyelarasan rubrik asesmen formatif dan sumatif dengan tujuan pembelajaran;', 'Perumusan teknik umpan balik deskriptif bagi murid dan pelaporan orang tua;', 'Kesepakatan standar penilaian dan penutup.']
        ],
        anti_perundungan: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', 'Penguatan tugas Tim Pencegahan dan Penanganan Kekerasan (TPPK) sekolah;', 'Penyusunan alur deteksi dini dan kesepakatan kelas ramah anak bebas perundungan;', 'Rencana sosialisasi warga sekolah dan penutup.']
        ],
        kurikulum: [
            ['Pembukaan dan sambutan Kepala Sekolah;', 'Telaah Capaian Pembelajaran (CP) dan penyelarasan ATP Kurikulum Satuan Pendidikan;', 'Penyempurnaan Modul Ajar/RPP serta asesmen autentik tiap kelas;', 'Rencana tindak lanjut dan penutup.']
        ],
        kombel: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', `Refleksi praktik pembelajaran dan pembahasan fokus "${c.cleanAcara}";`, 'Berbagi praktik baik serta penyusunan perangkat ajar kolaboratif;', 'Penyusunan Rencana Tindak Lanjut (RTL) Kombel dan penutup.'],
            ['Pembukaan dan doa bersama;', 'Evaluasi tindak lanjut pertemuan Komunitas Belajar sebelumnya;', `Lokakarya materi utama "${c.cleanAcara}" bersama seluruh anggota Kombel;`, 'Dokumentasi, kesepakatan jadwal berikutnya, dan penutup.']
        ],
        tka_ujian: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', `Koordinasi kesiapan teknis, ruang, perangkat, dan pengawasan ${c.cleanAcara};`, 'Pembagian tugas panitia/pengawas serta pengecekan berita acara pelaksanaan;', 'Lain-lain dan penutup.'],
            ['Pembukaan dan sambutan Kepala Sekolah;', `Pemantauan dan evaluasi pelaksanaan ${c.cleanAcara};`, 'Verifikasi kelengkapan administrasi, daftar hadir, dan tindak lanjut hasil;', 'Penutup.']
        ],
        mpls: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', 'Pembentukan panitia dan penyelarasan alur pelaksanaan SPMB / MPLS;', 'Penyusunan jadwal pengenalan lingkungan sekolah yang aman dan ramah anak;', 'Pembagian tugas pendamping kelas dan penutup.']
        ],
        pramuka: [
            ['Pembukaan dan sambutan Kepala Sekolah;', `Koordinasi teknis dan pembagian tugas pembina/pendamping ${c.cleanAcara};`, 'Pengecekan perlengkapan, jadwal latihan/kegiatan, dan mitigasi keselamatan siswa;', 'Lain-lain dan penutup.']
        ],
        phbn_lomba: [
            ['Pembukaan dan sambutan Kepala Sekolah;', `Pembentukan kepanitiaan dan penyusunan susunan acara ${c.cleanAcara};`, 'Pembagian penanggung jawab kegiatan serta rencana kebutuhan perlengkapan;', 'Lain-lain dan penutup.']
        ],
        pemeliharaan: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', `Inventarisasi kondisi sarana prasarana prioritas untuk ${c.cleanAcara};`, 'Penyelarasan rincian bahan, tenaga kerja, dan jadwal pengerjaan;', 'Pengawasan pelaksanaan dan penutup.']
        ],
        rkas_bos: [
            ['Pembukaan dan pengarahan Kepala Sekolah;', 'Evaluasi capaian Rapor Pendidikan dan realisasi anggaran BOSP berjalan;', `Penentuan prioritas program dan rincian kegiatan ${c.cleanAcara};`, 'Penyelarasan jadwal pembelanjaan ARKAS dan penutup.']
        ],
        jamuan_tamu: [
            ['Pembukaan dan penerimaan tamu undangan / tim dinas oleh Kepala Sekolah;', `Koordinasi, pemantauan, dan pembahasan substansi ${c.cleanAcara};`, 'Penyampaian masukan, evaluasi teknis, dan kesepakatan tindak lanjut;', 'Ramah tamah dan penutup.']
        ]
    };

    const domainAgendas = agendaMap[c.blueprintKey] || [
        [
            'Pembukaan dan sambutan Kepala Sekolah;',
            `Pembahasan teknis dan koordinasi pelaksanaan ${c.cleanAcara};`,
            'Pembagian tugas penanggung jawab serta rencana tindak lanjut;',
            'Lain-lain dan penutup.'
        ],
        [
            'Pembukaan dan pengarahan Kepala Sekolah;',
            `Evaluasi kesiapan program serta penyelarasan langkah kerja ${c.cleanAcara};`,
            'Musyawarah penyepakatan jadwal, pelaporan, dan kelengkapan administrasi;',
            'Penutup.'
        ]
    ];
    const agendaPoints = domainAgendas[v % domainAgendas.length];

    const durasiClause = (typeof formatKonsumsiDateRange === 'function')
        ? (() => {
            const rg = formatKonsumsiDateRange(m);
            return rg.totalDays > 1 ? ` selama ${rg.durasiWords} berturut-turut` : '';
        })()
        : '';

    const openers = [
        `Sehubungan dengan akan dilaksanakannya kegiatan "${c.cleanAcara}" di ${c.sekolah}${c.progCode ? ` (Kode Program ${c.progCode})` : ''}${durasiClause} dalam rangka ${c.monthCtx}, bersama ini kami mengundang Bapak/Ibu untuk hadir pada kegiatan tersebut yang insya Allah akan dilaksanakan pada waktu dan tempat sebagaimana tercantum di atas.`,
        `Dalam rangka mendukung kelancaran pelaksanaan "${c.cleanAcara}" di lingkungan ${c.sekolah}${durasiClause} pada periode ${c.monthCtx}, bersama ini kami mengharapkan kehadiran Bapak/Ibu pada pertemuan yang akan diselenggarakan pada jadwal di atas.`,
        `Menindaklanjuti program kerja ${c.sekolah} Tahun Anggaran ${appState.school?.tahun || '2026'} terkait "${c.cleanAcara}"${durasiClause}, dengan ini kami mengundang Bapak/Ibu untuk berkenan hadir dan berpartisipasi aktif sesuai jadwal tersebut di atas.`
    ];

    const closers = [
        'Mengingat pentingnya acara tersebut, kami sangat mengharapkan kehadiran Bapak/Ibu tepat pada waktunya. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.',
        'Demikian surat undangan ini kami sampaikan. Besar harapan kami agar Bapak/Ibu dapat hadir tepat waktu demi kelancaran kegiatan bersama. Atas perhatiannya, kami ucapkan terima kasih.',
        'Mengingat strategisnya agenda yang akan dibahas, kehadiran Bapak/Ibu sangat kami harapkan. Atas perhatian dan kehadirannya, kami haturkan terima kasih.'
    ];

    const isiPembuka = `Dengan hormat,\n\n${openers[v % openers.length]} Adapun susunan agenda yang akan dibahas meliputi:`;
    const isiPenutup = closers[v % closers.length];

    return {
        sifat: isTamuOnly || c.blueprintKey === 'tka_ujian' || c.blueprintKey === 'rkas_bos' ? 'Penting' : 'Biasa',
        lampiran: isKombel ? '1 (Satu) Lembar Jadwal' : '-',
        perihal,
        kepada,
        isiPembuka,
        agendaPoints,
        isiPenutup
    };
}

function _buildSmartTemaKombel(c) {
    const temaMap = {
        numerasi: 'Peningkatan Kompetensi Numerasi & Penyusunan Pembelajaran Matematika Kontekstual',
        literasi: 'Penguatan Budaya Literasi, Membaca Terbimbing & Optimalisasi Sudut Baca Kelas',
        refleksi: 'Refleksi Pembelajaran Berkelanjutan & Umpan Balik Sejawat (Peer Reflection)',
        berorientasi_murid: 'Penguatan Pembelajaran Berdiferensiasi yang Berorientasi pada Peserta Didik',
        asesmen_umpan_balik: 'Penyusunan Asesmen Formatif & Umpan Balik Deskriptif Berpusat pada Murid',
        anti_perundungan: 'Penguatan Tim Pencegahan & Penanganan Kekerasan (TPPK) serta Sekolah Ramah Anak',
        kurikulum: 'Penyelarasan Kurikulum Satuan Pendidikan (KSP), ATP & Modul Ajar Bermakna',
        kombel: `Penguatan Pembelajaran Mendalam & Berbagi Praktik Baik (${c.cleanAcara})`
    };
    return temaMap[c.blueprintKey] || c.cleanAcara;
}

function _buildDefaultSptAssignees(m) {
    const peserta = typeof getMeetingParticipants === 'function' ? getMeetingParticipants(m) : [];
    const ksNama = String(appState.school?.kepsekNama || '').trim().toUpperCase();
    // Untuk SPT dari Kepala Sekolah, tampilkan PTK/peserta bernamakan (buang Kepsek & slot tamu kosong tanpa nama seperti "Peserta 10")
    const named = peserta.filter(p => {
        const nm = String(p?.nama || '').trim();
        if (!nm) return false;
        if (typeof isKepalaSekolahEmployee === 'function' && isKepalaSekolahEmployee(p)) return false;
        return nm.toUpperCase() !== ksNama && !String(p.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH');
    });
    const empsFallback = (Array.isArray(appState.employees) ? appState.employees : [])
        .filter(e => e && String(e.nama || '').trim() && !(typeof isKepalaSekolahEmployee === 'function' && isKepalaSekolahEmployee(e)));
    const src = named.length > 0 ? named : empsFallback;
    if (src.length === 0) {
        return [{ employeeId: '', nama: 'Pendidik / Tenaga Kependidikan', nip: '-', jabatan: 'Guru Kelas' }];
    }
    return src.map((p, idx) => ({
        employeeId: p.id || p.employeeId || '',
        nama: p.nama || `Peserta ${idx + 1}`,
        nip: p.nip || '-',
        jabatan: p.jabatan || 'Guru / PTK'
    }));
}

function _computeMeetingSuratSignature(m) {
    const meta = (typeof getSmartMeetingMeta === 'function' && m) ? getSmartMeetingMeta(m) : null;
    const totalDays = Math.max(1, Number(meta?.volumePerOrang) || Number(m?.volumePerOrang) || 1);
    const empFp = typeof computeMasterEmployeesFingerprint === 'function' ? computeMasterEmployeesFingerprint() : '';
    const notulisId = m?.notulisId || '';
    return [
        m?.nomorBnu || '',
        m?.tanggal || '',
        String(totalDays),
        m?.waktu || '',
        m?.tempat || '',
        m?.agenda || '',
        m?.program || '',
        notulisId,
        empFp
    ].join('|');
}

function buildSmartSuratDataForMeeting(m, variantIdx = 0, preserveActiveType = null) {
    const sc = appState.school || {};
    const c = typeof analyzeMeetingContext === 'function'
        ? analyzeMeetingContext(m)
        : {
            cleanAcara: typeof cleanCombinedKonsumsiAgenda === 'function' ? cleanCombinedKonsumsiAgenda(m?.agenda) : (m?.agenda || 'Rapat Sekolah'),
            progCode: String(m?.program || '').trim(),
            progOfficialName: '',
            ks: getKepalaSekolahForPrint(),
            notulis: getNotulisForPrint(m),
            pesertaCount: getMeetingParticipants(m).length,
            compSummary: `${getMeetingParticipants(m).length} Orang`,
            hariTgl: fmtDateId(m?.tanggal, true),
            tglShort: fmtDateId(m?.tanggal, false),
            tempat: m?.tempat || `Ruang Guru ${sc.sekolah || 'Sekolah'}`,
            waktu: m?.waktu || '08.00 WIB s.d. selesai',
            monthCtx: 'peningkatan mutu layanan pendidikan di satuan pendidikan',
            blueprintKey: 'spesifik_umum',
            sekolah: sc.sekolah || 'Sekolah'
        };
    const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(m) : null;
    const isTamuOnly = meta?.participantMode === 'tamu_only';
    const isKombel = !isTamuOnly && _isKombelActivity(c.cleanAcara, c.progCode, c.blueprintKey);
    const recommendedType = isKombel ? 'kombel' : 'undangan';
    const activeType = ['undangan', 'kombel', 'perintah'].includes(preserveActiveType) ? preserveActiveType : recommendedType;

    const tglUndIso = _computePreviousWorkingIsoDate(m?.tanggal, 2);
    const tglKblIso = _computePreviousWorkingIsoDate(m?.tanggal, 1);
    const tglSptIso = _computePreviousWorkingIsoDate(m?.tanggal, 2);

    const noUnd = buildSmartNomorSuratKonsumsi(m, 'undangan', tglUndIso, c.blueprintKey);
    const noKbl = buildSmartNomorSuratKonsumsi(m, 'kombel', tglKblIso, c.blueprintKey);
    const noSpt = buildSmartNomorSuratKonsumsi(m, 'perintah', tglSptIso, c.blueprintKey);

    const undContent = _buildSmartUndanganContent(m, c, meta, variantIdx);
    const ketua = _getDefaultKetuaKombelEmp(m);
    const waktuEfektif = _deriveStartTimeForSurat(m, isKombel);
    const tempatEfektif = m?.tempat || `Ruang Guru ${sc.sekolah || 'Sekolah'}`;
    const yr = String(m?.tanggal || sc.tahun || '2026').slice(0, 4);
    const nextYr = String((parseInt(yr, 10) || 2026) + 1);
    const sessions = _buildSmartKombelSessions(c.blueprintKey, c.cleanAcara, c.ks.nama, ketua.nama, c.notulis.nama, variantIdx);
    const temaKombel = _buildSmartTemaKombel(c);

    const catatanKombel = c.blueprintKey === 'numerasi' || c.blueprintKey === 'literasi'
        ? '1. Peserta diharapkan membawa perangkat pembelajaran (Modul Ajar/RPP), buku penunjang, dan laptop.\n2. Jadwal dapat menyesuaikan dengan dinamika diskusi dan kondisi pelaksanaan di sekolah.'
        : '1. Peserta diharapkan membawa perangkat pembelajaran (RPP/Modul Ajar) dan laptop.\n2. Jadwal dapat menyesuaikan dengan situasi dan kondisi pelaksanaan di lapangan.';

    const dateRange = typeof formatKonsumsiDateRange === 'function'
        ? formatKonsumsiDateRange(m)
        : { hariLabel: fmtHariId(m?.tanggal), tanggalLabel: fmtDateId(m?.tanggal, false), hariTanggalLabel: `${fmtHariId(m?.tanggal)}, ${fmtDateId(m?.tanggal, false)}` };

    return {
        activeType,
        recommendedType,
        variantIdx: Number(variantIdx) || 0,
        autoGenerated: true,
        _syncedSignature: _computeMeetingSuratSignature(m),
        undangan: {
            tanggalSuratIso: tglUndIso,
            nomorSurat: noUnd,
            sifat: undContent.sifat,
            lampiran: undContent.lampiran,
            perihal: undContent.perihal,
            kepada: undContent.kepada,
            kotaTujuan: sc.kecamatan || 'Tempat',
            hari: dateRange.hariLabel,
            tanggalAcara: dateRange.tanggalLabel,
            tempat: tempatEfektif,
            waktu: waktuEfektif,
            isiPembuka: undContent.isiPembuka,
            agendaPoints: undContent.agendaPoints,
            isiPenutup: undContent.isiPenutup
        },
        kombel: {
            tanggalSuratIso: tglKblIso,
            nomorSurat: noKbl,
            namaKomunitas: `Komunitas Belajar (Kombel) ${sc.sekolah || 'Sekolah'}`,
            tema: temaKombel,
            hariTanggal: dateRange.hariTanggalLabel,
            tempat: tempatEfektif,
            peserta: `Seluruh Pendidik dan Tenaga Kependidikan ${sc.sekolah || 'Sekolah'} (${c.pesertaCount} Orang)`,
            ketuaId: ketua.id,
            ketuaNama: ketua.nama,
            ketuaNip: ketua.nip,
            sessions,
            catatan: catatanKombel
        },
        perintah: {
            tanggalSuratIso: tglSptIso,
            nomorSurat: noSpt,
            dasar: `1. Program Kerja Sekolah${isKombel ? ' dan Komunitas Belajar (Kombel)' : ''} ${sc.sekolah || 'Sekolah'} Tahun Pelajaran ${yr}/${nextYr};\n2. ${isKombel ? `Jadwal Kegiatan Komunitas Belajar Nomor ${noKbl}` : `Surat Undangan Nomor ${noUnd}`} tentang ${c.cleanAcara}.`,
            pengantarKepada: 'Daftar nama pendidik dan tenaga kependidikan di bawah ini:',
            assignees: _buildDefaultSptAssignees(m),
            untukPembuka: `Mengikuti dan melaksanakan kegiatan ${c.cleanAcara} yang diselenggarakan pada:`,
            hariTanggal: dateRange.hariTanggalLabel,
            waktu: waktuEfektif,
            tempat: tempatEfektif,
            agenda: isKombel ? temaKombel : c.cleanAcara,
            penutup: 'Demikian surat perintah tugas ini dibuat untuk dilaksanakan dengan penuh rasa tanggung jawab, dan setelah selesai melaksanakan tugas agar segera melaporkan hasilnya kepada Kepala Sekolah.'
        }
    };
}

function ensureMeetingSuratData(m) {
    if (!m) return null;
    const sig = _computeMeetingSuratSignature(m);
    if (!m.surat || typeof m.surat !== 'object' || !m.surat.undangan || !m.surat.kombel || !m.surat.perintah) {
        m.surat = buildSmartSuratDataForMeeting(m, 0);
        syncMeetingSuratToPair(m);
        return m.surat;
    }
    // Jika belum pernah diedit manual dan data rapat/pegawai berubah, sinkronkan ulang otomatis
    if (m.surat.autoGenerated && m.surat._syncedSignature !== sig) {
        m.surat = buildSmartSuratDataForMeeting(m, m.surat.variantIdx || 0, m.surat.activeType);
        syncMeetingSuratToPair(m);
    } else if (typeof reconcileMeetingSuratWithMasterEmployees === 'function') {
        if (reconcileMeetingSuratWithMasterEmployees(m)) {
            syncMeetingSuratToPair(m);
        }
    }
    return m.surat;
}

function syncMeetingSuratToPair(m) {
    if (!m || !m.surat || typeof findPairedConsumptionMeetings !== 'function') return;
    const clone = JSON.parse(JSON.stringify(m.surat));
    findPairedConsumptionMeetings(m).forEach(other => {
        other.surat = JSON.parse(JSON.stringify(clone));
    });
}

// ==================== BUILDER HTML DOKUMEN CETAK RESMI (PORTRAIT) ====================
function _formatUndanganBodyHtml(und, editable = false) {
    const pts = Array.isArray(und.agendaPoints) ? und.agendaPoints : [];
    const lines = [];
    if (und.isiPembuka) {
        lines.push(esc(und.isiPembuka).replace(/\n/g, '<br>'));
    }
    if (pts.length > 0) {
        const listHtml = pts.map((p, i) => `${i + 1}. ${esc(p)}`).join('<br>');
        lines.push(listHtml);
    }
    if (und.isiPenutup) {
        lines.push(esc(und.isiPenutup).replace(/\n/g, '<br>'));
    }
    return lines.join('<br><br>');
}

function buildSuratUndanganHtml(m, extraClass = '', editable = false) {
    const s = ensureMeetingSuratData(m);
    const u = s.undangan;
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const ce = (field) => editable ? ` contenteditable="true" data-surat-ce="undangan.${field}" onblur="saveSuratInlineField('undangan','${field}',this)"` : '';
    const ceBody = editable ? ` contenteditable="true" data-surat-ce="undangan.fullBody" onblur="saveSuratUndanganBodyInline(this)"` : '';
    const tglStr = fmtDateId(u.tanggalSuratIso || m.tanggal, false);
    const kec = sc.kecamatan || 'Cikalongwetan';
    const kepadaHtml = esc(u.kepada || '').replace(/\n/g, '<br>');

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:10.5pt; line-height:1.42;">
        <!--SURAT_KOP_START-->${buildKopHtml()}<!--SURAT_KOP_END-->
        <div class="doc-title" style="margin:2px 0 12px 0; text-decoration:none; font-size:12.5pt; letter-spacing:0.4px;">SURAT UNDANGAN</div>

        <table class="plain" style="margin-bottom:6px; font-size:10.5pt;">
            <tr>
                <td style="width:55%;"></td>
                <td style="width:45%;">${esc(kec)}, ${esc(tglStr)}</td>
            </tr>
        </table>

        <table class="plain" style="margin-bottom:10px; font-size:10.5pt;">
            <tr>
                <td style="width:55%; padding-right:10px; vertical-align:top;">
                    <table class="plain" style="font-size:10.5pt;">
                        <tr><td style="width:74px;">Nomor</td><td style="width:12px;">:</td><td${ce('nomorSurat')}>${esc(u.nomorSurat)}</td></tr>
                        <tr><td>Sifat</td><td>:</td><td${ce('sifat')}>${esc(u.sifat || 'Biasa')}</td></tr>
                        <tr><td>Lampiran</td><td>:</td><td${ce('lampiran')}>${esc(u.lampiran || '-')}</td></tr>
                        <tr><td>Perihal</td><td>:</td><td class="bold"${ce('perihal')}>${esc(u.perihal)}</td></tr>
                    </table>
                </td>
                <td style="width:45%; vertical-align:top;">
                    <table class="plain" style="font-size:10.5pt;">
                        <tr><td colspan="2" style="height:26px;"></td></tr>
                        <tr><td style="width:82px; white-space:nowrap;">Kepada Yth,</td><td${ce('kepada')}>${kepadaHtml}</td></tr>
                        <tr><td></td><td${ce('kotaTujuan')}>${esc(u.kotaTujuan || kec)}</td></tr>
                        <tr><td></td><td>di</td></tr>
                        <tr><td></td><td style="padding-left:14px;">Tempat</td></tr>
                    </table>
                </td>
            </tr>
        </table>

        <table class="plain" style="margin:12px 0 12px 18px; width:calc(100% - 18px); font-size:10.5pt;">
            <tr><td style="width:110px;">Hari</td><td style="width:14px;">:</td><td class="bold"${ce('hari')}>${esc(u.hari)}</td></tr>
            <tr><td>Tanggal</td><td>:</td><td class="bold"${ce('tanggalAcara')}>${esc(u.tanggalAcara)}</td></tr>
            <tr><td>Waktu</td><td>:</td><td${ce('waktu')}>${esc(u.waktu)}</td></tr>
            <tr><td>Tempat</td><td>:</td><td${ce('tempat')}>${esc(u.tempat)}</td></tr>
        </table>

        <div style="text-align:justify; line-height:1.55; margin-top:10px; min-height:120px;"${ceBody}>
            ${_formatUndanganBodyHtml(u, editable)}
        </div>

        <!--SURAT_SIG_START--><div class="sig-right" style="margin-top:26px; font-size:10.5pt;">
            <div style="width:265px; text-align:center;">
                <div style="margin-bottom:8px;">${esc(kec)}, ${esc(tglStr)}</div>
                <div>Kepala ${esc(sc.sekolah || 'Sekolah')},</div>
                <div class="sig-space" style="height:56px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div>${esc(ks.nip)}</div>
            </div>
        </div><!--SURAT_SIG_END-->
    </div>`;
}

function buildJadwalKombelHtml(m, extraClass = '', editable = false) {
    const s = ensureMeetingSuratData(m);
    const k = s.kombel;
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const ce = (field) => editable ? ` contenteditable="true" data-surat-ce="kombel.${field}" onblur="saveSuratInlineField('kombel','${field}',this)"` : '';
    const tglStr = fmtDateId(k.tanggalSuratIso || m.tanggal, false);
    const kec = sc.kecamatan || 'Cikalongwetan';
    const sessions = Array.isArray(k.sessions) ? k.sessions : [];

    const rowsHtml = sessions.map((ses, idx) => `
        <tr>
            <td class="text-center">${idx + 1}</td>
            <td class="text-center" style="white-space:nowrap;"${editable ? ` contenteditable="true" onblur="updateKombelSessionCell(${idx},'waktu',this.innerText)"` : ''}>${esc(ses.waktu)}</td>
            <td${editable ? ` contenteditable="true" onblur="updateKombelSessionCell(${idx},'materi',this.innerText)"` : ''}>${esc(ses.materi)}</td>
            <td${editable ? ` contenteditable="true" onblur="updateKombelSessionCell(${idx},'narasumber',this.innerText)"` : ''}>${esc(ses.narasumber)}</td>
            <td class="text-center"${editable ? ` contenteditable="true" onblur="updateKombelSessionCell(${idx},'ket',this.innerText)"` : ''}>${esc(ses.ket || '-')}</td>
        </tr>`).join('');

    const rowControls = editable ? `
        <div class="no-print" style="display:flex; gap:6px; margin:6px 0 10px 0; font-family:Inter,sans-serif;">
            <button type="button" onclick="addKombelSessionRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:11px; font-weight:700; cursor:pointer;">+ Tambah Sesi</button>
            <button type="button" onclick="removeLastKombelSessionRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #fecdd3; background:#fff1f2; color:#be123c; font-size:11px; font-weight:700; cursor:pointer;">&minus; Hapus Sesi Terakhir</button>
        </div>` : '';

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:10pt; line-height:1.4;">
        <!--SURAT_KOP_START-->${buildKopHtml()}<!--SURAT_KOP_END-->
        <div class="doc-title" style="margin-bottom:2px; font-size:12pt;">JADWAL KEGIATAN KOMUNITAS BELAJAR (KOMBEL)</div>
        <div class="doc-subtitle" style="margin-bottom:12px; font-size:10pt;">Nomor : <span${ce('nomorSurat')}>${esc(k.nomorSurat)}</span></div>

        <table class="plain" style="margin-bottom:10px; font-size:10pt;">
            <tr><td style="width:140px;">Nama Komunitas</td><td style="width:14px;">:</td><td class="bold"${ce('namaKomunitas')}>${esc(k.namaKomunitas)}</td></tr>
            <tr><td>Tema / Topik</td><td>:</td><td class="bold"${ce('tema')}>${esc(k.tema)}</td></tr>
            <tr><td>Hari, Tanggal</td><td>:</td><td${ce('hariTanggal')}>${esc(k.hariTanggal)}</td></tr>
            <tr><td>Tempat</td><td>:</td><td${ce('tempat')}>${esc(k.tempat)}</td></tr>
            <tr><td>Peserta / Sasaran</td><td>:</td><td${ce('peserta')}>${esc(k.peserta)}</td></tr>
        </table>

        <div class="bold" style="margin:8px 0 6px 0;">Susunan Acara dan Jadwal Kegiatan:</div>
        <table class="tbl" style="font-size:9.3pt;">
            <thead>
                <tr>
                    <th style="width:6%;">No</th>
                    <th style="width:21%;">Waktu</th>
                    <th style="width:36%;">Materi / Agenda Kegiatan</th>
                    <th style="width:22%;">Narasumber / Pemandu</th>
                    <th style="width:15%;">Keterangan</th>
                </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="5" class="text-center italic">Belum ada sesi jadwal.</td></tr>'}</tbody>
        </table>
        ${rowControls}

        <div style="margin-top:8px; font-size:9.5pt; line-height:1.45;">
            <div class="bold">Catatan:</div>
            <div style="white-space:pre-line;"${ce('catatan')}>${esc(k.catatan || '')}</div>
        </div>

        <!--SURAT_SIG_START--><div class="sig-grid-2" style="margin-top:24px; font-size:10pt;">
            <div>
                <div style="margin-bottom:6px;">&nbsp;</div>
                <div>Ketua Komunitas Belajar</div>
                <div class="bold">${esc(sc.sekolah || 'Sekolah')},</div>
                <div class="sig-space" style="height:52px;"></div>
                <div class="bold underline"${ce('ketuaNama')}>${esc(k.ketuaNama)}</div>
                <div${ce('ketuaNip')}>${esc(k.ketuaNip || 'NIP. -')}</div>
            </div>
            <div>
                <div style="margin-bottom:6px;">${esc(kec)}, ${esc(tglStr)}</div>
                <div>Mengetahui/Menyetujui,</div>
                <div>Kepala <span class="bold">${esc(sc.sekolah || 'Sekolah')}</span>,</div>
                <div class="sig-space" style="height:52px;"></div>
                <div class="bold underline">${esc(ks.nama)}</div>
                <div>${esc(ks.nip)}</div>
            </div>
        </div><!--SURAT_SIG_END-->
    </div>`;
}

function buildSuratPerintahKonsumsiHtml(m, extraClass = '', editable = false) {
    const s = ensureMeetingSuratData(m);
    const p = s.perintah;
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const ce = (field) => editable ? ` contenteditable="true" data-surat-ce="perintah.${field}" onblur="saveSuratInlineField('perintah','${field}',this)"` : '';
    const tglStr = fmtDateId(p.tanggalSuratIso || m.tanggal, false);
    const kec = sc.kecamatan || 'Cikalongwetan';
    const assignees = Array.isArray(p.assignees) ? p.assignees : [];

    const rowsHtml = assignees.map((a, idx) => `
        <tr>
            <td class="text-center">${idx + 1}</td>
            <td class="bold"${editable ? ` contenteditable="true" onblur="updateSptAssigneeCell(${idx},'nama',this.innerText)"` : ''}>${esc(a.nama)}</td>
            <td class="text-center"${editable ? ` contenteditable="true" onblur="updateSptAssigneeCell(${idx},'nip',this.innerText)"` : ''}>${esc(a.nip || '-')}</td>
            <td${editable ? ` contenteditable="true" onblur="updateSptAssigneeCell(${idx},'jabatan',this.innerText)"` : ''}>${esc(a.jabatan || '-')}</td>
        </tr>`).join('');

    const rowControls = editable ? `
        <div class="no-print" style="display:flex; gap:6px; margin:6px 0 10px 0; font-family:Inter,sans-serif;">
            <button type="button" onclick="addSptAssigneeRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:11px; font-weight:700; cursor:pointer;">+ Tambah Nama Guru</button>
            <button type="button" onclick="removeLastSptAssigneeRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #fecdd3; background:#fff1f2; color:#be123c; font-size:11px; font-weight:700; cursor:pointer;">&minus; Hapus Baris Terakhir</button>
            <button type="button" onclick="syncSptAssigneesFromParticipants()" style="padding:4px 10px; border-radius:6px; border:1px solid #bbf7d0; background:#f0fdf4; color:#166534; font-size:11px; font-weight:700; cursor:pointer;">Sinkron Peserta Rapat</button>
        </div>` : '';

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:10pt; line-height:1.4;">
        <!--SURAT_KOP_START-->${buildKopHtml()}<!--SURAT_KOP_END-->
        <div class="doc-title" style="margin-bottom:2px; font-size:12pt;">SURAT PERINTAH TUGAS</div>
        <div class="doc-subtitle" style="margin-bottom:12px; font-size:10pt;">Nomor : <span${ce('nomorSurat')}>${esc(p.nomorSurat)}</span></div>

        <table class="plain" style="margin-bottom:10px; font-size:10pt;">
            <tr>
                <td style="width:78px;" class="bold">Dasar</td>
                <td style="width:14px;">:</td>
                <td style="text-align:justify; white-space:pre-line;"${ce('dasar')}>${esc(p.dasar)}</td>
            </tr>
        </table>

        <div class="text-center bold" style="letter-spacing:1.2px; margin:10px 0;">MEMERINTAHKAN :</div>

        <table class="plain" style="margin-bottom:4px; font-size:10pt;">
            <tr>
                <td style="width:78px;" class="bold">Kepada</td>
                <td style="width:14px;">:</td>
                <td${ce('pengantarKepada')}>${esc(p.pengantarKepada || 'Daftar nama pendidik dan tenaga kependidikan di bawah ini:')}</td>
            </tr>
        </table>

        <table class="tbl" style="font-size:9.3pt;">
            <thead>
                <tr>
                    <th style="width:7%;">No</th>
                    <th style="width:35%;">Nama</th>
                    <th style="width:28%;">NIP / NUPTK</th>
                    <th style="width:30%;">Jabatan / Unit Kerja</th>
                </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="4" class="text-center italic">Belum ada daftar penerima tugas.</td></tr>'}</tbody>
        </table>
        ${rowControls}

        <table class="plain" style="margin-top:8px; font-size:10pt;">
            <tr>
                <td style="width:78px;" class="bold">Untuk</td>
                <td style="width:14px;">:</td>
                <td>
                    <div style="text-align:justify; margin-bottom:6px;"${ce('untukPembuka')}>${esc(p.untukPembuka)}</div>
                    <table class="plain" style="font-size:10pt;">
                        <tr><td style="width:105px;">Hari, Tanggal</td><td style="width:12px;">:</td><td class="bold"${ce('hariTanggal')}>${esc(p.hariTanggal)}</td></tr>
                        <tr><td>Waktu</td><td>:</td><td${ce('waktu')}>${esc(p.waktu)}</td></tr>
                        <tr><td>Tempat</td><td>:</td><td${ce('tempat')}>${esc(p.tempat)}</td></tr>
                        <tr><td>Agenda</td><td>:</td><td class="bold"${ce('agenda')}>${esc(p.agenda)}</td></tr>
                    </table>
                </td>
            </tr>
        </table>

        <div style="text-align:justify; margin-top:12px; line-height:1.5;"${ce('penutup')}>${esc(p.penutup)}</div>

        <!--SURAT_SIG_START--><div class="sig-right" style="margin-top:22px; font-size:10pt;">
            <div style="width:270px;">
                <table class="plain" style="margin-bottom:8px; font-size:9.8pt;">
                    <tr><td style="width:92px;">Ditetapkan di</td><td style="width:12px;">:</td><td>${esc(kec)}</td></tr>
                    <tr><td>Pada tanggal</td><td>:</td><td>${esc(tglStr)}</td></tr>
                </table>
                <div style="text-align:center;">
                    <div>Kepala <span class="bold">${esc(sc.sekolah || 'Sekolah')}</span>,</div>
                    <div class="sig-space" style="height:50px;"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </div>
            </div>
        </div><!--SURAT_SIG_END-->
    </div>`;
}

function buildActiveSuratKonsumsiHtml(m, extraClass = '', editable = false, forcedType = null) {
    if (!m) return '';
    const s = ensureMeetingSuratData(m);
    const tpl = ['undangan', 'kombel', 'perintah'].includes(forcedType) ? forcedType : (s.activeType || 'undangan');
    if (tpl === 'kombel') return buildJadwalKombelHtml(m, extraClass, editable);
    if (tpl === 'perintah') return buildSuratPerintahKonsumsiHtml(m, extraClass, editable);
    return buildSuratUndanganHtml(m, extraClass, editable);
}

// ==================== INTERAKSI UI, EDITOR & SMART GENERATOR ====================
function renderKonsumsiSuratSheet() {
    const m = getActiveMeeting();
    const previewEl = document.getElementById('render-konsumsi-surat-single');
    if (!previewEl) return;
    if (!m) {
        previewEl.innerHTML = '<div class="p-6 text-center bg-white rounded-xl text-xs text-slate-500">Belum ada data rapat/konsumsi.</div>';
        return;
    }
    const s = ensureMeetingSuratData(m);
    const activeTpl = s.activeType || 'undangan';

    // Sinkron tombol sub-tab template (Undangan / Jadwal Kombel / SPT)
    ['undangan', 'kombel', 'perintah'].forEach(k => {
        const btn = document.getElementById('ksurat-tpl-btn-' + k);
        if (!btn) return;
        const isAct = k === activeTpl;
        btn.className = isAct
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 bg-[#0d5da6] text-white shadow-2xs transition'
            : 'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition';
    });

    // Badge rekomendasi cerdas
    const recBadge = document.getElementById('ksurat-rec-badge');
    if (recBadge) {
        const recMeta = SURAT_KONSUMSI_TPL_META[s.recommendedType || 'undangan'];
        recBadge.textContent = `Saran Otomatis: ${recMeta?.short || 'Undangan Rapat'}`;
    }

    // Input cepat Nomor Surat & Tanggal Surat
    const activeData = s[activeTpl] || s.undangan;
    const inpNo = document.getElementById('ksurat-nomor-input');
    const inpTgl = document.getElementById('ksurat-tanggal-input');
    if (inpNo && document.activeElement !== inpNo) inpNo.value = activeData.nomorSurat || '';
    if (inpTgl && document.activeElement !== inpTgl) inpTgl.value = activeData.tanggalSuratIso || m.tanggal || '';

    // Dropdown Ketua Kombel (hanya tampil saat tab Jadwal Kombel aktif)
    const ketuaWrap = document.getElementById('ksurat-ketua-wrap');
    const ketuaSel = document.getElementById('ksurat-ketua-select');
    if (ketuaWrap) ketuaWrap.classList.toggle('hidden', activeTpl !== 'kombel');
    if (ketuaSel && activeTpl === 'kombel') {
        const emps = Array.isArray(appState.employees) ? appState.employees : [];
        ketuaSel.innerHTML = emps.map(e => `<option value="${esc(e.id)}" ${e.id === s.kombel.ketuaId ? 'selected' : ''}>${esc(e.nama)} (${esc(e.jabatan || 'Guru')})</option>`).join('');
    }

    previewEl.innerHTML = buildActiveSuratKonsumsiHtml(m, 'paper-sheet', true, activeTpl);
}

function switchKonsumsiSuratTemplate(tplType) {
    const m = getActiveMeeting();
    if (!m || !['undangan', 'kombel', 'perintah'].includes(tplType)) return;
    const s = ensureMeetingSuratData(m);
    s.activeType = tplType;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function updateKonsumsiSuratQuickMeta(field, val) {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    const tpl = s.activeType || 'undangan';
    const obj = s[tpl];
    if (!obj) return;
    if (field === 'nomorSurat') {
        obj.nomorSurat = String(val || '').trim();
    } else if (field === 'tanggalSuratIso') {
        obj.tanggalSuratIso = val;
        // Perbarui bulan romawi & tahun pada nomor surat otomatis bila format standar
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(val || ''))) {
            const parts = String(obj.nomorSurat || '').split('/');
            if (parts.length >= 5) {
                parts[parts.length - 2] = typeof toRomanMonth === 'function' ? toRomanMonth(val) : parts[parts.length - 2];
                parts[parts.length - 1] = val.slice(0, 4);
                obj.nomorSurat = parts.join('/');
            }
        }
    }
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function updateKombelKetuaFromEmployee(empId) {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    const emp = (appState.employees || []).find(e => e.id === empId);
    if (!emp) return;
    s.kombel.ketuaId = emp.id;
    s.kombel.ketuaNama = emp.nama || '';
    s.kombel.ketuaNip = (emp.nip && emp.nip !== '-') ? `NIP. ${emp.nip}` : 'NIP. -';
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function saveSuratInlineField(tplKey, field, el) {
    const m = getActiveMeeting();
    if (!m || !el) return;
    const s = ensureMeetingSuratData(m);
    if (!s[tplKey]) return;
    const txt = (el.innerText || '').replace(/\r/g, '').trim();
    if (s[tplKey][field] === txt) return;
    s[tplKey][field] = txt;
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    if (field === 'nomorSurat') {
        const inpNo = document.getElementById('ksurat-nomor-input');
        if (inpNo) inpNo.value = txt;
    }
}

function saveSuratUndanganBodyInline(el) {
    const m = getActiveMeeting();
    if (!m || !el) return;
    const s = ensureMeetingSuratData(m);
    const raw = (el.innerText || '').replace(/\r/g, '').trim();
    if (!raw) return;
    // Simpan teks utuh ke isiPembuka dan kosongkan agendaPoints/isiPenutup agar hasil edit manual persis tidak terduplikasi
    s.undangan.isiPembuka = raw;
    s.undangan.agendaPoints = [];
    s.undangan.isiPenutup = '';
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
}

function updateKombelSessionCell(rowIdx, prop, val) {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    const ses = s.kombel?.sessions?.[rowIdx];
    if (!ses) return;
    ses[prop] = String(val || '').replace(/\r/g, '').trim();
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
}

function addKombelSessionRow() {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    if (!Array.isArray(s.kombel.sessions)) s.kombel.sessions = [];
    s.kombel.sessions.push({ waktu: '15.00 - Selesai', materi: 'Sesi Tambahan / Diskusi Lanjutan', narasumber: 'Tim Kombel', ket: 'Peserta' });
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function removeLastKombelSessionRow() {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    if (!Array.isArray(s.kombel.sessions) || s.kombel.sessions.length <= 1) {
        toast('Minimal harus tersisa 1 sesi pada tabel jadwal.', 'info');
        return;
    }
    s.kombel.sessions.pop();
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function updateSptAssigneeCell(rowIdx, prop, val) {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    const item = s.perintah?.assignees?.[rowIdx];
    if (!item) return;
    item[prop] = String(val || '').replace(/\r/g, '').trim();
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
}

function addSptAssigneeRow() {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    if (!Array.isArray(s.perintah.assignees)) s.perintah.assignees = [];
    s.perintah.assignees.push({ nama: 'Nama Guru / PTK', nip: '-', jabatan: 'Guru Kelas' });
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function removeLastSptAssigneeRow() {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    if (!Array.isArray(s.perintah.assignees) || s.perintah.assignees.length <= 1) {
        toast('Minimal harus tersisa 1 nama penerima tugas.', 'info');
        return;
    }
    s.perintah.assignees.pop();
    s.autoGenerated = false;
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
}

function syncSptAssigneesFromParticipants() {
    const m = getActiveMeeting();
    if (!m) return;
    const s = ensureMeetingSuratData(m);
    s.perintah.assignees = _buildDefaultSptAssignees(m);
    syncMeetingSuratToPair(m);
    saveState();
    renderKonsumsiSuratSheet();
    toast('Daftar nama SPT disinkronkan dari peserta rapat aktif!', 'success');
}

async function generateSmartSuratForActiveKonsumsi() {
    const m = getActiveMeeting();
    if (!m) { toast('Pilih kegiatan rapat terlebih dahulu.', 'error'); return; }
    const curS = ensureMeetingSuratData(m);
    const curType = curS.activeType || 'undangan';
    const nextVariant = (Number(curS.variantIdx) || 0) + 1;
    const hint = (document.getElementById('ksurat-hint-input')?.value || '').trim();
    const btn = document.getElementById('btn-ksurat-generate');
    const oldHtml = btn ? btn.innerHTML : '';

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Menyusun Otomatis...</span>';
    }

    try {
        // Bangun dasar pintar secara lokal (nomor surat, tanggal H-2/H-1, agenda, sesi Kombel, peserta SPT)
        const fresh = buildSmartSuratDataForMeeting(m, nextVariant, curType);
        if (hint) {
            if (curType === 'undangan') {
                fresh.undangan.agendaPoints = [
                    fresh.undangan.agendaPoints[0] || 'Pembukaan dan pengarahan Kepala Sekolah;',
                    `Pembahasan khusus: ${hint};`,
                    ...(fresh.undangan.agendaPoints.slice(1, 3))
                ];
            } else if (curType === 'kombel') {
                fresh.kombel.tema = `${fresh.kombel.tema} — ${hint}`;
                if (fresh.kombel.sessions[1]) {
                    fresh.kombel.sessions[1].materi = `Pendalaman Materi & Diskusi: ${hint}`;
                }
            } else if (curType === 'perintah') {
                fresh.perintah.agenda = `${fresh.perintah.agenda} (${hint})`;
            }
        }

        // Jika AI Online terhubung (Gemini / OpenAI-compat), tingkatkan redaksi surat aktif secara kontekstual
        let usedOnlineAi = false;
        const cfg = typeof sanitizeAiConfigObject === 'function' ? sanitizeAiConfigObject(aiConfig) : { mode: 'offline' };
        const canUseOnline = cfg.mode === 'auto' && ((cfg.provider === 'gemini' && cfg.apiKey) || (cfg.provider === 'openai_compat' && cfg.endpoint)) && typeof callOnlineAiForResume === 'function';
        if (canUseOnline) {
            try {
                const c = typeof analyzeMeetingContext === 'function' ? analyzeMeetingContext(m) : { cleanAcara: m.agenda, sekolah: appState.school?.sekolah || 'Sekolah', hariTgl: fmtDateId(m.tanggal, true) };
                if (curType === 'undangan') {
                    const sysP = 'Anda sekretaris sekolah SD negeri di Indonesia. Balas HANYA JSON valid tanpa markdown dengan kunci: {"perihal":"...","isiPembuka":"...","agendaPoints":["...","...","...","..."],"isiPenutup":"..."}. Bahasa surat dinas Indonesia baku, sopan, spesifik mengikuti kegiatan.';
                    const usrP = `Buatkan variasi #${nextVariant} isi Surat Undangan Resmi untuk:\nSekolah: ${c.sekolah}\nKegiatan: ${c.cleanAcara}\nProgram ARKAS: ${m.program || '-'}\nTanggal: ${c.hariTgl}\nPeserta: ${fresh.undangan.kepada}\nArahan khusus: ${hint || 'Sesuai substansi kegiatan sekolah'}`;
                    const aiRes = await callOnlineAiForResume(usrP, sysP, cfg);
                    const jsonMatch = String(aiRes.text || '').match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        const obj = JSON.parse(jsonMatch[0]);
                        if (obj.perihal) fresh.undangan.perihal = String(obj.perihal).trim();
                        if (obj.isiPembuka) fresh.undangan.isiPembuka = String(obj.isiPembuka).trim();
                        if (Array.isArray(obj.agendaPoints) && obj.agendaPoints.length >= 2) fresh.undangan.agendaPoints = obj.agendaPoints.map(x => String(x).trim()).filter(Boolean);
                        if (obj.isiPenutup) fresh.undangan.isiPenutup = String(obj.isiPenutup).trim();
                        usedOnlineAi = true;
                    }
                } else if (curType === 'kombel') {
                    const sysP = 'Anda koordinator Komunitas Belajar (Kombel) SD di Indonesia. Balas HANYA JSON valid tanpa markdown dengan kunci: {"tema":"...","sessions":[{"waktu":"08.00 - 08.30 WIB","materi":"...","narasumber":"...","ket":"..."}]}. Buat 5 sesi jadwal realistis (termasuk istirahat singkat).';
                    const usrP = `Buatkan variasi #${nextVariant} Jadwal Kegiatan Kombel untuk:\nSekolah: ${c.sekolah}\nKegiatan: ${c.cleanAcara}\nKepala Sekolah: ${getKepalaSekolahForPrint().nama}\nKetua Kombel: ${fresh.kombel.ketuaNama}\nNotulis: ${getNotulisForPrint(m).nama}\nArahan khusus: ${hint || 'Berbagi praktik baik & RTL konkret'}`;
                    const aiRes = await callOnlineAiForResume(usrP, sysP, cfg);
                    const jsonMatch = String(aiRes.text || '').match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        const obj = JSON.parse(jsonMatch[0]);
                        if (obj.tema) fresh.kombel.tema = String(obj.tema).trim();
                        if (Array.isArray(obj.sessions) && obj.sessions.length >= 3) {
                            fresh.kombel.sessions = obj.sessions.map(x => ({
                                waktu: String(x.waktu || '-').trim(),
                                materi: String(x.materi || '-').trim(),
                                narasumber: String(x.narasumber || 'Tim Kombel').trim(),
                                ket: String(x.ket || '-').trim()
                            }));
                        }
                        usedOnlineAi = true;
                    }
                }
            } catch (_) {
                // Fallback halus ke generator kontekstual lokal
            }
        }

        m.surat = fresh;
        syncMeetingSuratToPair(m);
        saveState();
        renderKonsumsiSuratSheet();

        const tplLbl = SURAT_KONSUMSI_TPL_META[curType]?.label || 'Surat';
        toast(`${tplLbl} (${m.nomorBnu || '-'}) berhasil dibuat otomatis (Variasi #${nextVariant}${usedOnlineAi ? ' via AI' : ' Kontekstual'})!`, 'success');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = oldHtml;
        }
    }
}

function printActiveKonsumsiSurat() {
    const m = getActiveMeeting();
    if (!m) { toast('Belum ada data rapat.', 'error'); return; }
    const s = ensureMeetingSuratData(m);
    const tplLbl = SURAT_KONSUMSI_TPL_META[s.activeType || 'undangan']?.label || 'Surat Resmi';
    executePrintDirect(buildActiveSuratKonsumsiHtml(m, '', false), 'portrait', `${tplLbl} - ${m.nomorBnu || 'Konsumsi'}`);
}

// ==================== EKSPOR MICROSOFT WORD (.DOC) KOMPATIBEL PENUH ====================
function _buildWordCompatibleKopTable() {
    const sc = appState.school || {};
    const rawInstansi = typeof normalizeKopInstansiText === 'function'
        ? normalizeKopInstansiText(sc.instansi)
        : (sc.instansi || '');
    const lines = rawInstansi.split('\n').map(s => s.trim()).filter(Boolean);
    const l1 = lines[0] || '';
    const l2 = lines.slice(1).join(' ') || '';
    const lk = sc.logoKiri ? `<img src="${sc.logoKiri}" width="54" height="54" style="width:54px; height:54px; object-fit:contain;" />` : '';
    const kr = sc.logoKanan ? `<img src="${sc.logoKanan}" width="54" height="54" style="width:54px; height:54px; object-fit:contain;" />` : '';
    return `
    <table style="width:100%; border-collapse:collapse; margin-bottom:10pt;">
        <tr>
            <td style="width:14%; text-align:center; vertical-align:middle; border-bottom:2.25pt double #000000; padding-bottom:6pt;">${lk}</td>
            <td style="width:72%; text-align:center; vertical-align:middle; border-bottom:2.25pt double #000000; padding-bottom:6pt; line-height:1.25;">
                ${l1 ? `<div style="font-size:11pt; font-weight:bold; text-transform:uppercase;">${esc(l1)}</div>` : ''}
                ${l2 ? `<div style="font-size:11.5pt; font-weight:bold; text-transform:uppercase;">${esc(l2)}</div>` : ''}
                <div style="font-size:14pt; font-weight:bold; text-transform:uppercase; margin-top:1pt;">${esc(sc.sekolah || '')}</div>
                <div style="font-size:8.5pt; font-style:italic; margin-top:2pt;">Alamat: ${esc(sc.alamat || '')}</div>
            </td>
            <td style="width:14%; text-align:center; vertical-align:middle; border-bottom:2.25pt double #000000; padding-bottom:6pt;">${kr}</td>
        </tr>
    </table>`;
}

function buildWordExportDocumentHtml(m, forcedType = null) {
    const s = ensureMeetingSuratData(m);
    const tpl = ['undangan', 'kombel', 'perintah'].includes(forcedType) ? forcedType : (s.activeType || 'undangan');
    const paperSizeMap = {
        F4: '21.5cm 33.0cm',
        A4: '21.0cm 29.7cm',
        Legal: '21.6cm 35.6cm',
        Letter: '21.6cm 27.9cm'
    };
    const pageSz = paperSizeMap[appState.paperSize] || paperSizeMap.F4;
    let bodyInner = buildActiveSuratKonsumsiHtml(m, '', false, tpl);
    // Ganti flex .kop-wrap dengan tabel 3 kolom agar MS Word merender kop + 2 logo sejajar rapi
    bodyInner = bodyInner.replace(/<!--SURAT_KOP_START-->[\s\S]*?<!--SURAT_KOP_END-->/, _buildWordCompatibleKopTable());
    // Ubah blok tanda tangan flex menjadi tabel kompatibel MS Word
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const kec = sc.kecamatan || 'Cikalongwetan';

    if (tpl === 'kombel') {
        const k = s.kombel;
        const tglStr = fmtDateId(k.tanggalSuratIso || m.tanggal, false);
        const wordSig2 = `
        <table style="width:100%; border-collapse:collapse; margin-top:24pt; font-size:10.5pt;">
            <tr>
                <td style="width:48%; text-align:center; vertical-align:top;">
                    <div>&nbsp;</div>
                    <div>Ketua Komunitas Belajar</div>
                    <div style="font-weight:bold;">${esc(sc.sekolah || 'Sekolah')},</div>
                    <div style="height:48pt;">&nbsp;</div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(k.ketuaNama)}</div>
                    <div>${esc(k.ketuaNip || 'NIP. -')}</div>
                </td>
                <td style="width:4%;"></td>
                <td style="width:48%; text-align:center; vertical-align:top;">
                    <div>${esc(kec)}, ${esc(tglStr)}</div>
                    <div>Mengetahui/Menyetujui,</div>
                    <div>Kepala <strong>${esc(sc.sekolah || 'Sekolah')}</strong>,</div>
                    <div style="height:48pt;">&nbsp;</div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </td>
            </tr>
        </table>`;
        bodyInner = bodyInner.replace(/<!--SURAT_SIG_START-->[\s\S]*?<!--SURAT_SIG_END-->/, wordSig2);
    } else if (tpl === 'undangan') {
        const u = s.undangan;
        const tglStr = fmtDateId(u.tanggalSuratIso || m.tanggal, false);
        const wordSigR = `
        <table style="width:100%; border-collapse:collapse; margin-top:26pt; font-size:10.5pt;">
            <tr>
                <td style="width:52%;"></td>
                <td style="width:48%; text-align:center; vertical-align:top;">
                    <div style="margin-bottom:6pt;">${esc(kec)}, ${esc(tglStr)}</div>
                    <div>Kepala ${esc(sc.sekolah || 'Sekolah')},</div>
                    <div style="height:50pt;">&nbsp;</div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                    <div>${esc(ks.nip)}</div>
                </td>
            </tr>
        </table>`;
        bodyInner = bodyInner.replace(/<!--SURAT_SIG_START-->[\s\S]*?<!--SURAT_SIG_END-->/, wordSigR);
    } else if (tpl === 'perintah') {
        const p = s.perintah;
        const tglStr = fmtDateId(p.tanggalSuratIso || m.tanggal, false);
        const wordSigSpt = `
        <table style="width:100%; border-collapse:collapse; margin-top:22pt; font-size:10.5pt;">
            <tr>
                <td style="width:50%;"></td>
                <td style="width:50%; vertical-align:top;">
                    <table style="width:100%; border-collapse:collapse; margin-bottom:8pt; font-size:10pt;">
                        <tr><td style="width:90pt;">Ditetapkan di</td><td style="width:10pt;">:</td><td>${esc(kec)}</td></tr>
                        <tr><td>Pada tanggal</td><td>:</td><td>${esc(tglStr)}</td></tr>
                    </table>
                    <div style="text-align:center;">
                        <div>Kepala <strong>${esc(sc.sekolah || 'Sekolah')}</strong>,</div>
                        <div style="height:48pt;">&nbsp;</div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                        <div>${esc(ks.nip)}</div>
                    </div>
                </td>
            </tr>
        </table>`;
        bodyInner = bodyInner.replace(/<!--SURAT_SIG_START-->[\s\S]*?<!--SURAT_SIG_END-->/, wordSigSpt);
    }

    const wordCss = `
        @page WordSection1 { size: ${pageSz}; margin: 1.6cm 1.8cm 1.8cm 1.8cm; }
        div.WordSection1 { page: WordSection1; }
        body { font-family: 'Times New Roman', Times, serif; font-size: 10.5pt; line-height: 1.4; color: #000000; }
        .doc-title { text-align: center; font-weight: bold; text-transform: uppercase; font-size: 12pt; text-decoration: underline; margin-top: 4pt; }
        .doc-subtitle { text-align: center; font-size: 10pt; margin-bottom: 10pt; }
        .bold { font-weight: bold; }
        .italic { font-style: italic; }
        .underline { text-decoration: underline; }
        .text-center { text-align: center; }
        table.plain { width: 100%; border-collapse: collapse; }
        table.plain td { vertical-align: top; padding: 2pt 2pt; border: none; font-family: 'Times New Roman', Times, serif; font-size: 10.5pt; }
        table.tbl { width: 100%; border-collapse: collapse; margin-top: 6pt; margin-bottom: 8pt; }
        table.tbl th, table.tbl td { border: 1pt solid #000000; padding: 4pt 5pt; vertical-align: middle; font-family: 'Times New Roman', Times, serif; font-size: 9.5pt; }
        table.tbl th { background-color: #f1f5f9; font-weight: bold; text-align: center; }
    `;

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>Surat Resmi ${esc(sc.sekolah || '')}</title><style>${wordCss}</style></head>
<body><div class="WordSection1">${bodyInner}</div></body>
</html>`;
}

function exportActiveKonsumsiSuratToWord() {
    const m = getActiveMeeting();
    if (!m) { toast('Belum ada data rapat untuk diekspor.', 'error'); return; }
    try {
        const s = ensureMeetingSuratData(m);
        const tpl = s.activeType || 'undangan';
        const fullHtml = buildWordExportDocumentHtml(m, tpl);
        const blob = new Blob(['\ufeff', fullHtml], { type: 'application/msword;charset=utf-8' });
        const safeBnu = String(m.nomorBnu || 'Konsumsi').replace(/[^A-Za-z0-9_-]+/g, '_');
        const safeSc = String(appState.school?.sekolah || 'Sekolah').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 24);
        const prefixMap = { undangan: 'Surat_Undangan', kombel: 'Jadwal_Kombel', perintah: 'Surat_Perintah_Tugas' };
        const fileName = `${prefixMap[tpl] || 'Surat_Resmi'}_${safeBnu}_${safeSc}.doc`;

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
        toast('Gagal mengekspor ke Word: ' + (err?.message || err), 'error');
    }
}
