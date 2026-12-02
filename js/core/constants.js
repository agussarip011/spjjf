// ==================== KONSTANTA GLOBAL & DIMENSI KERTAS ====================
const STORAGE_KEY = 'spj_bos_terpadu_v3';
const AI_CONFIG_KEY = 'spj_bos_terpadu_ai_cfg_v1';
const SEC_META_KEY = 'spj_bos_terpadu_sec_v1';
const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const ROMAWI_BULAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function toRomanMonth(isoStr) {
    const dt = parseIsoDateLocal(isoStr);
    if (!dt) return 'I';
    return ROMAWI_BULAN[dt.getMonth()] || 'I';
}

function getBosTahapFromIso(isoStr) {
    const dt = parseIsoDateLocal(isoStr);
    const m = dt ? dt.getMonth() + 1 : 1;
    return m <= 6
        ? { kode: 'BOS-I', label: 'I (bulan Januari s.d Juni)' }
        : { kode: 'BOS-II', label: 'II (bulan Juli s.d Desember)' };
}

function buildAutoSpjNarrative(tx) {
    const rekName = getArkasRekeningName(tx.rekening) || tx.jenis || 'Belanja Operasional';
    const keg = (tx.uraian || '').trim() || '-';
    const sd = (tx.sumberDana || appState?.school?.sumberDana || 'Bantuan Operasional Sekolah (BOS)').trim();
    const info = getBosTahapFromIso(tx.tglKwitansi || tx.tanggal);
    const tahap = (tx.tahapLabel || info.label).trim();
    const yr = (tx.tglKwitansi || tx.tanggal || appState?.school?.tahun || '2026').slice(0, 4);
    return `${rekName}, ${keg}, penyedia dana ${sd} tahap ${tahap} tahun ${yr}, sesuai nota terlampir`;
}

const PAPER_DIMENSIONS = {
    F4: { portrait: '215mm 330mm', landscape: '330mm 215mm', label: 'F4 / Folio' },
    A4: { portrait: '210mm 297mm', landscape: '297mm 210mm', label: 'A4' },
    Legal: { portrait: 'legal portrait', landscape: 'legal landscape', label: 'Legal' },
    Letter: { portrait: 'letter portrait', landscape: 'letter landscape', label: 'Letter' }
};

function getDefaultLayout() {
    return {
        konsumsi: {
            printMode: 'pisah',
            hadir: { tableW: 100, no: 4, nama: 24, jabatan: 15, gol: 10, vol: 7, sat: 8, ttd: 32, rowH: 32, font: 9 },
            kegiatan: { tableW: 100, nama: 26, nip: 24, jabatan: 16, ttd: 28, rowH: 36, font: 9.5 },
            resume: { font: 10.5, boxH: 240 }
        },
        honor: {
            daftar: { tableW: 100, rowH: 36, font: 9 },
            kwitansi: { tableW: 100, font: 10.5 },
            rekap: { tableW: 100, font: 9.5 }
        }
    };
}
