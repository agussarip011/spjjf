/**
 * @typedef {Object} SchoolProfile
 * @property {string} instansi
 * @property {string} sekolah
 * @property {string} npsn
 * @property {string} kecamatan
 * @property {string} kota
 * @property {string} tahun
 * @property {string} sumberDana
 * @property {string} kepsekNama
 * @property {string} kepsekNip
 * @property {string} bendaharaId
 * @property {string} bendaharaNama
 * @property {string} bendaharaNip
 *
 * @typedef {Object} BkuDraft
 * @property {string} id
 * @property {string} tanggal
 * @property {string} bulanKey
 * @property {string} program
 * @property {string} rekening
 * @property {string} noBukti
 * @property {string} uraian
 * @property {string} kategori
 * @property {number} jumlah
 *
 * @typedef {Object} Rkas12State
 * @property {string} tahun
 * @property {number} pagu
 * @property {'rkas'|'bku'} viewMode
 * @property {Array<{kode:string, uraian:string, operasi:number, modal:number, rincian:string}>} items
 *
 * @typedef {Object} AppState
 * @property {'F4'|'A4'|'Legal'|'Letter'} paperSize
 * @property {string} activeMonth
 * @property {SchoolProfile} school
 * @property {Array<Object>} employees
 * @property {Array<Object>} vendors
 * @property {Array<BkuDraft>} drafts
 * @property {Array<Object>} transactions
 * @property {Array<Object>} meetings
 * @property {Array<Object>} honorPeriods
 * @property {Array<Object>} tukangPeriods
 * @property {Array<Object>} ekskulPeriods
 * @property {Array<Object>} kuotaPeriods
 * @property {Array<Object>} transporItems
 * @property {Rkas12State} rkas12
 */

// ==================== NORMALISASI STATUS & IDENTITAS MASTER PEGAWAI ====================
function inferEmployeeStatusKepegawaian(emp) {
    const rawStatus = String(emp?.statusKepegawaian || '').trim();
    if (['PNS', 'PPPK', 'PPPK PW', 'Honorer'].includes(rawStatus)) return rawStatus;
    const rawUp = rawStatus.toUpperCase();
    if (rawUp) {
        if (/PARUH\s*WAKTU|PPPK\s*PW/.test(rawUp)) return 'PPPK PW';
        if (/\b(PPPK|P3K)\b/.test(rawUp)) return 'PPPK';
        if (/\b(PNS|CPNS|PEGAWAI\s*NEGERI)\b/.test(rawUp)) return 'PNS';
        if (/HONOR|GTY|PTY|GTT|PTT|KONTRAK|TIDAK\s*TETAP/.test(rawUp)) return 'Honorer';
    }
    const gol = String(emp?.golongan || '').toUpperCase().trim();
    const nipDigits = String(emp?.nip || '').replace(/\D+/g, '');
    if (/PPPK\s*PW|PARUH\s*WAKTU/.test(gol)) return 'PPPK PW';
    if (/PPPK|P3K/.test(gol)) return 'PPPK';
    if (/^(I|II|III|IV)\s*\/[A-E]/.test(gol) || /\b(PEMBINA|PENATA|PENGATUR|JURU)\b/.test(gol)) return 'PNS';
    if (nipDigits.length === 18) {
        if (/^202\d21$/.test(nipDigits.slice(8, 14))) return 'PPPK';
        return 'PNS';
    }
    return 'Honorer';
}

function extractBirthDateFromNipSimple(nipRaw, kotaFallback = '') {
    const digits = String(nipRaw || '').replace(/\D+/g, '');
    if (digits.length < 8) return '';
    const y = parseInt(digits.slice(0, 4), 10);
    const m = parseInt(digits.slice(4, 6), 10);
    const d = parseInt(digits.slice(6, 8), 10);
    if (y < 1940 || y > 2015 || m < 1 || m > 12 || d < 1 || d > 31) return '';
    const bulanArr = typeof NAMA_BULAN !== 'undefined'
        ? NAMA_BULAN
        : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const tgl = `${String(d).padStart(2, '0')} ${bulanArr[m - 1] || String(m).padStart(2, '0')} ${y}`;
    return kotaFallback ? `${kotaFallback}, ${tgl}` : tgl;
}

function inferEmployeePendidikanDefault(emp) {
    const existing = String(emp?.pendidikan || '').trim();
    if (existing) return existing;
    const nama = String(emp?.nama || '');
    if (/\b(M\.Pd|M\.Si|M\.M|M\.H|M\.Kom|M\.A)\b/i.test(nama)) return 'S2';
    if (/\b(S\.Pd|S\.Ag|S\.E|S\.Kom|S\.H|S\.Sos|S\.Si|S\.T|S\.Psi|S\.IP|S\.Pust)\b/i.test(nama)) return 'S1';
    if (/\b(A\.Md|D\.III|D3)\b/i.test(nama)) return 'D3';
    return '';
}

function normalizeEmployeeRecord(emp, schoolRef = null) {
    const e = (emp && typeof emp === 'object') ? emp : {};
    const kota = String(schoolRef?.kota || 'Bandung Barat').trim();
    const statusKepegawaian = inferEmployeeStatusKepegawaian(e);
    const rawTtl = String(e.ttl || '').trim();
    const ttl = rawTtl || extractBirthDateFromNipSimple(e.nip, kota);
    return {
        ...e,
        id: String(e.id || ('emp-' + Math.random().toString(36).slice(2, 8))),
        nama: String(e.nama || '').trim(),
        nip: String(e.nip || '-').trim() || '-',
        jabatan: String(e.jabatan || 'GURU').trim(),
        golongan: String(e.golongan || '-').trim() || '-',
        hadir: e.hadir !== false,
        statusKepegawaian,
        tugasMengajar: String(e.tugasMengajar || '').trim(),
        ttl,
        pendidikan: inferEmployeePendidikanDefault(e),
        alamat: String(e.alamat || '').trim(),
        nuptk: String(e.nuptk || '').trim(),
        nik: String(e.nik || '').trim(),
        jk: String(e.jk || '').trim(),
        hp: String(e.hp || '').trim(),
        email: String(e.email || '').trim(),
        npwp: String(e.npwp || '').trim(),
        jenisPtk: String(e.jenisPtk || '').trim(),
        tugasTambahan: String(e.tugasTambahan || '').trim()
    };
}

function normalizeEkskulTrainerRecord(raw, idx = 0) {
    const t = (raw && typeof raw === 'object') ? raw : {};
    const bidangRaw = String(t.bidang || 'PRAMUKA').replace(/\s+/g, ' ').trim();
    const bidang = bidangRaw || 'PRAMUKA';
    const isPramuka = /pramuka/i.test(bidang);
    return {
        id: String(t.id || (`etr-${Date.now()}-${idx}`)).trim(),
        aktif: t.aktif !== false,
        nama: String(t.nama || '').trim(),
        nik: String(t.nik || '-').trim() || '-',
        asalInstansi: String(t.asalInstansi || 'Pelatih Luar Sekolah (Non-Guru)').trim() || 'Pelatih Luar Sekolah (Non-Guru)',
        bidang,
        jadwal: String(t.jadwal || (isPramuka ? 'Kamis, 12.30 - 13.30' : '1x / Minggu (Sesuai Jadwal)')).trim(),
        kontak: String(t.kontak || '').trim()
    };
}

function normalizeTransporSppdTrip(rawTrip, trFallback, idx = 0) {
    const t = (rawTrip && typeof rawTrip === 'object') ? rawTrip : {};
    const tgl = String(t.tanggal || trFallback?.tanggal || '2026-01-02').trim();
    const tglSurat = String(t.tanggalSurat || tgl).trim();
    const tglKembali = String(t.tanggalKembali || tgl).trim();
    const allNames = (Array.isArray(trFallback?.participants) ? trFallback.participants : [])
        .map(p => String(p?.nama || '').trim())
        .filter(Boolean);
    const pNames = Array.isArray(t.participantNames)
        ? t.participantNames.map(n => String(n || '').trim()).filter(Boolean)
        : allNames;
    return {
        id: String(t.id || ('st-' + (idx + 1))),
        noUrut: String(t.noUrut || trFallback?.noUrut || '038').trim(),
        nomorSpt: String(t.nomorSpt || trFallback?.nomorSpt || '').trim(),
        nomorSppd: String(t.nomorSppd || trFallback?.nomorSppd || '').trim(),
        tanggal: tgl,
        tanggalSurat: tglSurat,
        tanggalKembali: tglKembali,
        lamaPerjalanan: String(t.lamaPerjalanan || trFallback?.lamaPerjalanan || '1 Hari').trim() || '1 Hari',
        tempatTujuan: String(t.tempatTujuan ?? trFallback?.tempatTujuan ?? '').trim(),
        maksud: String(t.maksud ?? trFallback?.maksud ?? '').trim(),
        participantNames: pNames,
        visumStamp: typeof t.visumStamp === 'string' ? t.visumStamp : (idx === 0 && typeof trFallback?.visumStamp === 'string' ? trFallback.visumStamp : ''),
        visumStampSize: Number.isFinite(Number(t.visumStampSize)) ? Math.max(40, Math.min(260, Number(t.visumStampSize))) : (Number.isFinite(Number(trFallback?.visumStampSize)) ? Math.max(40, Math.min(260, Number(trFallback.visumStampSize))) : 120),
        visumStampThickness: Number.isFinite(Number(t.visumStampThickness)) ? Math.max(-5, Math.min(5, Math.round(Number(t.visumStampThickness)))) : (Number.isFinite(Number(trFallback?.visumStampThickness)) ? Math.max(-5, Math.min(5, Math.round(Number(trFallback.visumStampThickness)))) : 0),
        visumStampOffsetX: Number.isFinite(Number(t.visumStampOffsetX)) ? Math.max(-100, Math.min(100, Number(t.visumStampOffsetX))) : (Number.isFinite(Number(trFallback?.visumStampOffsetX)) ? Math.max(-100, Math.min(100, Number(trFallback.visumStampOffsetX))) : 0),
        visumStampOffsetY: Number.isFinite(Number(t.visumStampOffsetY)) ? Math.max(-80, Math.min(80, Number(t.visumStampOffsetY))) : (Number.isFinite(Number(trFallback?.visumStampOffsetY)) ? Math.max(-80, Math.min(80, Number(trFallback.visumStampOffsetY))) : 0),
        visumStampLeft: typeof t.visumStampLeft === 'boolean' ? t.visumStampLeft : (trFallback?.visumStampLeft !== false),
        visumStampRight: typeof t.visumStampRight === 'boolean' ? t.visumStampRight : (trFallback?.visumStampRight !== false),
        visumStampBlend: typeof t.visumStampBlend === 'boolean' ? t.visumStampBlend : (trFallback?.visumStampBlend !== false)
    };
}

function normalizeKopInstansiText(rawInstansi) {
    const lines = String(rawInstansi || '')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean);
    // Format Kop Surat Terbaru: hilangkan baris "DINAS PENDIDIKAN" pada kop satuan pendidikan negeri
    const cleaned = lines.filter(line => !/^DINAS\s+PENDIDIKAN(\s+(KAB(\.|UPATEN)?|KOTA)\b.*)?$/i.test(line));
    return cleaned.join('\n');
}

// ==================== STATE DEFAULT & SANITASI ====================
function getDefaultState() {
    const defaultRecs = [
        { id: 'rec-1', aktif: true, nama: 'LABIB AL FATA SALAM', nuptk: '-', jabatan: 'TENDIK', volume: 2, satuan: 'OB', tarif: 1500000, pphPersen: 0 }
    ];
    const defaultTukangRecs = [
        { id: 'tkg-1', aktif: true, nama: 'UJANG SURYANA', nuptk: '-', jabatan: 'TUKANG BATU / CAT', volume: 3, satuan: 'HOK', tarif: 150000, pphPersen: 0 },
        { id: 'tkg-2', aktif: true, nama: 'DEDI KUSNADI', nuptk: '-', jabatan: 'PEKERJA / LADEN', volume: 3, satuan: 'HOK', tarif: 120000, pphPersen: 0 }
    ];
    const defaultEkskulRecs = [
        { id: 'eks-1', aktif: true, nama: 'PEMBINA EKSTRAKURIKULER', nuptk: '-', jabatan: 'PEMBINA EKSTRAKURIKULER', volume: 2, satuan: 'OB', tarif: 250000, pphPersen: 0 }
    ];
    const defaultKuotaRecs = [
        { id: 'kta-1', aktif: true, nama: 'MIA SHAFIRA, S.Pd', nuptk: '08xx-xxxx-xxxx (Telkomsel)', jabatan: 'BENDAHARA BOS', volume: 1, satuan: 'Paket', tarif: 100000, pphPersen: 0 },
        { id: 'kta-2', aktif: true, nama: 'AGUS SYARIF HIDAYAT', nuptk: '08xx-xxxx-xxxx (Telkomsel)', jabatan: 'OPERATOR SEKOLAH', volume: 1, satuan: 'Paket', tarif: 100000, pphPersen: 0 }
    ];
    const defaultEkskulSchedules = [
        { id: 'esch-1', tanggal: '2026-08-06', hari: 'Kamis', waktu: '12.30 - 13.30', bidang: 'Pramuka', pembinaNama: 'AGUS SYARIF HIDAYAT', materi: 'Upacara Latihan & Peraturan Baris-Berbaris (PBB) Dasar', jumlahSiswa: 32, status: 'Hadir' },
        { id: 'esch-2', tanggal: '2026-08-13', hari: 'Kamis', waktu: '12.30 - 13.30', bidang: 'Pramuka', pembinaNama: 'AGUS SYARIF HIDAYAT', materi: 'Tali Temali (Simpul Mati, Simpul Pangkal & Simpul Jangkar)', jumlahSiswa: 34, status: 'Hadir' },
        { id: 'esch-3', tanggal: '2026-08-20', hari: 'Kamis', waktu: '12.30 - 13.30', bidang: 'Pramuka', pembinaNama: 'AGUS SYARIF HIDAYAT', materi: 'Pengenalan Sandi Pramuka, Morse & Semaphore', jumlahSiswa: 33, status: 'Hadir' },
        { id: 'esch-4', tanggal: '2026-08-27', hari: 'Kamis', waktu: '12.30 - 13.30', bidang: 'Pramuka', pembinaNama: 'AGUS SYARIF HIDAYAT', materi: 'Pionering Tongkat & Kerja Sama Regu / Barung', jumlahSiswa: 34, status: 'Hadir' }
    ];
    return {
        _isDefaultSeed: true,
        _diskSavedAt: 0,
        paperSize: 'F4',
        activeMonth: 'all',
        activeTxIndex: 0,
        activeSpjSheet: 'utama',
        activeMeetingIndex: 0,
        activeKonsumsiSheet: 'master',
        activeHonorMode: 'guru',
        activeHonorPeriodIndex: 0,
        activeTukangPeriodIndex: 0,
        activeEkskulPeriodIndex: 0,
        activeKuotaPeriodIndex: 0,
        activeListrikPeriodIndex: 0,
        activeHonorSheet: 'master',
        activeTransporIndex: 0,
        activeTransporSheet: 'master',
        maintenancePackages: [],
        activeMaintPkgIndex: 0,
        activeMaintSheet: 'master',
        transporConfig: {
            tarifDefault: 75000,
            kodeSuratPrefix: '400.2.3.2',
            kodeSekolahSurat: 'sd-133'
        },
        layout: getDefaultLayout(),
        school: {
            instansi: 'PEMERINTAH KABUPATEN BANDUNG BARAT',
            sekolah: 'SD NEGERI CIPTAGUMATI',
            npsn: '20207517',
            npwp: '002988129421000',
            alamat: 'Kp. Warungjati RT.04 RW.06 Kec. Cikalongwetan 40556 Kab. Bandung Barat',
            alamatSurat: 'Kp Warungjati',
            telp: '081936588228',
            kecamatan: 'Cikalongwetan',
            kota: 'Bandung Barat',
            tahun: '2026',
            sumberDana: 'Bantuan Operasional Sekolah (BOS)',
            kepsekNama: 'TINI RUKMINI, S.Pd',
            kepsekNip: '197010112014122003',
            bendaharaNama: 'MIA SHAFIRA, S.Pd',
            bendaharaNip: '200009242025212035',
            bendaharaId: 'emp-4',
            logoKiri: '',
            logoKanan: '',
            logoOffset: 4
        },
        employees: [
            { id: 'emp-1', nama: 'TINI RUKMINI, S.Pd', nip: '197010112014122003', jabatan: 'KEPALA SEKOLAH', golongan: 'III/b', statusKepegawaian: 'PNS', tugasMengajar: 'Kepala Sekolah', ttl: 'Bandung Barat, 11 Oktober 1970', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-2', nama: 'IIM SALAMAH', nip: '197507202023212004', jabatan: 'GURU', golongan: 'PPPK/IX', statusKepegawaian: 'PPPK', tugasMengajar: 'Guru Kelas', ttl: 'Bandung Barat, 20 Juli 1975', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-3', nama: 'DEFANI HANA MAULIDA, S.Pd', nip: '199010102022212039', jabatan: 'GURU', golongan: 'PPPK/IX', statusKepegawaian: 'PPPK', tugasMengajar: 'Guru Kelas', ttl: 'Bandung Barat, 10 Oktober 1990', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-4', nama: 'MIA SHAFIRA, S.Pd', nip: '200009242025212035', jabatan: 'GURU / BENDAHARA', golongan: 'PPPK PW', statusKepegawaian: 'PPPK PW', tugasMengajar: 'Guru Kelas / Bendahara BOS', ttl: 'Bandung Barat, 24 September 2000', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-5', nama: 'IIS GANTINI', nip: '-', jabatan: 'GURU HONORER', golongan: '-', statusKepegawaian: 'Honorer', tugasMengajar: 'Guru Kelas', ttl: '', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-6', nama: 'DEWI SURYANI SEPTYANINGRUM', nip: '198209032025212037', jabatan: 'GURU', golongan: 'PPPK PW', statusKepegawaian: 'PPPK PW', tugasMengajar: 'Guru Kelas', ttl: 'Bandung Barat, 03 September 1982', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-7', nama: 'AJENG ADITRA', nip: '199712102025212053', jabatan: 'GURU', golongan: 'PPPK PW', statusKepegawaian: 'PPPK PW', tugasMengajar: 'Guru Kelas', ttl: 'Bandung Barat, 10 Desember 1997', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-8', nama: 'AHMAD FAUZI', nip: '199112272025211075', jabatan: 'GURU', golongan: 'PPPK PW', statusKepegawaian: 'PPPK PW', tugasMengajar: 'Guru PAI / Mapel', ttl: 'Bandung Barat, 27 Desember 1991', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-9', nama: 'AGUS SYARIF HIDAYAT', nip: '199708172025211088', jabatan: 'OPERATOR', golongan: 'PPPK PW', statusKepegawaian: 'PPPK PW', tugasMengajar: 'Operator Sekolah', ttl: 'Bandung Barat, 17 Agustus 1997', pendidikan: 'S1', alamat: '', hadir: true },
            { id: 'emp-10', nama: 'LABIB AL FATA SALAM', nip: '-', jabatan: 'OPERATOR SEKOLAH (OPS)', golongan: '-', statusKepegawaian: 'Honorer', tugasMengajar: 'Operator Sekolah (OPS)', ttl: '', pendidikan: 'S1', alamat: '', hadir: true }
        ],
        ekskulTrainers: [],
        vendors: [
            { id: 'v-1', nama: 'CV. MAJU JAYA', pimpinan: 'H. Dedi Suryadi', jabatan: 'Direktur', alamat: 'Jl. Raya Cikalongwetan No. 45, Bandung Barat', alamatSurat: 'Cikalongwetan', telp: '081222334455', npwp: '0812-2233-4455' },
            { id: 'v-2', nama: 'TOKO ATK & CETAK BERKAH', pimpinan: 'Rina Kusuma', jabatan: 'Pemilik', alamat: 'Pasar Cikalongwetan Blok B-12', alamatSurat: 'Cikalongwetan', telp: '085677889900', npwp: '0856-7788-9900' },
            { id: 'v-3', nama: 'WARUNG MAKAN ANGGUN', pimpinan: 'ANGGUN PRIATU', jabatan: 'Direktur', alamat: 'KP Cipeuti', alamatSurat: 'Cikalongwetan', telp: '081337933586', npwp: '3217 0444 0704 0003' }
        ],
        drafts: typeof getSampleBkuTahunan2026Drafts === 'function' ? getSampleBkuTahunan2026Drafts() : getSampleBkuAgustus2026(),
        bkuLedger: typeof getSampleBkuTahunan2026Ledger === 'function' ? getSampleBkuTahunan2026Ledger() : [],
        transactions: [
            {
                id: 'tx-1',
                bulanKey: '2026-08',
                jenis: 'Belanja Barang',
                noBukti: 'BNU86',
                program: '03.03.06.',
                tanggal: '2026-08-24',
                sumberDana: 'Bantuan Operasional Sekolah (BOS)',
                tahapLabel: 'II (bulan Juli s.d Desember)',
                rekening: '5.1.02.01.01.0036',
                vendorId: 'v-1',
                uraian: 'Tongkat Pramuka, Tali Pramuka, Head Lamp, Kompor Pramuka',
                uraianKwitansi: '',
                noUrut: '01',
                kodeKategori: 'operasional',
                kodeTahap: 'BOS-II',
                lamaPengerjaan: '1 Hari',
                tglPesanan: '2026-08-23',
                noPesanan: '01/operasional/BOS-II/VIII/2026',
                tglBast: '2026-08-24',
                noBast: '01//BAST/operasional/BOS-II/VIII/2026',
                noShp: '01//SHP/operasional/BOS-II/VIII/2026',
                tglKwitansi: '2026-08-24',
                noKwitansi: '01/KW/BOS/2026',
                biayaKirim: 0,
                cetakLampiranGambar: true,
                photoLayout: '2',
                photos: [],
                items: [
                    { nama: 'Tongkat Pramuka', vol: 1, satuan: 'paket', harga: 300000 },
                    { nama: 'Tali Pramuka', vol: 1, satuan: 'paket', harga: 100000 },
                    { nama: 'Head Lamp', vol: 1, satuan: 'paket', harga: 99000 },
                    { nama: 'Kompor Pramuka', vol: 1, satuan: 'paket', harga: 60000 }
                ],
                taxes: []
            }
        ],
        meetings: [
            {
                id: 'mtg-1',
                bulanKey: '2026-08',
                pairGroupId: 'pair-BNU87-1',
                nomorBnu: 'BNU87',
                program: '03.03.06.',
                kodeKegiatan: '5.1.02.01.01.0055',
                tanggal: '2026-08-24',
                tanggalLunas: '2026-08-24',
                waktu: '12.30 s/d Selesai',
                tempat: 'Ruang Guru SD Negeri Ciptagumati',
                agenda: 'Konsumsi (makan) kegiatan perkemahan HUT pramuka',
                jumlahPeserta: 6,
                volumePerOrang: 3,
                nominal: 540000,
                notulisId: 'emp-3',
                cetakResume: true,
                resume: '1. Pembukaan dan arahan oleh Kepala Sekolah mengenai pelaksanaan kegiatan perkemahan HUT Pramuka.\n2. Pembagian tugas pembina, pendamping regu, serta koordinasi logistik dan keamanan peserta.\n3. Kesepakatan jadwal pelaksanaan dan evaluasi kegiatan agar berjalan tertib dan lancar.'
            },
            {
                id: 'mtg-2',
                bulanKey: '2026-08',
                pairGroupId: 'pair-BNU87-1',
                nomorBnu: 'BNU87',
                program: '03.03.06.',
                kodeKegiatan: '5.1.02.01.01.0055',
                tanggal: '2026-08-24',
                tanggalLunas: '2026-08-24',
                waktu: '10.00 s/d Selesai',
                tempat: 'Ruang Guru SD Negeri Ciptagumati',
                agenda: 'Konsumsi (snack) kegiatan perkemahan pramuka tk. Sekolah',
                jumlahPeserta: 6,
                volumePerOrang: 3,
                nominal: 360000,
                notulisId: 'emp-3',
                cetakResume: false,
                resume: ''
            }
        ],
        honorPeriods: [
            {
                id: 'per-1',
                bulanKey: '2026-08',
                nomorBnu: 'BNU105',
                program: '07.12.02.',
                kodeRekening: '5.1.02.02.01.0013',
                bulanTahun: 'Agustus 2026',
                tanggal: '2026-08-24',
                tanggalLunas: '2026-08-24',
                uraian: 'Pembayaran Honorarium Tenaga Kependidikan Honorer Bulan Agustus 2026',
                recipients: JSON.parse(JSON.stringify(defaultRecs))
            }
        ],
        honorRecipients: JSON.parse(JSON.stringify(defaultRecs)),
        tukangPeriods: [
            {
                id: 'tper-1',
                bulanKey: '2026-03',
                nomorBnu: 'BNU43',
                program: '05.08.01.',
                kodeRekening: '5.1.02.02.01.0016',
                bulanTahun: 'Maret 2026',
                tanggal: '2026-03-17',
                tanggalLunas: '2026-03-17',
                uraian: 'Pembayaran Upah Tukang / Pekerja Pemeliharaan Sekolah Bulan Maret 2026',
                recipients: JSON.parse(JSON.stringify(defaultTukangRecs))
            }
        ],
        tukangRecipients: JSON.parse(JSON.stringify(defaultTukangRecs)),
        ekskulPeriods: [
            {
                id: 'eper-1',
                bulanKey: '2026-08',
                nomorBnu: 'BNU108',
                program: '03.03.13.',
                kodeRekening: '5.1.02.02.01.0029',
                bulanTahun: 'Agustus 2026',
                tanggal: '2026-08-24',
                tanggalLunas: '2026-08-24',
                uraian: 'Pembayaran Honorarium Pembina Ekstrakurikuler Sekolah Bulan Agustus 2026',
                recipients: JSON.parse(JSON.stringify(defaultEkskulRecs)),
                schedules: JSON.parse(JSON.stringify(defaultEkskulSchedules)),
                photoLayout: '2',
                photos: []
            }
        ],
        ekskulRecipients: JSON.parse(JSON.stringify(defaultEkskulRecs)),
        kuotaPeriods: [
            {
                id: 'kper-1',
                bulanKey: '2026-08',
                nomorBnu: 'BNU101',
                program: '06.07.05.',
                kodeRekening: '5.1.02.02.01.0063',
                bulanTahun: 'Agustus 2026',
                tanggal: '2026-08-24',
                tanggalLunas: '2026-08-24',
                uraian: 'Pengisian / Penerimaan Pulsa & Kuota Internet Bulan Agustus 2026',
                recipients: JSON.parse(JSON.stringify(defaultKuotaRecs))
            }
        ],
        kuotaRecipients: JSON.parse(JSON.stringify(defaultKuotaRecs)),
        listrikConfig: {
            idPelanggan: '',
            namaPelanggan: 'SD NEGERI CIPTAGUMATI',
            tarifDaya: 'S-2 / 2200 VA',
            jenisLayanan: 'Pascabayar',
            kanalBayar: 'Bank BJB / Loket Resmi PLN',
            vendorId: '',
            tampilTtdPenerima: false
        },
        listrikPeriods: [],
        listrikRecipients: [],
        transporItems: [
            {
                id: 'tr-1',
                bulanKey: '2026-08',
                judulDaftar: 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS BENDAHARA KE BANK',
                nomorBnu: 'BNU106',
                tanggal: '2026-08-24',
                tanggalSurat: '2026-08-24',
                tanggalKembali: '2026-08-24',
                program: '07 Pengembangan Standar Pembiayaan',
                kegiatan: 'Transpor Perjalanan Dinas',
                kodeRekening: '5.1.02.04.01.0003',
                kodePenggunaan: 'Administrasi Kegiatan Sekolah',
                noUrut: '038',
                nomorSpt: '400.2.3.2/038/sd-133/SPT/VIII/2026',
                nomorSppd: '400.2.3.2/038/sd-133/SPPD/VIII/2026',
                maksud: 'Perjalanan dinas urusan pencairan & administrasi dana BOS di Bank BJB',
                alatAngkut: 'Kendaraan Umum',
                tempatBerangkat: 'SDN CIPTAGUMATI',
                tempatTujuan: 'KPC BANK BJB UNIT CIKALONGWETAN',
                lamaPerjalanan: '1 Hari',
                instansiAnggaran: 'Satuan Kerja Perangkat Daerah',
                mataAnggaran: 'BOS APBN',
                participants: [
                    { nama: 'TINI RUKMINI, S.Pd', nip: '197010112014122003', pangkat: 'Pembina / IV.a (III/b)', jabatan: 'KEPALA SEKOLAH', volume: 1, satuan: 'Perjalanan', tarif: 75000 },
                    { nama: 'MIA SHAFIRA, S.Pd', nip: '200009242025212035', pangkat: 'PPPK PW', jabatan: 'Bendahara', volume: 1, satuan: 'Perjalanan', tarif: 75000 }
                ]
            },
            {
                id: 'tr-2',
                bulanKey: '2026-08',
                judulDaftar: 'DAFTAR BUKTI PENERIMA TRANSPOR PERJALANAN DINAS KOORDINASI GUGUS / KECAMATAN',
                nomorBnu: 'BNU107',
                tanggal: '2026-08-24',
                tanggalSurat: '2026-08-24',
                tanggalKembali: '2026-08-24',
                program: '03 Pengembangan Standar Proses',
                kegiatan: 'Transpor Perjalanan Dinas',
                kodeRekening: '5.1.02.04.01.0003',
                kodePenggunaan: 'Koordinasi Tingkat Gugus/Kecamatan',
                noUrut: '039',
                nomorSpt: '400.2.3.2/039/sd-133/SPT/VIII/2026',
                nomorSppd: '400.2.3.2/039/sd-133/SPPD/VIII/2026',
                maksud: 'Koordinasi Tingkat Gugus / Kecamatan Cikalongwetan',
                alatAngkut: 'Kendaraan Umum',
                tempatBerangkat: 'SDN CIPTAGUMATI',
                tempatTujuan: 'KORDIK / GUGUS KECAMATAN CIKALONGWETAN',
                lamaPerjalanan: '1 Hari',
                instansiAnggaran: 'Satuan Kerja Perangkat Daerah',
                mataAnggaran: 'BOS APBN',
                participants: [
                    { nama: 'TINI RUKMINI, S.Pd', nip: '197010112014122003', pangkat: 'III/b', jabatan: 'KEPALA SEKOLAH', volume: 1, satuan: 'Perjalanan', tarif: 75000 },
                    { nama: 'IIM SALAMAH', nip: '197507202023212004', pangkat: 'PPPK/IX', jabatan: 'GURU', volume: 1, satuan: 'Perjalanan', tarif: 75000 },
                    { nama: 'DEFANI HANA MAULIDA, S.Pd', nip: '199010102022212039', pangkat: 'PPPK/IX', jabatan: 'GURU', volume: 1, satuan: 'Perjalanan', tarif: 75000 },
                    { nama: 'MIA SHAFIRA, S.Pd', nip: '200009242025212035', pangkat: 'PPPK PW', jabatan: 'GURU / BENDAHARA', volume: 1, satuan: 'Perjalanan', tarif: 75000 },
                    { nama: 'IIS GANTINI', nip: '-', pangkat: '-', jabatan: 'GURU', volume: 1, satuan: 'Perjalanan', tarif: 75000 },
                    { nama: 'AGUS SYARIF HIDAYAT', nip: '199708172025211088', pangkat: 'PPPK PW', jabatan: 'OPERATOR', volume: 1, satuan: 'Perjalanan', tarif: 75000 }
                ]
            }
        ],
        rkas12: getDefaultRkas12State(),
        rkasRincian: typeof getDefaultRkasRincian2026 === 'function' ? getDefaultRkasRincian2026() : null,
        bkuSchoolMeta: { npsn: '20207517', sekolah: 'SD NEGERI CIPTAGUMATI', tahun: '2026' },
        konsumsiTarifConfig: { biasaMakan: 30000, biasaSnack: 20000, tamuMakan: 0, tamuSnack: 0 },
        pajakItems: [],
        pajakConfig: { periodeFilter: 'all', modeRincian: 'per_bnu', tampilBulanKosong: false, _emptyDefaultV2: true, jenjang: '', kotaTtd: 'BANDUNG BARAT', tanggalTtd: '', bulkDateIso: '' },
        honorSkConfig: typeof _getDefaultHonorSkConfigObj === 'function' ? _getDefaultHonorSkConfigObj('2026') : { activeRecipientKey: '', tanggalIso: '2026-01-02', masaBerlakuSampaiIso: '2026-12-31', nomorPrefix: '814.1', kepsekTtl: '', fontSizePt: 11, showPihakKeduaSig: false, profiles: {} },
        schoolSiplahPrefs: {},
        customArkasRules: typeof getDefaultCustomArkasRules === 'function' ? getDefaultCustomArkasRules() : [],
        completedBnuKeys: {},
        fiscalWorkspaces: {}
    };
}

function sanitizeState(parsed) {
    const def = getDefaultState();
    const defLayout = getDefaultLayout();
    const parsedLayout = parsed?.layout || {};
    const baseRecipients = Array.isArray(parsed?.honorRecipients) ? parsed.honorRecipients : def.honorRecipients;
    const baseTukangRecs = Array.isArray(parsed?.tukangRecipients) ? parsed.tukangRecipients : def.tukangRecipients;
    const baseEkskulRecs = Array.isArray(parsed?.ekskulRecipients) ? parsed.ekskulRecipients : def.ekskulRecipients;
    const baseKuotaRecs = Array.isArray(parsed?.kuotaRecipients) ? parsed.kuotaRecipients : def.kuotaRecipients;
    const baseListrikRecs = Array.isArray(parsed?.listrikRecipients) ? parsed.listrikRecipients : def.listrikRecipients;

    let rawDrafts = Array.isArray(parsed?.drafts) ? parsed.drafts : def.drafts;
    const isOldSampleOnly = rawDrafts.length > 0 && rawDrafts.length <= 75 && rawDrafts.every(d => /^(dr-agt-|dr-sep-|sd-)/.test(String(d?.id || '')));
    if (isOldSampleOnly && (!Array.isArray(parsed?.bkuLedger) || parsed.bkuLedger.length === 0) && typeof getSampleBkuTahunan2026Drafts === 'function') {
        rawDrafts = getSampleBkuTahunan2026Drafts();
    } else if (rawDrafts.some(d => /^sd-/.test(String(d?.id || ''))) && rawDrafts.some(d => !/^sd-/.test(String(d?.id || '')))) {
        rawDrafts = rawDrafts.filter(d => !/^sd-/.test(String(d?.id || '')));
    }
    const normalizeRowCategoryByRek = (rek, ur, curKat, prog) => {
        if (typeof resolveCanonicalCategoryByRekening === 'function') {
            return resolveCanonicalCategoryByRekening(rek, ur, curKat, prog);
        }
        const cleanRek = String(rek || '').replace(/\s+/g, '');
        if (cleanRek === '5.1.02.02.01.0013') return 'honor';
        if (cleanRek === '5.1.02.02.01.0016') return 'tukang';
        if (cleanRek === '5.1.02.02.01.0029') return 'ekskul';
        if (cleanRek === '5.1.02.02.01.0061') return 'listrik';
        if (cleanRek.startsWith('5.1.02.04.')) return 'transpor';
        if (/^5\.1\.02\.01\.01\.005[2-8]$/.test(cleanRek)) return 'konsumsi';
        if (cleanRek.startsWith('5.2.') || cleanRek.startsWith('5.1.02.01.') || cleanRek.startsWith('5.1.02.03.')) {
            return curKat === 'non_siplah' ? 'non_siplah' : 'spj';
        }
        return curKat || 'spj';
    };
    const isNonProcurementLockedCat = (kat) => ['honor', 'tukang', 'ekskul', 'listrik', 'transpor', 'kuota'].includes(kat);
    const drafts = rawDrafts.map(d => {
        const normKat = normalizeRowCategoryByRek(d?.rekening, d?.uraian, d?.kategori, d?.program);
        const normJenis = typeof getJenisForKategori === 'function'
            ? getJenisForKategori(normKat, d?.rekening)
            : (normKat === 'ekskul' ? 'Honor Pembina Ekskul' : (d?.jenis || 'Belanja Barang'));
        const normJalur = isNonProcurementLockedCat(normKat)
            ? undefined
            : ((d?.jalurPengadaan === 'non_siplah' || d?.jalurPengadaan === 'siplah')
                ? d.jalurPengadaan
                : (normKat === 'non_siplah' ? 'non_siplah' : undefined));
        const cleanObj = {
            ...d,
            bulanKey: d?.bulanKey || getMonthKeyFromIso(d?.tanggal),
            kategori: normKat,
            jenis: normJenis,
            jalurManualOverride: isNonProcurementLockedCat(normKat) ? false : Boolean(d?.jalurManualOverride)
        };
        if (normJalur) cleanObj.jalurPengadaan = normJalur;
        else delete cleanObj.jalurPengadaan;
        return cleanObj;
    });
    const draftCatByExactKey = new Map();
    drafts.forEach(d => {
        const k = `${d.bulanKey}||${String(d.noBukti || '').trim().toUpperCase()}||${String(d.rekening || '').replace(/\s+/g, '')}||${Math.round(Number(d.jumlah) || 0)}`;
        if (!draftCatByExactKey.has(k)) draftCatByExactKey.set(k, d);
    });
    let rawLedger = Array.isArray(parsed?.bkuLedger) && parsed.bkuLedger.length > 0
        ? parsed.bkuLedger.filter(r => !/^led-sd-/.test(String(r?.id || '')))
        : [];
    if (rawLedger.length === 0) {
        if ((isOldSampleOnly || !Array.isArray(parsed?.drafts) || (drafts.length > 0 && drafts.every(d => /^dr-2026-/.test(String(d?.id || ''))))) && typeof getSampleBkuTahunan2026Ledger === 'function') {
            rawLedger = getSampleBkuTahunan2026Ledger();
        } else {
            let runSaldo = 0;
            rawLedger = drafts.map((d, idx) => {
                const peng = Number(d?.jumlah) || 0;
                runSaldo -= peng;
                return {
                    id: d?.id || ('led-syn-' + (idx + 1)),
                    no: idx + 1,
                    tanggal: d?.tanggal || '2026-08-24',
                    bulanKey: d?.bulanKey || getMonthKeyFromIso(d?.tanggal),
                    program: d?.program || '',
                    rekening: d?.rekening || '',
                    noBukti: d?.noBukti || '',
                    uraian: d?.uraian || '',
                    penerimaan: 0,
                    pengeluaran: peng,
                    saldo: runSaldo,
                    rowType: 'belanja',
                    kategori: d?.kategori || 'spj',
                    jenis: d?.jenis || 'Belanja Barang'
                };
            });
        }
    }
    const bkuLedger = rawLedger.map((r, idx) => {
        const rType = r?.rowType || ((Number(r?.pengeluaran) || 0) > 0 ? 'belanja' : 'lainnya');
        const mk = r?.bulanKey || getMonthKeyFromIso(r?.tanggal);
        const exactKey = `${mk}||${String(r?.noBukti || '').trim().toUpperCase()}||${String(r?.rekening || '').replace(/\s+/g, '')}||${Math.round(Number(r?.pengeluaran) || 0)}`;
        const matchedDraft = rType === 'belanja' ? draftCatByExactKey.get(exactKey) : null;
        const normKat = rType === 'belanja'
            ? normalizeRowCategoryByRek(r?.rekening, r?.uraian, matchedDraft?.kategori || r?.kategori, r?.program)
            : (r?.kategori || '');
        const normJenis = rType === 'belanja'
            ? (typeof getJenisForKategori === 'function' ? getJenisForKategori(normKat, r?.rekening) : (matchedDraft?.jenis || r?.jenis || ''))
            : (r?.jenis || '');
        const normJalur = (rType !== 'belanja' || isNonProcurementLockedCat(normKat))
            ? undefined
            : ((matchedDraft?.jalurPengadaan === 'non_siplah' || matchedDraft?.jalurPengadaan === 'siplah')
                ? matchedDraft.jalurPengadaan
                : ((r?.jalurPengadaan === 'non_siplah' || r?.jalurPengadaan === 'siplah')
                    ? r.jalurPengadaan
                    : (normKat === 'non_siplah' ? 'non_siplah' : undefined)));
        const cleanLedgerRow = {
            ...r,
            id: r?.id || ('led-' + (idx + 1)),
            no: Number(r?.no) || (idx + 1),
            tanggal: r?.tanggal || '2026-01-01',
            bulanKey: mk,
            program: String(r?.program || ''),
            rekening: String(r?.rekening || ''),
            noBukti: String(r?.noBukti || ''),
            uraian: String(r?.uraian || ''),
            penerimaan: Number(r?.penerimaan) || 0,
            pengeluaran: Number(r?.pengeluaran) || 0,
            saldo: Number(r?.saldo) || 0,
            rowType: rType,
            kategori: normKat,
            jenis: normJenis,
            jalurManualOverride: (rType !== 'belanja' || isNonProcurementLockedCat(normKat)) ? false : Boolean(matchedDraft?.jalurManualOverride ?? r?.jalurManualOverride)
        };
        if (normJalur) cleanLedgerRow.jalurPengadaan = normJalur;
        else delete cleanLedgerRow.jalurPengadaan;
        return cleanLedgerRow;
    });
    const schoolSiplahPrefs = {};
    if (parsed?.schoolSiplahPrefs && typeof parsed.schoolSiplahPrefs === 'object') {
        Object.entries(parsed.schoolSiplahPrefs).forEach(([rk, val]) => {
            const cleanRk = String(rk || '').replace(/\s+/g, '').trim();
            if (cleanRk && (val === 'siplah' || val === 'non_siplah')) {
                schoolSiplahPrefs[cleanRk] = val;
            }
        });
    }
    const parsedPajakItems = Array.isArray(parsed?.pajakItems) ? parsed.pajakItems : [];
    if (typeof applyAutoSiplahDetectionToCollection === 'function') {
        applyAutoSiplahDetectionToCollection(drafts, bkuLedger, parsedPajakItems, schoolSiplahPrefs);
    }
    const transactions = (Array.isArray(parsed?.transactions) ? parsed.transactions : def.transactions).map(t => {
        const rawPemb = t?.pembandingan && typeof t.pembandingan === 'object' ? t.pembandingan : {};
        return {
            ...t,
            bulanKey: t?.bulanKey || getMonthKeyFromIso(t?.tanggal),
            cetakLampiranGambar: t?.cetakLampiranGambar !== false,
            photoLayout: ['1', '2', '4'].includes(String(t?.photoLayout || '2')) ? String(t.photoLayout || '2') : '2',
            photos: Array.isArray(t?.photos) ? t.photos : [],
            kategoriSiplah: typeof t?.kategoriSiplah === 'string' && t.kategoriSiplah.trim() ? t.kategoriSiplah.trim() : 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah',
            jumlahRingkas: typeof t?.jumlahRingkas === 'string' ? t.jumlahRingkas : '',
            spesifikasiSiplah: typeof t?.spesifikasiSiplah === 'string' ? t.spesifikasiSiplah : '',
            waktuSerahTerima: typeof t?.waktuSerahTerima === 'string' ? t.waktuSerahTerima : '',
            tglBatasSerah: typeof t?.tglBatasSerah === 'string' ? t.tglBatasSerah : '',
            tglPemeriksaan: typeof t?.tglPemeriksaan === 'string' ? t.tglPemeriksaan : '',
            noPemeriksaan: typeof t?.noPemeriksaan === 'string' ? t.noPemeriksaan : '',
            ppnNominal: Number(t?.ppnNominal) || 0,
            asuransiNominal: Number(t?.asuransiNominal) || 0,
            catatanPembandingan: typeof t?.catatanPembandingan === 'string' ? t.catatanPembandingan : '',
            hasilNegosiasi: typeof t?.hasilNegosiasi === 'string' ? t.hasilNegosiasi : '',
            keteranganNegosiasi: typeof t?.keteranganNegosiasi === 'string' ? t.keteranganNegosiasi : '',
            pembandingan: {
                p1: {
                    penyedia: '', produk: '', gambar: '', harga: '', spesifikasi: '', estimasi: '', alamat: '',
                    ...(rawPemb.p1 && typeof rawPemb.p1 === 'object' ? rawPemb.p1 : {})
                },
                p2: {
                    penyedia: '', produk: '', gambar: '', harga: '', spesifikasi: '', estimasi: '', alamat: '',
                    ...(rawPemb.p2 && typeof rawPemb.p2 === 'object' ? rawPemb.p2 : {})
                }
            }
        };
    });
    const empHadirCount = (Array.isArray(parsed?.employees) ? parsed.employees : def.employees).filter(e => e.hadir !== false).length || 10;
    const parsedYearRef = String(parsed?.school?.tahun || def.school.tahun || '2026').trim();
    const rawTarifCfg = (parsed?.konsumsiTarifConfig && typeof parsed.konsumsiTarifConfig === 'object') ? parsed.konsumsiTarifConfig : {};
    const konsumsiTarifConfig = {
        biasaMakan: Math.round(Number(rawTarifCfg.biasaMakan) || 0) > 0 ? Math.round(Number(rawTarifCfg.biasaMakan)) : 30000,
        biasaSnack: Math.round(Number(rawTarifCfg.biasaSnack) || 0) > 0 ? Math.round(Number(rawTarifCfg.biasaSnack)) : 20000,
        tamuMakan: Math.max(0, Math.round(Number(rawTarifCfg.tamuMakan) || 0)),
        tamuSnack: Math.max(0, Math.round(Number(rawTarifCfg.tamuSnack) || 0))
    };
    const parsedRkasItemsForKons = Array.isArray(parsed?.rkasRincian?.items) ? parsed.rkasRincian.items : [];
    const rawMeetingsList = (Array.isArray(parsed?.meetings) ? parsed.meetings : def.meetings).map(m => ({ ...m }));
    if (typeof reconcileKonsumsiPairAndResumeFlags === 'function') {
        reconcileKonsumsiPairAndResumeFlags(rawMeetingsList);
    }
    const meetings = rawMeetingsList.map(m => {
        const nomVal = Number(m?.nominal) || 0;
        const curQty = Number(m?.jumlahPeserta) || 0;
        const curVol = Number(m?.volumePerOrang) || 1;
        const curHarga = Number(m?.hargaSatuan) || 0;
        const isManualHarga = Boolean(m?.hargaManual) && curHarga > 0;
        const mBnuUp = String(m?.nomorBnu || '').replace(/\s+/g, '').trim().toUpperCase();
        const mSub = m?.konsumsiSubtype || (typeof detectKonsumsiSubtypeFromText === 'function' ? detectKonsumsiSubtypeFromText(m?.agenda) : 'makan');
        const mIsSnack = mSub === 'snack';
        const pairedMtg = rawMeetingsList.find(other => {
            if (!other || other === m) return false;
            const oSub = other?.konsumsiSubtype || (typeof detectKonsumsiSubtypeFromText === 'function' ? detectKonsumsiSubtypeFromText(other?.agenda) : 'makan');
            if ((oSub === 'snack') === mIsSnack) return false;
            if (m?.pairGroupId && other?.pairGroupId && m.pairGroupId === other.pairGroupId) return true;
            const oBnuUp = String(other?.nomorBnu || '').replace(/\s+/g, '').trim().toUpperCase();
            return Boolean(mBnuUp && oBnuUp && mBnuUp === oBnuUp && String(m?.kodeKegiatan || '').trim() === String(other?.kodeKegiatan || '').trim());
        });
        const smart = typeof inferSmartKonsumsiFromNominal === 'function'
            ? inferSmartKonsumsiFromNominal(m?.nominal, m?.agenda, m?.kodeKegiatan, empHadirCount, m?.program, parsedYearRef, {
                pairedNominal: Number(pairedMtg?.nominal) || 0,
                rkasItems: parsedRkasItemsForKons,
                tarifConfig: konsumsiTarifConfig,
                manualHarga: isManualHarga ? curHarga : 0,
                forceSubtype: mIsSnack ? 'snack' : 'makan'
            })
            : { hargaSatuan: 30000, totalPorsi: 10, jumlahPeserta: 10, volumePerOrang: 1, ketTamu: 'Narasumber / Pengawas Pembina', isSnack: false, isKonsumsiTamu: false, hargaSource: 'estimasi' };

        // Hormati harga satuan & jumlah peserta yang sudah dikunci manual atau sudah klop dengan nominal BKU
        const savedKlopWithNominal = nomVal > 0 && curHarga > 0 && curQty > 0 && (curQty * curVol * curHarga === nomVal);
        const keepSavedHarga = isManualHarga || (savedKlopWithNominal && !(smart.hargaSource === 'rkas' && curHarga !== smart.hargaSatuan && !isManualHarga));
        const finalHarga = keepSavedHarga ? curHarga : smart.hargaSatuan;
        const recomputedTotalPorsi = nomVal > 0 && finalHarga > 0 ? Math.max(1, Math.round(nomVal / finalHarga)) : smart.totalPorsi;
        const savedMatchesRecomputed = curQty > 0 && curVol > 0 && (curQty * curVol === recomputedTotalPorsi);
        const isOld18SingleDay = !isManualHarga && smart.totalPorsi === 18 && curQty === 18 && curVol === 1 && smart.jumlahPeserta === 6 && finalHarga === smart.hargaSatuan;
        const finalQty = (savedMatchesRecomputed && !isOld18SingleDay) ? curQty : (keepSavedHarga && curQty > 0 ? curQty : smart.jumlahPeserta);
        const finalVol = (savedMatchesRecomputed && !isOld18SingleDay) ? curVol : (keepSavedHarga && curVol > 0 ? curVol : smart.volumePerOrang);
        const finalTotalPorsi = nomVal > 0 && finalHarga > 0 ? recomputedTotalPorsi : (finalQty * finalVol);
        return {
            ...m,
            bulanKey: m?.bulanKey || getMonthKeyFromIso(m?.tanggalLunas || m?.tanggal),
            konsumsiSubtype: mIsSnack ? 'snack' : 'makan',
            jumlahPeserta: finalQty,
            volumePerOrang: finalVol,
            hargaSatuan: finalHarga,
            hargaManual: isManualHarga,
            hargaSource: isManualHarga ? 'manual' : (keepSavedHarga ? (m?.hargaSource || smart.hargaSource || 'tarif_sekolah') : (smart.hargaSource || 'estimasi')),
            totalPorsi: finalTotalPorsi,
            ketTamu: (typeof m?.ketTamu === 'string' && m.ketTamu.trim()) ? m.ketTamu.trim() : smart.ketTamu,
            namaTamu: typeof m?.namaTamu === 'string' ? m.namaTamu : '',
            cetakDaftarHadir: mIsSnack ? false : (typeof m?.cetakDaftarHadir === 'boolean' ? m.cetakDaftarHadir : true),
            cetakResume: mIsSnack ? false : (typeof m?.cetakResume === 'boolean' ? m.cetakResume : true),
            surat: (m?.surat && typeof m.surat === 'object') ? m.surat : null
        };
    });
    const honorPeriods = (Array.isArray(parsed?.honorPeriods) ? parsed.honorPeriods : def.honorPeriods).map(p => ({
        ...p,
        tanggal: p?.tanggal || p?.tanggalLunas || '',
        tanggalLunas: p?.tanggalLunas || p?.tanggal || '',
        bulanKey: p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas),
        recipients: Array.isArray(p?.recipients)
            ? JSON.parse(JSON.stringify(p.recipients))
            : JSON.parse(JSON.stringify(baseRecipients))
    }));
    const tukangPeriods = (Array.isArray(parsed?.tukangPeriods) ? parsed.tukangPeriods : def.tukangPeriods).map(p => ({
        ...p,
        tanggal: p?.tanggal || p?.tanggalLunas || '',
        tanggalLunas: p?.tanggalLunas || p?.tanggal || '',
        bulanKey: p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas),
        recipients: Array.isArray(p?.recipients)
            ? JSON.parse(JSON.stringify(p.recipients))
            : JSON.parse(JSON.stringify(baseTukangRecs))
    }));
    const cleanEkskulRecList = (recs) => (Array.isArray(recs) ? recs : []).map(r => {
        const badName = /\b(pemutakhiran\s+data\s+wilayah|beban\s+jasa\s+tenaga\s+ahli)\b/i.test(String(r?.nama || ''));
        return {
            ...r,
            nama: badName ? 'PEMBINA EKSTRAKURIKULER' : (r?.nama || 'PEMBINA EKSTRAKURIKULER'),
            jabatan: (!r?.jabatan || /\b(pemutakhiran|tenaga\s+ahli)\b/i.test(String(r?.jabatan || ''))) ? 'PEMBINA EKSTRAKURIKULER' : r.jabatan
        };
    });
    const ekskulPeriodsRaw = (Array.isArray(parsed?.ekskulPeriods) ? parsed.ekskulPeriods : def.ekskulPeriods).map(p => ({
        ...p,
        tanggal: p?.tanggal || p?.tanggalLunas || '',
        tanggalLunas: p?.tanggalLunas || p?.tanggal || '',
        bulanKey: p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas),
        recipients: Array.isArray(p?.recipients)
            ? cleanEkskulRecList(JSON.parse(JSON.stringify(p.recipients)))
            : cleanEkskulRecList(JSON.parse(JSON.stringify(baseEkskulRecs))),
        schedules: Array.isArray(p?.schedules) ? JSON.parse(JSON.stringify(p.schedules)) : [],
        photoLayout: ['1', '2', '4'].includes(String(p?.photoLayout || '2')) ? String(p.photoLayout || '2') : '2',
        photos: Array.isArray(p?.photos) ? p.photos : [],
        certificates: Array.isArray(p?.certificates) ? p.certificates : [],
        certLayout: p?.certLayout === '2' ? '2' : '1',
        sk: (p?.sk && typeof p.sk === 'object') ? p.sk : null
    }));
    const kuotaPeriods = (Array.isArray(parsed?.kuotaPeriods) ? parsed.kuotaPeriods : def.kuotaPeriods).map(p => ({
        ...p,
        tanggal: p?.tanggal || p?.tanggalLunas || '',
        tanggalLunas: p?.tanggalLunas || p?.tanggal || '',
        bulanKey: p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas),
        recipients: Array.isArray(p?.recipients)
            ? JSON.parse(JSON.stringify(p.recipients))
            : JSON.parse(JSON.stringify(baseKuotaRecs))
    }));
    const listrikConfig = {
        ...def.listrikConfig,
        namaPelanggan: parsed?.school?.sekolah || def.school.sekolah || 'SD NEGERI CIPTAGUMATI',
        ...(parsed?.listrikConfig && typeof parsed.listrikConfig === 'object' ? parsed.listrikConfig : {})
    };
    const listrikPeriodsRaw = (Array.isArray(parsed?.listrikPeriods) ? parsed.listrikPeriods : []).map(p => ({
        ...p,
        tanggal: p?.tanggal || p?.tanggalLunas || '',
        tanggalLunas: p?.tanggalLunas || p?.tanggal || '',
        bulanKey: p?.bulanKey || getMonthKeyFromLabel(p?.bulanTahun) || getMonthKeyFromIso(p?.tanggal || p?.tanggalLunas),
        recipients: Array.isArray(p?.recipients) ? JSON.parse(JSON.stringify(p.recipients)) : [],
        strukLayout: ['1', '2', '4'].includes(String(p?.strukLayout || '2')) ? String(p?.strukLayout || '2') : '2',
        strukPhotos: Array.isArray(p?.strukPhotos) ? p.strukPhotos : []
    }));
    const transporItemsRaw = (Array.isArray(parsed?.transporItems) ? parsed.transporItems : def.transporItems).map(tr => {
        const base = {
            ...tr,
            bulanKey: tr?.bulanKey || getMonthKeyFromIso(tr?.tanggal),
            participants: Array.isArray(tr?.participants) ? tr.participants : [],
            visumStamp: typeof tr?.visumStamp === 'string' ? tr.visumStamp : '',
            visumStampSize: Number.isFinite(Number(tr?.visumStampSize)) ? Math.max(40, Math.min(260, Number(tr.visumStampSize))) : 120,
            visumStampThickness: Number.isFinite(Number(tr?.visumStampThickness)) ? Math.max(-5, Math.min(5, Math.round(Number(tr.visumStampThickness)))) : 0,
            visumStampOffsetX: Number.isFinite(Number(tr?.visumStampOffsetX)) ? Math.max(-100, Math.min(100, Number(tr.visumStampOffsetX))) : 0,
            visumStampOffsetY: Number.isFinite(Number(tr?.visumStampOffsetY)) ? Math.max(-80, Math.min(80, Number(tr.visumStampOffsetY))) : 0,
            visumStampLeft: tr?.visumStampLeft !== false,
            visumStampRight: tr?.visumStampRight !== false,
            visumStampBlend: tr?.visumStampBlend !== false
        };
        const rawTrips = Array.isArray(tr?.sppdTrips) && tr.sppdTrips.length > 0 ? tr.sppdTrips : [{}];
        base.sppdTrips = rawTrips.map((st, idx) => normalizeTransporSppdTrip(st, base, idx));
        base.sppdMode = (tr?.sppdMode === 'multi' || base.sppdTrips.length > 1) ? 'multi' : 'single';
        return base;
    });

    // Sinkronisasi ketat lintas modul terhadap drafts agar tidak ada BNU nyasar / dobel (mis. BNU119 Sept adalah Listrik SPJ, bukan Transpor)
    const draftMonthsSet = new Set(drafts.map(d => getDraftMonthKey(d)));
    const validCatBnuSet = new Set(drafts.map(d => `${d.kategori}||${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`));
    const spjGroupsByKey = {};
    drafts.filter(d => d.kategori === 'spj' || d.kategori === 'non_siplah').forEach(d => {
        const k = `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`;
        if (!spjGroupsByKey[k]) spjGroupsByKey[k] = [];
        spjGroupsByKey[k].push(d);
    });
    // Dual-Dokumen Klop BNU: sertakan rincian Pulsa/Kuota yang satu Nomor Bukti dengan WiFi/Internet
    // agar Workplan/PBJ utuh sesuai nominal BKU (mis. WiFi 500rb + Paket Data 300rb = 800rb)
    const kuotaGroupsByKey = {};
    drafts.filter(d => d.kategori === 'kuota').forEach(d => {
        const k = `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`;
        if (!kuotaGroupsByKey[k]) kuotaGroupsByKey[k] = [];
        kuotaGroupsByKey[k].push(d);
        if (spjGroupsByKey[k]) spjGroupsByKey[k].push(d);
    });
    const konsGroupsByKey = {};
    drafts.filter(d => d.kategori === 'konsumsi').forEach(d => {
        const k = `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`;
        if (!konsGroupsByKey[k]) konsGroupsByKey[k] = [];
        konsGroupsByKey[k].push(d);
    });

    const seenTxBnu = new Set();
    const transactionsClean = transactions.filter(t => {
        const mk = getTxMonthKey(t);
        const bnu = (t.noBukti || '').trim().toUpperCase();
        const mBnu = `${mk}||${bnu}`;
        const isSpjDraft = validCatBnuSet.has(`spj||${mBnu}`) || validCatBnuSet.has(`non_siplah||${mBnu}`);
        const isKonsDraft = validCatBnuSet.has(`konsumsi||${mBnu}`);
        const isKuotaDraft = validCatBnuSet.has(`kuota||${mBnu}`);
        const isKonsPbjTx = Boolean(t.isKonsumsiPbj) || (isKonsDraft && /^5\.1\.02\.01\.01\.005[2-8]$/.test(String(t.rekening || '').replace(/\s+/g, '')));
        const isKuotaPbjTx = Boolean(t.isKuotaPbj) && isKuotaDraft && !isSpjDraft;
        if (draftMonthsSet.has(mk) && /^(BNU|BPU)/i.test(bnu) && !isSpjDraft && !isKonsPbjTx && !isKuotaPbjTx) return false;
        if (seenTxBnu.has(mBnu)) return false;
        seenTxBnu.add(mBnu);
        const gRows = spjGroupsByKey[mBnu];
        const kRows = isKonsPbjTx ? konsGroupsByKey[mBnu] : null;
        const qRows = isKuotaPbjTx ? kuotaGroupsByKey[mBnu] : null;
        if (gRows && gRows.length > 0) {
            const nextJalur = gRows.some(r => r.kategori === 'non_siplah' || r.jalurPengadaan === 'non_siplah') ? 'non_siplah' : 'siplah';
            t.jalurPengadaan = nextJalur;
            if (nextJalur === 'non_siplah' && (!t.kategoriSiplah || /melalui\s+SIPLah/i.test(t.kategoriSiplah))) {
                t.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)';
            } else if (nextJalur === 'siplah' && t.kategoriSiplah === 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)') {
                t.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
            }
            const expTotal = gRows.reduce((s, r) => s + (Number(r.jumlah) || 0), 0);
            const curTotal = (t.items || []).reduce((s, it) => s + ((Number(it.vol) || 1) * (Number(it.harga) || 0)), 0);
            if (curTotal !== expTotal || t.tanggal !== gRows[0].tanggal) {
                t.tanggal = gRows[0].tanggal;
                t.program = gRows[0].program || t.program;
                t.rekening = gRows[0].rekening || t.rekening;
                t.jenis = gRows[0].jenis || t.jenis;
                t.uraian = gRows.length === 1 ? gRows[0].uraian : gRows.map(r => r.uraian).slice(0, 3).join(', ') + (gRows.length > 3 ? `, dkk (${gRows.length} item)` : '');
                t.items = gRows.map(r => typeof inferSpjItemVolumeFromRkas === 'function'
                    ? inferSpjItemVolumeFromRkas(r.uraian, r.jumlah, r.program, r.rekening)
                    : { nama: r.uraian, vol: 1, satuan: 'paket', harga: r.jumlah });
            }
        } else if (kRows && kRows.length > 0) {
            t.isKonsumsiPbj = true;
            const nextJalur = kRows.some(r => r.jalurPengadaan === 'non_siplah') ? 'non_siplah' : 'siplah';
            t.jalurPengadaan = nextJalur;
            if (nextJalur === 'non_siplah' && (!t.kategoriSiplah || /melalui\s+SIPLah/i.test(t.kategoriSiplah))) {
                t.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)';
            } else if (nextJalur === 'siplah' && t.kategoriSiplah === 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)') {
                t.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
            }
        } else if (qRows && qRows.length > 0) {
            t.isKuotaPbj = true;
            t.jalurPengadaan = qRows.some(r => r.jalurPengadaan === 'non_siplah') ? 'non_siplah' : (t.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'siplah');
        } else {
            t.jalurPengadaan = t.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'siplah';
        }
        return true;
    });
    if (transactionsClean.length > 1) {
        Object.entries(spjGroupsByKey).forEach(([mBnu, gRows]) => {
            if (seenTxBnu.has(mBnu)) return;
            const [mk, bnu] = mBnu.split('||');
            const first = gRows[0];
            seenTxBnu.add(mBnu);
            transactionsClean.push({
                id: 'tx-sync-' + mk + '-' + bnu,
                bulanKey: mk,
                jalurPengadaan: gRows.some(r => r.kategori === 'non_siplah') ? 'non_siplah' : 'siplah',
                jenis: first.jenis || 'Belanja Barang',
                noBukti: first.noBukti || bnu,
                program: first.program || '03.03.06.',
                tanggal: first.tanggal,
                sumberDana: 'Bantuan Operasional Sekolah (BOS)',
                tahapLabel: 'Tahap I',
                rekening: first.rekening,
                vendorId: 'v-1',
                uraian: gRows.length === 1 ? first.uraian : gRows.map(r => r.uraian).slice(0, 3).join(', '),
                uraianKwitansi: '',
                noUrut: String(transactionsClean.length + 1),
                kodeKategori: 'barang',
                kodeTahap: 'BOS-I',
                lamaPengerjaan: '1 Hari',
                tglPesanan: first.tanggal,
                noPesanan: `${transactionsClean.length + 1}/barang/BOS/2026`,
                tglBast: first.tanggal,
                noBast: `${transactionsClean.length + 1}//BAST/barang/BOS/2026`,
                noShp: `${transactionsClean.length + 1}//SHP/barang/BOS/2026`,
                tglKwitansi: first.tanggal,
                noKwitansi: `${transactionsClean.length + 1}/KW/BOS/2026`,
                biayaKirim: 0,
                cetakLampiranGambar: true,
                photoLayout: '2',
                photos: [],
                items: gRows.map(r => ({ nama: r.uraian, vol: 1, satuan: 'paket', harga: r.jumlah })),
                taxes: []
            });
        });
    }

    const meetingsClean = meetings.filter(m => {
        const mk = getMeetingMonthKey(m);
        const bnu = (m.nomorBnu || '').trim().toUpperCase();
        if (draftMonthsSet.has(mk) && /^BNU/i.test(bnu) && !validCatBnuSet.has(`konsumsi||${mk}||${bnu}`)) return false;
        return true;
    }).map(m => {
        const mk = getMeetingMonthKey(m);
        const bnu = (m.nomorBnu || '').trim().toUpperCase();
        const kRows = konsGroupsByKey[`${mk}||${bnu}`];
        const nextJalur = (kRows && kRows.length > 0)
            ? (kRows.some(r => r.jalurPengadaan === 'non_siplah') ? 'non_siplah' : 'siplah')
            : (m.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'siplah');
        return {
            ...m,
            jalurPengadaan: nextJalur,
            jalurManualOverride: (kRows && kRows.length > 0) ? kRows.some(r => r.jalurManualOverride === true) : Boolean(m.jalurManualOverride)
        };
    });

    const seenTrBnu = new Set();
    const transporItems = transporItemsRaw.filter(tr => {
        const mk = getTransporMonthKey(tr);
        const bnu = (tr.nomorBnu || '').trim().toUpperCase();
        const mBnu = `${mk}||${bnu}`;
        if (draftMonthsSet.has(mk) && /^BNU/i.test(bnu) && !validCatBnuSet.has(`transpor||${mBnu}`)) return false;
        if (seenTrBnu.has(mBnu)) return false;
        seenTrBnu.add(mBnu);
        return true;
    });

    // Sinkronisasi otomatis periode Honor Pembina Ekstrakurikuler dari drafts kategori 'ekskul' (5.1.02.02.01.0029)
    const ekskulByMonth = {};
    drafts.filter(d => d.kategori === 'ekskul').forEach(d => {
        const mk = getDraftMonthKey(d);
        if (!ekskulByMonth[mk]) ekskulByMonth[mk] = [];
        ekskulByMonth[mk].push(d);
    });
    const seenEksMonths = new Set();
    const ekskulPeriods = ekskulPeriodsRaw.filter(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (draftMonthsSet.has(mk) && !ekskulByMonth[mk]) return false;
        if (seenEksMonths.has(mk)) return false;
        seenEksMonths.add(mk);
        return true;
    });
    Object.keys(ekskulByMonth).sort().forEach((mk, idx) => {
        const rows = ekskulByMonth[mk];
        const first = rows[0];
        const blnTahun = formatMonthKeyLabel(mk);
        const bnuStr = Array.from(new Set(rows.map(r => (r.noBukti || '').trim().toUpperCase()).filter(Boolean))).join(' / ') || 'BNU-EKSKUL';
        const existingPer = ekskulPeriods.find(p => getHonorPeriodMonthKey(p) === mk);
        const recVol = rows.length;
        const recTarif = Number(first.jumlah) || 250000;
        const defaultRec = [{
            id: `eks-bku-${mk}-0`,
            aktif: true,
            nama: 'PEMBINA EKSTRAKURIKULER',
            nuptk: '-',
            jabatan: 'PEMBINA EKSTRAKURIKULER',
            volume: recVol,
            satuan: 'OB',
            tarif: recTarif,
            pphPersen: 0
        }];
        if (existingPer) {
            existingPer.nomorBnu = bnuStr;
            existingPer.program = first.program || existingPer.program || '03.03.13.';
            existingPer.kodeRekening = first.rekening || existingPer.kodeRekening || '5.1.02.02.01.0029';
            existingPer.bulanTahun = blnTahun;
            existingPer.bulanKey = mk;
            existingPer.tanggal = first.tanggal || existingPer.tanggal;
            existingPer.tanggalLunas = first.tanggal || existingPer.tanggalLunas;
            existingPer.uraian = `Pembayaran Honorarium Pembina Ekstrakurikuler Sekolah Bulan ${blnTahun}`;
            const curTotal = (existingPer.recipients || []).filter(r => r.aktif !== false).reduce((s, r) => s + ((Number(r.volume) || 1) * (Number(r.tarif) || 0)), 0);
            const expTotal = rows.reduce((s, r) => s + (Number(r.jumlah) || 0), 0);
            if (Array.isArray(existingPer.recipients) && existingPer.recipients.length > 0 && curTotal !== expTotal) {
                const prevOne = (existingPer.recipients || [])[0];
                existingPer.recipients = [{
                    id: prevOne?.id || `eks-bku-${mk}-0`,
                    aktif: true,
                    nama: prevOne?.nama || 'PEMBINA EKSTRAKURIKULER',
                    nuptk: prevOne?.nuptk || '-',
                    jabatan: prevOne?.jabatan || 'PEMBINA EKSTRAKURIKULER',
                    volume: recVol,
                    satuan: 'OB',
                    tarif: recTarif,
                    pphPersen: Number(prevOne?.pphPersen) || 0
                }];
            }
        } else {
            ekskulPeriods.push({
                id: `eper-bku-${mk}-${idx}`,
                bulanKey: mk,
                nomorBnu: bnuStr,
                program: first.program || '03.03.13.',
                kodeRekening: first.rekening || '5.1.02.02.01.0029',
                bulanTahun: blnTahun,
                tanggal: first.tanggal,
                tanggalLunas: first.tanggal,
                uraian: `Pembayaran Honorarium Pembina Ekstrakurikuler Sekolah Bulan ${blnTahun}`,
                recipients: defaultRec,
                schedules: [],
                photoLayout: '2',
                photos: []
            });
        }
    });
    ekskulPeriods.sort((a, b) => getHonorPeriodMonthKey(a).localeCompare(getHonorPeriodMonthKey(b)));

    let activePerIdx = typeof parsed?.activeHonorPeriodIndex === 'number' ? Math.max(0, parsed.activeHonorPeriodIndex) : 0;
    if (activePerIdx >= honorPeriods.length) activePerIdx = Math.max(0, honorPeriods.length - 1);
    const activePer = honorPeriods[activePerIdx];

    let activeTukangIdx = typeof parsed?.activeTukangPeriodIndex === 'number' ? Math.max(0, parsed.activeTukangPeriodIndex) : 0;
    if (activeTukangIdx >= tukangPeriods.length) activeTukangIdx = Math.max(0, tukangPeriods.length - 1);
    const activeTukangPer = tukangPeriods[activeTukangIdx];

    let activeEkskulIdx = typeof parsed?.activeEkskulPeriodIndex === 'number' ? Math.max(0, parsed.activeEkskulPeriodIndex) : 0;
    if (activeEkskulIdx >= ekskulPeriods.length) activeEkskulIdx = Math.max(0, ekskulPeriods.length - 1);
    const activeEkskulPer = ekskulPeriods[activeEkskulIdx];

    // Sinkronisasi otomatis listrikPeriods dari draf kategori listrik (5.1.02.02.01.0061) jika belum terisi
    const listrikPeriods = listrikPeriodsRaw.slice();
    const listrikDrafts = drafts.filter(d => d.kategori === 'listrik');
    if (listrikDrafts.length > 0) {
        const lGroups = new Map();
        listrikDrafts.forEach(d => {
            const mk = getDraftMonthKey(d);
            const bnu = String(d.noBukti || '').trim().toUpperCase();
            const gKey = `${mk}||${bnu}`;
            if (!lGroups.has(gKey)) lGroups.set(gKey, { mk, bnu, items: [] });
            lGroups.get(gKey).items.push(d);
        });
        lGroups.forEach((grp) => {
            const exists = listrikPeriods.some(p =>
                (p.bulanKey || getMonthKeyFromIso(p.tanggal || p.tanggalLunas)) === grp.mk &&
                String(p.nomorBnu || '').trim().toUpperCase() === grp.bnu
            );
            if (!exists) {
                const first = grp.items[0];
                const blnLabel = formatMonthKeyLabel(grp.mk);
                const recs = grp.items.map((it, idx) => ({
                    id: `lst-rec-${grp.mk}-${idx + 1}`,
                    aktif: true,
                    nama: grp.items.length > 1
                        ? `Tagihan Listrik PLN (Rincian ${idx + 1} — ${blnLabel})`
                        : `Tagihan Listrik PLN Bulan ${blnLabel}`,
                    nuptk: listrikConfig.idPelanggan || '-',
                    jabatan: listrikConfig.jenisLayanan || 'Pascabayar',
                    volume: 1,
                    satuan: 'Bulan',
                    tarif: Math.round(Number(it.jumlah) || 0),
                    pphPersen: 0
                }));
                listrikPeriods.push({
                    id: `lper-auto-${grp.mk}-${grp.bnu.toLowerCase()}`,
                    bulanKey: grp.mk,
                    nomorBnu: first.noBukti || grp.bnu,
                    program: first.program || '06.07.01.',
                    kodeRekening: first.rekening || '5.1.02.02.01.0061',
                    bulanTahun: blnLabel,
                    tanggal: first.tanggal || `${grp.mk}-01`,
                    tanggalLunas: first.tanggal || `${grp.mk}-01`,
                    uraian: `Pembayaran Tagihan Listrik PLN Bulan ${blnLabel}`,
                    recipients: recs,
                    strukLayout: '2',
                    strukPhotos: []
                });
            }
        });
        listrikPeriods.sort((a, b) => String(a.bulanKey || '').localeCompare(String(b.bulanKey || '')) || String(a.nomorBnu || '').localeCompare(String(b.nomorBnu || '')));
    }

    let activeKuotaIdx = typeof parsed?.activeKuotaPeriodIndex === 'number' ? Math.max(0, parsed.activeKuotaPeriodIndex) : 0;
    if (activeKuotaIdx >= kuotaPeriods.length) activeKuotaIdx = Math.max(0, kuotaPeriods.length - 1);
    const activeKuotaPer = kuotaPeriods[activeKuotaIdx];

    let activeListrikIdx = typeof parsed?.activeListrikPeriodIndex === 'number' ? Math.max(0, parsed.activeListrikPeriodIndex) : 0;
    if (activeListrikIdx >= listrikPeriods.length) activeListrikIdx = Math.max(0, listrikPeriods.length - 1);
    const activeListrikPer = listrikPeriods[activeListrikIdx];

    let activeTransporIdx = typeof parsed?.activeTransporIndex === 'number' ? Math.max(0, parsed.activeTransporIndex) : 0;
    if (activeTransporIdx >= transporItems.length) activeTransporIdx = Math.max(0, transporItems.length - 1);

    const defRkas12 = getDefaultRkas12State();
    const parsedRkas12 = (parsed && parsed.rkas12 && typeof parsed.rkas12 === 'object') ? parsed.rkas12 : {};
    const parsedRkasItems = Array.isArray(parsedRkas12.items) ? parsedRkas12.items : [];
    const rkas12Items = BOSP_12_KOMPONEN_MASTER.map(master => {
        const match = parsedRkasItems.find(it => String(it?.kode || '').padStart(2, '0') === master.kode);
        const hasCustomOp = match && Number.isFinite(Number(match.operasi));
        const hasCustomMod = match && Number.isFinite(Number(match.modal));
        return {
            kode: master.kode,
            uraian: master.uraian,
            operasi: hasCustomOp ? Math.max(0, Math.round(Number(match.operasi))) : (parsedRkasItems.length ? 0 : master.defaultOp),
            modal: hasCustomMod ? Math.max(0, Math.round(Number(match.modal))) : (parsedRkasItems.length ? 0 : master.defaultMod),
            rincian: (match && typeof match.rincian === 'string' && match.rincian.trim()) ? match.rincian : master.rincian
        };
    });
    const rkas12 = {
        tahun: String(parsedRkas12.tahun || parsed?.school?.tahun || defRkas12.tahun),
        pagu: Number.isFinite(Number(parsedRkas12.pagu)) ? Math.max(0, Math.round(Number(parsedRkas12.pagu))) : defRkas12.pagu,
        schoolNpsn: typeof parsedRkas12.schoolNpsn === 'string' ? parsedRkas12.schoolNpsn.trim() : '',
        schoolName: typeof parsedRkas12.schoolName === 'string' ? parsedRkas12.schoolName.trim() : '',
        viewMode: parsedRkas12.viewMode === 'bku' ? 'bku' : 'rkas',
        sourceLabel: typeof parsedRkas12.sourceLabel === 'string' && parsedRkas12.sourceLabel.trim() ? parsedRkas12.sourceLabel : defRkas12.sourceLabel,
        kotaTtd: typeof parsedRkas12.kotaTtd === 'string' ? parsedRkas12.kotaTtd : defRkas12.kotaTtd,
        tglDok: typeof parsedRkas12.tglDok === 'string' ? parsedRkas12.tglDok : defRkas12.tglDok,
        tglVerif: typeof parsedRkas12.tglVerif === 'string' ? parsedRkas12.tglVerif : '',
        pengawasNama: typeof parsedRkas12.pengawasNama === 'string' ? parsedRkas12.pengawasNama : '',
        pengawasNip: typeof parsedRkas12.pengawasNip === 'string' ? parsedRkas12.pengawasNip : '',
        items: rkas12Items
    };

    const defRules = typeof getDefaultCustomArkasRules === 'function' ? getDefaultCustomArkasRules() : [];
    const rawRules = Array.isArray(parsed?.customArkasRules) ? parsed.customArkasRules.filter(r => r && r.kategori) : [];
    const customArkasRules = [...rawRules];
    defRules.forEach(dr => {
        if (!customArkasRules.some(r => r.rekening === dr.rekening && String(r.keyword || '') === String(dr.keyword || ''))) {
            customArkasRules.push(dr);
        }
    });

    const curSchoolYear = String(parsed?.school?.tahun || def.school.tahun || '2026').trim();
    const rawRkasRincian = parsed?.rkasRincian;
    const hasRawRincianItems = Boolean(rawRkasRincian && typeof rawRkasRincian === 'object' && Array.isArray(rawRkasRincian.items) && rawRkasRincian.items.length > 0);
    const hasRawRincianKeg = Boolean(rawRkasRincian && typeof rawRkasRincian === 'object' && Array.isArray(rawRkasRincian.kegiatan) && rawRkasRincian.kegiatan.length > 0);
    const rkasRincian = hasRawRincianItems
        ? rawRkasRincian
        : (curSchoolYear === '2026' && typeof getDefaultRkasRincian2026 === 'function'
            ? getDefaultRkasRincian2026()
            : { tahun: curSchoolYear, pagu: hasRawRincianKeg ? (Number(rawRkasRincian.pagu) || rkas12.pagu || 0) : (rkas12.pagu || 0), sourceLabel: `Belum ada Rincian Kertas Kerja TA ${curSchoolYear}`, hasMonthlyColumns: false, monthlyTargets: rawRkasRincian?.monthlyTargets || {}, kegiatan: [], items: [] });
    const rawWs = (parsed?.fiscalWorkspaces && typeof parsed.fiscalWorkspaces === 'object') ? parsed.fiscalWorkspaces : {};
    const fiscalWorkspaces = { ...rawWs };

    if (!fiscalWorkspaces['2027'] && typeof createEmptyFiscalWorkspace === 'function') {
        fiscalWorkspaces['2027'] = createEmptyFiscalWorkspace('2027', 'Kertas Kerja BOSP Reguler 2027', 'Draf', 'Ajukan pengesahan sebelum 31 Des 2027');
    }
    const maintPkgs = Array.isArray(parsed?.maintenancePackages) ? parsed.maintenancePackages : [];
    const activeMaintIdx = typeof parsed?.activeMaintPkgIndex === 'number' ? Math.max(0, Math.min(parsed.activeMaintPkgIndex, Math.max(0, maintPkgs.length - 1))) : 0;
    const activeMaintSheet = ['master', 'rekap', 'barjas', 'modal', 'tukang', 'spk', 'foto'].includes(parsed?.activeMaintSheet)
        ? parsed.activeMaintSheet
        : (parsed?.activeMaintSheet === 'hadir' ? 'tukang' : 'master');
    if (curSchoolYear === '2026') {
        fiscalWorkspaces['2026'] = {
            year: '2026',
            title: fiscalWorkspaces['2026']?.title || 'RKAS BOSP Reguler 2026',
            statusBadge: fiscalWorkspaces['2026']?.statusBadge || 'Sudah Disahkan',
            subtitle: fiscalWorkspaces['2026']?.subtitle || 'Ver. Pergeseran - 22 Sep 2026',
            activeMonth: isOldSampleOnly ? 'all' : (parsed?.activeMonth || 'all'),
            _isActiveRef: true
        };
    } else {
        fiscalWorkspaces[curSchoolYear] = {
            year: curSchoolYear,
            title: fiscalWorkspaces[curSchoolYear]?.title || (Number(curSchoolYear) >= 2027 ? `Kertas Kerja BOSP Reguler ${curSchoolYear}` : `RKAS BOSP Reguler ${curSchoolYear}`),
            statusBadge: fiscalWorkspaces[curSchoolYear]?.statusBadge || (Number(curSchoolYear) >= 2027 ? 'Draf' : 'Sudah Disahkan'),
            subtitle: fiscalWorkspaces[curSchoolYear]?.subtitle || (Number(curSchoolYear) >= 2027 ? `Ajukan pengesahan sebelum 31 Des ${curSchoolYear}` : `Ver. Pergeseran - ${curSchoolYear}`),
            activeMonth: parsed?.activeMonth || 'all',
            _isActiveRef: true
        };
        if (!fiscalWorkspaces['2026'] || !Array.isArray(fiscalWorkspaces['2026'].drafts) || fiscalWorkspaces['2026'].drafts.length === 0) {
            const preserved2026Listrik = Array.isArray(fiscalWorkspaces['2026']?.listrikPeriods)
                ? JSON.parse(JSON.stringify(fiscalWorkspaces['2026'].listrikPeriods))
                : [];
            fiscalWorkspaces['2026'] = {
                year: '2026',
                title: 'RKAS BOSP Reguler 2026',
                statusBadge: 'Sudah Disahkan',
                subtitle: 'Ver. Pergeseran - 22 Sep 2026',
                activeMonth: 'all',
                drafts: typeof getSampleBkuTahunan2026Drafts === 'function' ? getSampleBkuTahunan2026Drafts() : def.drafts,
                bkuLedger: typeof getSampleBkuTahunan2026Ledger === 'function' ? getSampleBkuTahunan2026Ledger() : def.bkuLedger,
                transactions: def.transactions, meetings: def.meetings,
                honorPeriods: def.honorPeriods, tukangPeriods: def.tukangPeriods,
                ekskulPeriods: def.ekskulPeriods, kuotaPeriods: def.kuotaPeriods,
                listrikPeriods: preserved2026Listrik,
                transporItems: def.transporItems, maintenancePackages: [], rkas12: getDefaultRkas12State()
            };
        }
    }

    // Auto-heal isolasi lintas tahun (dijalankan SETELAH seluruh workspace terbentuk agar tidak tertimpa):
    // Jika ada periode listrik dari tahun lain (mis. 2026) terbawa ke tahun kosong (mis. 2027),
    // gabungkan (merge) secara aman ke workspace tahun asalnya — hanya hapus dari tahun aktif setelah tujuan benar-benar menyimpannya.
    let finalListrikPeriods = listrikPeriods;
    if (drafts.length === 0 && listrikPeriods.length > 0) {
        const kept = [];
        const leakedByYr = {};
        listrikPeriods.forEach(p => {
            const pYr = String(p?.bulanKey || p?.tanggal || p?.tanggalLunas || '').slice(0, 4);
            if (/^20\d{2}$/.test(pYr) && pYr !== curSchoolYear) {
                if (!leakedByYr[pYr]) leakedByYr[pYr] = [];
                leakedByYr[pYr].push(p);
            } else {
                kept.push(p);
            }
        });
        const listrikPeriodKey = (p) => {
            const mk = String(p?.bulanKey || '').trim();
            const bnu = String(p?.nomorBnu || '').trim().toUpperCase();
            return (mk || bnu) ? `${mk}||${bnu}` : String(p?.id || '');
        };
        Object.entries(leakedByYr).forEach(([ly, items]) => {
            let destWs = fiscalWorkspaces[ly];
            if ((!destWs || typeof destWs !== 'object') && typeof createEmptyFiscalWorkspace === 'function') {
                destWs = createEmptyFiscalWorkspace(ly);
            }
            if (destWs && typeof destWs === 'object' && !destWs._isActiveRef) {
                const existing = Array.isArray(destWs.listrikPeriods) ? JSON.parse(JSON.stringify(destWs.listrikPeriods)) : [];
                const idxByKey = new Map();
                existing.forEach((ep, idx) => {
                    const k = listrikPeriodKey(ep);
                    if (k) idxByKey.set(k, idx);
                });
                items.forEach(item => {
                    const cloned = JSON.parse(JSON.stringify(item));
                    const k = listrikPeriodKey(cloned);
                    if (k && idxByKey.has(k)) {
                        const exIdx = idxByKey.get(k);
                        const exPhotos = Array.isArray(existing[exIdx]?.strukPhotos) ? existing[exIdx].strukPhotos.length : 0;
                        const inPhotos = Array.isArray(cloned?.strukPhotos) ? cloned.strukPhotos.length : 0;
                        if (inPhotos > exPhotos) existing[exIdx] = cloned;
                    } else {
                        existing.push(cloned);
                        if (k) idxByKey.set(k, existing.length - 1);
                    }
                });
                existing.sort((a, b) => String(a.bulanKey || '').localeCompare(String(b.bulanKey || '')) || String(a.nomorBnu || '').localeCompare(String(b.nomorBnu || '')));
                fiscalWorkspaces[ly] = { ...destWs, listrikPeriods: existing };
            } else {
                // Pertahankan di tahun aktif bila workspace tujuan gagal dipersiapkan agar foto/data tidak pernah hilang
                items.forEach(item => kept.push(item));
            }
        });
        finalListrikPeriods = kept;
        if (activeListrikIdx >= finalListrikPeriods.length) activeListrikIdx = Math.max(0, finalListrikPeriods.length - 1);
    }
    const finalActiveListrikPer = finalListrikPeriods[activeListrikIdx];

    // Auto-heal RKAS 12 Komponen pada tahun baru (non-2026) yang kosong HANYA bila masih 100% identik dengan seed 2026 (bukan edit manual)
    const isActiveYearInherited2026Rkas = curSchoolYear !== '2026'
        && drafts.length === 0
        && rkasRincian.items.length === 0
        && (typeof isUntouchedDefault2026Rkas12 === 'function' ? isUntouchedDefault2026Rkas12(rkas12) : false);
    const finalRkas12 = isActiveYearInherited2026Rkas && typeof getEmptyRkas12State === 'function'
        ? getEmptyRkas12State(curSchoolYear)
        : rkas12;
    const finalRkasRincian = (curSchoolYear !== '2026' && rkasRincian.items.length === 0 && (rkasRincian.kegiatan || []).length === 0 && (Number(finalRkas12.pagu) || 0) === 0)
        ? { ...rkasRincian, pagu: 0 }
        : rkasRincian;

    // Pastikan workspace non-aktif non-2026 yang kosong juga tidak menyimpan seed 2026 bawaan (tetap menjaga edit manual)
    Object.keys(fiscalWorkspaces).forEach(wk => {
        const w = fiscalWorkspaces[wk];
        if (!w || typeof w !== 'object' || w._isActiveRef || wk === curSchoolYear || wk === '2026') return;
        const wDrafts = Array.isArray(w.drafts) ? w.drafts : [];
        const wRinc = Array.isArray(w.rkasRincian?.items) ? w.rkasRincian.items : [];
        const wKeg = Array.isArray(w.rkasRincian?.kegiatan) ? w.rkasRincian.kegiatan : [];
        let updatedWs = w;
        if (wDrafts.length === 0 && wRinc.length === 0 && typeof isUntouchedDefault2026Rkas12 === 'function' && isUntouchedDefault2026Rkas12(w.rkas12)) {
            if (typeof getEmptyRkas12State === 'function') {
                updatedWs = { ...updatedWs, rkas12: getEmptyRkas12State(wk) };
            }
        }
        if (wDrafts.length === 0 && wRinc.length === 0 && wKeg.length === 0 && (Number(updatedWs.rkas12?.pagu) || 0) === 0 && (Number(updatedWs.rkasRincian?.pagu) || 0) > 0) {
            updatedWs = { ...updatedWs, rkasRincian: { ...updatedWs.rkasRincian, pagu: 0 } };
        }
        if (updatedWs !== w) fiscalWorkspaces[wk] = updatedWs;
    });

    return {
        _isDefaultSeed: parsed?._isDefaultSeed === true,
        _diskSavedAt: Number(parsed?._diskSavedAt) || (typeof parsed?._diskSavedAt === 'string' ? (Date.parse(parsed._diskSavedAt) || 0) : 0),
        paperSize: PAPER_DIMENSIONS[parsed?.paperSize] ? parsed.paperSize : 'F4',
        activeMonth: (isOldSampleOnly ? 'all' : (parsed?.activeMonth || 'all')),
        activeTxIndex: typeof parsed?.activeTxIndex === 'number' ? Math.max(0, Math.min(parsed.activeTxIndex, Math.max(0, transactionsClean.length - 1))) : 0,
        activeSpjSheet: (() => {
            const rawS = String(parsed?.activeSpjSheet || 'utama');
            const validSiplah = ['utama', 'workplan', 'pembandingan', 'negosiasi', 'sp', 'pemeriksaan', 'bast'];
            if (validSiplah.includes(rawS)) return rawS;
            if (rawS === 'shp' || rawS === 'gambar') return 'pemeriksaan';
            return 'utama';
        })(),
        activeMeetingIndex: typeof parsed?.activeMeetingIndex === 'number' ? Math.max(0, Math.min(parsed.activeMeetingIndex, Math.max(0, meetingsClean.length - 1))) : 0,
        activeKonsumsiSheet: ['master', 'surat', 'hadir', 'konsumsi', 'resume', 'foto'].includes(parsed?.activeKonsumsiSheet) ? parsed.activeKonsumsiSheet : 'master',
        activeHonorMode: ['guru', 'tukang', 'ekskul', 'kuota', 'listrik'].includes(parsed?.activeHonorMode) ? parsed.activeHonorMode : 'guru',
        activeHonorPeriodIndex: activePerIdx,
        activeTukangPeriodIndex: activeTukangIdx,
        activeEkskulPeriodIndex: activeEkskulIdx,
        activeKuotaPeriodIndex: activeKuotaIdx,
        activeListrikPeriodIndex: activeListrikIdx,
        activeHonorSheet: ['master', 'daftar', 'sk_honor', 'sk', 'jadwal', 'foto', 'sertifikat', 'struk_listrik'].includes(parsed?.activeHonorSheet) ? parsed.activeHonorSheet : (parsed?.activeHonorSheet === 'kwitansi' ? 'daftar' : 'master'),
        activeTransporIndex: activeTransporIdx,
        activeTransporSheet: ['master', 'bukti', 'spt', 'sppd', 'visum'].includes(parsed?.activeTransporSheet) ? parsed.activeTransporSheet : (parsed?.activeTransporSheet === 'kwitansi' ? 'bukti' : 'master'),
        transporConfig: { ...def.transporConfig, ...(parsed?.transporConfig || {}) },
        layout: {
            konsumsi: {
                printMode: parsedLayout.konsumsi?.printMode === 'gabung' ? 'gabung' : 'pisah',
                hadir: { ...defLayout.konsumsi.hadir, ...(parsedLayout.konsumsi?.hadir || {}) },
                kegiatan: { ...defLayout.konsumsi.kegiatan, ...(parsedLayout.konsumsi?.kegiatan || {}) },
                resume: { ...defLayout.konsumsi.resume, ...(parsedLayout.konsumsi?.resume || {}) }
            },
            honor: {
                daftar: { ...defLayout.honor.daftar, ...(parsedLayout.honor?.daftar || {}) },
                kwitansi: { ...defLayout.honor.kwitansi, ...(parsedLayout.honor?.kwitansi || {}) },
                rekap: { ...defLayout.honor.rekap, ...(parsedLayout.honor?.rekap || {}) }
            }
        },
        school: (() => {
            const mergedSchool = { ...def.school, ...(parsed?.school || {}) };
            if (typeof mergedSchool.instansi === 'string') {
                mergedSchool.instansi = normalizeKopInstansiText(mergedSchool.instansi);
            }
            return mergedSchool;
        })(),
        employees: (Array.isArray(parsed?.employees) ? parsed.employees : def.employees).map(e => normalizeEmployeeRecord(e, { ...def.school, ...(parsed?.school || {}) })),
        ekskulTrainers: (Array.isArray(parsed?.ekskulTrainers) ? parsed.ekskulTrainers : []).map((t, idx) => normalizeEkskulTrainerRecord(t, idx)),
        vendors: (Array.isArray(parsed?.vendors) ? parsed.vendors : def.vendors).map(v => {
            const nm = String(v?.nama || '');
            const autoJenis = /^(CV\.?|PT\.?|UD\.?|FIRMA|KOPERASI|YAYASAN|PD\.?)\b/i.test(nm.trim()) ? 'Badan Usaha' : 'Perorangan';
            return {
                ...v,
                jenisPenyedia: v?.jenisPenyedia === 'Badan Usaha' || v?.jenisPenyedia === 'Perorangan' ? v.jenisPenyedia : autoJenis,
                linkSiplah: typeof v?.linkSiplah === 'string' ? v.linkSiplah : ''
            };
        }),
        drafts,
        bkuLedger,
        transactions: transactionsClean,
        meetings: meetingsClean,
        honorPeriods,
        honorRecipients: activePer && Array.isArray(activePer.recipients) ? JSON.parse(JSON.stringify(activePer.recipients)) : (honorPeriods.length === 0 ? [] : baseRecipients),
        tukangPeriods,
        tukangRecipients: activeTukangPer && Array.isArray(activeTukangPer.recipients) ? JSON.parse(JSON.stringify(activeTukangPer.recipients)) : (tukangPeriods.length === 0 ? [] : baseTukangRecs),
        ekskulPeriods,
        ekskulRecipients: activeEkskulPer && Array.isArray(activeEkskulPer.recipients) ? JSON.parse(JSON.stringify(activeEkskulPer.recipients)) : (ekskulPeriods.length === 0 ? [] : baseEkskulRecs),
        kuotaPeriods,
        kuotaRecipients: activeKuotaPer && Array.isArray(activeKuotaPer.recipients) ? JSON.parse(JSON.stringify(activeKuotaPer.recipients)) : (kuotaPeriods.length === 0 ? [] : baseKuotaRecs),
        listrikConfig,
        listrikPeriods: finalListrikPeriods,
        listrikRecipients: finalActiveListrikPer && Array.isArray(finalActiveListrikPer.recipients) ? JSON.parse(JSON.stringify(finalActiveListrikPer.recipients)) : (finalListrikPeriods.length === 0 ? [] : baseListrikRecs),
        transporItems,
        maintenancePackages: maintPkgs,
        activeMaintPkgIndex: activeMaintIdx,
        activeMaintSheet,
        rkas12: finalRkas12,
        rkasRincian: finalRkasRincian,
        bkuSchoolMeta: (() => {
            const rawMeta = (parsed?.bkuSchoolMeta && typeof parsed.bkuSchoolMeta === 'object') ? parsed.bkuSchoolMeta : {};
            const scMerged = { ...def.school, ...(parsed?.school || {}) };
            return {
                npsn: String(rawMeta.npsn || scMerged.npsn || '').trim(),
                sekolah: String(rawMeta.sekolah || scMerged.sekolah || '').trim(),
                tahun: String(rawMeta.tahun || scMerged.tahun || '2026').trim()
            };
        })(),
        konsumsiTarifConfig,
        pajakItems: parsedPajakItems.map(it => ({
            ...it,
            tanggalNtpn: typeof it?.tanggalNtpn === 'string' ? it.tanggalNtpn : (it?.tanggalBayar || '')
        })),
        pajakConfig: (() => {
            const merged = { ...def.pajakConfig, ...(parsed?.pajakConfig || {}) };
            if (typeof merged.jenjang !== 'string') merged.jenjang = '';
            if (typeof merged.bulkDateIso !== 'string') merged.bulkDateIso = '';
            if (!['register', 'bakas', 'pengaduan', 'kritik'].includes(merged.buku_jenisBuku)) {
                merged.buku_jenisBuku = 'register';
            }
            if (!['BOS REGULER', 'SILPA REGULER', 'BOS KINERJA'].includes(merged.buku_sumberDana)) {
                merged.buku_sumberDana = 'BOS REGULER';
            }
            if (typeof merged.buku_skKepsek !== 'string') merged.buku_skKepsek = '';
            if (typeof merged.buku_skBendahara !== 'string') merged.buku_skBendahara = '';
            if (typeof merged.buku_tglTutupCustom !== 'string') merged.buku_tglTutupCustom = '';
            if (typeof merged.buku_capNihil !== 'boolean') merged.buku_capNihil = true;
            if (!parsed?.pajakConfig?._emptyDefaultV2) {
                merged.tampilBulanKosong = false;
                merged._emptyDefaultV2 = true;
            }
            return merged;
        })(),
        honorSkConfig: (() => {
            const scMerged = { ...def.school, ...(parsed?.school || {}) };
            const yr = String(scMerged.tahun || '2026').slice(0, 4) || '2026';
            const defSk = typeof _getDefaultHonorSkConfigObj === 'function'
                ? _getDefaultHonorSkConfigObj(yr)
                : { activeRecipientKey: '', tanggalIso: `${yr}-01-02`, masaBerlakuSampaiIso: `${yr}-12-31`, nomorPrefix: '814.1', kepsekTtl: '', fontSizePt: 11, showPihakKeduaSig: false, profiles: {} };
            const raw = (parsed?.honorSkConfig && typeof parsed.honorSkConfig === 'object') ? parsed.honorSkConfig : {};
            const normEmps = (Array.isArray(parsed?.employees) ? parsed.employees : def.employees).map(e => normalizeEmployeeRecord(e, scMerged));
            const validHonorerKeys = new Set();
            const validHonorerIds = new Set();
            normEmps.forEach(e => {
                if (String(e?.statusKepegawaian || '').trim() !== 'Honorer') return;
                const k = String(e?.nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
                if (k) validHonorerKeys.add(k);
                if (e?.id) validHonorerIds.add(String(e.id).trim());
            });
            const cleanProfiles = {};
            const rawProfiles = (raw.profiles && typeof raw.profiles === 'object') ? raw.profiles : {};
            Object.keys(rawProfiles).forEach(k => {
                const p = rawProfiles[k];
                if (!p || typeof p !== 'object') return;
                const normK = String(k || '').replace(/\s+/g, ' ').trim().toUpperCase();
                const pId = String(p.employeeId || '').trim();
                if (validHonorerKeys.has(normK) || (pId && validHonorerIds.has(pId))) {
                    cleanProfiles[normK] = p;
                }
            });
            const activeKey = validHonorerKeys.has(String(raw.activeRecipientKey || '').trim().toUpperCase())
                ? String(raw.activeRecipientKey || '').trim().toUpperCase()
                : (Array.from(validHonorerKeys)[0] || '');
            return {
                ...defSk,
                ...raw,
                activeRecipientKey: activeKey,
                profiles: cleanProfiles
            };
        })(),
        schoolSiplahPrefs,
        customArkasRules,
        completedBnuKeys: (() => {
            const src = (parsed?.completedBnuKeys && typeof parsed.completedBnuKeys === 'object' && !Array.isArray(parsed.completedBnuKeys))
                ? parsed.completedBnuKeys
                : {};
            const out = {};
            Object.keys(src).forEach(k => {
                const raw = String(k || '').trim();
                const parts = raw.split('::');
                const cleanKey = parts.length >= 2
                    ? `${parts[0].trim()}::${parts.slice(1).join('::').trim().toUpperCase()}`
                    : raw.toUpperCase();
                if (!cleanKey || !src[k]) return;
                const v = src[k];
                out[cleanKey] = (typeof v === 'object')
                    ? { doneAt: Number(v.doneAt) || Date.now(), source: String(v.source || 'print') }
                    : { doneAt: Date.now(), source: 'print' };
            });
            return out;
        })(),
        fiscalWorkspaces
    };
}

const secVaultRuntime = {
    unlocked: false,
    dekKey: null,
    isWriting: false,
    pendingPlaintext: null,
    writePromise: Promise.resolve(),
    idleTimer: null,
    lastActivityTs: 0,
    idleListenersAttached: false,
    cooldownInterval: null,
    modalMode: null,
    pendingRestorePayload: null
};

function loadState() {
    try {
        const secMeta = JSON.parse(localStorage.getItem(SEC_META_KEY) || 'null');
        if (secMeta && secMeta.enabled) return getDefaultState();
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return getDefaultState();
        const parsed = JSON.parse(raw);
        if (parsed && parsed.__encrypted === true) return getDefaultState();
        return sanitizeState(parsed);
    } catch (e) {
        return getDefaultState();
    }
}

function loadAiConfig() {
    const fallback = { mode: 'offline', provider: 'gemini', model: 'gemini-4-hydrogen', apiKey: '', endpoint: 'http://localhost:11434/v1/chat/completions' };
    try {
        const raw = localStorage.getItem(AI_CONFIG_KEY);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        if (typeof sanitizeAiConfigObject === 'function') return sanitizeAiConfigObject(parsed);
        return {
            mode: parsed.mode === 'auto' ? 'auto' : 'offline',
            provider: ['gemini', 'openai_compat'].includes(parsed.provider) ? parsed.provider : 'gemini',
            model: parsed.model || 'gemini-4-hydrogen',
            apiKey: parsed.apiKey || '',
            endpoint: parsed.endpoint || fallback.endpoint
        };
    } catch (e) {
        return fallback;
    }
}

let appState = null;
appState = loadState();
let aiConfig = loadAiConfig();
let selectedBkuFile = null;
let editingTxId = null;
let editingVendorId = null;
let formItems = [];
let formTaxes = [];
let activePrintDocType = 'kwitansi';
let editingResumeMtgId = null;
let currentPrintPayload = { html: '', orientation: 'portrait', title: 'Dokumen SPJ' };
let currentKonsumsiBatchPages = [];
let currentHonorBatchPages = [];
let konsArkasCandidates = [];
let importRecTarget = 'guru';

function buildPersistableState(src = appState) {
    if (!src || typeof src !== 'object') return src;
    const curYear = String(src.school?.tahun || '2026').trim();
    const out = { ...src };
    if (src.fiscalWorkspaces && typeof src.fiscalWorkspaces === 'object') {
        const nextWs = {};
        Object.keys(src.fiscalWorkspaces).forEach(yr => {
            const w = src.fiscalWorkspaces[yr];
            if (!w || typeof w !== 'object') return;
            if (yr === curYear) {
                nextWs[yr] = {
                    year: yr,
                    title: w.title || (Number(yr) >= 2027 ? `Kertas Kerja BOSP Reguler ${yr}` : `RKAS BOSP Reguler ${yr}`),
                    statusBadge: w.statusBadge || (Number(yr) >= 2027 ? 'Draf' : 'Sudah Disahkan'),
                    subtitle: w.subtitle || '',
                    activeMonth: src.activeMonth || w.activeMonth || 'all',
                    _isActiveRef: true
                };
            } else {
                nextWs[yr] = w;
            }
        });
        out.fiscalWorkspaces = nextWs;
    }
    return out;
}

function serializeAppStateForStorage(src = appState) {
    return JSON.stringify(buildPersistableState(src));
}

// ==================== PERLINDUNGAN KELENGKAPAN DATA & ANTI-RESET ====================
function computeStateRichness(obj) {
    if (!obj || typeof obj !== 'object') {
        return { isDefaultSeed: true, logoCount: 0, empCount: 0, customEmpDetails: 0, vendorCount: 0, draftCount: 0, txCount: 0, photoCount: 0, ntpnCount: 0, score: 0 };
    }
    const sc = obj.school || {};
    const hasLogoKiri = Boolean(String(sc.logoKiri || '').trim());
    const hasLogoKanan = Boolean(String(sc.logoKanan || '').trim());
    const logoCount = (hasLogoKiri ? 1 : 0) + (hasLogoKanan ? 1 : 0);
    const emps = Array.isArray(obj.employees) ? obj.employees : [];
    const customEmpDetails = emps.reduce((acc, e) => {
        return acc + (String(e?.ttl || '').trim() ? 1 : 0) + (String(e?.alamat || '').trim() ? 1 : 0) + (String(e?.tugasMengajar || '').trim() ? 1 : 0);
    }, 0);
    const vendors = Array.isArray(obj.vendors) ? obj.vendors : [];
    const drafts = Array.isArray(obj.drafts) ? obj.drafts : [];
    const txs = Array.isArray(obj.transactions) ? obj.transactions : [];
    let photoCount = 0;
    txs.forEach(t => {
        if (Array.isArray(t?.photos)) photoCount += t.photos.length;
        if (t?.pembandingan?.p1?.gambar) photoCount++;
        if (t?.pembandingan?.p2?.gambar) photoCount++;
    });
    (Array.isArray(obj.meetings) ? obj.meetings : []).forEach(m => {
        (Array.isArray(m?.photoGrid) ? m.photoGrid : []).forEach(sl => {
            if (sl && String(sl.dataUrl || '').trim()) photoCount++;
        });
    });
    (Array.isArray(obj.ekskulPeriods) ? obj.ekskulPeriods : []).forEach(p => {
        if (Array.isArray(p?.photos)) photoCount += p.photos.length;
        if (Array.isArray(p?.certificates)) photoCount += p.certificates.length;
    });
    (Array.isArray(obj.listrikPeriods) ? obj.listrikPeriods : []).forEach(p => {
        if (Array.isArray(p?.strukPhotos)) photoCount += p.strukPhotos.length;
    });
    (Array.isArray(obj.maintenancePackages) ? obj.maintenancePackages : []).forEach(pkg => {
        if (Array.isArray(pkg?.photos)) photoCount += pkg.photos.length;
    });
    (Array.isArray(obj.transporItems) ? obj.transporItems : []).forEach(tr => {
        if (String(tr?.visumStamp || '').trim()) photoCount++;
        (Array.isArray(tr?.sppdTrips) ? tr.sppdTrips : []).forEach(st => {
            if (String(st?.visumStamp || '').trim()) photoCount++;
        });
    });
    const ntpnCount = (Array.isArray(obj.pajakItems) ? obj.pajakItems : []).filter(p => String(p?.ntpn || '').trim().length >= 6).length;
    const completedCount = (obj.completedBnuKeys && typeof obj.completedBnuKeys === 'object') ? Object.keys(obj.completedBnuKeys).length : 0;
    const otherWsHasData = Object.values(obj.fiscalWorkspaces || {}).some(w => w && !w._isActiveRef && ((Array.isArray(w.drafts) && w.drafts.length > 0) || (Array.isArray(w.transactions) && w.transactions.length > 0)));
    const isDefaultSeed = obj._isDefaultSeed === true || (
        !otherWsHasData &&
        String(sc.tahun || '2026') === '2026' &&
        logoCount === 0 &&
        emps.length <= 10 &&
        vendors.length <= 3 &&
        photoCount === 0 &&
        ntpnCount === 0 &&
        completedCount === 0 &&
        String(sc.sumberDana || '') === 'Bantuan Operasional Sekolah (BOS)' &&
        Number(sc.logoOffset ?? 4) === 4 &&
        txs.length <= 1
    );
    const score = (logoCount * 60) + (Math.max(0, emps.length - 10) * 35) + (Math.max(0, vendors.length - 3) * 35) + (customEmpDetails * 2) + (photoCount * 20) + (ntpnCount * 10) + (completedCount * 5) + (txs.length * 2) + (drafts.length > 0 ? 10 : 0);
    return { isDefaultSeed, logoCount, empCount: emps.length, customEmpDetails, vendorCount: vendors.length, draftCount: drafts.length, txCount: txs.length, photoCount, ntpnCount, completedCount, score };
}

// ==================== STATUS CEKLIS PERMANEN BNU (TERSIMPAN DI DATABASE) ====================
function normalizeBnuCompletedKey(bulanKey, noBukti) {
    const bnu = String(noBukti || '').trim().toUpperCase();
    const mk = String(bulanKey || '').trim();
    if (!bnu) return '';
    return mk ? `${mk}::${bnu}` : bnu;
}

function isBnuCompleted(bulanKey, noBukti) {
    const map = appState?.completedBnuKeys;
    if (!map || typeof map !== 'object') return false;
    const exact = normalizeBnuCompletedKey(bulanKey, noBukti);
    if (exact && map[exact]) return true;
    const bnuOnly = String(noBukti || '').trim().toUpperCase();
    if (!bulanKey && bnuOnly) {
        return Object.keys(map).some(k => k === bnuOnly || k.endsWith(`::${bnuOnly}`));
    }
    return false;
}

function markBnuCompletedList(entries, source = 'print') {
    if (!appState || !Array.isArray(entries) || entries.length === 0) return [];
    if (!appState.completedBnuKeys || typeof appState.completedBnuKeys !== 'object') {
        appState.completedBnuKeys = {};
    }
    const marked = [];
    const now = Date.now();
    entries.forEach(item => {
        const key = normalizeBnuCompletedKey(item?.bulanKey, item?.noBukti);
        if (!key) return;
        appState.completedBnuKeys[key] = { doneAt: now, source };
        marked.push(key);
    });
    if (marked.length > 0) {
        saveState({ immediate: true });
        if (typeof renderDraftsTable === 'function') {
            try { renderDraftsTable(); } catch (e) {}
        }
        if (typeof renderAuditKelengkapanBnuView === 'function') {
            try { renderAuditKelengkapanBnuView(); } catch (e) {}
        }
    }
    return marked;
}

function toggleBnuCompletedStatus(bulanKey, noBukti) {
    if (!appState) return false;
    if (!appState.completedBnuKeys || typeof appState.completedBnuKeys !== 'object') {
        appState.completedBnuKeys = {};
    }
    const key = normalizeBnuCompletedKey(bulanKey, noBukti);
    const bnu = String(noBukti || '').trim().toUpperCase();
    if (!key) return false;
    let isNowDone = false;
    if (appState.completedBnuKeys[key]) {
        delete appState.completedBnuKeys[key];
        isNowDone = false;
        if (typeof toast === 'function') toast(`Tanda selesai ${bnu} dibatalkan.`, 'info');
    } else {
        appState.completedBnuKeys[key] = { doneAt: Date.now(), source: 'manual' };
        isNowDone = true;
        if (typeof toast === 'function') toast(`${bnu} ditandai selesai dikerjakan (tersimpan permanen).`, 'success');
    }
    saveState({ immediate: true });
    if (typeof renderDraftsTable === 'function') {
        try { renderDraftsTable(); } catch (e) {}
    }
    if (typeof renderAuditKelengkapanBnuView === 'function') {
        try { renderAuditKelengkapanBnuView(); } catch (e) {}
    }
    return isNowDone;
}

function autoMarkCompletedBnuFromPrint(htmlContent = '', title = '') {
    const tStr = String(title || '');
    if (/checklist_kelengkapan_bnu|rekap_pajak|laporan_realisasi|buku_pembantu|12_komponen|rkas_12|sisa_rkas|sk_honor/i.test(tStr)) {
        return [];
    }
    const isVis = (id) => {
        if (typeof document === 'undefined') return false;
        const el = document.getElementById(id);
        return Boolean(el && !el.classList.contains('hidden'));
    };
    const collected = [];
    const seen = new Set();
    const pushEntry = (mk, bnu) => {
        const cleanBnu = String(bnu || '').trim().toUpperCase();
        if (!cleanBnu || cleanBnu === '-' || cleanBnu === 'PAJAK') return;
        let resolvedMk = String(mk || '').trim();
        if (!resolvedMk || resolvedMk === 'all') {
            const matchDraft = (appState?.drafts || []).find(d => String(d?.noBukti || '').trim().toUpperCase() === cleanBnu);
            resolvedMk = matchDraft ? (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(matchDraft) : (matchDraft.bulanKey || '')) : '';
        }
        const key = normalizeBnuCompletedKey(resolvedMk, cleanBnu);
        if (!key || seen.has(key)) return;
        seen.add(key);
        collected.push({ bulanKey: resolvedMk, noBukti: cleanBnu });
    };

    // 1. Batch Konsumsi
    if (isVis('modal-konsumsi-batch') || /cetak banyak konsumsi/i.test(tStr)) {
        const fromIdx = parseInt(document.getElementById('kbatch-from')?.value, 10);
        const toIdx = parseInt(document.getElementById('kbatch-to')?.value, 10);
        if (Number.isFinite(fromIdx) && Number.isFinite(toIdx)) {
            const lo = Math.min(fromIdx, toIdx);
            const hi = Math.max(fromIdx, toIdx);
            const list = typeof buildUnifiedKonsumsiGroups === 'function'
                ? buildUnifiedKonsumsiGroups().map(g => g.primary)
                : (typeof getFilteredMeetings === 'function' ? getFilteredMeetings() : []);
            for (let i = lo; i <= hi; i++) {
                const m = list[i];
                if (m?.nomorBnu) pushEntry(typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(m) : m.bulanKey, m.nomorBnu);
            }
        }
    }

    // 2. Batch Honor / Tukang / Ekskul / Kuota
    if (isVis('modal-honor-batch') || /cetak banyak (honor|upah tukang|pulsa)/i.test(tStr)) {
        const fromIdx = parseInt(document.getElementById('hbatch-from')?.value, 10);
        const toIdx = parseInt(document.getElementById('hbatch-to')?.value, 10);
        if (typeof getPayModeConfig === 'function' && typeof getFilteredPeriodsByMode === 'function' && Number.isFinite(fromIdx) && Number.isFinite(toIdx)) {
            const cfg = getPayModeConfig();
            const lo = Math.min(fromIdx, toIdx);
            const hi = Math.max(fromIdx, toIdx);
            const list = getFilteredPeriodsByMode(cfg.mode);
            for (let i = lo; i <= hi; i++) {
                const per = list[i];
                if (per?.nomorBnu) pushEntry(typeof getHonorPeriodMonthKey === 'function' ? getHonorPeriodMonthKey(per) : per.bulanKey, per.nomorBnu);
            }
        }
    }

    // 3. Modul aktif (Cetak Lembar Ini / Cetak Paket)
    if (collected.length === 0) {
        if (isVis('mod-spj') && isVis('spj-pane-transaksi') && typeof getActiveTransaction === 'function') {
            const tx = getActiveTransaction();
            if (tx?.noBukti) pushEntry(typeof getTxMonthKey === 'function' ? getTxMonthKey(tx) : tx.bulanKey, tx.noBukti);
        } else if (isVis('mod-konsumsi') && typeof getActiveMeeting === 'function') {
            const m = getActiveMeeting();
            if (m?.nomorBnu) pushEntry(typeof getMeetingMonthKey === 'function' ? getMeetingMonthKey(m) : m.bulanKey, m.nomorBnu);
        } else if (isVis('mod-honor') && typeof getPayModeConfig === 'function' && typeof getActivePeriodByMode === 'function') {
            const cfg = getPayModeConfig();
            const per = getActivePeriodByMode(cfg.mode);
            if (per?.nomorBnu) pushEntry(typeof getHonorPeriodMonthKey === 'function' ? getHonorPeriodMonthKey(per) : per.bulanKey, per.nomorBnu);
        } else if (isVis('mod-transpor') && typeof getActiveTranspor === 'function') {
            const tr = getActiveTranspor();
            if (tr?.noBukti) pushEntry(typeof getTransporMonthKey === 'function' ? getTransporMonthKey(tr) : tr.bulanKey, tr.noBukti);
        } else if (isVis('mod-pemeliharaan') && typeof getActiveMaintPkg === 'function') {
            const pkg = getActiveMaintPkg();
            if (pkg?.noBukti) pushEntry(pkg.bulanKey, pkg.noBukti);
            if (Array.isArray(pkg?.sourceDraftBnus)) {
                pkg.sourceDraftBnus.forEach(b => pushEntry(pkg.bulanKey, b));
            }
        }
    }

    // 4. Fallback dari konteks navigasi Buka SPJ atau judul dokumen (mis. BNU164)
    if (collected.length === 0 && typeof window !== 'undefined' && window._spjReturnContext?.noBukti) {
        pushEntry(window._spjReturnContext.bulanKey, window._spjReturnContext.noBukti);
    }
    if (collected.length === 0) {
        const mBnu = tStr.match(/\b(B[NP]U\d+[A-Z0-9-]*)\b/gi) || String(htmlContent || '').match(/\b(B[NP]U\d+)\b/g) || [];
        Array.from(new Set(mBnu.map(x => x.toUpperCase()))).slice(0, 12).forEach(code => {
            pushEntry(appState?.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : '', code);
        });
    }

    return markBnuCompletedList(collected, 'print');
}

function mergeProtectedMasterData(targetState, fallbackSource) {
    if (!targetState || !fallbackSource) return { merged: false, restoredParts: [] };
    const restoredParts = [];
    if (targetState.school && fallbackSource.school) {
        if (!String(targetState.school.logoKiri || '').trim() && String(fallbackSource.school.logoKiri || '').trim()) {
            targetState.school.logoKiri = fallbackSource.school.logoKiri;
            restoredParts.push('Logo Kiri');
        }
        if (!String(targetState.school.logoKanan || '').trim() && String(fallbackSource.school.logoKanan || '').trim()) {
            targetState.school.logoKanan = fallbackSource.school.logoKanan;
            restoredParts.push('Logo Kanan');
        }
    }
    if (Array.isArray(fallbackSource.vendors) && fallbackSource.vendors.length > 3 && Array.isArray(targetState.vendors) && targetState.vendors.length <= 3) {
        const existingNames = new Set(targetState.vendors.map(v => String(v?.nama || '').trim().toUpperCase()));
        let addedV = 0;
        fallbackSource.vendors.forEach(v => {
            const key = String(v?.nama || '').trim().toUpperCase();
            if (key && !existingNames.has(key)) {
                targetState.vendors.push(JSON.parse(JSON.stringify(v)));
                existingNames.add(key);
                addedV++;
            }
        });
        if (addedV > 0) restoredParts.push(`${addedV} Penyedia/Toko`);
    }
    if (Array.isArray(fallbackSource.employees) && fallbackSource.employees.length > 10 && Array.isArray(targetState.employees) && targetState.employees.length <= 10) {
        const existingEmps = new Set(targetState.employees.map(e => String(e?.nama || '').trim().toUpperCase()));
        let addedE = 0;
        fallbackSource.employees.forEach(e => {
            const key = String(e?.nama || '').trim().toUpperCase();
            if (key && !existingEmps.has(key)) {
                targetState.employees.push(JSON.parse(JSON.stringify(e)));
                existingEmps.add(key);
                addedE++;
            }
        });
        if (addedE > 0) restoredParts.push(`${addedE} Pegawai`);
    }
    if (fallbackSource.completedBnuKeys && typeof fallbackSource.completedBnuKeys === 'object') {
        if (!targetState.completedBnuKeys || typeof targetState.completedBnuKeys !== 'object') {
            targetState.completedBnuKeys = {};
        }
        let addedDone = 0;
        Object.keys(fallbackSource.completedBnuKeys).forEach(k => {
            if (!targetState.completedBnuKeys[k] && fallbackSource.completedBnuKeys[k]) {
                targetState.completedBnuKeys[k] = fallbackSource.completedBnuKeys[k];
                addedDone++;
            }
        });
        if (addedDone > 0) restoredParts.push(`${addedDone} Status Ceklis BNU`);
    }
    return { merged: restoredParts.length > 0, restoredParts };
}

function decideBootStorageResolution(localParsed, remoteObj) {
    if (!remoteObj || typeof remoteObj !== 'object') return 'keep_equal';
    if (!localParsed || typeof localParsed !== 'object') return 'adopt_remote';

    const locRich = computeStateRichness(localParsed);
    const remRich = computeStateRichness(remoteObj);
    const remoteTs = Number(remoteObj._diskSavedAt) || 0;
    const localTs = Number(localParsed._diskSavedAt) || 0;

    if (locRich.isDefaultSeed && !remRich.isDefaultSeed) return 'adopt_remote';
    if (remRich.isDefaultSeed && !locRich.isDefaultSeed) return 'push_local';
    if (remoteTs > localTs) return 'adopt_remote';

    if (localTs > remoteTs) {
        const lostLogos = remRich.logoCount > 0 && locRich.logoCount === 0;
        const lostVendors = remRich.vendorCount > 3 && locRich.vendorCount <= 3;
        const lostEmployees = remRich.empCount > 10 && locRich.empCount <= 10;
        const severeShrink = remRich.score >= 60 && locRich.score < remRich.score * 0.55;
        if (severeShrink || (lostLogos && (lostVendors || lostEmployees))) {
            return 'adopt_remote';
        }
        if (lostLogos || lostVendors || lostEmployees) {
            return 'merge_remote_master_then_push';
        }
        return 'push_local';
    }

    if (remRich.score > locRich.score) return 'adopt_remote';
    return 'keep_equal';
}

const _statePersistQueue = {
    timer: null,
    dirty: false,
    delayMs: 120,
    listenersAttached: false
};

function _commitSerializedStateToLocal(serialized, opts = null) {
    if (typeof isSecurityVaultEnabled === 'function' && isSecurityVaultEnabled()) {
        if (!secVaultRuntime.unlocked || !secVaultRuntime.dekKey) return;
        enqueueEncryptedStateSave(serialized);
        return;
    }
    const isWebMode = typeof diskSyncRuntime === 'object' && diskSyncRuntime.storageMode === 'web-idb';
    const hasEphemeralBlob = isWebMode && serialized.includes('"blob:');
    if (!hasEphemeralBlob && (!isWebMode || serialized.length < 3_500_000)) {
        try {
            localStorage.setItem(STORAGE_KEY, serialized);
        } catch (e) {
            if (typeof diskSyncRuntime === 'object' && diskSyncRuntime.diskAvailable) {
                if (!diskSyncRuntime.localQuotaExceeded) {
                    diskSyncRuntime.localQuotaExceeded = true;
                    toast('Kapasitas 5 MB browser penuh — data dialihkan & disimpan aman ke Harddisk Lokal (data_lokal/database_spj_bos.json)!', 'info');
                }
            } else if (isWebMode) {
                if (!diskSyncRuntime.localQuotaExceeded) {
                    diskSyncRuntime.localQuotaExceeded = true;
                    toast('Kapasitas 5 MB localStorage penuh — data otomatis disimpan aman di IndexedDB Browser!', 'info');
                }
            } else {
                toast('Penyimpanan browser penuh (disarankan ekspor Backup JSON atau buka via localhost desktop).', 'error');
            }
        }
    }
    if (opts && (opts.immediate === true || opts.useBeacon === true) && typeof flushDiskAutoSaveNow === 'function') {
        flushDiskAutoSaveNow(serialized, opts);
    } else if (typeof scheduleDiskAutoSave === 'function') {
        scheduleDiskAutoSave(serialized);
    }
}

function flushStatePersistNow(opts = null) {
    if (_statePersistQueue.timer) {
        clearTimeout(_statePersistQueue.timer);
        _statePersistQueue.timer = null;
    }
    if (!_statePersistQueue.dirty) {
        if (opts && (opts.immediate === true || opts.useBeacon === true) && typeof flushDiskAutoSaveNow === 'function') {
            flushDiskAutoSaveNow(null, opts);
        }
        return '';
    }
    _statePersistQueue.dirty = false;
    const serialized = serializeAppStateForStorage(appState);
    _commitSerializedStateToLocal(serialized, opts);
    return serialized;
}

function _attachStatePersistLifecycleGuards() {
    if (_statePersistQueue.listenersAttached || typeof window === 'undefined') return;
    _statePersistQueue.listenersAttached = true;
    const flushSafe = () => {
        try { flushStatePersistNow({ immediate: true, useBeacon: true }); } catch (e) {}
    };
    window.addEventListener('beforeunload', flushSafe);
    window.addEventListener('pagehide', flushSafe);
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') flushSafe();
        });
    }
}

function saveState(opts = null) {
    const isBootGuard = (typeof window !== 'undefined' && window._isBootInitializing === true)
        || (typeof globalThis !== 'undefined' && globalThis._isBootInitializing === true);
    if (isBootGuard && !(opts && opts.forceDuringBoot === true)) {
        refreshDashboardStats();
        return;
    }
    _attachStatePersistLifecycleGuards();
    if (appState && appState._isDefaultSeed) {
        appState._isDefaultSeed = false;
    }
    appState._diskSavedAt = Date.now();
    _statePersistQueue.dirty = true;
    if (opts && opts.immediate === true) {
        flushStatePersistNow({ immediate: true });
        refreshDashboardStats();
        return;
    }
    if (_statePersistQueue.timer) clearTimeout(_statePersistQueue.timer);
    _statePersistQueue.timer = setTimeout(() => {
        _statePersistQueue.timer = null;
        if (!_statePersistQueue.dirty) return;
        _statePersistQueue.dirty = false;
        const serialized = serializeAppStateForStorage(appState);
        _commitSerializedStateToLocal(serialized);
    }, _statePersistQueue.delayMs);
    refreshDashboardStats();
}

function saveAiConfig() {
    try { localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(aiConfig)); } catch (e) {}
}
