// ==================== MODUL SK HONOR (SURAT PERJANJIAN KERJA 1 TAHUN) ====================
// Khusus pegawai berstatus HONORER pada 4 peran: Guru Honorer, Tenaga Perpustakaan,
// Operator Sekolah (OPS), dan Penjaga Sekolah.
// Identitas (TTL, Pendidikan, Alamat, Tugas/Mengajar Kelas) ditarik otomatis dari Master Daftar Guru & Pegawai di Profil.

const HONOR_SK_ROLE_PRESETS = {
    guru: {
        roleKey: 'guru',
        shortBadge: 'Guru Honorer',
        peranLabel: 'GURU HONORER',
        defaultPendidikan: 'S1',
        defaultTugasUtama: 'Melaksanakan tugas mengajar sebagai Guru Kelas / Mata Pelajaran;',
        tupoksiJudul: 'TUPOKSI GURU',
        bebanJudul: 'BEBAN KERJA GURU',
        bebanKerja: 'Beban kerja Guru untuk melaksanakan pembelajaran paling sedikit 24 (dua puluh empat) jam tatap muka dan paling banyak 40 (empat puluh) jam tatap muka dalam 1 (satu) minggu.',
        tupoksiList: [
            'Menyusun kurikulum pembelajaran pada satuan pendidikan;',
            'Menyusun silabus pembelajaran;',
            'Menyusun Rencana Pelaksanaan Pembelajaran (RPP) / Modul Ajar;',
            'Melaksanakan kegiatan pembelajaran;',
            'Menyusun alat ukur / soal sesuai mata pelajaran;',
            'Menilai dan mengevaluasi proses dan hasil belajar pada mata pelajaran di kelasnya;',
            'Menganalisis hasil penilaian pembelajaran;',
            'Melaksanakan pembelajaran / perbaikan dan pengayaan dengan memanfaatkan hasil penilaian dan evaluasi;',
            'Melaksanakan bimbingan dan konseling di kelas yang menjadi tanggung jawabnya (khusus guru kelas);',
            'Membimbing siswa dalam kegiatan ekstrakurikuler proses pembelajaran;',
            'Melaksanakan pengembangan diri;',
            'Melaksanakan publikasi ilmiah dan/atau karya inovatif; dan',
            'Melakukan presentasi ilmiah.'
        ]
    },
    perpus: {
        roleKey: 'perpus',
        shortBadge: 'Tenaga Perpustakaan',
        peranLabel: 'TENAGA PERPUSTAKAAN HONORER',
        defaultPendidikan: 'S1',
        defaultTugasUtama: 'Melaksanakan tugas pengelolaan, pelayanan, dan administrasi Perpustakaan Sekolah;',
        tupoksiJudul: 'TUPOKSI TENAGA PERPUSTAKAAN',
        bebanJudul: 'BEBAN KERJA TENAGA PERPUSTAKAAN',
        bebanKerja: 'Beban kerja Tenaga Perpustakaan dilaksanakan sesuai jam kerja efektif satuan pendidikan selama 5 (lima) atau 6 (enam) hari kerja dalam 1 (satu) minggu untuk mendukung layanan perpustakaan dan literasi sekolah.',
        tupoksiList: [
            'Menyusun program kerja serta tata tertib pengelolaan perpustakaan satuan pendidikan;',
            'Melaksanakan inventarisasi, klasifikasi, katalogisasi, dan pelabelan buku serta bahan pustaka sekolah;',
            'Memberikan layanan peminjaman, pengembalian, dan bimbingan pemanfaatan koleksi perpustakaan bagi peserta didik dan pendidik;',
            'Memelihara kebersihan, kerapian, keamanan, serta kelestarian koleksi buku dan sarana perpustakaan;',
            'Mendukung pelaksanaan program gerakan literasi sekolah dan peningkatan minat baca peserta didik;',
            'Menyusun laporan pendataan koleksi dan kunjungan perpustakaan secara berkala kepada Kepala Sekolah; dan',
            'Melaksanakan tugas kedinasan lain yang diberikan oleh Kepala Sekolah sesuai ketentuan yang berlaku.'
        ]
    },
    ops: {
        roleKey: 'ops',
        shortBadge: 'Operator Sekolah (OPS)',
        peranLabel: 'OPERATOR SEKOLAH (OPS) HONORER',
        defaultPendidikan: 'S1',
        defaultTugasUtama: 'Melaksanakan tugas pengelolaan data pokok pendidikan (Dapodik), administrasi ARKAS, dan ketatausahaan sebagai Operator Sekolah (OPS);',
        tupoksiJudul: 'TUPOKSI OPERATOR SEKOLAH (OPS)',
        bebanJudul: 'BEBAN KERJA OPERATOR SEKOLAH (OPS)',
        bebanKerja: 'Beban kerja Operator Sekolah (OPS) dilaksanakan sesuai jam kerja efektif satuan pendidikan selama 5 (lima) atau 6 (enam) hari kerja dalam 1 (satu) minggu serta menyesuaikan jadwal pemutakhiran dan pelaporan data pendidikan.',
        tupoksiList: [
            'Melaksanakan penginputan, pemutakhiran, validasi, dan sinkronisasi Data Pokok Pendidikan (Dapodik) sekolah secara berkala;',
            'Mengelola data peserta didik, pendidik, tenaga kependidikan, rombongan belajar, serta sarana prasarana pada aplikasi resmi kementerian;',
            'Membantu administrasi pengelolaan dan pelaporan keuangan sekolah (ARKAS/BOSP) serta layanan ketatausahaan sekolah;',
            'Mendukung pelaksanaan verifikasi/validasi (Verval PD/PTK/SP), asesmen nasional, dan pelaporan data ke Dinas Pendidikan;',
            'Menjaga kerahasiaan akun, keamanan arsip digital, serta ketertiban dokumen administrasi satuan pendidikan;',
            'Menyusun laporan perkembangan data satuan pendidikan secara berkala kepada Kepala Sekolah; dan',
            'Melaksanakan tugas kedinasan lain yang diberikan oleh Kepala Sekolah sesuai ketentuan yang berlaku.'
        ]
    },
    penjaga: {
        roleKey: 'penjaga',
        shortBadge: 'Penjaga Sekolah',
        peranLabel: 'PENJAGA SEKOLAH HONORER',
        defaultPendidikan: 'SMA/SMK',
        defaultTugasUtama: 'Melaksanakan tugas penjagaan keamanan, kebersihan, dan pemeliharaan lingkungan sebagai Penjaga Sekolah;',
        tupoksiJudul: 'TUPOKSI PENJAGA SEKOLAH',
        bebanJudul: 'BEBAN KERJA PENJAGA SEKOLAH',
        bebanKerja: 'Beban kerja Penjaga Sekolah dilaksanakan secara rutin setiap hari kerja sesuai jadwal operasional satuan pendidikan serta bertanggung jawab atas keamanan, ketertiban, dan kebersihan lingkungan sekolah.',
        tupoksiList: [
            'Membuka dan mengunci pintu gerbang, ruang kelas, ruang guru, serta fasilitas sekolah tepat waktu setiap hari kerja;',
            'Menjaga keamanan gedung, inventaris, dan seluruh aset milik satuan pendidikan;',
            'Memelihara kebersihan dan kerapian halaman, taman, selokan, ruang kantor, serta fasilitas sanitasi sekolah;',
            'Memeriksa serta merawat sarana pendukung air bersih, penerangan/listrik, dan melaporkan kerusakan sarana kepada Kepala Sekolah;',
            'Membantu penyiapan sarana prasarana untuk kegiatan pembelajaran, upacara, rapat, dan kegiatan sekolah lainnya;',
            'Menjaga ketertiban lingkungan sekolah selama jam operasional maupun di luar jam sekolah; dan',
            'Melaksanakan tugas kedinasan lain yang diberikan oleh Kepala Sekolah sesuai ketentuan yang berlaku.'
        ]
    }
};

function _getDefaultHonorSkConfigObj(yearStr = '') {
    const yr = String(yearStr || (typeof appState !== 'undefined' ? appState?.school?.tahun : '') || '2026').replace(/\D+/g, '').slice(0, 4) || '2026';
    const defStart = _pickFirstWorkingDayOfYear(yr);
    return {
        activeRecipientKey: '',
        tanggalIso: defStart,
        masaBerlakuSampaiIso: `${yr}-12-31`,
        nomorPrefix: '814.1',
        kepsekTtl: '',
        fontSizePt: 11,
        showPihakKeduaSig: false,
        profiles: {}
    };
}

function _pickFirstWorkingDayOfYear(yrStr) {
    const yr = parseInt(String(yrStr || '2026').slice(0, 4), 10) || 2026;
    for (let d = 2; d <= 6; d++) {
        const dt = new Date(yr, 0, d, 12, 0, 0);
        const dow = dt.getDay();
        if (dow >= 1 && dow <= 5) {
            return `${yr}-01-${String(d).padStart(2, '0')}`;
        }
    }
    return `${yr}-01-02`;
}

function _formatNipSpaced(nipRaw) {
    const digits = String(nipRaw || '').replace(/\D+/g, '');
    if (digits.length === 18) {
        return `${digits.slice(0, 8)} ${digits.slice(8, 14)} ${digits.slice(14, 15)} ${digits.slice(15, 18)}`;
    }
    const clean = String(nipRaw || '').replace(/^NIP\.?\s*/i, '').trim();
    return clean || '-';
}

function _extractBirthDateFromNip(nipRaw) {
    const digits = String(nipRaw || '').replace(/\D+/g, '');
    if (digits.length < 8) return '';
    const y = parseInt(digits.slice(0, 4), 10);
    const m = parseInt(digits.slice(4, 6), 10);
    const d = parseInt(digits.slice(6, 8), 10);
    if (y < 1940 || y > 2015 || m < 1 || m > 12 || d < 1 || d > 31) return '';
    const bln = (typeof NAMA_BULAN !== 'undefined' && NAMA_BULAN[m - 1]) ? NAMA_BULAN[m - 1] : String(m).padStart(2, '0');
    return `${String(d).padStart(2, '0')} ${bln} ${y}`;
}

function _buildSpkSchoolShortCode() {
    const cfgCode = String(appState.transporConfig?.kodeSekolahSurat || '').trim();
    if (cfgCode) return cfgCode.toUpperCase();
    const nm = String(appState.school?.sekolah || 'SDN')
        .toUpperCase()
        .replace(/^SD\s+NEGERI\s+/i, '')
        .replace(/^SDN\s+/i, '')
        .replace(/^SMP\s+NEGERI\s+/i, '')
        .replace(/^SMPN\s+/i, '')
        .trim();
    const letters = nm.replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'SEK';
    return `SD ${letters}`;
}

function _buildSpkOpeningDateHtml(isoStr) {
    const dt = typeof parseIsoDateLocal === 'function' ? parseIsoDateLocal(isoStr) : null;
    if (!dt) return 'Pada hari ini <strong>-</strong>';
    const hari = (typeof NAMA_HARI !== 'undefined' && NAMA_HARI[dt.getDay()]) ? NAMA_HARI[dt.getDay()] : '-';
    const tglNum = dt.getDate();
    const bln = (typeof NAMA_BULAN !== 'undefined' && NAMA_BULAN[dt.getMonth()]) ? NAMA_BULAN[dt.getMonth()] : '-';
    const thnNum = dt.getFullYear();
    const tglKata = typeof terbilangNum === 'function' ? terbilangNum(tglNum).toLowerCase().trim() : String(tglNum);
    const thnKata = typeof terbilangNum === 'function' ? terbilangNum(thnNum).toLowerCase().trim() : String(thnNum);
    return `Pada hari ini <strong>${esc(hari)}</strong> tanggal <strong>${esc(tglKata)}</strong> bulan <strong>${esc(bln)}</strong> tahun <strong>${esc(thnKata)}</strong>`;
}

function _normalizeHonorSkNameKey(nama) {
    return String(nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
}

// Klasifikasi ketat penerima SK Honor:
// HANYA statusKepegawaian === 'Honorer' DAN salah satu dari 4 peran:
// 1. Guru Honorer ('guru')
// 2. Tenaga Perpustakaan ('perpus')
// 3. Operator Sekolah / OPS / Tendik ('ops')
// 4. Penjaga Sekolah ('penjaga')
function classifyEligibleHonorerRole(jabatanStr, statusKepegawaian, tugasMengajarStr = '') {
    if (String(statusKepegawaian || '').trim() !== 'Honorer') return null;
    const jab = String(jabatanStr || '').toUpperCase().trim();
    const tgs = String(tugasMengajarStr || '').toUpperCase().trim();
    const combined = `${jab} ${tgs}`.trim();
    if (!combined) return null;
    if (/KEPALA\s+SEKOLAH|\bKEPSEK\b/.test(jab)) return null;
    if (/\b(TUKANG|PEKERJA|KENEK|LADEN|KULI|PEMBINA\s+EKSKUL|PELATIH)\b/.test(jab)) return null;

    if (/PERPUS|PUSTAKA|PUSTAKAWAN/.test(combined)) return 'perpus';
    if (/PENJAGA|PESURUH|KEAMANAN|SATPAM|KEBERSIHAN|CARAKA/.test(combined)) return 'penjaga';
    if (/\bOPS\b|OPERATOR/.test(combined)) return 'ops';
    if (/\bGURU\b|PENDIDIK|WALI\s+KELAS/.test(jab)) return 'guru';
    if (/TENDIK|TENAGA\s+KEPENDIDIKAN|TATA\s+USAHA|\bTU\b|ADMINISTRASI/.test(jab)) return 'ops';
    if (/\bGURU\b|MENGAJAR|KELAS/.test(tgs)) return 'guru';
    return null;
}

function _formatTugasUtamaClause(roleKey, tugasMengajarRaw) {
    const preset = HONOR_SK_ROLE_PRESETS[roleKey] || HONOR_SK_ROLE_PRESETS.guru;
    const raw = String(tugasMengajarRaw || '').replace(/\s+/g, ' ').trim();
    if (!raw || /^[-–—]+$/.test(raw)) return preset.defaultTugasUtama;
    const cleaned = raw.replace(/[.;]+$/, '');
    if (/^(melaksanakan|membantu|mengelola|menjaga|bertugas)\b/i.test(cleaned)) {
        return `${cleaned};`;
    }
    if (roleKey === 'guru') {
        const lowerStart = /^guru\b/i.test(cleaned) ? cleaned : `Guru ${cleaned}`;
        return `Melaksanakan tugas mengajar sebagai ${lowerStart};`;
    }
    return `Melaksanakan tugas sebagai ${cleaned};`;
}

function _formatTugasUtamaHtml(clauseStr) {
    const raw = String(clauseStr || '').trim();
    if (!raw) return '';
    const m = raw.match(/^([\s\S]*?\bsebagai\s+)([\s\S]+?)([;.]*)$/i);
    if (m) {
        return `${esc(m[1])}<strong>${esc(m[2].trim())}</strong>${esc(m[3])}`;
    }
    const mp = raw.match(/^([\s\S]*?)(Perpustakaan Sekolah)([;.]*)$/i);
    if (mp) {
        return `${esc(mp[1])}<strong>${esc(mp[2])}</strong>${esc(mp[3])}`;
    }
    return esc(raw);
}

function _findEmployeeByNameKey(key) {
    const emps = Array.isArray(appState.employees) ? appState.employees : [];
    return emps.find(e => _normalizeHonorSkNameKey(e?.nama) === key) || null;
}

function _findKepsekEmployee() {
    const emps = Array.isArray(appState.employees) ? appState.employees : [];
    const byJab = emps.find(e => String(e?.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH'));
    if (byJab) return byJab;
    const ksKey = _normalizeHonorSkNameKey(appState.school?.kepsekNama || '');
    return ksKey ? (emps.find(e => _normalizeHonorSkNameKey(e?.nama) === ksKey) || null) : null;
}

function collectHonorRecipientsForSk() {
    const map = new Map();
    const emps = Array.isArray(appState.employees) ? appState.employees : [];
    const empByKey = new Map();
    emps.forEach(rawEmp => {
        const normEmp = typeof normalizeEmployeeRecord === 'function'
            ? normalizeEmployeeRecord(rawEmp, appState.school)
            : rawEmp;
        const k = _normalizeHonorSkNameKey(normEmp?.nama);
        if (k) empByKey.set(k, normEmp);
    });

    // Sumber tunggal kebenaran (Single Source of Truth):
    // 100% dari Master Daftar Guru & Pegawai di Profil (khusus Status = Honorer & 4 peran yang diizinkan).
    empByKey.forEach((emp, key) => {
        if (!key || key === 'NAMA PEGAWAI BARU' || key === 'NAMA GURU BARU') return;
        const roleKey = classifyEligibleHonorerRole(emp.jabatan, emp.statusKepegawaian, emp.tugasMengajar);
        if (!roleKey) return;
        map.set(key, {
            key,
            employeeId: String(emp.id || '').trim(),
            nama: emp.nama,
            jabatan: emp.jabatan,
            statusKepegawaian: 'Honorer',
            roleKey,
            roleLabel: HONOR_SK_ROLE_PRESETS[roleKey].shortBadge,
            nuptk: emp.nip || '-',
            tugasMengajar: emp.tugasMengajar || '',
            ttl: emp.ttl || '',
            pendidikan: emp.pendidikan || '',
            alamat: emp.alamat || '',
            inMasterEmployees: true,
            fromDaftarHonor: false,
            tarif: 0,
            bulanList: []
        });
    });

    // Perkaya tarif & daftar bulan dari Daftar Honor BKU HANYA untuk pegawai yang memang ada di Master Pegawai Profil.
    // Nama dari BKU lama/sekolah lain yang tidak ada di Profil TIDAK PERNAH disisipkan ke SK Honor.
    const enrichFromDaftarHonor = (r, sourcePer = null) => {
        if (!r || !String(r.nama || '').trim()) return;
        const key = _normalizeHonorSkNameKey(r.nama);
        if (!key) return;
        const cur = map.get(key);
        if (!cur) return;
        cur.fromDaftarHonor = true;
        if (Number(r.tarif) > 0) cur.tarif = Number(r.tarif);
        if (sourcePer?.bulanTahun && !cur.bulanList.includes(sourcePer.bulanTahun)) {
            cur.bulanList.push(sourcePer.bulanTahun);
        }
    };

    (Array.isArray(appState.honorPeriods) ? appState.honorPeriods : []).forEach(p => {
        (Array.isArray(p?.recipients) ? p.recipients : []).forEach(r => enrichFromDaftarHonor(r, p));
    });
    (Array.isArray(appState.honorRecipients) ? appState.honorRecipients : []).forEach(r => enrichFromDaftarHonor(r, null));

    return Array.from(map.values());
}

function countUnmatchedHonorNamesInBku() {
    const empKeys = new Set((Array.isArray(appState.employees) ? appState.employees : [])
        .map(e => _normalizeHonorSkNameKey(e?.nama)).filter(Boolean));
    const unmatched = new Set();
    const scan = (r) => {
        const k = _normalizeHonorSkNameKey(r?.nama);
        if (!k || k === 'NAMA PENERIMA BARU' || empKeys.has(k)) return;
        unmatched.add(k);
    };
    (Array.isArray(appState.honorPeriods) ? appState.honorPeriods : []).forEach(p => {
        (Array.isArray(p?.recipients) ? p.recipients : []).forEach(scan);
    });
    return unmatched.size;
}

function _buildAutoHonorSkNomorSurat(seqIndex = 0, cfgRef = null) {
    const sc = appState.school || {};
    const cfg = cfgRef || appState.honorSkConfig || _getDefaultHonorSkConfigObj(sc.tahun);
    const tglIso = cfg.tanggalIso || _pickFirstWorkingDayOfYear(sc.tahun || '2026');
    const yr = String(tglIso.slice(0, 4) || sc.tahun || '2026');
    const rom = typeof toRomanMonth === 'function' ? toRomanMonth(tglIso) : 'I';
    const seqStr = String(seqIndex + 1).padStart(3, '0');
    const prefix = (cfg.nomorPrefix || '814.1').trim() || '814.1';
    return `${prefix}/${seqStr}/${_buildSpkSchoolShortCode()} - ${rom}/${yr}`;
}

function buildDefaultHonorSkProfile(rec, seqIndex = 0, cfgRef = null) {
    const roleKey = rec?.roleKey || 'guru';
    const preset = HONOR_SK_ROLE_PRESETS[roleKey] || HONOR_SK_ROLE_PRESETS.guru;

    return {
        key: rec?.key || _normalizeHonorSkNameKey(rec?.nama || 'GURU HONORER'),
        employeeId: String(rec?.employeeId || '').trim(),
        nama: rec?.nama || 'NAMA GURU HONORER',
        roleKey,
        nomorSurat: _buildAutoHonorSkNomorSurat(seqIndex, cfgRef),
        nomorManual: false,
        tupoksiJudul: preset.tupoksiJudul,
        bebanJudul: preset.bebanJudul,
        bebanKerja: preset.bebanKerja,
        tupoksiList: preset.tupoksiList.slice(),
        customOverrides: {}
    };
}

function ensureHonorSkConfig() {
    const sc = appState.school || {};
    const yr = String(sc.tahun || '2026').replace(/\D+/g, '').slice(0, 4) || '2026';
    if (!appState.honorSkConfig || typeof appState.honorSkConfig !== 'object') {
        appState.honorSkConfig = _getDefaultHonorSkConfigObj(yr);
    }
    const cfg = appState.honorSkConfig;
    if (!cfg.tanggalIso || !/^\d{4}-\d{2}-\d{2}$/.test(cfg.tanggalIso)) {
        cfg.tanggalIso = _pickFirstWorkingDayOfYear(yr);
    }
    if (!cfg.masaBerlakuSampaiIso || !/^\d{4}-\d{2}-\d{2}$/.test(cfg.masaBerlakuSampaiIso)) {
        cfg.masaBerlakuSampaiIso = `${cfg.tanggalIso.slice(0, 4) || yr}-12-31`;
    }
    if (!cfg.nomorPrefix) cfg.nomorPrefix = '814.1';
    if (!Number.isFinite(Number(cfg.fontSizePt))) cfg.fontSizePt = 11;
    if (typeof cfg.showPihakKeduaSig !== 'boolean') cfg.showPihakKeduaSig = false;
    if (!cfg.profiles || typeof cfg.profiles !== 'object') cfg.profiles = {};

    const recs = collectHonorRecipientsForSk();
    const prevProfiles = cfg.profiles;
    const nextProfiles = {};
    const usedOldKeys = new Set();

    // Pertahankan profil honorer yang namanya sedang dikosongkan sementara saat mengetik di Profil (diikat lewat employeeId)
    const activeHonorerEmpIds = new Set(
        (Array.isArray(appState.employees) ? appState.employees : [])
            .filter(e => e && String(e.id || '').trim() && String(e.statusKepegawaian || '').trim() === 'Honorer')
            .map(e => String(e.id).trim())
    );

    recs.forEach((rec, idx) => {
        const preset = HONOR_SK_ROLE_PRESETS[rec.roleKey] || HONOR_SK_ROLE_PRESETS.guru;
        let existing = null;
        let matchedOldKey = '';

        if (prevProfiles[rec.key]) {
            existing = prevProfiles[rec.key];
            matchedOldKey = rec.key;
        } else if (rec.employeeId) {
            const foundEntry = Object.entries(prevProfiles).find(([k, p]) =>
                !usedOldKeys.has(k) && p && String(p.employeeId || '').trim() === rec.employeeId
            );
            if (foundEntry) {
                matchedOldKey = foundEntry[0];
                existing = foundEntry[1];
                if (cfg.activeRecipientKey === matchedOldKey) {
                    cfg.activeRecipientKey = rec.key;
                }
            }
        }

        if (!existing) {
            nextProfiles[rec.key] = buildDefaultHonorSkProfile(rec, idx, cfg);
        } else {
            usedOldKeys.add(matchedOldKey);
            const p = existing;
            p.key = rec.key;
            p.employeeId = rec.employeeId || String(p.employeeId || '').trim();
            p.nama = rec.nama;
            if (p.roleKey !== rec.roleKey) {
                p.roleKey = rec.roleKey;
                p.tupoksiJudul = preset.tupoksiJudul;
                p.bebanJudul = preset.bebanJudul;
                p.bebanKerja = preset.bebanKerja;
                p.tupoksiList = preset.tupoksiList.slice();
            }
            if (!Array.isArray(p.tupoksiList) || p.tupoksiList.length === 0) {
                p.tupoksiList = preset.tupoksiList.slice();
            }
            if (!p.customOverrides || typeof p.customOverrides !== 'object') p.customOverrides = {};
            // Rapikan otomatis nomor urut surat bila belum dikunci manual oleh bendahara
            if (p.nomorManual !== true) {
                p.nomorSurat = _buildAutoHonorSkNomorSurat(idx, cfg);
            }
            nextProfiles[rec.key] = p;
        }
    });

    // Jaga profil sementara milik pegawai Honorer yang namanya sedang dihapus untuk diketik ulang
    Object.entries(prevProfiles).forEach(([k, p]) => {
        if (usedOldKeys.has(k) || nextProfiles[k]) return;
        const empId = String(p?.employeeId || '').trim();
        if (empId && activeHonorerEmpIds.has(empId)) {
            const empObj = (appState.employees || []).find(e => String(e?.id || '').trim() === empId);
            if (empObj && !String(empObj.nama || '').trim()) {
                nextProfiles[k] = p;
            }
        }
    });

    cfg.profiles = nextProfiles;

    const validKeys = recs.map(r => r.key);
    if (!validKeys.includes(cfg.activeRecipientKey)) {
        cfg.activeRecipientKey = validKeys[0] || '';
    }
    return { cfg, recs };
}

function getActiveHonorSkProfile() {
    const { cfg, recs } = ensureHonorSkConfig();
    if (!recs.length || !cfg.activeRecipientKey) {
        return { cfg, recs, rec: null, profile: null };
    }
    const rec = recs.find(r => r.key === cfg.activeRecipientKey) || recs[0];
    const profile = cfg.profiles[rec.key] || buildDefaultHonorSkProfile(rec, 0, cfg);
    return { cfg, recs, rec, profile };
}

function resolveHonorSkLiveIdentity(rec, profile, cfg) {
    const sc = appState.school || {};
    const kota = sc.kota || 'Bandung Barat';
    const kec = sc.kecamatan || '';
    const ks = typeof getKepalaSekolahForPrint === 'function'
        ? getKepalaSekolahForPrint()
        : { nama: sc.kepsekNama || '-', nip: sc.kepsekNip || '-' };
    const ksEmp = _findKepsekEmployee();
    const ksBirth = _extractBirthDateFromNip(ks?.nip || sc.kepsekNip);
    const kepsekTtl = String(ksEmp?.ttl || '').trim()
        || (ksBirth ? `${kota}, ${ksBirth}` : '')
        || String(cfg?.kepsekTtl || '').trim()
        || `${kota}, ........................`;

    const empRaw = rec ? _findEmployeeByNameKey(rec.key) : null;
    const emp = empRaw && typeof normalizeEmployeeRecord === 'function'
        ? normalizeEmployeeRecord(empRaw, sc)
        : empRaw;
    const roleKey = rec?.roleKey || profile?.roleKey || 'guru';
    const preset = HONOR_SK_ROLE_PRESETS[roleKey] || HONOR_SK_ROLE_PRESETS.guru;

    const nama = emp?.nama || rec?.nama || profile?.nama || '-';
    const nipBirth = _extractBirthDateFromNip(emp?.nip || rec?.nuptk);
    const ttl = String(emp?.ttl || '').trim()
        || (nipBirth ? `${kota}, ${nipBirth}` : '')
        || `${kota}, ........................`;
    const pendidikan = String(emp?.pendidikan || '').trim() || preset.defaultPendidikan;
    const defaultAlamat = kec ? `Kecamatan ${kec} Kabupaten ${kota}` : `Kabupaten ${kota}`;
    const alamat = String(emp?.alamat || '').trim() || defaultAlamat;
    const tugasMengajarRaw = String(emp?.tugasMengajar || '').trim();
    const tugasUtama = _formatTugasUtamaClause(roleKey, tugasMengajarRaw);

    const missingFields = [];
    if (!emp) missingFields.push('belum ada di Master Pegawai');
    if (!String(emp?.ttl || '').trim()) missingFields.push('TTL');
    if (!String(emp?.alamat || '').trim()) missingFields.push('Alamat');
    if (roleKey === 'guru' && !tugasMengajarRaw) missingFields.push('Mengajar Kelas');

    return {
        ksNama: ks.nama || sc.kepsekNama || '-',
        ksNip: ks.nip || sc.kepsekNip || '-',
        kepsekTtl,
        emp,
        roleKey,
        preset,
        peranLabel: preset.peranLabel,
        nama,
        ttl,
        pendidikan,
        alamat,
        tugasMengajarRaw,
        tugasUtama,
        missingFields
    };
}

function _buildNumberedListTableHtml(items, editable = false, onBlurPrefix = '', fontSizePt = 11, listStyle = 'decimal') {
    const list = Array.isArray(items) ? items : [];
    const rows = list.map((item, idx) => {
        const isObj = item && typeof item === 'object';
        const text = isObj ? item.text : item;
        const subStyle = (isObj && item.subStyle) ? item.subStyle : 'alpha';
        const subHtml = (isObj && Array.isArray(item.sub) && item.sub.length > 0)
            ? `<div style="margin-top:2px;">${_buildNumberedListTableHtml(item.sub, editable, `${onBlurPrefix}_${idx}_`, fontSizePt, subStyle)}</div>`
            : '';
        const editAttr = (editable && onBlurPrefix && !isObj)
            ? ` contenteditable="true" onblur="saveHonorSkTupoksiItem(${idx}, this.innerText)"`
            : (editable && isObj && item.fieldKey
                ? ` contenteditable="true" onblur="saveHonorSkProfileOverride('${esc(item.fieldKey)}', this.innerText)"`
                : '');
        const marker = listStyle === 'alpha' ? `${String.fromCharCode(97 + idx)}.` : `${idx + 1}.`;
        const contentHtml = (isObj && typeof item.html === 'string') ? item.html : esc(text);
        return `<tr>
            <td style="width:20px; vertical-align:top; padding:1.5px 2px 1.5px 0; border:none; font-size:${fontSizePt}pt; line-height:1.4; white-space:nowrap;">${marker}</td>
            <td style="text-align:left; vertical-align:top; padding:1.5px 0; border:none; font-size:${fontSizePt}pt; line-height:1.4; word-spacing:normal;"><span${editAttr}>${contentHtml}</span>${subHtml}</td>
        </tr>`;
    }).join('');
    return `<table class="plain" style="width:100%; border-collapse:collapse; margin:0; font-size:${fontSizePt}pt; line-height:1.4;">${rows}</table>`;
}

// ==================== BUILDER HTML SURAT PERJANJIAN KERJA (SK HONOR 1 TAHUN) ====================
function buildHonorSkDocHtml(recipientKeyOrRec = null, extraClass = '', editable = false) {
    const { cfg, recs, rec: activeRec, profile: activeProf } = getActiveHonorSkProfile();
    let rec = activeRec;
    let prof = activeProf;
    if (typeof recipientKeyOrRec === 'string' && recipientKeyOrRec) {
        rec = recs.find(r => r.key === recipientKeyOrRec) || activeRec;
        prof = rec ? (cfg.profiles[rec.key] || buildDefaultHonorSkProfile(rec, 0, cfg)) : activeProf;
    } else if (recipientKeyOrRec && typeof recipientKeyOrRec === 'object' && recipientKeyOrRec.key) {
        rec = recs.find(r => r.key === recipientKeyOrRec.key) || recipientKeyOrRec;
        prof = cfg.profiles[rec.key] || buildDefaultHonorSkProfile(rec, 0, cfg);
    }

    if (!rec || !prof) {
        return `<div class="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-2.5">
            <div class="font-bold text-slate-800 text-sm">Belum ada pegawai berstatus Honorer yang memenuhi kriteria SK Honor</div>
            <p class="max-w-lg mx-auto leading-relaxed">SK Honor hanya diterbitkan untuk pegawai berstatus <strong>Honorer</strong> dengan jabatan <strong>Guru Honorer</strong>, <strong>Tenaga Perpustakaan</strong>, <strong>Operator Sekolah (OPS)</strong>, atau <strong>Penjaga Sekolah</strong>.</p>
            <button type="button" onclick="switchMainModule('profil')" class="px-3.5 py-2 rounded-xl bg-[#0d5da6] hover:bg-[#0b4f90] text-white font-bold cursor-pointer inline-flex items-center gap-1.5">
                <i class="fa-solid fa-users-gear"></i><span>Kelola Master Pegawai di Profil</span>
            </button>
        </div>`;
    }

    const sc = appState.school || {};
    const live = resolveHonorSkLiveIdentity(rec, prof, cfg);
    const sekolah = sc.sekolah || 'SD NEGERI CIPTAGUMATI';
    const sekolahUpper = sekolah.toUpperCase();
    const kota = sc.kota || 'Bandung Barat';
    const dinasKab = `Dinas Pendidikan Kabupaten ${kota}`;
    const tglIso = cfg.tanggalIso || _pickFirstWorkingDayOfYear(sc.tahun || '2026');
    const sampaiIso = cfg.masaBerlakuSampaiIso || `${tglIso.slice(0, 4) || sc.tahun || '2026'}-12-31`;
    const tglStr = fmtDateId(tglIso, false);
    const sampaiStr = fmtDateId(sampaiIso, false);
    const openingDate = _buildSpkOpeningDateHtml(tglIso);
    const fs = Number(cfg.fontSizePt) || 11;
    const ov = (prof.customOverrides && typeof prof.customOverrides === 'object') ? prof.customOverrides : {};

    const ceProf = (field) => editable ? ` contenteditable="true" onblur="saveHonorSkProfileDirect('${field}', this.innerText)"` : '';
    const ceOv = (field) => editable ? ` contenteditable="true" onblur="saveHonorSkProfileOverride('${field}', this.innerText)"` : '';
    const ceEmp = (field) => editable ? ` contenteditable="true" onblur="saveHonorSkEmployeeLiveField('${field}', this.innerText)"` : '';
    const ceKsTtl = editable ? ` contenteditable="true" onblur="saveHonorSkKepsekTtlLive(this.innerText)"` : '';

    const nipCleanDigits = String(live.ksNip || '').replace(/^NIP\.?\s*/i, '').replace(/\s+/g, '').trim() || '-';
    const nipSpaced = _formatNipSpaced(live.ksNip || '');

    const pasal1Items = [
        { text: ov.p1_1 || 'Kebutuhan Sekolah untuk memenuhi Standar Pelayanan Minimal (SPM) PIHAK KESATU;', fieldKey: 'p1_1' },
        { text: ov.p1_2 || 'Kompetensi PIHAK KEDUA;', fieldKey: 'p1_2' },
        { text: ov.p1_3 || 'Kemampuan anggaran / keuangan sekolah.', fieldKey: 'p1_3' }
    ];

    const pasal2Items = [
        {
            text: 'PIHAK KEDUA mempunyai hak :',
            subStyle: 'alpha',
            sub: [
                { text: ov.p2_1_1 || 'Mengembangkan diri sesuai dengan pekerjaannya;', fieldKey: 'p2_1_1' },
                { text: ov.p2_1_2 || 'Memperoleh imbalan jasa (honor) dan/atau keuangan lain sesuai dengan peraturan yang berlaku dan kemampuan keuangan sekolah;', fieldKey: 'p2_1_2' },
                { text: ov.p2_1_4 || 'Mendapat ijin tidak masuk sekolah dan/atau cuti sesuai dengan Surat Permohonan dan Surat Keterangan pihak lain yang bersangkutan;', fieldKey: 'p2_1_4' },
                { text: ov.p2_1_5 || 'Berbuat dan bertindak secara hukum untuk dan atas nama sekolah sesuai dengan tugas dan/atau ijin Kepala Sekolah.', fieldKey: 'p2_1_5' }
            ]
        },
        {
            text: 'PIHAK KEDUA mempunyai kewajiban :',
            subStyle: 'alpha',
            sub: [
                { text: live.tugasUtama, html: _formatTugasUtamaHtml(live.tugasUtama), fieldKey: '__tugasUtama' },
                { text: ov.p2_2_2 || 'Mematuhi Peraturan Sekolah baik tertulis maupun tidak tertulis;', fieldKey: 'p2_2_2' },
                { text: ov.p2_2_3 || 'Melaksanakan tugas dari Kepala Sekolah;', fieldKey: 'p2_2_3' },
                { text: ov.p2_2_4 || `Menjaga nama baik Sekolah dan ${dinasKab}.`, fieldKey: 'p2_2_4' }
            ]
        }
    ];

    const pasal5Items = [
        {
            text: ov.p5_1 || `Surat Perjanjian Kerja ini berlaku 1 (satu) tahun semenjak ditandatangani oleh PIHAK KESATU dan PIHAK KEDUA pada awal tahun anggaran sampai dengan akhir tahun anggaran (${tglStr} s.d. ${sampaiStr});`,
            fieldKey: 'p5_1'
        },
        {
            text: ov.p5_2 || 'Perpanjangan Perjanjian Kerja dapat dilaksanakan oleh Kepala Sekolah sesuai dengan Pasal 1 (satu) angka (1), (2), dan (3).',
            fieldKey: 'p5_2'
        }
    ];

    const pasal6Items = [
        { text: ov.p6_1 || 'Apabila terjadi perselisihan antara PIHAK KESATU dengan PIHAK KEDUA dapat diselesaikan secara musyawarah mufakat di unit kerja; dan', fieldKey: 'p6_1' },
        { text: ov.p6_2 || `Apabila sebagaimana dimaksud pada ayat (1) tidak terlaksana, maka penyelesaian tersebut dapat difasilitasi oleh ${dinasKab}.`, fieldKey: 'p6_2' }
    ];

    const pasal7Items = [
        { text: ov.p7_1 || 'Surat Perjanjian Kerja ini dilampiri Surat Keputusan Pembagian Tugas Pendidik dan Tenaga Kependidikan.', fieldKey: 'p7_1' },
        { text: ov.p7_2 || 'Hal–hal yang belum diatur dan/atau terdapat kekeliruan dalam Surat Perjanjian Kerja ini dapat dimusyawarahkan kembali oleh kedua belah pihak.', fieldKey: 'p7_2' }
    ];

    const tupoksiList = Array.isArray(prof.tupoksiList) && prof.tupoksiList.length > 0
        ? prof.tupoksiList
        : live.preset.tupoksiList;

    const sigBlockHtml = cfg.showPihakKeduaSig
        ? `<table class="plain" style="width:100%; border-collapse:collapse; margin-top:20px; font-size:${fs}pt; page-break-inside:avoid; break-inside:avoid;">
            <tr>
                <td style="width:48%; vertical-align:top; text-align:center; border:none;">
                    <div>&nbsp;</div>
                    <div>&nbsp;</div>
                    <div>&nbsp;</div>
                    <div>PIHAK KEDUA,</div>
                    <div style="height:76px; line-height:76px;">&nbsp;</div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(live.nama)}</div>
                    <div>${esc(live.peranLabel)}</div>
                </td>
                <td style="width:52%; vertical-align:top; border:none;">
                    <table class="plain" style="width:auto; margin:0 auto 6px auto; border-collapse:collapse; font-size:${fs}pt; line-height:1.45;">
                        <tr><td style="width:136px; padding:1px 2px; border:none;">Dibuat di</td><td style="width:12px; padding:1px 2px; border:none;">:</td><td style="padding:1px 2px; border:none;">${esc(kota)}</td></tr>
                        <tr><td style="padding:1px 2px; border:none;">Pada tanggal</td><td style="padding:1px 2px; border:none;">:</td><td style="padding:1px 2px; border:none;">${esc(tglStr)}</td></tr>
                        <tr><td style="padding:1px 2px; border:none;">Ditandatangani oleh</td><td style="padding:1px 2px; border:none;">:</td><td style="padding:1px 2px; border:none;">&nbsp;</td></tr>
                    </table>
                    <div style="text-align:center; margin-top:6px;">
                        <div>PIHAK KESATU,</div>
                        <div>Kepala ${esc(sekolah)},</div>
                        <div style="height:76px; line-height:76px;">&nbsp;</div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(live.ksNama)}</div>
                        <div>NIP. ${esc(nipSpaced)}</div>
                    </div>
                </td>
            </tr>
        </table>`
        : `<table class="plain" style="width:100%; border-collapse:collapse; margin-top:22px; font-size:${fs}pt; page-break-inside:avoid; break-inside:avoid;">
            <tr>
                <td style="width:44%; border:none;">&nbsp;</td>
                <td style="width:56%; vertical-align:top; border:none;">
                    <table class="plain" style="width:100%; border-collapse:collapse; font-size:${fs}pt; line-height:1.45;">
                        <tr><td style="width:142px; padding:1px 0; border:none;">Dibuat di</td><td style="width:14px; padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">${esc(kota)}</td></tr>
                        <tr><td style="padding:1px 0; border:none;">Pada tanggal</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">${esc(tglStr)}</td></tr>
                        <tr><td style="padding:1px 0; border:none;">Ditandatangani oleh</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">&nbsp;</td></tr>
                    </table>
                    <div style="margin-top:14px; text-align:center;">
                        <div>Kepala ${esc(sekolah)},</div>
                        <div style="height:78px; line-height:78px;">&nbsp;</div>
                        <div style="font-weight:bold; text-decoration:underline;">${esc(live.ksNama)}</div>
                        <div>NIP. ${esc(nipSpaced)}</div>
                    </div>
                </td>
            </tr>
        </table>`;

    const alamatHtml = esc(live.alamat || '-').replace(/\n/g, '<br>');

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-family:'Times New Roman', Times, serif; font-size:${fs}pt; line-height:1.4; color:#000; padding:12mm 16mm 14mm 16mm;">
        <!--HONOR_SK_KOP_START-->${buildKopHtml()}<!--HONOR_SK_KOP_END-->

        <div style="text-align:center; margin-top:10px;">
            <div style="font-size:${(fs + 1.5).toFixed(1)}pt; font-weight:bold; text-decoration:underline; letter-spacing:1.8px; text-transform:uppercase;">SURAT PERJANJIAN KERJA</div>
            <div style="margin-top:2px; font-size:${fs}pt;">Nomor : <span${ceProf('nomorSurat')}>${esc(prof.nomorSurat)}</span></div>
            <div style="margin-top:10px; line-height:1.35;">
                <div>ANTARA</div>
                <div style="font-weight:bold;">${esc(sekolahUpper)}</div>
                <div>DENGAN</div>
                <div style="font-weight:bold;">${esc(live.peranLabel)}</div>
            </div>
        </div>

        <div style="margin-top:12px; text-align:left; word-spacing:normal;">
            <p style="margin-bottom:6px; text-align:left;">${openingDate}, bertempat di ${esc(sekolah)} Kabupaten ${esc(kota)}, yang bertanda tangan di bawah ini :</p>

            <!-- PIHAK KESATU -->
            <table class="plain" style="width:100%; border-collapse:collapse; margin-top:3px; font-size:${fs}pt;">
                <tr>
                    <td style="width:20px; vertical-align:top; padding:1px 0; border:none;">1.</td>
                    <td style="padding:0; border:none;">
                        <table class="plain" style="width:100%; border-collapse:collapse; font-size:${fs}pt;">
                            <tr><td style="width:160px; padding:1px 0; border:none;">Nama</td><td style="width:12px; padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">${esc(live.ksNama)}</td></tr>
                            <tr><td style="padding:1px 0; border:none;">Tempat, tanggal lahir</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;"${ceKsTtl}>${esc(live.kepsekTtl)}</td></tr>
                            <tr><td style="padding:1px 0; border:none;">NIP</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">${esc(nipCleanDigits)}</td></tr>
                            <tr><td style="padding:1px 0; border:none;">Jabatan</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">Kepala Sekolah</td></tr>
                        </table>
                    </td>
                </tr>
            </table>
            <p style="margin:3px 0 9px 20px; text-align:left;">Berbuat dan bertindak secara hukum untuk dan atas nama ${esc(sekolah)}, untuk selanjutnya disebut <strong>PIHAK KESATU</strong>.</p>

            <!-- PIHAK KEDUA -->
            <table class="plain" style="width:100%; border-collapse:collapse; margin-top:3px; font-size:${fs}pt;">
                <tr>
                    <td style="width:20px; vertical-align:top; padding:1px 0; border:none;">2.</td>
                    <td style="padding:0; border:none;">
                        <table class="plain" style="width:100%; border-collapse:collapse; font-size:${fs}pt;">
                            <tr><td style="width:160px; padding:1px 0; border:none;">Nama</td><td style="width:12px; padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;">${esc(live.nama)}</td></tr>
                            <tr><td style="padding:1px 0; border:none;">Tempat, tanggal lahir</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;"${ceEmp('ttl')}>${esc(live.ttl)}</td></tr>
                            <tr><td style="padding:1px 0; border:none;">Pendidikan Terakhir</td><td style="padding:1px 0; border:none;">:</td><td style="padding:1px 0; border:none;"${ceEmp('pendidikan')}>${esc(live.pendidikan)}</td></tr>
                            <tr><td style="padding:1px 0; vertical-align:top; border:none;">Alamat</td><td style="padding:1px 0; vertical-align:top; border:none;">:</td><td style="padding:1px 0; border:none;"${ceEmp('alamat')}>${alamatHtml}</td></tr>
                        </table>
                    </td>
                </tr>
            </table>
            <p style="margin:3px 0 9px 20px; text-align:left;">Berbuat dan bertindak secara hukum untuk dan atas nama pribadi untuk selanjutnya disebut <strong>PIHAK KEDUA</strong>.</p>

            <p style="margin-bottom:6px; text-align:left;">Para pihak masing-masing telah mempelajari, memahami dan sepakat untuk mengikat diri dalam Surat Perjanjian Kerja dengan ketentuan sebagai berikut :</p>

            <!-- PASAL 1 -->
            <div style="margin-top:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 1</div>
                    <div style="text-transform:uppercase;">PERTIMBANGAN PERJANJIAN KERJA</div>
                </div>
                <p style="margin-bottom:3px; text-align:left;">PIHAK KESATU mengangkat PIHAK KEDUA dengan mempertimbangkan :</p>
                ${_buildNumberedListTableHtml(pasal1Items, editable, '', fs, 'decimal')}
            </div>

            <!-- PASAL 2 -->
            <div style="margin-top:10px;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 2</div>
                    <div style="text-transform:uppercase;">HAK DAN KEWAJIBAN</div>
                </div>
                ${_buildNumberedListTableHtml(pasal2Items, editable, '', fs, 'decimal')}
            </div>

            <!-- PASAL 3 -->
            <div style="margin-top:10px;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 3</div>
                    <div style="text-transform:uppercase;"${ceProf('tupoksiJudul')}>${esc(prof.tupoksiJudul || live.preset.tupoksiJudul)}</div>
                </div>
                ${_buildNumberedListTableHtml(tupoksiList, editable, 'tupoksi', fs, 'decimal')}
            </div>

            <!-- PASAL 4 -->
            <div style="margin-top:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 4</div>
                    <div style="text-transform:uppercase;"${ceProf('bebanJudul')}>${esc(prof.bebanJudul || live.preset.bebanJudul)}</div>
                </div>
                <p style="text-align:left; line-height:1.4;"${ceProf('bebanKerja')}>${esc(prof.bebanKerja || live.preset.bebanKerja)}</p>
            </div>

            <!-- PASAL 5 -->
            <div style="margin-top:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 5</div>
                    <div style="text-transform:uppercase;">MASA BERLAKU SURAT PERJANJIAN KERJA</div>
                </div>
                ${_buildNumberedListTableHtml(pasal5Items, editable, '', fs, 'decimal')}
            </div>

            <!-- PASAL 6 -->
            <div style="margin-top:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 6</div>
                    <div style="text-transform:uppercase;">PERSELISIHAN</div>
                </div>
                ${_buildNumberedListTableHtml(pasal6Items, editable, '', fs, 'decimal')}
            </div>

            <!-- PASAL 7 -->
            <div style="margin-top:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 7</div>
                    <div style="text-transform:uppercase;">LAIN – LAIN</div>
                </div>
                ${_buildNumberedListTableHtml(pasal7Items, editable, '', fs, 'decimal')}
            </div>

            <!-- PASAL 8 -->
            <div style="margin-top:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="text-align:center; font-weight:bold; margin-bottom:4px; line-height:1.3; page-break-after:avoid; break-after:avoid;">
                    <div>Pasal 8</div>
                    <div style="text-transform:uppercase;">PENUTUP</div>
                </div>
                <p style="text-align:left; line-height:1.4;"${ceOv('p8')}>${esc(ov.p8 || 'Surat Perjanjian Kerja ini dibuat dengan sebenarnya dan bersifat mengikat serta untuk selanjutnya dapat dijadikan kekuatan hukum kembali oleh kedua belah pihak.')}</p>
            </div>

            <!--HONOR_SK_SIG_START-->${sigBlockHtml}<!--HONOR_SK_SIG_END-->
        </div>
    </div>`;
}

function buildAllHonorSkDocsHtml(extraClass = '') {
    const { recs } = ensureHonorSkConfig();
    if (!recs.length) return buildHonorSkDocHtml(null, extraClass, false);
    return recs.map((rec, idx) => {
        const cls = idx < recs.length - 1 ? `${extraClass} print-page-break`.trim() : extraClass;
        return buildHonorSkDocHtml(rec.key, cls, false);
    }).join('');
}

// ==================== UI & EDITOR RINGKAS SK HONOR (DATA IDENTITAS DARI PROFIL) ====================
function renderHonorSkSheet() {
    const el = document.getElementById('render-honor-sk-honor-single');
    if (!el) return;
    if (appState.activeHonorMode !== 'guru') {
        el.innerHTML = '<div class="p-6 text-center bg-white rounded-xl text-xs">Pilih kategori <strong>Honor Guru &amp; Tendik Honorer</strong> untuk mengelola SK Honor (Surat Perjanjian Kerja 1 Tahun).</div>';
        return;
    }
    const { cfg, recs, rec, profile } = getActiveHonorSkProfile();

    const sel = document.getElementById('honor-sk-recipient-select');
    if (sel) {
        if (recs.length === 0) {
            sel.innerHTML = '<option value="">(Belum ada pegawai berstatus Honorer)</option>';
        } else {
            sel.innerHTML = recs.map((r, idx) =>
                `<option value="${esc(r.key)}" ${r.key === cfg.activeRecipientKey ? 'selected' : ''}>${idx + 1}. ${esc(r.nama)} — ${esc(r.roleLabel)}</option>`
            ).join('');
        }
    }
    const cntBtn = document.getElementById('lbl-honor-sk-print-all');
    if (cntBtn) cntBtn.textContent = `Cetak Semua SK (${recs.length} Org)`;

    const setVal = (id, v) => { const inp = document.getElementById(id); if (inp && document.activeElement !== inp) inp.value = v ?? ''; };
    setVal('honor-sk-nomor', profile?.nomorSurat || '');
    setVal('honor-sk-tanggal', cfg.tanggalIso || '');
    setVal('honor-sk-sampai', cfg.masaBerlakuSampaiIso || '');
    setVal('honor-sk-font-size', String(cfg.fontSizePt || 11));
    const chkP2 = document.getElementById('honor-sk-show-p2-sig');
    if (chkP2) chkP2.checked = Boolean(cfg.showPihakKeduaSig);

    const summaryEl = document.getElementById('honor-sk-profil-summary');
    if (summaryEl) {
        if (!rec || !profile) {
            const unmatchedCnt = countUnmatchedHonorNamesInBku();
            const bkuNote = unmatchedCnt > 0
                ? ` <span class="text-slate-400">(Terdapat ${unmatchedCnt} nama di BKU yang tidak ada di Master Pegawai Profil — sengaja tidak dimasukkan agar bersih sesuai Profil)</span>`
                : '';
            summaryEl.innerHTML = `<span class="text-slate-500">Tambahkan pegawai berstatus <strong>Honorer</strong> di <strong>Profil &amp; Pegawai</strong>.</span>${bkuNote}`;
        } else {
            const live = resolveHonorSkLiveIdentity(rec, profile, cfg);
            const warnHtml = live.missingFields.length > 0
                ? `<span class="text-amber-700 font-semibold">Belum lengkap di Profil: ${esc(live.missingFields.join(', '))}</span>`
                : `<span class="text-[#107c41] font-semibold"><i class="fa-solid fa-circle-check mr-1"></i>Identitas lengkap dari Profil</span>`;
            const tugasRingkas = live.tugasMengajarRaw ? ` • Tugas: <strong>${esc(live.tugasMengajarRaw)}</strong>` : '';
            summaryEl.innerHTML = `<span class="font-bold text-slate-800">${esc(live.preset.shortBadge)}</span>${tugasRingkas} • ${warnHtml}`;
        }
    }

    el.innerHTML = buildHonorSkDocHtml(rec ? rec.key : null, 'paper-sheet', true);
}

function openProfilForHonorSkEmployee() {
    const { rec } = getActiveHonorSkProfile();
    if (rec && !_findEmployeeByNameKey(rec.key)) {
        const preset = HONOR_SK_ROLE_PRESETS[rec.roleKey] || HONOR_SK_ROLE_PRESETS.guru;
        const cleanJab = rec.roleKey === 'perpus' ? 'TENAGA PERPUSTAKAAN'
            : (rec.roleKey === 'ops' ? 'OPERATOR SEKOLAH (OPS)'
                : (rec.roleKey === 'penjaga' ? 'PENJAGA SEKOLAH' : 'GURU HONORER'));
        appState.employees.push({
            id: 'emp-sk-' + Date.now(),
            nama: rec.nama,
            nip: rec.nuptk || '-',
            jabatan: cleanJab,
            golongan: '-',
            statusKepegawaian: 'Honorer',
            tugasMengajar: rec.roleKey === 'guru' ? '' : preset.shortBadge,
            ttl: '',
            pendidikan: preset.defaultPendidikan,
            alamat: '',
            hadir: true
        });
        saveState();
        toast(`${rec.nama} ditambahkan ke Master Pegawai. Lengkapi TTL, Mengajar Kelas, Pendidikan & Alamat di sini.`, 'info');
    }
    if (typeof pushSpjNavFrame === 'function') {
        pushSpjNavFrame({
            kind: 'sk_to_profil',
            source: 'sk_honor',
            originMod: 'honor',
            originSub: 'sk_honor',
            originLabel: 'SK Honor (1 Tahun)',
            targetMod: 'profil',
            targetSub: '',
            bulanKey: appState.activeMonth || 'all',
            noBukti: '',
            kategori: '',
            uraian: rec ? rec.nama : '',
            focusOnly: false,
            queue: [],
            queueIndex: -1
        }, { replaceTopIfSameKind: true });
    }
    window._isJumpingToBnu = true;
    try {
        if (typeof switchMainModule === 'function') switchMainModule('profil', { preserveFocus: true });
        if (typeof switchProfilTab === 'function') switchProfilTab('pegawai');
        if (typeof renderEmployeesTable === 'function') renderEmployeesTable();
    } finally {
        window._isJumpingToBnu = false;
    }
    if (typeof renderSpjReturnBanner === 'function') renderSpjReturnBanner();
    setTimeout(() => {
        const card = document.getElementById('master-employees-card');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (rec) {
            const row = document.querySelector(`#employees-tbody tr[data-emp-key="${CSS.escape(rec.key)}"]`);
            if (row) {
                row.classList.add('ring-2', 'ring-emerald-500', 'bg-emerald-50/40');
                const firstEmpty = Array.from(row.querySelectorAll('input[type="text"]')).find(inp => !inp.value.trim());
                if (firstEmpty) firstEmpty.focus();
                setTimeout(() => row.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-50/40'), 3200);
            }
        }
    }, 120);
}

function selectHonorSkRecipient(key) {
    const { cfg } = ensureHonorSkConfig();
    if (!key) return;
    cfg.activeRecipientKey = key;
    saveState();
    renderHonorSkSheet();
}

function updateHonorSkConfigQuickField(field, val) {
    const { cfg } = ensureHonorSkConfig();
    if (field === 'tanggalIso') {
        cfg.tanggalIso = String(val || '').trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(cfg.tanggalIso)) {
            const yr = cfg.tanggalIso.slice(0, 4);
            cfg.masaBerlakuSampaiIso = `${yr}-12-31`;
            const rom = typeof toRomanMonth === 'function' ? toRomanMonth(cfg.tanggalIso) : 'I';
            Object.values(cfg.profiles || {}).forEach(p => {
                const m = String(p.nomorSurat || '').match(/^([^/]+\/[^/]+\/[^-]+-\s*)([A-Z]+)\/(\d{4})$/);
                if (m) p.nomorSurat = `${m[1]}${rom}/${yr}`;
                if (p.customOverrides && p.customOverrides.p5_1) delete p.customOverrides.p5_1;
            });
        }
    } else if (field === 'masaBerlakuSampaiIso') {
        cfg.masaBerlakuSampaiIso = String(val || '').trim();
        Object.values(cfg.profiles || {}).forEach(p => {
            if (p.customOverrides && p.customOverrides.p5_1) delete p.customOverrides.p5_1;
        });
    } else if (field === 'fontSizePt') {
        cfg.fontSizePt = Math.max(9.5, Math.min(12.5, parseFloat(val) || 11));
    } else if (field === 'showPihakKeduaSig') {
        cfg.showPihakKeduaSig = Boolean(val);
    } else {
        cfg[field] = String(val || '').trim();
    }
    saveState();
    renderHonorSkSheet();
}

function updateHonorSkProfileQuickField(field, val) {
    const { profile } = getActiveHonorSkProfile();
    if (!profile) return;
    profile[field] = String(val || '');
    if (field === 'nomorSurat') profile.nomorManual = Boolean(String(val || '').trim());
    saveState();
    renderHonorSkSheet();
}

function saveHonorSkProfileDirect(field, val) {
    const { profile } = getActiveHonorSkProfile();
    if (!profile) return;
    const txt = String(val || '').replace(/\r/g, '').trim();
    if (profile[field] === txt) return;
    profile[field] = txt;
    if (field === 'nomorSurat') profile.nomorManual = Boolean(txt);
    saveState();
    if (field === 'nomorSurat') {
        const inp = document.getElementById('honor-sk-nomor');
        if (inp) inp.value = txt;
    }
}

function _ensureActiveHonorEmployeeRow() {
    const { rec } = getActiveHonorSkProfile();
    if (!rec) return null;
    let emp = _findEmployeeByNameKey(rec.key);
    if (!emp) {
        const preset = HONOR_SK_ROLE_PRESETS[rec.roleKey] || HONOR_SK_ROLE_PRESETS.guru;
        emp = {
            id: 'emp-sk-' + Date.now(),
            nama: rec.nama,
            nip: rec.nuptk || '-',
            jabatan: rec.jabatan || preset.peranLabel,
            golongan: '-',
            statusKepegawaian: 'Honorer',
            tugasMengajar: '',
            ttl: '',
            pendidikan: preset.defaultPendidikan,
            alamat: '',
            hadir: true
        };
        appState.employees.push(emp);
    }
    return emp;
}

function saveHonorSkEmployeeLiveField(field, val) {
    const emp = _ensureActiveHonorEmployeeRow();
    if (!emp) return;
    const txt = String(val || '').replace(/\r/g, '').trim();
    if (emp[field] === txt) return;
    emp[field] = txt;
    saveState();
    if (typeof renderEmployeesTable === 'function') renderEmployeesTable();
}

function saveHonorSkKepsekTtlLive(val) {
    const txt = String(val || '').replace(/\r/g, '').trim();
    const ksEmp = _findKepsekEmployee();
    if (ksEmp) ksEmp.ttl = txt;
    const { cfg } = ensureHonorSkConfig();
    cfg.kepsekTtl = txt;
    saveState();
    if (typeof renderEmployeesTable === 'function') renderEmployeesTable();
}

function saveHonorSkProfileOverride(fieldKey, val) {
    const { profile } = getActiveHonorSkProfile();
    if (!profile) return;
    const txt = String(val || '').replace(/\r/g, '').trim();
    if (fieldKey === '__tugasUtama') {
        const emp = _ensureActiveHonorEmployeeRow();
        if (emp) {
            emp.tugasMengajar = txt.replace(/;+$/, '').trim();
            if (typeof renderEmployeesTable === 'function') renderEmployeesTable();
        }
        saveState();
        renderHonorSkSheet();
        return;
    } else {
        if (!profile.customOverrides || typeof profile.customOverrides !== 'object') profile.customOverrides = {};
        profile.customOverrides[fieldKey] = txt;
    }
    saveState();
}

function saveHonorSkTupoksiItem(idx, val) {
    const { profile } = getActiveHonorSkProfile();
    if (!profile || !Array.isArray(profile.tupoksiList) || idx < 0 || idx >= profile.tupoksiList.length) return;
    profile.tupoksiList[idx] = String(val || '').replace(/\r/g, '').trim();
    saveState();
}

function syncHonorSkFromDaftarHonor(forceResetActive = false) {
    const { cfg, recs } = ensureHonorSkConfig();
    recs.forEach((rec, idx) => {
        if (!cfg.profiles[rec.key] || (forceResetActive && rec.key === cfg.activeRecipientKey)) {
            cfg.profiles[rec.key] = buildDefaultHonorSkProfile(rec, idx, cfg);
        } else {
            const preset = HONOR_SK_ROLE_PRESETS[rec.roleKey] || HONOR_SK_ROLE_PRESETS.guru;
            cfg.profiles[rec.key].nama = rec.nama;
            cfg.profiles[rec.key].employeeId = rec.employeeId || cfg.profiles[rec.key].employeeId || '';
            cfg.profiles[rec.key].roleKey = rec.roleKey;
            cfg.profiles[rec.key].tupoksiJudul = preset.tupoksiJudul;
            cfg.profiles[rec.key].bebanJudul = preset.bebanJudul;
            cfg.profiles[rec.key].bebanKerja = preset.bebanKerja;
            cfg.profiles[rec.key].tupoksiList = preset.tupoksiList.slice();
            if (cfg.profiles[rec.key].nomorManual !== true) {
                cfg.profiles[rec.key].nomorSurat = _buildAutoHonorSkNomorSurat(idx, cfg);
            }
        }
    });
    saveState({ immediate: true });
    renderHonorSkSheet();
    toast(`SK Honor disinkronkan 100% dari Master Pegawai Profil (${recs.length} Honorer aktif)!`, 'success');
}

function printActiveHonorSk() {
    const { rec } = getActiveHonorSkProfile();
    if (!rec) { toast('Belum ada pegawai berstatus Honorer yang memenuhi kriteria SK Honor.', 'error'); return; }
    executePrintDirect(buildHonorSkDocHtml(rec.key, '', false), 'portrait', `SK Honor (SPK) - ${rec.nama}`);
}

function printAllHonorSk() {
    const { recs } = ensureHonorSkConfig();
    if (!recs.length) { toast('Belum ada pegawai berstatus Honorer yang memenuhi kriteria SK Honor.', 'error'); return; }
    executePrintDirect(buildAllHonorSkDocsHtml(''), 'portrait', `SK Honor 1 Tahun (${recs.length} Honorer)`);
}

function exportHonorSkToWord() {
    const { cfg, rec } = getActiveHonorSkProfile();
    if (!rec) { toast('Belum ada pegawai berstatus Honorer yang memenuhi kriteria SK Honor.', 'error'); return; }
    const sc = appState.school || {};
    const yr = String(cfg.tanggalIso || sc.tahun || '2026').slice(0, 4);
    const paperSizeMap = { F4: '21.5cm 33.0cm', A4: '21.0cm 29.7cm', Legal: '21.6cm 35.6cm', Letter: '21.6cm 27.9cm' };
    const pageSz = paperSizeMap[appState.paperSize] || paperSizeMap.A4;
    const kopTable = typeof _buildWordCompatibleKopTable === 'function'
        ? _buildWordCompatibleKopTable()
        : `<div style="text-align:center; font-weight:bold; font-size:13pt; border-bottom:2pt double #000; padding-bottom:6pt; margin-bottom:10pt;">${esc(sc.sekolah || '')}</div>`;

    let inner = buildHonorSkDocHtml(rec.key, '', false);
    inner = inner.replace(/<!--HONOR_SK_KOP_START-->[\s\S]*?<!--HONOR_SK_KOP_END-->/, kopTable);

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<title>SK Honor - ${esc(rec.nama)}</title>
<style>
@page WordSection1 { size: ${pageSz}; margin: 1.4cm 1.8cm 1.6cm 1.8cm; }
div.WordSection1 { page: WordSection1; }
body { font-family: 'Times New Roman', Times, serif; font-size: ${Number(cfg.fontSizePt) || 11}pt; line-height: 1.4; color: #000000; text-align: left; }
table.plain { width: 100%; border-collapse: collapse; }
table.plain td { border: none; vertical-align: top; font-family: 'Times New Roman', Times, serif; text-align: left; }
</style>
</head>
<body><div class="WordSection1">${inner}</div></body>
</html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = String(rec.nama || 'Honorer').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
    a.href = url;
    a.download = `SK_Honor_SPK_${safeName}_${yr}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast(`File Word SK Honor (${rec.nama}) berhasil diunduh!`, 'success');
}
