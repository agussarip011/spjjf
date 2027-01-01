// ==================== MESIN PENALARAN KALENDER PENDIDIKAN (KALDIK KBB) & HARI LIBUR NASIONAL ====================
// Sumber API Resmi (Offline-First + Sinkronisasi Online Otomatis):
// 1. Kalender Pendidikan Kab. Bandung Barat:
//    https://raw.githubusercontent.com/arv-fazriansyah/api-kalender-akademik-kabupaten-bandung-barat/main/data/{yy1}{yy2}.json
// 2. Hari Libur Nasional & Cuti Bersama Indonesia:
//    https://arv-fazriansyah.vercel.app/api?tahun={YYYY}

const KALDIK_KBB_API_BASE = 'https://raw.githubusercontent.com/arv-fazriansyah/api-kalender-akademik-kabupaten-bandung-barat/main/data/';
const KALDIK_KBB_INDEX_URL = KALDIK_KBB_API_BASE + 'kalender.json';
const LIBUR_NASIONAL_API_BASE = 'https://arv-fazriansyah.vercel.app/api?tahun=';
const CALENDAR_API_CACHE_KEY = 'spj_kaldik_libur_api_cache_v1';
const CALENDAR_API_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari untuk data yang sudah lengkap
const CALENDAR_INDEX_MISSING_RETRY_MS = 24 * 60 * 60 * 1000; // 24 jam cek ulang untuk TA baru / SKB belum lengkap
const CALENDAR_YEAR_MIN = 2024;
const CALENDAR_YEAR_MAX = 2099;

const _KALDIK_MONTH_MAP = {
    januari: 1, jan: 1,
    februari: 2, pebruari: 2, feb: 2,
    maret: 3, mar: 3,
    april: 4, apr: 4,
    mei: 5,
    juni: 6, jun: 6,
    juli: 7, jul: 7,
    agustus: 8, agu: 8, agt: 8,
    september: 9, sep: 9, sept: 9,
    oktober: 10, okt: 10,
    november: 11, nopember: 11, nov: 11,
    desember: 12, des: 12
};

// Seed Offline Resmi hasil sinkronisasi API (menjamin aplikasi 100% akurat meski tanpa internet)
const OFFLINE_LIBUR_NASIONAL_SEED = {
    2025: [
        { Tanggal: '2025-01-01', Keterangan: 'Tahun Baru 2025 Masehi' },
        { Tanggal: '2025-01-27', Keterangan: 'Isra Mikraj Nabi Muhammad S.A.W.' },
        { Tanggal: '2025-01-28', Keterangan: 'Cuti Bersama Tahun Baru Imlek' },
        { Tanggal: '2025-01-29', Keterangan: 'Tahun Baru Imlek 2576 Kongzili' },
        { Tanggal: '2025-03-28', Keterangan: 'Cuti Bersama Hari Suci Nyepi' },
        { Tanggal: '2025-03-29', Keterangan: 'Hari Suci Nyepi (Tahun Baru Saka 1947)' },
        { Tanggal: '2025-03-31', Keterangan: 'Hari Raya Idul Fitri 1446 Hijriyah' },
        { Tanggal: '2025-04-01', Keterangan: 'Hari Raya Idul Fitri 1446 Hijriyah' },
        { Tanggal: '2025-04-02', Keterangan: 'Cuti Bersama Hari Raya Idul Fitri' },
        { Tanggal: '2025-04-03', Keterangan: 'Cuti Bersama Hari Raya Idul Fitri' },
        { Tanggal: '2025-04-04', Keterangan: 'Cuti Bersama Hari Raya Idul Fitri' },
        { Tanggal: '2025-04-07', Keterangan: 'Cuti Bersama Hari Raya Idul Fitri' },
        { Tanggal: '2025-04-18', Keterangan: 'Wafat Yesus Kristus' },
        { Tanggal: '2025-04-20', Keterangan: 'Hari Paskah (Kebangkitan Yesus Kristus)' },
        { Tanggal: '2025-05-01', Keterangan: 'Hari Buruh Internasional' },
        { Tanggal: '2025-05-12', Keterangan: 'Hari Raya Waisak 2569 BE' },
        { Tanggal: '2025-05-13', Keterangan: 'Cuti Bersama Hari Raya Waisak' },
        { Tanggal: '2025-05-29', Keterangan: 'Kenaikan Yesus Kristus' },
        { Tanggal: '2025-05-30', Keterangan: 'Cuti Bersama Kenaikan Yesus Kristus' },
        { Tanggal: '2025-06-01', Keterangan: 'Hari Lahir Pancasila' },
        { Tanggal: '2025-06-06', Keterangan: 'Hari Raya Idul Adha 1446 Hijriyah' },
        { Tanggal: '2025-06-09', Keterangan: 'Hari Raya Idul Adha 1446 Hijriyah' },
        { Tanggal: '2025-06-27', Keterangan: '1 Muharam Tahun Baru Islam 1447 Hijriyah' },
        { Tanggal: '2025-08-17', Keterangan: 'Hari Proklamasi Kemerdekaan R.I. Ke-80' },
        { Tanggal: '2025-08-18', Keterangan: 'Hari Proklamasi Kemerdekaan R.I. Ke-80' },
        { Tanggal: '2025-09-05', Keterangan: 'Maulid Nabi Muhammad S.A.W.' },
        { Tanggal: '2025-12-25', Keterangan: 'Kelahiran Yesus Kristus (Natal)' },
        { Tanggal: '2025-12-26', Keterangan: 'Cuti Bersama Kelahiran Yesus Kristus (Natal)' }
    ],
    2026: [
        { Tanggal: '2026-01-01', Keterangan: 'Tahun Baru Masehi 2026' },
        { Tanggal: '2026-01-16', Keterangan: 'Isra Mikraj Nabi Muhammad SAW' },
        { Tanggal: '2026-02-16', Keterangan: 'Cuti Tahun Baru Imlek 2577 Kongzili' },
        { Tanggal: '2026-02-17', Keterangan: 'Tahun Baru Imlek 2577 Kongzili' },
        { Tanggal: '2026-03-18', Keterangan: 'Cuti Hari Suci Nyepi Tahun Baru Saka 1948' },
        { Tanggal: '2026-03-19', Keterangan: 'Hari Suci Nyepi Tahun Baru Saka 1948' },
        { Tanggal: '2026-03-20', Keterangan: 'Cuti Hari Raya Idulfitri 1447 Hijriah' },
        { Tanggal: '2026-03-21', Keterangan: 'Hari Raya Idulfitri 1447 Hijriah' },
        { Tanggal: '2026-03-22', Keterangan: 'Hari Raya Idulfitri 1447 Hijriah' },
        { Tanggal: '2026-03-23', Keterangan: 'Cuti Hari Raya Idulfitri 1447 Hijriah' },
        { Tanggal: '2026-03-24', Keterangan: 'Cuti Hari Raya Idulfitri 1447 Hijriah' },
        { Tanggal: '2026-04-03', Keterangan: 'Wafat Yesus Kristus' },
        { Tanggal: '2026-04-05', Keterangan: 'Hari Paskah' },
        { Tanggal: '2026-05-01', Keterangan: 'Hari Buruh Internasional' },
        { Tanggal: '2026-05-14', Keterangan: 'Kenaikan Yesus Kristus' },
        { Tanggal: '2026-05-15', Keterangan: 'Cuti Kenaikan Yesus Kristus' },
        { Tanggal: '2026-05-27', Keterangan: 'Hari Raya Iduladha 1447 Hijriah' },
        { Tanggal: '2026-05-28', Keterangan: 'Cuti Hari Raya Iduladha 1447 Hijriah' },
        { Tanggal: '2026-05-31', Keterangan: 'Hari Raya Waisak 2570' },
        { Tanggal: '2026-06-01', Keterangan: 'Hari Lahir Pancasila' },
        { Tanggal: '2026-06-16', Keterangan: 'Tahun Baru Islam 1448 Hijriah' },
        { Tanggal: '2026-08-17', Keterangan: 'Hari Kemerdekaan Republik Indonesia' },
        { Tanggal: '2026-08-25', Keterangan: 'Maulid Nabi Muhammad SAW' },
        { Tanggal: '2026-12-24', Keterangan: 'Cuti Hari Raya Natal' },
        { Tanggal: '2026-12-25', Keterangan: 'Hari Raya Natal' }
    ],
    2027: [
        { Tanggal: '2027-01-01', Keterangan: 'Tahun Baru 2027 Masehi' },
        { Tanggal: '2027-01-05', Keterangan: 'Isra Mikraj Nabi Muhammad SAW 1448 Hijriah' },
        { Tanggal: '2027-02-05', Keterangan: 'Cuti Tahun Baru Imlek 2578 Kongzili' },
        { Tanggal: '2027-02-06', Keterangan: 'Tahun Baru Imlek 2578 Kongzili' },
        { Tanggal: '2027-03-08', Keterangan: 'Hari Suci Nyepi Tahun Baru Saka 1949' },
        { Tanggal: '2027-03-09', Keterangan: 'Cuti Hari Raya Idulfitri 1448 Hijriah' },
        { Tanggal: '2027-03-10', Keterangan: 'Hari Raya Idulfitri 1448 Hijriah' },
        { Tanggal: '2027-03-11', Keterangan: 'Hari Raya Idulfitri 1448 Hijriah' },
        { Tanggal: '2027-03-12', Keterangan: 'Cuti Hari Raya Idulfitri 1448 Hijriah' },
        { Tanggal: '2027-03-15', Keterangan: 'Cuti Hari Raya Idulfitri 1448 Hijriah' },
        { Tanggal: '2027-03-25', Keterangan: 'Cuti Wafat Yesus Kristus' },
        { Tanggal: '2027-03-26', Keterangan: 'Wafat Yesus Kristus' },
        { Tanggal: '2027-03-28', Keterangan: 'Kebangkitan Yesus Kristus (Paskah)' },
        { Tanggal: '2027-05-01', Keterangan: 'Hari Buruh Internasional' },
        { Tanggal: '2027-05-06', Keterangan: 'Kenaikan Yesus Kristus' },
        { Tanggal: '2027-05-17', Keterangan: 'Hari Raya Iduladha 1448 Hijriah' },
        { Tanggal: '2027-05-18', Keterangan: 'Cuti Hari Raya Iduladha 1448 Hijriah' },
        { Tanggal: '2027-05-19', Keterangan: 'Cuti Hari Raya Waisak 2571 BE' },
        { Tanggal: '2027-05-20', Keterangan: 'Hari Raya Waisak 2571 BE' },
        { Tanggal: '2027-06-01', Keterangan: 'Hari Lahir Pancasila' },
        { Tanggal: '2027-06-06', Keterangan: 'Tahun Baru Islam 1449 Hijriah' },
        { Tanggal: '2027-08-15', Keterangan: 'Maulid Nabi Muhammad SAW' },
        { Tanggal: '2027-08-17', Keterangan: 'Hari Kemerdekaan Republik Indonesia' },
        { Tanggal: '2027-12-24', Keterangan: 'Cuti Hari Raya Natal' },
        { Tanggal: '2027-12-25', Keterangan: 'Hari Raya Natal' },
        { Tanggal: '2027-12-26', Keterangan: 'Isra Mikraj Nabi Muhammad SAW 1449 Hijriah' }
    ]
};

const OFFLINE_KALDIK_KBB_SEED = {
    '2526': {
        tahun_ajaran: '2025/2026',
        sumber_post: 'https://disdikkbb.org/kalender-pendidikan-tahun-pelajaran-2025-2026/',
        kegiatan: [
            { tanggal: '14 Juli 2025', kegiatan: 'Hari pertama masuk sekolah' },
            { tanggal: '14 – 18 Juli 2025', kegiatan: 'Pengenalan Lingkungan Sekolah' },
            { tanggal: '25 – 28 Agustus 2025', kegiatan: 'Pelaksanaan AN SMP/SMPLB/MTs Sederajat' },
            { tanggal: '5 September 2025', kegiatan: 'Libur Maulid Nabi Muhammad SAW.' },
            { tanggal: '9 – 12 September 2025', kegiatan: 'Pelaksanaan Asesmen Nasional Paket B/ PKPPS Wustha' },
            { tanggal: '15 September 2025 – 12 Oktober 2025', kegiatan: 'Pelaksanaan Sulingjar (Kepala Sekolah dan Guru Semua Jenjang)' },
            { tanggal: '22 – 25 September 2025', kegiatan: 'Pelaksanaan AN SD/SDLB/ MI tahap I' },
            { tanggal: '27 – 28 September 2025', kegiatan: 'Pelaksanaan AN Paket A/ PKPPS Ula tahap I' },
            { tanggal: '29 September 2025 – 2 Oktober 2025', kegiatan: 'Pelaksanaan Asesmen Nasional SD/ SDLB/ MI yang sederajat tahap II' },
            { tanggal: '1 – 14 Desember 2025', kegiatan: 'Prakiraan Penilaian Sumatif Akhir Semester' },
            { tanggal: '3 Desember 2025', kegiatan: 'Hari Disabilitas Internasional' },
            { tanggal: '22 Desember 2025', kegiatan: 'Tanggal Penetapan Rapor Semester 1' },
            { tanggal: '24 Desember 2025', kegiatan: 'Pembagian Rapor Semester 1' },
            { tanggal: '25 Desember 2025', kegiatan: 'Libur Hari Natal' },
            { tanggal: '26 Desember 2025', kegiatan: 'Cuti Bersama Hari Natal' },
            { tanggal: '29 Desember 2025 – 10 Januari 2026', kegiatan: 'Libur Semester 1' },
            { tanggal: '1 Januari 2026', kegiatan: 'Libur Tahun Baru Masehi' },
            { tanggal: '12 Januari 2026', kegiatan: 'Hari pertama masuk sekolah' },
            { tanggal: '16 Januari 2026', kegiatan: "Libur Isra Mi'raj" },
            { tanggal: 'Januari s.d Februari', kegiatan: 'Prakiraan Lomba Bakat Minat Kreativitas Siswa SD Tingkat Sekolah, Gugus dan kecamatan' },
            { tanggal: '17 Februari 2026', kegiatan: 'Libur Tahun baru Imlek' },
            { tanggal: '20 – 23 Februari 2026', kegiatan: 'Prakiraan libur awal Ramadan 1448 H' },
            { tanggal: '24 Februari – 13 Maret 2026', kegiatan: 'Prakiraan Kegiatan Penumbuhan Budi Pekerti/ SMARTTREN' },
            { tanggal: 'Maret s.d Juni', kegiatan: 'Prakiraan Lomba Bakat Minat Kreativitas Siswa SD Tingkat Kabupaten' },
            { tanggal: '19 Maret 2026', kegiatan: 'Libur hari Suci Nyepi' },
            { tanggal: '20 Maret 2026', kegiatan: 'Prakiraan hari raya Idul Fitri 1448 H' },
            { tanggal: '14 – 28 Maret 2026', kegiatan: 'Prakiraan libur hari raya Idul Fitri 1448 H' },
            { tanggal: 'Maret – April 2026', kegiatan: 'Tes Kompetensi Akademik (TKA) Kelas VI' },
            { tanggal: '3 April 2026', kegiatan: 'Libur Wafat Isa Almasih' },
            { tanggal: '1 Mei 2026', kegiatan: 'Libur Hari Buruh' },
            { tanggal: '11 – 23 Mei 2026', kegiatan: 'Prakiraan Sumatif Akhir Jenjang SD/SMP' },
            { tanggal: '14 Mei 2026', kegiatan: 'Libur Kenaikan Isa Almasih' },
            { tanggal: '26 – 27 Mei 2026', kegiatan: 'Prakiraan hari raya Idul Adha 1448 H' },
            { tanggal: '28 Mei 2026', kegiatan: 'Prakiraan Pembagian Rapor Kelas VI' },
            { tanggal: '31 Mei 2026', kegiatan: 'Libur Hari Raya Waisak 2570' },
            { tanggal: '1 Juni 2026', kegiatan: 'Libur Hari Lahir Pancasila' },
            { tanggal: '2 Juni 2026', kegiatan: 'Prakiraan Penetapan Kelulusan SD/ SDLB dan SMP/ SMPLB' },
            { tanggal: '2 – 13 Juni 2026', kegiatan: 'Prakiraan Sumatif Akhir Tahun/ Akhir Fase' },
            { tanggal: '16 Juni 2026', kegiatan: 'Libur Tahun baru Islam' },
            { tanggal: '24 Juni 2026', kegiatan: 'Tanggal Penetapan Rapor Semester 2' },
            { tanggal: '26 Juni 2026', kegiatan: 'Pembagian Rapor Semester 2' },
            { tanggal: '29 Juni – 10 Juli 2026', kegiatan: 'Libur Akhir Tahun Ajaran 2025/2026' },
            { tanggal: 'Juni – Juli 2026', kegiatan: 'Masa SPMB Tahun Ajaran 2026/2027' }
        ]
    },
    '2627': {
        tahun_ajaran: '2026/2027',
        sumber_post: 'https://disdikkbb.org/disdik-kbb-terbitkan-kalender-pendidikan-tahun-pelajaran-2026-2027/',
        kegiatan: [
            { tanggal: '13 – 17 dan 20 – 21 Juli 2026', kegiatan: 'Masa Pengenalan Lingkungan Sekolah (MPLS)' },
            { tanggal: '13 Juli 2026', kegiatan: 'Hari pertama masuk sekolah Semester 1' },
            { tanggal: '3 – 31 Agustus 2026', kegiatan: 'Pelaksanaan Survei Lingkungan Belajar bagi Kepala Satuan Pendidikan dan Pendidik jenjang PAUD/Sederajat, SD/MI Sederajat, dan SMP/MTs' },
            { tanggal: '23 Desember 2026', kegiatan: 'Penetapan rapor Semester 1' },
            { tanggal: '23 Desember 2026', kegiatan: 'Pembagian rapor Semester 1' },
            { tanggal: '28 Desember 2026 – 8 Januari 2027', kegiatan: 'Perkiraan libur Semester 1' },
            { tanggal: '11 Januari 2027', kegiatan: 'Hari pertama masuk sekolah Semester 2' },
            { tanggal: '8 – 12 Februari 2027', kegiatan: 'Perkiraan libur awal Ramadan 1448 H' },
            { tanggal: '8 – 19 Maret 2027', kegiatan: 'Perkiraan libur Idulfitri 1448 H' },
            { tanggal: '25 Juni 2027', kegiatan: 'Penetapan dan pembagian rapor Semester 2' },
            { tanggal: '28 Juni – 9 Juli 2027', kegiatan: 'Libur akhir tahun ajaran' }
        ]
    }
};

// State runtime kalender (dibangun ulang dari seed offline + cache API live)
const _calendarRuntime = {
    holidaysByIso: new Map(),      // iso -> { iso, name, isCutiBersama, year }
    holidaysByYear: new Map(),     // year -> Array<{ iso, name, isCutiBersama }>
    schoolBreaksByIso: new Map(),  // iso -> Array<{ label, kind, tahunAjaran }>
    kaldikEvents: [],              // Array<{ title, kind, tahunAjaran, dates[], startIso, endIso, monthRange }>
    kaldikByCode: new Map(),       // '2526' -> raw payload
    holidaySyncedAt: {},           // { "2026": ts, "2028": ts }
    kaldikSyncedAt: {},            // { "2526": ts, "2627": ts }
    indexSyncedAt: 0,
    availableKaldikCodes: [],      // daftar kode dari data/kalender.json
    sourceMode: 'offline_seed',    // 'offline_seed' | 'api_cache' | 'api_live'
    lastSyncedAt: 0,
    syncing: false,
    activeSyncPromise: null,
    onlineListenerBound: false
};

function _calPad2(n) {
    return String(n).padStart(2, '0');
}

function _calToIso(y, m, d) {
    return `${y}-${_calPad2(m)}-${_calPad2(d)}`;
}

function _calParseIso(iso) {
    const m = String(iso || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    return isNaN(dt.getTime()) ? null : dt;
}

function _calExpandDateRange(startIso, endIso, maxDays = 62) {
    const s = _calParseIso(startIso);
    const e = _calParseIso(endIso || startIso);
    if (!s || !e || e.getTime() < s.getTime()) return startIso ? [startIso] : [];
    const out = [];
    const cur = new Date(s.getTime());
    let guard = 0;
    while (cur.getTime() <= e.getTime() && guard < maxDays) {
        guard++;
        out.push(_calToIso(cur.getFullYear(), cur.getMonth() + 1, cur.getDate()));
        cur.setDate(cur.getDate() + 1);
    }
    return out;
}

function _calResolveMonthNumber(token) {
    const clean = String(token || '').toLowerCase().replace(/[^a-z]/g, '');
    return _KALDIK_MONTH_MAP[clean] || 0;
}

function parseIndonesianKaldikDateRanges(dateText, academicYearHint = '') {
    const raw = String(dateText || '').replace(/\s+/g, ' ').trim();
    if (!raw) return { dates: [], startIso: '', endIso: '', monthRange: null };

    // Normalisasi tanda pisah rentang (en-dash, em-dash, s.d., s/d)
    const normalized = raw.replace(/[–—]/g, '-').replace(/\bs\.?\/?d\.?\b/gi, '-');

    // Ekstrak petunjuk tahun & bulan terakhir (berguna untuk format "13 - 17 dan 20 - 21 Juli 2026")
    const tailYearMatch = normalized.match(/(\d{4})\s*$/);
    let fallbackYear = tailYearMatch ? parseInt(tailYearMatch[1], 10) : 0;
    if (!fallbackYear && /^\d{4}\/\d{4}$/.test(String(academicYearHint || ''))) {
        fallbackYear = parseInt(academicYearHint.slice(0, 4), 10);
    }
    const tailMonthMatch = normalized.match(/([A-Za-z]+)\s+\d{4}\s*$/);
    const fallbackMonth = tailMonthMatch ? _calResolveMonthNumber(tailMonthMatch[1]) : 0;

    // Pecah berdasarkan kata "dan" atau "," jika ada beberapa rentang dalam 1 entri
    const segments = normalized.split(/\s+dan\s+|,\s*/i).map(s => s.trim()).filter(Boolean);
    const allDatesSet = new Set();
    let monthRange = null;

    segments.forEach(seg => {
        // Pola 1: Rentang lengkap lintas bulan/tahun: "28 Desember 2026 - 8 Januari 2027" atau "24 Februari - 13 Maret 2026"
        let m = seg.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?\s*-\s*(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?$/);
        if (m) {
            const d1 = parseInt(m[1], 10);
            const mo1 = _calResolveMonthNumber(m[2]);
            const d2 = parseInt(m[4], 10);
            const mo2 = _calResolveMonthNumber(m[5]);
            let y2 = m[6] ? parseInt(m[6], 10) : fallbackYear;
            let y1 = m[3] ? parseInt(m[3], 10) : (mo1 > mo2 && y2 ? y2 - 1 : y2);
            if (mo1 && mo2 && y1 && y2) {
                _calExpandDateRange(_calToIso(y1, mo1, d1), _calToIso(y2, mo2, d2)).forEach(d => allDatesSet.add(d));
                return;
            }
        }

        // Pola 2: Rentang dalam bulan sama: "13 - 17 Juli 2026" atau "13 - 17" (mewarisi bulan/tahun segmen akhir)
        m = seg.match(/^(\d{1,2})\s*-\s*(\d{1,2})(?:\s+([A-Za-z]+))?(?:\s+(\d{4}))?$/);
        if (m) {
            const d1 = parseInt(m[1], 10);
            const d2 = parseInt(m[2], 10);
            const mo = m[3] ? _calResolveMonthNumber(m[3]) : fallbackMonth;
            const yr = m[4] ? parseInt(m[4], 10) : fallbackYear;
            if (mo && yr && d1 >= 1 && d2 >= d1 && d2 <= 31) {
                _calExpandDateRange(_calToIso(yr, mo, d1), _calToIso(yr, mo, d2)).forEach(d => allDatesSet.add(d));
                return;
            }
        }

        // Pola 3: Tanggal tunggal: "13 Juli 2026" atau "23 Desember 2026"
        m = seg.match(/^(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?$/);
        if (m) {
            const d1 = parseInt(m[1], 10);
            const mo = _calResolveMonthNumber(m[2]);
            const yr = m[3] ? parseInt(m[3], 10) : fallbackYear;
            if (mo && yr && d1 >= 1 && d1 <= 31) {
                allDatesSet.add(_calToIso(yr, mo, d1));
                return;
            }
        }

        // Pola 4: Rentang bulan tanpa tanggal spesifik: "Juni - Juli 2026", "Maret - April 2026", "Januari - Februari"
        m = seg.match(/^([A-Za-z]+)\s*-\s*([A-Za-z]+)(?:\s+(\d{4}))?$/);
        if (m) {
            const mo1 = _calResolveMonthNumber(m[1]);
            const mo2 = _calResolveMonthNumber(m[2]);
            let yr = m[3] ? parseInt(m[3], 10) : fallbackYear;
            if (!yr && /^\d{4}\/\d{4}$/.test(String(academicYearHint || ''))) {
                const [ay1, ay2] = academicYearHint.split('/').map(Number);
                yr = mo1 >= 7 ? ay1 : ay2;
            }
            if (mo1 && mo2 && yr) {
                monthRange = { startMonth: mo1, endMonth: mo2, year: yr };
            }
        }
    });

    const dates = Array.from(allDatesSet).sort();
    return {
        dates,
        startIso: dates[0] || '',
        endIso: dates[dates.length - 1] || '',
        monthRange
    };
}

function classifyKaldikEventKind(title) {
    const t = String(title || '').toLowerCase();
    if (/\b(libur\s+semester|libur\s+akhir\s+tahun\s+ajaran|libur\s+awal\s+ramad[ah]n|libur\s+(hari\s+raya\s+)?idul\s*fitri)\b/i.test(t)) {
        return 'libur_sekolah';
    }
    if (/\b(cuti\s+bersama|libur\s+(tahun\s+baru|isra|imlek|nyepi|wafat|buruh|kenaikan|waisak|pancasila|natal|maulid|proklamasi|kemerdekaan|idul\s*adha))\b/i.test(t)) {
        return 'libur_nasional_kaldik';
    }
    if (/\b(mpls|pengenalan\s+lingkungan\s+sekolah)\b/i.test(t)) return 'mpls';
    if (/\b(spmb|ppdb|penerimaan\s+(murid|peserta\s+didik))\b/i.test(t)) return 'spmb';
    if (/\b(smarttren|penumbuhan\s+budi\s+pekerti|pesantren\s+kilat)\b/i.test(t)) return 'smarttren';
    if (/\b(sulingjar|survei\s+lingkungan\s+belajar)\b/i.test(t)) return 'sulingjar';
    if (/\b(tka|tes\s+kompetensi\s+akademik)\b/i.test(t)) return 'tka';
    if (/\b(asesmen\s+nasional|\ban\s+(sd|smp|paket))\b/i.test(t)) return 'anbk';
    if (/\b(sumatif)\b/i.test(t)) return 'sumatif';
    if (/\b(rapor|kelulusan)\b/i.test(t)) return 'rapor';
    if (/\b(hari\s+pertama\s+masuk\s+sekolah)\b/i.test(t)) return 'masuk_sekolah';
    if (/\b(lomba\s+bakat|fls2n|o2sn|osn)\b/i.test(t)) return 'lomba';
    return 'other';
}

function _rebuildCalendarIndexes(holidayMapByYear, kaldikMapByCode) {
    _calendarRuntime.holidaysByIso.clear();
    _calendarRuntime.holidaysByYear.clear();
    _calendarRuntime.schoolBreaksByIso.clear();
    _calendarRuntime.kaldikEvents = [];
    _calendarRuntime.kaldikByCode.clear();

    // 1. Indeks Hari Libur Nasional & Cuti Bersama
    Object.keys(holidayMapByYear).sort().forEach(yrKey => {
        const yr = parseInt(yrKey, 10);
        const rawList = Array.isArray(holidayMapByYear[yrKey]) ? holidayMapByYear[yrKey] : [];
        const cleanList = [];
        rawList.forEach(item => {
            const iso = String(item?.Tanggal || item?.tanggal || item?.iso || '').trim();
            const name = String(item?.Keterangan || item?.keterangan || item?.name || '').trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !name) return;
            const isCutiBersama = /\bcuti\b/i.test(name);
            const rec = { iso, name, isCutiBersama, year: parseInt(iso.slice(0, 4), 10) };
            _calendarRuntime.holidaysByIso.set(iso, rec);
            cleanList.push(rec);
        });
        if (Number.isFinite(yr) && cleanList.length > 0) {
            _calendarRuntime.holidaysByYear.set(yr, cleanList);
        }
    });

    // 2. Indeks Kalender Pendidikan KBB
    Object.keys(kaldikMapByCode).sort().forEach(code => {
        const payload = kaldikMapByCode[code];
        if (!payload || !Array.isArray(payload.kegiatan)) return;
        _calendarRuntime.kaldikByCode.set(code, payload);
        const ta = String(payload.tahun_ajaran || '');
        const [ay1, ay2] = /^\d{4}\/\d{4}$/.test(ta) ? ta.split('/').map(Number) : [0, 0];

        payload.kegiatan.forEach(ev => {
            const title = String(ev?.kegiatan || '').trim();
            const dateText = String(ev?.tanggal || '').trim();
            if (!title || !dateText) return;
            const parsed = parseIndonesianKaldikDateRanges(dateText, ta);
            // Lindungi dari salah ketik tahun di JSON upstream (mis. "17 Agustus 2023" di file 2526.json)
            const validDates = parsed.dates.filter(iso => {
                if (!ay1 || !ay2) return true;
                const y = parseInt(iso.slice(0, 4), 10);
                return y >= ay1 && y <= ay2;
            });
            const kind = classifyKaldikEventKind(title);
            const entry = {
                title,
                kind,
                tahunAjaran: ta,
                code,
                rawDateText: dateText,
                dates: validDates,
                startIso: validDates[0] || '',
                endIso: validDates[validDates.length - 1] || '',
                monthRange: parsed.monthRange
            };
            _calendarRuntime.kaldikEvents.push(entry);

            if (kind === 'libur_sekolah' && validDates.length > 0) {
                validDates.forEach(iso => {
                    if (!_calendarRuntime.schoolBreaksByIso.has(iso)) {
                        _calendarRuntime.schoolBreaksByIso.set(iso, []);
                    }
                    const arr = _calendarRuntime.schoolBreaksByIso.get(iso);
                    if (!arr.some(x => x.label === title)) {
                        arr.push({ label: title, kind, tahunAjaran: ta });
                    }
                });
            }
        });
    });
}

function loadCalendarIntelligenceData() {
    const mergedHolidays = {};
    Object.keys(OFFLINE_LIBUR_NASIONAL_SEED).forEach(y => {
        mergedHolidays[y] = OFFLINE_LIBUR_NASIONAL_SEED[y].slice();
    });
    const mergedKaldik = {};
    Object.keys(OFFLINE_KALDIK_KBB_SEED).forEach(code => {
        mergedKaldik[code] = OFFLINE_KALDIK_KBB_SEED[code];
    });
    _calendarRuntime.sourceMode = 'offline_seed';
    _calendarRuntime.lastSyncedAt = 0;
    _calendarRuntime.holidaySyncedAt = {};
    _calendarRuntime.kaldikSyncedAt = {};
    _calendarRuntime.indexSyncedAt = 0;
    _calendarRuntime.availableKaldikCodes = [];

    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(CALENDAR_API_CACHE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    const legacySyncTs = Number(parsed.lastSyncedAt) || 0;
                    if (parsed.holidays && typeof parsed.holidays === 'object') {
                        Object.keys(parsed.holidays).forEach(y => {
                            if (Array.isArray(parsed.holidays[y]) && parsed.holidays[y].length > 0) {
                                mergedHolidays[y] = parsed.holidays[y];
                                if (legacySyncTs > 0 && !(parsed.holidaySyncedAt && parsed.holidaySyncedAt[y])) {
                                    _calendarRuntime.holidaySyncedAt[y] = legacySyncTs;
                                }
                            }
                        });
                    }
                    if (parsed.kaldik && typeof parsed.kaldik === 'object') {
                        Object.keys(parsed.kaldik).forEach(code => {
                            if (parsed.kaldik[code] && Array.isArray(parsed.kaldik[code].kegiatan) && parsed.kaldik[code].kegiatan.length > 0) {
                                mergedKaldik[code] = parsed.kaldik[code];
                                if (legacySyncTs > 0 && !(parsed.kaldikSyncedAt && parsed.kaldikSyncedAt[code])) {
                                    _calendarRuntime.kaldikSyncedAt[code] = legacySyncTs;
                                }
                            }
                        });
                    }
                    if (parsed.holidaySyncedAt && typeof parsed.holidaySyncedAt === 'object') {
                        Object.keys(parsed.holidaySyncedAt).forEach(y => {
                            const ts = Number(parsed.holidaySyncedAt[y]);
                            if (ts > 0) _calendarRuntime.holidaySyncedAt[y] = ts;
                        });
                    }
                    if (parsed.kaldikSyncedAt && typeof parsed.kaldikSyncedAt === 'object') {
                        Object.keys(parsed.kaldikSyncedAt).forEach(c => {
                            const ts = Number(parsed.kaldikSyncedAt[c]);
                            if (ts > 0) _calendarRuntime.kaldikSyncedAt[c] = ts;
                        });
                    }
                    if (Number(parsed.indexSyncedAt) > 0) {
                        _calendarRuntime.indexSyncedAt = Number(parsed.indexSyncedAt);
                    }
                    if (Array.isArray(parsed.availableKaldikCodes)) {
                        _calendarRuntime.availableKaldikCodes = parsed.availableKaldikCodes
                            .map(c => String(c || '').trim())
                            .filter(c => /^\d{4}$/.test(c));
                    }
                    if (legacySyncTs > 0) {
                        _calendarRuntime.lastSyncedAt = legacySyncTs;
                        _calendarRuntime.sourceMode = 'api_cache';
                    }
                }
            }
        }
    } catch (_) {
        // Fallback aman ke offline seed
    }

    _rebuildCalendarIndexes(mergedHolidays, mergedKaldik);
    return getCalendarSyncSummary();
}

function getHolidayEntryFromCalendar(isoDate) {
    const iso = String(isoDate || '').trim();
    return _calendarRuntime.holidaysByIso.get(iso) || null;
}

function getHolidayNameFromCalendar(isoDate) {
    const entry = getHolidayEntryFromCalendar(isoDate);
    return entry ? entry.name : '';
}

function getSchoolBreakReasonFromCalendar(isoDate) {
    const iso = String(isoDate || '').trim();
    const list = _calendarRuntime.schoolBreaksByIso.get(iso);
    if (!list || list.length === 0) return '';
    return list[0].label;
}

function getKaldikEventsOnIso(isoDate) {
    const iso = String(isoDate || '').trim();
    if (!iso) return [];
    return _calendarRuntime.kaldikEvents.filter(ev => ev.dates.includes(iso));
}

function getKaldikEventsInMonth(year, month, kindFilter = '') {
    const prefix = `${year}-${_calPad2(month)}-`;
    return _calendarRuntime.kaldikEvents.filter(ev => {
        if (kindFilter && ev.kind !== kindFilter) return false;
        if (ev.dates.some(d => d.startsWith(prefix))) return true;
        if (ev.monthRange && ev.monthRange.year === Number(year)) {
            return Number(month) >= ev.monthRange.startMonth && Number(month) <= ev.monthRange.endMonth;
        }
        return false;
    });
}

function getHolidaysInMonthFromCalendar(year, month, opts = {}) {
    const yr = Number(year);
    const mo = Number(month);
    const prefix = `${yr}-${_calPad2(mo)}-`;
    const list = _calendarRuntime.holidaysByYear.get(yr) || [];
    const includeCuti = opts.includeCutiBersama === true;
    return list.filter(h => h.iso.startsWith(prefix) && (includeCuti || !h.isCutiBersama));
}

function isCalendarSchoolWorkingDay(isoDate, opts = {}) {
    const dt = _calParseIso(isoDate);
    if (!dt) return false;
    const iso = _calToIso(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    const dow = dt.getDay();

    const holiday = getHolidayEntryFromCalendar(iso);
    if (holiday) {
        if (!(opts.allowCutiBersama && holiday.isCutiBersama)) return false;
    }
    if (!opts.allowWeekend && (dow === 0 || dow === 6)) return false;
    if (!opts.allowSchoolBreak && getSchoolBreakReasonFromCalendar(iso)) return false;
    return true;
}

function getCalendarWorkingDaysInMonth(year, month, opts = {}) {
    const yr = parseInt(year, 10) || 2026;
    const mo = Math.max(1, Math.min(12, parseInt(month, 10) || 1));
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const out = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const iso = _calToIso(yr, mo, d);
        if (!isCalendarSchoolWorkingDay(iso, opts)) continue;
        const dt = new Date(yr, mo - 1, d, 12, 0, 0);
        out.push({ iso, day: d, dow: dt.getDay() });
    }
    // Fallback aman: jika seluruh bulan kebetulan padat libur sekolah (allowSchoolBreak=false menghasilkan terlalu sedikit hari),
    // tetap kembalikan hari kerja biasa (Senin-Jumat non-libur nasional) agar tanggal tidak pernah kosong.
    if (out.length === 0 && !opts.allowSchoolBreak && !opts.strict) {
        return getCalendarWorkingDaysInMonth(yr, mo, { ...opts, allowSchoolBreak: true });
    }
    return out;
}

function _isReligiousHolidayName(name) {
    return /\b(isra\s*mi'?k?raj|maulid|idul\s*fitri|idul\s*adha|tahun\s+baru\s+islam|muharam|muharram|waisak|nyepi|wafat\s+yesus|paskah|kenaikan\s+yesus|natal|imlek)\b/i.test(String(name || ''));
}

function _getNearestActiveDayInMonth(year, month, targetDay, opts = {}) {
    const days = getCalendarWorkingDaysInMonth(year, month, opts);
    if (!days.length) return 0;
    const bias = opts.bias || 'nearest'; // 'after' | 'before' | 'nearest'
    const sorted = days.slice().sort((a, b) => {
        const da = a.day - targetDay;
        const db = b.day - targetDay;
        const score = (diff) => {
            if (diff === 0) return 0;
            if (bias === 'after') return diff > 0 ? diff : Math.abs(diff) + 10;
            if (bias === 'before') return diff < 0 ? Math.abs(diff) : diff + 10;
            return Math.abs(diff);
        };
        return score(da) - score(db);
    });
    return sorted[0].day;
}

// Mesin Penalaran Anchor Kalender (PHBN, PHBA/PHBI, Kemping/Pramuka, MPLS, SPMB, Sulingjar, Sumatif, Rapor, Kombel)
function resolveSmartEventCalendarAnchor(ctx = {}) {
    const agenda = String(ctx.agenda || '').toLowerCase();
    const prog = String(ctx.program || '').trim();
    const mk = String(ctx.targetMonthKey || '').trim();
    const spanDays = Math.max(1, Number(ctx.volumeDays) || 1);
    const maxAllowedDay = Number(ctx.maxAllowedDay) || 31;
    if (!/^\d{4}-\d{2}$/.test(mk)) return null;

    const yr = parseInt(mk.slice(0, 4), 10);
    const mo = parseInt(mk.slice(5, 7), 10);
    const prefix = `${yr}-${_calPad2(mo)}-`;

    const isMpls = /\b(mpls|masa\s+pengenalan\s+lingkungan)\b/i.test(agenda) || prog.startsWith('03.01.03');
    const isSpmb = /\b(spmb|ppdb|pmb|penerimaan\s+(murid|peserta\s+didik)\s+baru)\b/i.test(agenda) || prog.startsWith('03.01.01');
    const isCamping = /\b(kemping|camping|perkemahan|persami|kemah|jambore)\b/i.test(agenda);
    const isPramuka = isCamping || /\b(pramuka|pesta\s+siaga|gladian|raimuna)\b/i.test(agenda) || prog.startsWith('03.03.06');
    const isPhbn = /\b(phbn|hari\s+besar\s+nasional|hut\s*ri|kemerdekaan|17\s*agustus|agustusan|kartini|hardiknas|hari\s+pendidikan|harkitnas|kebangkitan\s+nasional|pancasila|sumpah\s+pemuda|hari\s+pahlawan|hari\s+guru|hut\s*pgri|hari\s+ibu)\b/i.test(agenda) || prog.startsWith('03.03.21');
    const isPhba = /\b(phba|phbi|hari\s+besar\s+(agama|islam|keagamaan)|isra\s*mi'?k?raj|maulid|ramad[ah]n|pesantren\s+kilat|sanlat|smarttren|nuzulul|idul\s*fitri|halal\s*bihalal|syawalan|idul\s*adha|qurban|kurban|muharam|muharram|tahun\s+baru\s+islam)\b/i.test(agenda) || prog.startsWith('03.03.20') || prog.startsWith('03.03.22');
    const isSulingjar = /\b(sulingjar|survei\s+lingkungan\s+belajar)\b/i.test(agenda);
    const isAnbk = /\b(anbk|asesmen\s+nasional|gladi\s+bersih\s+an)\b/i.test(agenda);
    const isTka = /\b(tka|tes\s+kompetensi\s+akademik)\b/i.test(agenda);
    const isSumatif = /\b(sumatif|pts|pas|pat|asesmen\s+akhir|ujian\s+sekolah|psaj)\b/i.test(agenda);
    const isRapor = /\b(rapor|raport|kelulusan|kenaikan\s+kelas|pleno\s+kelulusan)\b/i.test(agenda);
    const isKombel = /\b(komunitas\s+belajar|kombel)\b/i.test(agenda) || prog.startsWith('04.06.01');

    // 1. MPLS -> tepat hari pertama MPLS pada Kaldik KBB (mis. 13 Juli 2026 / 14 Juli 2025)
    if (isMpls) {
        const mplsEvents = getKaldikEventsInMonth(yr, mo, 'mpls');
        const mplsDates = mplsEvents.flatMap(e => e.dates).filter(d => d.startsWith(prefix)).sort();
        if (mplsDates.length > 0) {
            const dFirst = parseInt(mplsDates[0].slice(8, 10), 10);
            const dLast = parseInt(mplsDates[mplsDates.length - 1].slice(8, 10), 10);
            return {
                kind: 'mpls',
                preferredDay: dFirst,
                minDay: dFirst,
                maxDay: Math.max(dFirst, dLast),
                allowSchoolBreak: false,
                allowWeekend: false,
                reasonLabel: `Kaldik MPLS (${mplsDates[0]})`
            };
        }
        return {
            kind: 'mpls',
            preferredDay: 13,
            minDay: 12,
            maxDay: 22,
            allowSchoolBreak: false,
            allowWeekend: false,
            reasonLabel: 'MPLS Awal Tahun Ajaran'
        };
    }

    // 2. SPMB / PPDB -> masa SPMB sebelum MPLS (panitia bekerja walau siswa libur akhir tahun ajaran)
    if (isSpmb) {
        const mplsEvents = getKaldikEventsInMonth(yr, mo, 'mpls');
        const mplsStart = mplsEvents.flatMap(e => e.dates).filter(d => d.startsWith(prefix)).sort()[0];
        if (mo === 7) {
            const mplsDay = mplsStart ? parseInt(mplsStart.slice(8, 10), 10) : 13;
            const maxSpmbDay = Math.max(4, mplsDay - 2);
            return {
                kind: 'spmb',
                preferredDay: Math.min(6, maxSpmbDay),
                minDay: 1,
                maxDay: maxSpmbDay,
                allowSchoolBreak: true,
                allowWeekend: false,
                reasonLabel: 'Kaldik Masa SPMB sebelum MPLS'
            };
        }
        if (mo === 6) {
            return {
                kind: 'spmb',
                preferredDay: 17,
                minDay: 15,
                maxDay: 28,
                allowSchoolBreak: true,
                allowWeekend: false,
                reasonLabel: 'Kaldik Masa SPMB Juni'
            };
        }
    }

    // 3. Kemping / Perkemahan Pramuka / HUT Pramuka (14 Agustus)
    if (isPramuka) {
        if (mo === 8) {
            // Hari Pramuka = 14 Agustus!
            // Kemping 3 hari -> 13-15 Agt (puncak 14 Agt); 2 hari -> 14-15 Agt; 1 hari -> 14 Agt
            const idealStart = (spanDays >= 3) ? 13 : 14;
            const clampedStart = Math.min(idealStart, maxAllowedDay);
            return {
                kind: 'pramuka',
                preferredDay: clampedStart,
                minDay: 10,
                maxDay: Math.min(16, Math.max(14, maxAllowedDay)),
                allowWeekend: isCamping || spanDays >= 2,
                allowSchoolBreak: isCamping,
                isCamping: isCamping || spanDays >= 2,
                reasonLabel: 'Hari Pramuka (14 Agustus)'
            };
        }
        if (isCamping || spanDays >= 2) {
            // Persami (2 hari -> Jumat/Sabtu) atau Perkemahan 3 hari (Kamis/Jumat -> Sabtu/Minggu)
            return {
                kind: 'pramuka_camp',
                preferDow: spanDays === 2 ? 6 : 5,
                minDay: 5,
                maxDay: Math.min(27, maxAllowedDay),
                allowWeekend: true,
                allowSchoolBreak: false,
                isCamping: true,
                reasonLabel: spanDays === 2 ? 'Perkemahan Persami (Sabtu–Minggu)' : 'Perkemahan Pramuka (Jumat–Minggu)'
            };
        }
        return {
            kind: 'pramuka',
            preferDow: 4, // Kamis (jadwal latihan Pramuka rutin)
            minDay: 3,
            maxDay: Math.min(28, maxAllowedDay),
            allowWeekend: false,
            allowSchoolBreak: false,
            reasonLabel: 'Kegiatan Kepramukaan (Kamis)'
        };
    }

    // 4. PHBA / PHBI (Hari Besar Agama — dinamis mengikuti API Libur Nasional & Kaldik SMARTTREN/Lebaran)
    if (isPhba) {
        // 4a. Pesantren Kilat / SMARTTREN / Ramadan -> tepat di rentang Kaldik SMARTTREN
        if (/\b(smarttren|pesantren\s+kilat|sanlat|ramad[ah]n|nuzulul)\b/i.test(agenda)) {
            const smEvents = getKaldikEventsInMonth(yr, mo, 'smarttren');
            const smDates = smEvents.flatMap(e => e.dates).filter(d => d.startsWith(prefix)).sort();
            if (smDates.length > 0) {
                const d1 = parseInt(smDates[0].slice(8, 10), 10);
                const d2 = parseInt(smDates[smDates.length - 1].slice(8, 10), 10);
                return {
                    kind: 'phba_smarttren',
                    preferredDay: d1,
                    minDay: d1,
                    maxDay: Math.min(d2, Math.max(d1, maxAllowedDay)),
                    allowSchoolBreak: false,
                    allowWeekend: false,
                    reasonLabel: `Kaldik SMARTTREN Ramadan (${smDates[0]} s.d. ${smDates[smDates.length - 1]})`
                };
            }
        }

        // 4b. Halal Bihalal / Syawalan -> hari masuk sekolah pertama setelah Libur Idul Fitri Kaldik
        if (/\b(halal\s*bihalal|syawalan|idul\s*fitri)\b/i.test(agenda)) {
            const lebEvents = getKaldikEventsInMonth(yr, mo, 'libur_sekolah').filter(e => /idul\s*fitri/i.test(e.title));
            const lebDates = lebEvents.flatMap(e => e.dates).filter(d => d.startsWith(prefix)).sort();
            if (lebDates.length > 0) {
                const endDay = parseInt(lebDates[lebDates.length - 1].slice(8, 10), 10);
                const afterDay = _getNearestActiveDayInMonth(yr, mo, Math.min(31, endDay + 1), { bias: 'after' });
                if (afterDay > 0) {
                    return {
                        kind: 'phba_halal_bihalal',
                        preferredDay: afterDay,
                        minDay: Math.max(1, afterDay),
                        maxDay: 31,
                        allowSchoolBreak: false,
                        allowWeekend: false,
                        reasonLabel: 'Pasca Libur Idulfitri (Kaldik KBB)'
                    };
                }
            }
        }

        // 4c. Pencocokan hari besar agama spesifik atau otomatis di bulan berjalan dari API Libur Nasional
        const monthHolidays = getHolidaysInMonthFromCalendar(yr, mo, { includeCutiBersama: false });
        const specificMatchers = [
            { re: /isra\s*mi'?k?raj/i, apiRe: /isra/i, bias: 'before', lbl: 'PHBA Isra Mikraj' },
            { re: /maulid/i, apiRe: /maulid/i, bias: 'before', lbl: 'PHBA Maulid Nabi SAW' },
            { re: /idul\s*adha|qurban|kurban/i, apiRe: /idul\s*adha/i, bias: 'after', lbl: 'PHBA Iduladha / Qurban' },
            { re: /tahun\s+baru\s+islam|muharam|muharram/i, apiRe: /tahun\s+baru\s+islam|muharam/i, bias: 'before', lbl: 'PHBA Tahun Baru Islam' },
            { re: /natal/i, apiRe: /natal/i, bias: 'before', lbl: 'PHBA Natal' },
            { re: /paskah/i, apiRe: /paskah|wafat\s+yesus/i, bias: 'before', lbl: 'PHBA Paskah' },
            { re: /waisak/i, apiRe: /waisak/i, bias: 'before', lbl: 'PHBA Waisak' },
            { re: /nyepi/i, apiRe: /nyepi/i, bias: 'before', lbl: 'PHBA Nyepi' }
        ];
        let matchedHol = null;
        let matchedBias = 'before';
        let matchedLbl = 'PHBA';
        for (const mSpec of specificMatchers) {
            if (mSpec.re.test(agenda)) {
                const hit = monthHolidays.find(h => mSpec.apiRe.test(h.name));
                if (hit) {
                    matchedHol = hit;
                    matchedBias = mSpec.bias;
                    matchedLbl = mSpec.lbl;
                    break;
                }
            }
        }
        // Generic "PHBA" / "PHBI" -> pilih hari besar agama di bulan tersebut secara otomatis dari API
        if (!matchedHol) {
            const relHol = monthHolidays.find(h => _isReligiousHolidayName(h.name));
            if (relHol) {
                matchedHol = relHol;
                matchedBias = /idul\s*adha/i.test(relHol.name) ? 'after' : 'before';
                matchedLbl = `PHBA (${relHol.name})`;
            }
        }
        if (matchedHol) {
            const holDay = parseInt(matchedHol.iso.slice(8, 10), 10);
            // Bila payDay lebih kecil dari holDay (mis. dibayar sebelum hari H), prioritaskan H-1..H-3 sebelum payDay
            const effectiveBias = (maxAllowedDay < holDay) ? 'before' : matchedBias;
            const targetAnchor = Math.min(holDay, maxAllowedDay);
            const bestDay = _getNearestActiveDayInMonth(yr, mo, targetAnchor, { bias: effectiveBias });
            if (bestDay > 0) {
                return {
                    kind: 'phba',
                    preferredDay: bestDay,
                    minDay: Math.max(1, bestDay - 4),
                    maxDay: Math.min(maxAllowedDay, bestDay + 4),
                    allowSchoolBreak: false,
                    allowWeekend: false,
                    reasonLabel: `${matchedLbl} (dekat ${matchedHol.iso})`
                };
            }
        }
        // Fallback jika PHBA di bulan Ramadan (ada Kaldik SMARTTREN)
        const smFallback = getKaldikEventsInMonth(yr, mo, 'smarttren').flatMap(e => e.dates).filter(d => d.startsWith(prefix)).sort();
        if (smFallback.length > 0) {
            const d1 = parseInt(smFallback[0].slice(8, 10), 10);
            const d2 = parseInt(smFallback[smFallback.length - 1].slice(8, 10), 10);
            return {
                kind: 'phba_smarttren',
                preferredDay: d1,
                minDay: d1,
                maxDay: Math.min(d2, Math.max(d1, maxAllowedDay)),
                allowSchoolBreak: false,
                allowWeekend: false,
                reasonLabel: 'PHBA / SMARTTREN Ramadan (Kaldik KBB)'
            };
        }
    }

    // 5. PHBN (Hari Besar Nasional — dinamis dengan Hari Libur Nasional API & peringatan nasional)
    if (isPhbn) {
        let targetDay = 0;
        let bias = 'nearest';
        let lbl = 'PHBN';

        if (mo === 8 || /\b(hut\s*ri|kemerdekaan|17\s*agustus|agustusan)\b/i.test(agenda)) {
            const hut = getHolidaysInMonthFromCalendar(yr, 8).find(h => /kemerdekaan|proklamasi/i.test(h.name));
            const hutDay = hut ? parseInt(hut.iso.slice(8, 10), 10) : 17;
            // 17 Agustus selalu tanggal merah -> bila jendela pembayaran >= 18 Agt pilih hari kerja terdekat sesudah 17 Agt (18 Agt),
            // agar tidak bentrok dengan Perkemahan Pramuka (13–15 Agt); bila dibayar <= 17 Agt pilih sebelum 17 Agt.
            if (maxAllowedDay >= hutDay + 1) {
                targetDay = hutDay + 1;
                bias = 'after';
            } else {
                targetDay = hutDay - 1;
                bias = 'before';
            }
            lbl = `PHBN HUT RI (${yr}-08-17)`;
        } else if (mo === 4 || /\bkartini\b/i.test(agenda)) {
            targetDay = 21; lbl = 'PHBN Hari Kartini (21 April)';
        } else if (mo === 5) {
            if (/\bharkitnas|kebangkitan\b/i.test(agenda)) { targetDay = 20; lbl = 'PHBN Harkitnas (20 Mei)'; }
            else { targetDay = 2; lbl = 'PHBN Hardiknas (2 Mei)'; }
        } else if (mo === 6 || /\bpancasila\b/i.test(agenda)) {
            targetDay = 1; bias = 'after'; lbl = 'PHBN Hari Lahir Pancasila (1 Juni)';
        } else if (mo === 10 || /\bsumpah\s+pemuda\b/i.test(agenda)) {
            if (/\bkesaktian\s+pancasila\b/i.test(agenda)) { targetDay = 1; lbl = 'PHBN Kesaktian Pancasila (1 Okt)'; }
            else { targetDay = 28; lbl = 'PHBN Sumpah Pemuda (28 Okt)'; }
        } else if (mo === 11) {
            if (/\b(hari\s+guru|pgri)\b/i.test(agenda)) { targetDay = 25; lbl = 'PHBN Hari Guru Nasional (25 Nov)'; }
            else if (/\bpahlawan\b/i.test(agenda)) { targetDay = 10; lbl = 'PHBN Hari Pahlawan (10 Nov)'; }
            else { targetDay = maxAllowedDay >= 25 ? 25 : 10; lbl = targetDay === 25 ? 'PHBN Hari Guru (25 Nov)' : 'PHBN Hari Pahlawan (10 Nov)'; }
        } else if (mo === 12 || /\bhari\s+ibu\b/i.test(agenda)) {
            targetDay = 22; bias = 'before'; lbl = 'PHBN Hari Ibu (22 Des)';
        }

        if (targetDay > 0) {
            const bestDay = _getNearestActiveDayInMonth(yr, mo, Math.min(targetDay, maxAllowedDay), { bias });
            if (bestDay > 0) {
                return {
                    kind: 'phbn',
                    preferredDay: bestDay,
                    minDay: Math.max(1, bestDay - 3),
                    maxDay: Math.min(maxAllowedDay, bestDay + 3),
                    allowSchoolBreak: false,
                    allowWeekend: false,
                    reasonLabel: lbl
                };
            }
        }
    }

    // 6. Sulingjar / ANBK / Sumatif / Rapor (langsung dari jadwal Kaldik KBB)
    const kaldikAnchorKinds = [
        { flag: isSulingjar, kind: 'sulingjar', label: 'Kaldik Sulingjar' },
        { flag: isAnbk, kind: 'anbk', label: 'Kaldik Asesmen Nasional' },
        { flag: isSumatif, kind: 'sumatif', label: 'Kaldik Penilaian Sumatif' },
        { flag: isRapor, kind: 'rapor', label: 'Kaldik Penetapan/Pembagian Rapor' },
        { flag: isTka, kind: 'tka', label: 'Kaldik TKA Kelas VI' }
    ];
    for (const ka of kaldikAnchorKinds) {
        if (!ka.flag) continue;
        let evs = getKaldikEventsInMonth(yr, mo, ka.kind);
        // Bedakan Rapor/Kenaikan Kelas vs Kelulusan pada bulan Juni (2 Jun = Kelulusan, 24 Jun = Penetapan Rapor)
        if (ka.kind === 'rapor' && evs.length > 1) {
            const wantsRapor = /\b(rapor|raport|kenaikan\s+kelas)\b/i.test(agenda);
            const wantsLulus = /\bkelulusan\b/i.test(agenda) && !wantsRapor;
            const narrowed = evs.filter(e => wantsRapor ? /rapor/i.test(e.title) : (wantsLulus ? /kelulusan/i.test(e.title) : true));
            if (narrowed.length > 0) evs = narrowed;
        }
        const evDates = evs.flatMap(e => e.dates).filter(d => d.startsWith(prefix)).sort();
        if (evDates.length > 0) {
            const d1 = parseInt(evDates[0].slice(8, 10), 10);
            const d2 = parseInt(evDates[evDates.length - 1].slice(8, 10), 10);
            const preferred = (ka.kind === 'rapor') ? d1 : Math.min(d1, maxAllowedDay);
            return {
                kind: ka.kind,
                preferredDay: preferred,
                minDay: Math.max(1, d1 - 2),
                maxDay: Math.min(maxAllowedDay, Math.max(d2, d1 + 2)),
                allowSchoolBreak: false,
                allowWeekend: false,
                reasonLabel: `${ka.label} (${evDates[0]})`
            };
        }
    }

    // 7. Komunitas Belajar (Kombel) -> hari Kamis efektif (di luar libur nasional & libur sekolah Kaldik)
    if (isKombel) {
        return {
            kind: 'kombel',
            preferDow: 4,
            allowSchoolBreak: false,
            allowWeekend: false,
            reasonLabel: 'Jadwal Kombel (Hari Kamis Efektif)'
        };
    }

    return null;
}

function getAcademicYearCodesForYear(yRaw) {
    const y = parseInt(yRaw, 10);
    if (!Number.isFinite(y) || y < CALENDAR_YEAR_MIN || y > CALENDAR_YEAR_MAX) return [];
    const yPrev = String(y - 1).slice(-2);
    const yCur = String(y).slice(-2);
    const yNext = String(y + 1).slice(-2);
    return [`${yPrev}${yCur}`, `${yCur}${yNext}`];
}

function formatKaldikCodeToLabel(code) {
    const m = String(code || '').trim().match(/^(\d{2})(\d{2})$/);
    if (!m) return String(code || '');
    return `20${m[1]}/20${m[2]}`;
}

function _buildAcademicYearCodesForYears(yearsList) {
    const codes = new Set();
    (yearsList || []).forEach(yRaw => {
        getAcademicYearCodesForYear(yRaw).forEach(c => codes.add(c));
    });
    return Array.from(codes).sort();
}

function collectRelevantCalendarYears(extraYears = []) {
    const years = new Set();
    const pushYr = (val) => {
        const y = parseInt(String(val || '').slice(0, 4), 10);
        if (Number.isFinite(y) && y >= CALENDAR_YEAR_MIN && y <= CALENDAR_YEAR_MAX) years.add(y);
    };

    const clockYear = new Date().getFullYear();
    pushYr(clockYear);
    if (clockYear < CALENDAR_YEAR_MAX) pushYr(clockYear + 1);

    if (typeof appState === 'object' && appState) {
        const schoolYr = parseInt(String(appState.school?.tahun || '').slice(0, 4), 10);
        if (Number.isFinite(schoolYr)) {
            pushYr(schoolYr);
            if (schoolYr < CALENDAR_YEAR_MAX) pushYr(schoolYr + 1);
        }
        (Array.isArray(appState.drafts) ? appState.drafts : []).forEach(d => pushYr(d?.bulanKey || d?.tanggal));
        (Array.isArray(appState.meetings) ? appState.meetings : []).forEach(m => pushYr(m?.bulanKey || m?.tanggalLunas || m?.tanggal));
    }

    (Array.isArray(extraYears) ? extraYears : [extraYears]).forEach(y => {
        const num = parseInt(String(y || '').slice(0, 4), 10);
        if (Number.isFinite(num)) {
            pushYr(num);
            if (num < CALENDAR_YEAR_MAX) pushYr(num + 1);
        }
    });

    if (years.size === 0) {
        years.add(2026);
        years.add(2027);
    }
    return Array.from(years).sort((a, b) => a - b);
}

function getCalendarYearCoverage(yearRaw) {
    const yr = parseInt(String(yearRaw || '').slice(0, 4), 10) || new Date().getFullYear();
    const holList = _calendarRuntime.holidaysByYear.get(yr) || [];
    const expectedKaldikCodes = getAcademicYearCodesForYear(yr);
    const loadedKaldikCodes = expectedKaldikCodes.filter(c => _calendarRuntime.kaldikByCode.has(c));
    const missingKaldikCodes = expectedKaldikCodes.filter(c => !_calendarRuntime.kaldikByCode.has(c));
    const now = Date.now();
    const holSyncTs = Number(_calendarRuntime.holidaySyncedAt[yr]) || 0;
    const holidayFresh = holSyncTs > 0 && (now - holSyncTs) < CALENDAR_API_CACHE_TTL_MS;
    return {
        year: yr,
        hasHolidays: holList.length > 0,
        holidayCount: holList.length,
        holidaySyncedAt: holSyncTs,
        holidayFresh,
        expectedKaldikCodes,
        loadedKaldikCodes,
        missingKaldikCodes,
        isFullyCovered: holList.length > 0 && missingKaldikCodes.length === 0
    };
}

async function _fetchJsonWithTimeout(url, timeoutMs = 6000) {
    if (typeof fetch !== 'function') throw new Error('fetch tidak tersedia');
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
        const resp = await fetch(url, {
            method: 'GET',
            mode: 'cors',
            cache: 'no-store',
            signal: ctrl ? ctrl.signal : undefined
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return await resp.json();
    } finally {
        if (timer) clearTimeout(timer);
    }
}

function getCalendarSyncSummary(activeYearOverride = null) {
    const yearsLoaded = Array.from(_calendarRuntime.holidaysByYear.keys()).sort((a, b) => a - b);
    const kaldikCodes = Array.from(_calendarRuntime.kaldikByCode.keys()).sort();
    const kaldikLabels = kaldikCodes.map(c => _calendarRuntime.kaldikByCode.get(c)?.tahun_ajaran || formatKaldikCodeToLabel(c));
    const activeYr = parseInt(String(activeYearOverride || (typeof appState === 'object' && appState?.school?.tahun) || new Date().getFullYear()), 10) || 2026;
    const activeCoverage = getCalendarYearCoverage(activeYr);
    return {
        sourceMode: _calendarRuntime.sourceMode,
        lastSyncedAt: _calendarRuntime.lastSyncedAt,
        holidayCount: _calendarRuntime.holidaysByIso.size,
        schoolBreakDays: _calendarRuntime.schoolBreaksByIso.size,
        kaldikEventCount: _calendarRuntime.kaldikEvents.length,
        yearsLoaded,
        kaldikCodes,
        kaldikLabels,
        availableKaldikCodes: _calendarRuntime.availableKaldikCodes.slice(),
        activeYear: activeYr,
        activeCoverage
    };
}

function renderCalendarApiStatusBadge() {
    const btn = document.getElementById('btn-sync-kaldik-api');
    if (!btn) return;
    const s = getCalendarSyncSummary();
    const cov = s.activeCoverage;
    const dot = btn.querySelector('[data-kaldik-dot]');
    const lbl = btn.querySelector('[data-kaldik-label]');
    const srcText = s.sourceMode === 'api_live'
        ? 'API Live tersinkron'
        : (s.sourceMode === 'api_cache' ? 'Cache API tersimpan' : 'Data Offline Resmi');

    const missingLabels = cov.missingKaldikCodes.map(formatKaldikCodeToLabel);
    const isPartialFuture = !cov.hasHolidays || cov.missingKaldikCodes.length > 0;

    if (dot) {
        if (_calendarRuntime.syncing) {
            dot.className = 'w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0';
        } else if (isPartialFuture) {
            dot.className = 'w-2 h-2 rounded-full bg-amber-500 shrink-0';
        } else if (s.sourceMode === 'api_live' || s.sourceMode === 'api_cache') {
            dot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
        } else {
            dot.className = 'w-2 h-2 rounded-full bg-sky-500 shrink-0';
        }
    }
    if (lbl) {
        lbl.textContent = _calendarRuntime.syncing ? 'Sinkronisasi...' : 'Kaldik & Libur';
    }
    const lastStr = s.lastSyncedAt ? new Date(s.lastSyncedAt).toLocaleString('id-ID') : 'Tertanam (Offline)';
    const activeNote = cov.isFullyCovered
        ? `Tahun aktif ${cov.year}: Lengkap (${cov.holidayCount} libur + Kaldik ${cov.loadedKaldikCodes.map(formatKaldikCodeToLabel).join(', ')})`
        : (cov.hasHolidays
            ? `Tahun aktif ${cov.year}: Libur Nasional aktif (${cov.holidayCount} tgl), Kaldik TA ${missingLabels.join(', ')} menunggu rilis Disdik KBB / sinkronisasi`
            : `Tahun aktif ${cov.year}: belum tersinkron (mode offline) — klik saat online untuk menarik otomatis`);
    btn.title = `${srcText} • ${activeNote} • Total: Kaldik (${s.kaldikLabels.join(', ')}) = ${s.kaldikEventCount} agenda (${s.schoolBreakDays} hari libur sekolah), Libur (${s.yearsLoaded.join(', ')}) = ${s.holidayCount} tgl. Terakhir sinkron: ${lastStr}. Klik untuk memperbarui dari API.`;
}

function _persistCalendarCacheToStorage(holidaysObj, kaldikObj) {
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(CALENDAR_API_CACHE_KEY, JSON.stringify({
                lastSyncedAt: _calendarRuntime.lastSyncedAt,
                holidaySyncedAt: _calendarRuntime.holidaySyncedAt,
                kaldikSyncedAt: _calendarRuntime.kaldikSyncedAt,
                indexSyncedAt: _calendarRuntime.indexSyncedAt,
                availableKaldikCodes: _calendarRuntime.availableKaldikCodes,
                holidays: holidaysObj,
                kaldik: kaldikObj
            }));
        }
    } catch (_) { /* Quota penuh -> tetap aktif di memori */ }
}

async function syncCalendarApisFromNetwork(years = [], force = false, opts = {}) {
    if (_calendarRuntime.syncing && _calendarRuntime.activeSyncPromise) {
        if (opts && opts.background) return { ok: false, skipped: true, summary: getCalendarSyncSummary() };
        try { return await _calendarRuntime.activeSyncPromise; } catch (_) { return { ok: false, skipped: true, summary: getCalendarSyncSummary() }; }
    }

    const now = Date.now();
    const clockYear = new Date().getFullYear();
    const timeoutMs = Math.max(1500, Number(opts?.timeoutMs) || 6000);

    const requestedYears = (Array.isArray(years) && years.length > 0)
        ? Array.from(new Set(years.map(y => parseInt(String(y || '').slice(0, 4), 10)).filter(y => Number.isFinite(y) && y >= CALENDAR_YEAR_MIN && y <= CALENDAR_YEAR_MAX))).sort((a, b) => a - b)
        : collectRelevantCalendarYears();

    const targetYears = Array.from(new Set([
        ...requestedYears,
        ...requestedYears.map(y => (y < CALENDAR_YEAR_MAX ? y + 1 : y))
    ])).sort((a, b) => a - b);

    const expectedKaldikCodes = _buildAcademicYearCodesForYears(requestedYears);

    // Cek kebutuhan sinkronisasi PER TAHUN (tidak terblokir TTL global bila ada tahun baru mis. 2028!)
    const yearsToFetch = targetYears.filter(yr => {
        if (force) return true;
        const existing = _calendarRuntime.holidaysByYear.get(yr);
        const syncedTs = Number(_calendarRuntime.holidaySyncedAt[yr]) || 0;
        if (!existing || existing.length === 0) return true;
        if (syncedTs === 0) return true;
        if ((now - syncedTs) >= CALENDAR_API_CACHE_TTL_MS) return true;
        // Jika tahun berjalan/mendatang baru punya <15 libur (SKB Cuti Bersama belum keluar), cek ulang tiap 24 jam
        if (yr >= clockYear && existing.length < 15 && (now - syncedTs) >= CALENDAR_INDEX_MISSING_RETRY_MS) return true;
        return false;
    });

    const missingKaldikCodes = expectedKaldikCodes.filter(c => !_calendarRuntime.kaldikByCode.has(c));
    const staleKaldikCodes = expectedKaldikCodes.filter(c => {
        if (force) return true;
        if (!_calendarRuntime.kaldikByCode.has(c)) return false;
        const ts = Number(_calendarRuntime.kaldikSyncedAt[c]) || 0;
        return ts === 0 || (now - ts) >= CALENDAR_API_CACHE_TTL_MS;
    });
    const indexStaleForMissing = missingKaldikCodes.length > 0
        && (_calendarRuntime.indexSyncedAt === 0 || (now - _calendarRuntime.indexSyncedAt) >= CALENDAR_INDEX_MISSING_RETRY_MS);
    const indexStaleRoutine = _calendarRuntime.indexSyncedAt === 0
        || (now - _calendarRuntime.indexSyncedAt) >= CALENDAR_API_CACHE_TTL_MS;
    const needKaldikCheck = Boolean(force || indexStaleForMissing || staleKaldikCodes.length > 0 || indexStaleRoutine);

    if (yearsToFetch.length === 0 && !needKaldikCheck) {
        renderCalendarApiStatusBadge();
        return {
            ok: true,
            fromCache: true,
            yearsChecked: targetYears,
            summary: getCalendarSyncSummary()
        };
    }

    const runner = (async () => {
        _calendarRuntime.syncing = true;
        renderCalendarApiStatusBadge();

        const nextHolidays = {};
        _calendarRuntime.holidaysByYear.forEach((arr, yr) => {
            nextHolidays[yr] = arr.map(h => ({ Tanggal: h.iso, Keterangan: h.name }));
        });
        const nextKaldik = {};
        _calendarRuntime.kaldikByCode.forEach((payload, code) => {
            nextKaldik[code] = payload;
        });

        let liveHolidayFetched = 0;
        let liveKaldikFetched = 0;
        let indexFetched = false;
        const fetchedYears = [];
        const fetchedKaldikCodes = [];

        try {
            // Langkah 1 (Paralel): Tarik Libur Nasional untuk tahun yang butuh update + indeks kalender.json KBB
            const holidayTasks = yearsToFetch.map(async yr => {
                try {
                    const data = await _fetchJsonWithTimeout(`${LIBUR_NASIONAL_API_BASE}${yr}`, timeoutMs);
                    if (Array.isArray(data) && data.length > 0 && data.some(x => x && (x.Tanggal || x.tanggal))) {
                        nextHolidays[yr] = data;
                        _calendarRuntime.holidaySyncedAt[yr] = Date.now();
                        liveHolidayFetched++;
                        fetchedYears.push(yr);
                    }
                } catch (_) { /* Pertahankan data offline/cache */ }
            });

            let discoveredCodes = null;
            const indexTask = needKaldikCheck
                ? (async () => {
                    try {
                        const idxData = await _fetchJsonWithTimeout(KALDIK_KBB_INDEX_URL, timeoutMs);
                        if (idxData && Array.isArray(idxData.tahun_ajaran)) {
                            discoveredCodes = idxData.tahun_ajaran
                                .map(c => String(c || '').trim())
                                .filter(c => /^\d{4}$/.test(c));
                            _calendarRuntime.availableKaldikCodes = discoveredCodes.slice();
                            _calendarRuntime.indexSyncedAt = Date.now();
                            indexFetched = true;
                        }
                    } catch (_) { /* Fallback ke probe kode langsung bila indeks gagal */ }
                })()
                : Promise.resolve();

            await Promise.all([...holidayTasks, indexTask]);

            // Langkah 2: Tentukan kode Kaldik yang perlu diunduh (hindari 404 jika kalender.json sudah memberi daftar resmi)
            let codesToFetch = [];
            if (needKaldikCheck) {
                if (Array.isArray(discoveredCodes) && discoveredCodes.length > 0) {
                    const availSet = new Set(discoveredCodes);
                    // Unduh setiap kode relevan yang sudah terbit di kalender.json bila belum ada / sudah stale / force
                    codesToFetch = expectedKaldikCodes.filter(c => {
                        if (!availSet.has(c)) return false;
                        if (force) return true;
                        if (!_calendarRuntime.kaldikByCode.has(c)) return true;
                        const ts = Number(_calendarRuntime.kaldikSyncedAt[c]) || 0;
                        return ts === 0 || (now - ts) >= CALENDAR_API_CACHE_TTL_MS;
                    });
                    // Juga tarik otomatis kode terbaru dari kalender.json bila belum tersimpan (auto-discovery TA baru!)
                    discoveredCodes.forEach(c => {
                        if (!_calendarRuntime.kaldikByCode.has(c) && !codesToFetch.includes(c)) {
                            const startYr = 2000 + parseInt(c.slice(0, 2), 10);
                            if (startYr >= 2025) codesToFetch.push(c);
                        }
                    });
                } else {
                    // Fallback jika kalender.json tidak terjangkau: coba kode yang belum ada atau stale
                    codesToFetch = Array.from(new Set([...missingKaldikCodes, ...staleKaldikCodes]));
                }
            }

            if (codesToFetch.length > 0) {
                await Promise.all(codesToFetch.map(async code => {
                    try {
                        const data = await _fetchJsonWithTimeout(`${KALDIK_KBB_API_BASE}${code}.json`, timeoutMs);
                        if (data && Array.isArray(data.kegiatan) && data.kegiatan.length > 0) {
                            nextKaldik[code] = data;
                            _calendarRuntime.kaldikSyncedAt[code] = Date.now();
                            liveKaldikFetched++;
                            fetchedKaldikCodes.push(code);
                        }
                    } catch (_) { /* Abaikan jika TA belum terbit (404) atau offline */ }
                }));
            }

            const anyLive = (liveHolidayFetched > 0 || liveKaldikFetched > 0 || indexFetched);
            if (anyLive) {
                if (liveHolidayFetched > 0 || liveKaldikFetched > 0) {
                    _rebuildCalendarIndexes(nextHolidays, nextKaldik);
                    _calendarRuntime.sourceMode = 'api_live';
                }
                _calendarRuntime.lastSyncedAt = Date.now();
                _persistCalendarCacheToStorage(nextHolidays, nextKaldik);
            }
            return {
                ok: anyLive,
                fromCache: false,
                liveHolidayFetched,
                liveKaldikFetched,
                indexFetched,
                fetchedYears: fetchedYears.sort((a, b) => a - b),
                fetchedKaldikCodes: fetchedKaldikCodes.sort(),
                summary: getCalendarSyncSummary()
            };
        } finally {
            _calendarRuntime.syncing = false;
            _calendarRuntime.activeSyncPromise = null;
            renderCalendarApiStatusBadge();
        }
    })();

    _calendarRuntime.activeSyncPromise = runner;
    return runner;
}

async function ensureCalendarYearsSynced(years = [], opts = {}) {
    const targetList = (Array.isArray(years) && years.length > 0) ? years : collectRelevantCalendarYears();
    return syncCalendarApisFromNetwork(targetList, false, opts);
}

function _attachCalendarOnlineAutoSync() {
    if (_calendarRuntime.onlineListenerBound) return;
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    _calendarRuntime.onlineListenerBound = true;
    window.addEventListener('online', () => {
        syncCalendarApisFromNetwork(collectRelevantCalendarYears(), false, { background: true }).catch(() => {});
    });
}

// Inisialisasi langsung saat skrip dimuat agar langsung siap pakai 100% offline sebelum modul lain berjalan
loadCalendarIntelligenceData();
_attachCalendarOnlineAutoSync();
