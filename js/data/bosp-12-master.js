// ==================== MASTER 12 KOMPONEN JUKNIS BOSP & RKAS DEFAULT ====================
const BOSP_12_KOMPONEN_MASTER = [
    { kode: '01', uraian: 'Penerimaan Peserta Didik baru', defaultOp: 4468600, defaultMod: 0, rincian: '03.01. Penerimaan Murid Baru & MPLS (Rp 4.468.600)' },
    { kode: '02', uraian: 'Pengembangan perpustakaan', defaultOp: 4650000, defaultMod: 16840900, rincian: '02.02. (Rp 150rb) + 03.02. (Rp 4,5jt) + 05.02. Buku Modal (Rp 16.840.900)' },
    { kode: '03', uraian: 'Pelaksanaan kegiatan pembelajaran dan ekstrakurikuler', defaultOp: 14012000, defaultMod: 0, rincian: '03.03. Literasi/Numerasi, Pramuka, Pesantren Kilat, Lomba, Konsultasi, PHBN' },
    { kode: '04', uraian: 'Pelaksanaan kegiatan asesmen dan evaluasi pembelajaran', defaultOp: 19292900, defaultMod: 0, rincian: '03.04. Supervisi (Rp 900rb) + 08.04. ANBK/Asesmen/Sumatif/TKA (Rp 18.392.900)' },
    { kode: '05', uraian: 'Pelaksanaan administrasi kegiatan sekolah', defaultOp: 15850000, defaultMod: 0, rincian: '05.05. (Rp 4,3jt) + 06.05. (Rp 10,4jt) + 07.05. Materai & Bank (Rp 1,15jt)' },
    { kode: '06', uraian: 'Pengembangan profesi guru dan tenaga kependidikan', defaultOp: 26791000, defaultMod: 0, rincian: '04.06. Kombel, Workshop Guru/KS/Tendik, Literasi, Numerasi, Anti-Perundungan' },
    { kode: '07', uraian: 'Pembiayaan langganan daya dan jasa', defaultOp: 11091000, defaultMod: 0, rincian: '06.07.01. Listrik Kwh (Rp 1.491.000) + 06.07.05. Internet & Paket Data (Rp 9.600.000)' },
    { kode: '08', uraian: 'Pemeliharaan sarana dan prasarana sekolah', defaultOp: 6243600, defaultMod: 13800000, rincian: '05.08. Operasi (Rp 6.243.600) + Modal Speaker/Mebel/Pompa (Rp 13.800.000)' },
    { kode: '09', uraian: 'Penyediaan alat multimedia pembelajaran', defaultOp: 0, defaultMod: 0, rincian: 'Tidak ada alokasi pada RKAS TA 2026' },
    { kode: '10', uraian: 'Penyelenggaraan kegiatan peningkatan kompetensi keahlian', defaultOp: 0, defaultMod: 0, rincian: 'Khusus SMK (Rp 0 pada SD)' },
    { kode: '11', uraian: 'Penyelenggaraan kegiatan dalam mendukung keterserapan lulusan', defaultOp: 0, defaultMod: 0, rincian: 'Khusus SMK (Rp 0 pada SD)' },
    { kode: '12', uraian: 'Pembayaran honor', defaultOp: 29200000, defaultMod: 0, rincian: '07.12.02. Honor Tenaga Kependidikan 4 Orang (Rp 29.200.000)' }
];

function getDefaultRkas12State() {
    return {
        tahun: '2026',
        pagu: 162240000,
        viewMode: 'rkas',
        sourceLabel: 'RKAS TA 2026 Terverifikasi (24 Hal. PDF)',
        kotaTtd: 'Bandung Barat',
        tglDok: '2026-09-22',
        tglVerif: '',
        pengawasNama: '',
        pengawasNip: '',
        items: BOSP_12_KOMPONEN_MASTER.map(k => ({
            kode: k.kode,
            uraian: k.uraian,
            operasi: k.defaultOp,
            modal: k.defaultMod,
            rincian: k.rincian
        }))
    };
}

function getEmptyRkas12State(yearStr = '2027') {
    const yr = String(yearStr || '2027').trim();
    return {
        tahun: yr,
        pagu: 0,
        viewMode: 'rkas',
        sourceLabel: `Belum ada RKAS TA ${yr} (Silakan impor RKAS/BKU TA ${yr})`,
        kotaTtd: 'Bandung Barat',
        tglDok: `${yr}-01-15`,
        tglVerif: '',
        pengawasNama: '',
        pengawasNip: '',
        items: BOSP_12_KOMPONEN_MASTER.map(k => ({
            kode: k.kode,
            uraian: k.uraian,
            operasi: 0,
            modal: 0,
            rincian: ''
        }))
    };
}

function isUntouchedDefault2026Rkas12(rkasObj) {
    if (!rkasObj || typeof rkasObj !== 'object') return false;
    const def = getDefaultRkas12State();
    if (Number(rkasObj.pagu) !== Number(def.pagu)) return false;
    if (/\.pdf|\.xlsx|impor|manual/i.test(String(rkasObj.sourceLabel || ''))) return false;
    const items = Array.isArray(rkasObj.items) ? rkasObj.items : [];
    if (items.length === 0) return true;
    return def.items.every(defIt => {
        const cur = items.find(it => String(it?.kode || '').padStart(2, '0') === defIt.kode);
        if (!cur) return false;
        return Math.round(Number(cur.operasi) || 0) === Math.round(Number(defIt.operasi) || 0)
            && Math.round(Number(cur.modal) || 0) === Math.round(Number(defIt.modal) || 0);
    });
}
