// ==================== DOKUMEN & EKSPOR EXCEL DATA PENDUKUNG SIPLAH (7 SHEET) ====================
// Mengikuti format resmi 7 sheet: data, Workplan, Pembandingan, Negosiasi, Surat Pesanan, Pemeriksaan, BAST.

const SIPLAH_KATEGORI_LIST = [
    'Pengadaan Barang/Jasa di Sekolah melalui SIPLah',
    'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)',
    'Pengadaan Buku Teks Siswa melalui SIPLah',
    'Pengadaan Buku Teks Pendamping melalui SIPLah',
    'Pengadaan Buku Non Teks melalui SIPLah',
    'Kebutuhan dan Perlengkapan Satuan Pendidikan',
    'Pengadaan Alat Peraga Pendidikan melalui SIPLah',
    'Pengadaan Komputer dan Aksesoris melalui SIPLah',
    'Jasa Perawatan Elektronik melalui SIPLah',
    'Jasa Pencetakkan melalui SIPLah',
    'Jasa Penggandaan/Penjilidan melalui SIPLah',
    'Pengadaan Barang/Jasa di Sekolah'
];

function guessVendorJenisPenyedia(nama) {
    const s = String(nama || '').trim().toUpperCase();
    if (/^(CV\.?|PT\.?|UD\.?|FIRMA|KOPERASI|YAYASAN|PD\.?)\b/.test(s)) return 'Badan Usaha';
    return 'Perorangan';
}

function getSiplahVendorInfo(tx) {
    const raw = typeof getVendor === 'function' ? getVendor(tx?.vendorId) : {};
    const nama = raw.nama && raw.nama !== '-' ? raw.nama : '-';
    return {
        id: raw.id || '',
        jenisPenyedia: raw.jenisPenyedia === 'Badan Usaha' || raw.jenisPenyedia === 'Perorangan'
            ? raw.jenisPenyedia
            : guessVendorJenisPenyedia(nama),
        nama,
        pimpinan: raw.pimpinan && raw.pimpinan !== '-' ? raw.pimpinan : nama,
        jabatan: raw.jabatan || (guessVendorJenisPenyedia(nama) === 'Badan Usaha' ? 'Direktur' : 'Pemilik Toko'),
        linkSiplah: String(raw.linkSiplah || '').trim(),
        npwp: raw.npwp || '-',
        alamat: raw.alamat || '-',
        alamatSurat: raw.alamatSurat || appState.school?.kecamatan || '',
        telp: raw.telp || '-'
    };
}

function _siplahIntWords(n) {
    const num = Math.floor(Math.abs(Number(n) || 0));
    const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    if (num < 12) return satuan[num];
    if (num < 20) return _siplahIntWords(num - 10) + ' belas';
    if (num < 100) return _siplahIntWords(Math.floor(num / 10)) + ' puluh' + (num % 10 ? ' ' + _siplahIntWords(num % 10) : '');
    if (num < 200) return 'seratus' + (num % 100 ? ' ' + _siplahIntWords(num - 100) : '');
    if (num < 1000) return _siplahIntWords(Math.floor(num / 100)) + ' ratus' + (num % 100 ? ' ' + _siplahIntWords(num % 100) : '');
    if (num < 2000) return 'seribu' + (num % 1000 ? ' ' + _siplahIntWords(num - 1000) : '');
    if (num < 1000000) return _siplahIntWords(Math.floor(num / 1000)) + ' ribu' + (num % 1000 ? ' ' + _siplahIntWords(num % 1000) : '');
    return String(num);
}

function _siplahDateWords(isoDate) {
    const dt = parseIsoDateLocal(isoDate);
    if (!dt) return { hari: '-', tglNum: '-', tglKata: '-', bln: '-', thnNum: '-', thnKata: '-' };
    const tgl = dt.getDate();
    const thn = dt.getFullYear();
    return {
        hari: fmtHariId(isoDate),
        tglNum: String(tgl),
        tglKata: _siplahIntWords(tgl),
        bln: NAMA_BULAN[dt.getMonth()] || '-',
        thnNum: String(thn),
        thnKata: _siplahIntWords(thn)
    };
}

function computeSiplahJumlahRingkas(tx) {
    if (tx?.jumlahRingkas && String(tx.jumlahRingkas).trim()) return String(tx.jumlahRingkas).trim();
    const items = Array.isArray(tx?.items) ? tx.items : [];
    if (!items.length) return '1 Paket';
    let sumVol = 0;
    const unitsLower = new Map();
    items.forEach(it => {
        sumVol += Number(it.vol) || 0;
        const u = String(it.satuan || '').trim();
        if (u) {
            const k = u.toLowerCase();
            if (!unitsLower.has(k)) unitsLower.set(k, u);
        }
    });
    const fmtVol = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, ''));
    if (unitsLower.size === 1) {
        const [unitKey, rawUnit] = Array.from(unitsLower.entries())[0];
        const unitLabel = rawUnit.charAt(0).toUpperCase() + rawUnit.slice(1);
        // Satuan periode waktu (Bulan/Tahun/dll): jangan menjumlahkan bulan lintas layanan berbeda (mis. 1 bln WiFi + 1 bln Paket Data = 1 Bulan)
        if (/^(bulan|bln|tahun|thn|semester|triwulan|minggu)$/i.test(unitKey) && items.length > 1) {
            const volByItem = new Map();
            items.forEach((it, idx) => {
                const key = String(it.nama || '').replace(/\s+/g, ' ').trim().toLowerCase() || `item-${idx}`;
                volByItem.set(key, (volByItem.get(key) || 0) + (Number(it.vol) || 0));
            });
            const periodVol = Math.max(...Array.from(volByItem.values()));
            return `${fmtVol(periodVol)} ${unitLabel}`;
        }
        return `${fmtVol(sumVol)} ${unitLabel}`;
    }
    return `${fmtVol(sumVol)} Paket`;
}

function computeSiplahDefaultWaktuSerah(tx) {
    if (tx?.waktuSerahTerima && String(tx.waktuSerahTerima).trim()) return String(tx.waktuSerahTerima).trim();
    const dt = parseIsoDateLocal(tx?.tglPesanan || tx?.tanggal);
    const bln = dt ? (NAMA_BULAN[dt.getMonth()] || '') : '';
    const thn = dt ? dt.getFullYear() : (appState.school?.tahun || '2026');
    const lama = String(tx?.lamaPengerjaan || '').trim();
    if (lama && /hari/i.test(lama) && lama !== '1 Hari') {
        return `Estimasi ${lama} pada Bulan ${bln} ${thn}`;
    }
    return `Estimasi 14 Hari pada Bulan ${bln} ${thn}`.trim();
}

function getSiplahTxMeta(tx) {
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const v = getSiplahVendorInfo(tx);
    const items = Array.isArray(tx?.items) ? tx.items : [];
    const totalHarga = items.reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
    const ppn = Math.max(0, Math.round(Number(tx?.ppnNominal) || 0));
    const biayaKirim = Math.max(0, Math.round(Number(tx?.biayaKirim) || 0));
    const asuransi = Math.max(0, Math.round(Number(tx?.asuransiNominal) || 0));
    const totalPembayaran = totalHarga + ppn + biayaKirim + asuransi;
    const tglPesanan = tx?.tglPesanan || tx?.tanggal || '';
    const tglBatasSerah = tx?.tglBatasSerah || tx?.tglBast || tx?.tanggal || '';
    const tglPemeriksaan = tx?.tglPemeriksaan || tx?.tglBast || tx?.tanggal || '';
    const tglBast = tx?.tglBast || tx?.tanggal || '';
    const dtPes = parseIsoDateLocal(tglPesanan);
    const bulanLabel = dtPes ? `${NAMA_BULAN[dtPes.getMonth()]} ${dtPes.getFullYear()}` : (sc.tahun || '2026');
    const kotaTtd = (sc.kota || sc.alamatSurat || sc.kecamatan || '').replace(/^Kab\.\s*/i, '').trim() || 'Bandung Barat';
    const isNonSiplah = tx?.jalurPengadaan === 'non_siplah';
    const defaultKat = isNonSiplah ? 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)' : SIPLAH_KATEGORI_LIST[0];
    const kategoriSiplah = String(tx?.kategoriSiplah || '').trim() || defaultKat;
    const spesifikasi = String(tx?.spesifikasiSiplah || '').trim() || String(tx?.uraian || '-').trim();
    const noPesanan = tx?.noPesanan || '-';
    const noPemeriksaan = tx?.noPemeriksaan || tx?.noShp || (tx?.noBast ? tx.noBast.replace(/BAST/i, 'SHP') : '-');
    const noBast = tx?.noBast || '-';
    const pemb = tx?.pembandingan && typeof tx.pembandingan === 'object' ? tx.pembandingan : {};
    const p1 = pemb.p1 || {};
    const p2 = pemb.p2 || {};
    const isMediaGarbage = (val) => {
        const s = String(val || '').trim();
        return !s || /^data:image\//i.test(s) || /^blob:/i.test(s) || /data_lokal\/media\//i.test(s) || /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(s);
    };
    const altVendor = (Array.isArray(appState?.vendors) ? appState.vendors : []).find(x => x && x.id !== v.id && String(x.nama || '').trim() && x.nama !== '-') || null;
    const waktuSerah = computeSiplahDefaultWaktuSerah(tx);
    const fullProdukName = spesifikasi && spesifikasi !== '-' ? spesifikasi : (String(tx?.uraian || '').trim() || items.map(it => it.nama).filter(Boolean).join(', '));
    const p1Penyedia = !isMediaGarbage(p1.penyedia) ? String(p1.penyedia).trim() : (v.nama !== '-' ? v.nama : '');
    const p2Penyedia = !isMediaGarbage(p2.penyedia) ? String(p2.penyedia).trim() : (altVendor ? altVendor.nama : 'Penyedia Pembanding SIPLah');
    const p1HargaRaw = Number(p1.harga) || 0;
    const p1Harga = p1HargaRaw > 0 ? Math.round(p1HargaRaw) : totalPembayaran;
    const p2HargaRaw = Number(p2.harga) || 0;
    const autoP2Harga = p1Harga > 0 ? Math.max(p1Harga + 1000, Math.ceil((p1Harga * 1.08) / 1000) * 1000) : 0;
    const p2Harga = p2HargaRaw > p1Harga ? Math.round(p2HargaRaw) : autoP2Harga;
    const p1Produk = String(p1.produk || '').trim() || fullProdukName;
    const p2Produk = String(p2.produk || '').trim() || p1Produk;
    const p1Spek = String(p1.spesifikasi || '').trim() || fullProdukName;
    const p2Spek = String(p2.spesifikasi || '').trim() || p1Spek;
    const p1Estimasi = String(p1.estimasi || '').trim() || waktuSerah;
    const p2Estimasi = String(p2.estimasi || '').trim() || waktuSerah.replace(/\b14\s*Hari/i, '21 Hari').replace(/\b7\s*Hari/i, '14 Hari');
    const p1Alamat = !isMediaGarbage(p1.alamat) ? String(p1.alamat).trim() : (v.alamat !== '-' ? v.alamat : '');
    const p2Alamat = !isMediaGarbage(p2.alamat) ? String(p2.alamat).trim() : (altVendor && altVendor.alamat && altVendor.alamat !== '-' ? altVendor.alamat : '-');

    return {
        sc, ks, v, items,
        totalHarga, ppn, biayaKirim, asuransi, totalPembayaran,
        tglPesanan, tglBatasSerah, tglPemeriksaan, tglBast,
        bulanLabel,
        bulanOnly: dtPes ? NAMA_BULAN[dtPes.getMonth()] : '',
        tahun: dtPes ? String(dtPes.getFullYear()) : String(sc.tahun || '2026'),
        kotaTtd,
        kategoriSiplah,
        jumlahRingkas: computeSiplahJumlahRingkas(tx),
        spesifikasi,
        waktuSerahTerima: waktuSerah,
        noPesanan, noPemeriksaan, noBast,
        hasilNegosiasi: String(tx?.hasilNegosiasi || '').trim(),
        keteranganNegosiasi: String(tx?.keteranganNegosiasi || '').trim() ||
            'Harga telah disepakati oleh kedua belah pihak.\nPembayaran dilakukan setelah barang/jasa diterima tanpa ada cicilan.',
        catatanPembandingan: String(tx?.catatanPembandingan || '').trim(),
        p1: {
            penyedia: p1Penyedia,
            produk: p1Produk,
            gambar: p1.gambar || '',
            harga: p1Harga,
            spesifikasi: p1Spek,
            estimasi: p1Estimasi,
            alamat: p1Alamat
        },
        p2: {
            penyedia: p2Penyedia,
            produk: p2Produk,
            gambar: p2.gambar || '',
            harga: p2Harga,
            spesifikasi: p2Spek,
            estimasi: p2Estimasi,
            alamat: p2Alamat
        },
        pemeriksaanWords: _siplahDateWords(tglPemeriksaan),
        bastWords: _siplahDateWords(tglBast)
    };
}

function _buildSiplahPhotoGridHtml(photos, fallbackText = '') {
    const clean = (Array.isArray(photos) ? photos : []).filter(p => p && p.dataUrl);
    if (!clean.length) {
        return `<div style="border:1.5px dashed #64748b; padding:26px 14px; text-align:center; font-size:8.6pt; font-style:italic; color:#475569; background:#f8fafc;">${esc(fallbackText || 'Belum ada foto dokumentasi barang yang diunggah.')}</div>`;
    }
    const n = clean.length;
    const renderCard = (ph, idx, hPx, wStyle = '') => `
        <div style="${wStyle} border:1px solid #000; background:#fff; padding:4px; page-break-inside:avoid; break-inside:avoid;">
            <div style="height:${hPx}px; display:flex; align-items:center; justify-content:center; overflow:hidden; background:#fff;">
                <img src="${ph.dataUrl}" alt="Lampiran ${idx + 1}" style="max-width:100%; max-height:100%; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto;">
            </div>
            ${ph.caption ? `<div style="border-top:1px solid #cbd5e1; margin-top:4px; padding-top:3px; font-size:8pt; text-align:center; font-weight:bold;">${esc(ph.caption)}</div>` : ''}
        </div>`;
    if (n === 1) {
        return `<div style="display:flex; justify-content:center;">${renderCard(clean[0], 0, 235, 'width:68%; max-width:440px;')}</div>`;
    }
    if (n === 2) {
        return `<div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">${clean.map((p, i) => renderCard(p, i, 195)).join('')}</div>`;
    }
    if (n === 4) {
        return `<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">${clean.map((p, i) => renderCard(p, i, 165)).join('')}</div>`;
    }
    const lastIdx = n - 1;
    const isOdd = n % 2 === 1;
    const pairItems = isOdd ? clean.slice(0, lastIdx) : clean;
    const cards = pairItems.map((p, i) => renderCard(p, i, 165)).join('');
    const lastCard = isOdd
        ? `<div style="display:flex; justify-content:center; margin-top:8px;">${renderCard(clean[lastIdx], lastIdx, 165, 'width:49%;')}</div>`
        : '';
    return `<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">${cards}</div>${lastCard}`;
}

// ---------- SHEET 2: WORKPLAN (DOKUMEN PERENCANAAN) ----------
function buildSiplahWorkplanDoc(tx, extraClass = '') {
    const m = getSiplahTxMeta(tx);
    const linkHtml = m.v.linkSiplah
        ? `<a href="${esc(m.v.linkSiplah)}" target="_blank" rel="noopener" style="color:#0b57d0; text-decoration:underline; word-break:break-all;">${esc(m.v.linkSiplah)}</a>`
        : '-';
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.5pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:13pt; margin-bottom:10px; text-decoration:underline;">DOKUMEN PERENCANAAN</div>
        <div class="flex-between" style="font-size:9.2pt; margin-bottom:6px;">
            <div>No. &nbsp;: <strong>${esc(tx.noBukti || '-')}</strong></div>
            <div class="bold">${esc(m.bulanLabel)}</div>
        </div>
        <table class="plain" style="margin-bottom:10px; font-size:9.2pt;">
            <tr><td style="width:170px; padding:2px 0;">Nama Satuan pendidikan</td><td style="width:12px;">:</td><td class="bold">${esc(m.sc.sekolah || '-')}</td></tr>
            <tr><td style="padding:2px 0;">Alamat</td><td>:</td><td>${esc(m.sc.alamat || '-')}</td></tr>
            <tr><td style="padding:2px 0;">Kategori Barang/Jasa</td><td>:</td><td class="bold">${esc(m.kategoriSiplah)}</td></tr>
        </table>
        <table class="tbl" style="font-size:9.2pt;">
            <thead>
                <tr style="background:#d9d9d9;">
                    <th style="width:36px;">No</th>
                    <th style="width:200px;">Jenis</th>
                    <th>Keterangan</th>
                </tr>
            </thead>
            <tbody>
                <tr><td class="text-center">1</td><td>Jumlah Barang/Jasa</td><td>${esc(m.jumlahRingkas)}</td></tr>
                <tr><td class="text-center">2</td><td>Spesifikasi/ruang lingkup barang/jasa</td><td style="white-space:pre-line;">${esc(m.spesifikasi)}</td></tr>
                <tr><td class="text-center">3</td><td>Waktu serah terima</td><td>${esc(m.waktuSerahTerima)}</td></tr>
                <tr><td class="text-center">4</td><td>Lokasi serah terima</td><td>${esc(m.sc.sekolah || '-')}</td></tr>
                <tr><td class="text-center">5</td><td>Alokasi Anggaran</td><td class="bold">${fmtRp(m.totalPembayaran)}</td></tr>
                <tr>
                    <td class="text-center" style="vertical-align:top;">6</td>
                    <td style="vertical-align:top;">Persyaratan Penyedia</td>
                    <td style="line-height:1.45;">
                        <div>Penyedia : <strong>${esc(m.v.jenisPenyedia)}</strong></div>
                        <div style="margin-top:3px;">Memenuhi syarat sebagai berikut:</div>
                        <table class="plain" style="margin-top:2px; font-size:9pt;">
                            <tr>
                                <td style="width:18px; vertical-align:top;">a</td>
                                <td>
                                    <div class="bold">Identitas Penyedia:</div>
                                    <div>Pemilik/Direktur : ${esc(m.v.pimpinan)}</div>
                                    <div class="bold">${esc(m.v.nama)}</div>
                                    <div style="font-size:8.4pt;">${linkHtml}</div>
                                </td>
                            </tr>
                            <tr>
                                <td style="vertical-align:top; padding-top:3px;">b</td>
                                <td style="padding-top:3px;">NPWP : <span style="font-family:monospace;">${esc(m.v.npwp)}</span></td>
                            </tr>
                            <tr>
                                <td style="vertical-align:top; padding-top:3px;">c</td>
                                <td style="padding-top:3px;">
                                    <div class="bold">Alamat penyedia:</div>
                                    <div>${esc(m.v.alamat)}</div>
                                    <div>Telp. : ${esc(m.v.telp)}</div>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </tbody>
        </table>
        <div class="sig-right" style="margin-top:22px; font-size:9.3pt;">
            <div style="width:45%; text-align:center;">
                <div>${esc(m.kotaTtd)}, ${esc(fmtDateId(m.tglPesanan))}</div>
                <div>Pelaksana,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.ks.nama)}</div>
                <div>${esc(fmtNip(m.ks.nip))}</div>
            </div>
        </div>
    </div>`;
}

// ---------- SHEET 3: PEMBANDINGAN (DOKUMEN HASIL PEMBANDINGAN) ----------
function buildSiplahPembandinganDoc(tx, extraClass = '') {
    const m = getSiplahTxMeta(tx);
    const imgCell = (src, label) => src
        ? `<div style="height:125px; display:flex; align-items:center; justify-content:center; padding:4px;"><img src="${src}" alt="${esc(label)}" style="max-width:96%; max-height:116px; object-fit:contain; display:block; margin:0 auto;"></div>`
        : `<div style="height:110px; display:flex; align-items:center; justify-content:center; color:#94a3b8; font-size:8.2pt; font-style:italic; background:#f8fafc;">(Gambar ${esc(label)})</div>`;
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.2pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:13pt; margin-bottom:10px; text-decoration:underline;">DOKUMEN HASIL PEMBANDINGAN</div>
        <table class="plain" style="margin-bottom:10px; font-size:9.2pt;">
            <tr><td style="width:170px; padding:2px 0;">Nama Satuan pendidikan</td><td style="width:12px;">:</td><td class="bold">${esc(m.sc.sekolah || '-')}</td></tr>
            <tr><td style="padding:2px 0; vertical-align:top;">Hasil Pembandingan</td><td style="vertical-align:top;">:</td><td>${esc(m.catatanPembandingan || `Berdasarkan perbandingan harga total, spesifikasi, dan waktu pengiriman, penyedia ${m.p1.penyedia || m.v.nama} (${fmtRp(m.p1.harga)}) lebih kompetitif dibandingkan ${m.p2.penyedia || 'penyedia pembanding'} (${fmtRp(m.p2.harga)}), sehingga dipilih sebagai penyedia terbaik.`)}</td></tr>
        </table>
        <table class="tbl" style="font-size:8.9pt;">
            <thead>
                <tr style="background:#f2f2f2;">
                    <th style="width:160px;"></th>
                    <th style="width:39%;">PRODUK I</th>
                    <th style="width:39%;">PRODUK II</th>
                </tr>
            </thead>
            <tbody>
                <tr><td class="bold">Nama Calon Penyedia</td><td class="bold">${esc(m.p1.penyedia || '-')}</td><td>${esc(m.p2.penyedia || '-')}</td></tr>
                <tr><td class="bold">Nama Produk</td><td style="white-space:pre-line;">${esc(m.p1.produk || '-')}</td><td style="white-space:pre-line;">${esc(m.p2.produk || '-')}</td></tr>
                <tr><td class="bold" style="vertical-align:middle;">Gambar Produk</td><td style="padding:2px;">${imgCell(m.p1.gambar, 'Produk I')}</td><td style="padding:2px;">${imgCell(m.p2.gambar, 'Produk II')}</td></tr>
                <tr><td class="bold">Harga Total</td><td class="text-right bold">${m.p1.harga > 0 ? fmtRp(m.p1.harga) : '-'}</td><td class="text-right">${m.p2.harga > 0 ? fmtRp(m.p2.harga) : '-'}</td></tr>
                <tr><td class="bold">Spesifikasi</td><td style="white-space:pre-line;">${esc(m.p1.spesifikasi || '-')}</td><td style="white-space:pre-line;">${esc(m.p2.spesifikasi || '-')}</td></tr>
                <tr><td class="bold">Estimasi Pengiriman</td><td>${esc(m.p1.estimasi || '-')}</td><td>${esc(m.p2.estimasi || '-')}</td></tr>
                <tr><td class="bold">Alamat Calon Penyedia</td><td>${esc(m.p1.alamat || '-')}</td><td>${esc(m.p2.alamat || '-')}</td></tr>
            </tbody>
        </table>
        <div class="sig-right" style="margin-top:24px; font-size:9.2pt;">
            <div style="width:45%; text-align:center;">
                <div>${esc(m.kotaTtd)}, ${esc(fmtDateId(m.tglPesanan))}</div>
                <div>Pelaksana,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.ks.nama)}</div>
                <div>${esc(fmtNip(m.ks.nip))}</div>
            </div>
        </div>
    </div>`;
}

// ---------- SHEET 4: NEGOSIASI (DOKUMEN HASIL NEGOSIASI) ----------
function buildSiplahNegosiasiDoc(tx, extraClass = '') {
    const m = getSiplahTxMeta(tx);
    const items = m.items.length ? m.items : [{ nama: tx.uraian || '-', vol: 1, harga: m.totalHarga, hargaPenawaran: m.totalHarga }];
    const rows = items.map((it, i) => {
        const hNego = Math.round(Number(it.harga) || 0);
        const hTawar = it.hargaPenawaran !== undefined && it.hargaPenawaran !== '' && Number(it.hargaPenawaran) > 0
            ? Math.round(Number(it.hargaPenawaran))
            : hNego;
        const ketCell = i === 0
            ? `<td rowspan="${items.length}" style="vertical-align:middle; text-align:center; font-size:8.3pt; line-height:1.4; white-space:pre-line; padding:6px;">${esc(m.keteranganNegosiasi)}</td>`
            : '';
        return `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td>${esc(it.nama || '-')}</td>
            <td class="text-center">${esc(it.vol)}</td>
            <td class="text-right">${hTawar.toLocaleString('id-ID')}</td>
            <td class="text-right bold">${hNego.toLocaleString('id-ID')}</td>
            ${ketCell}
        </tr>`;
    }).join('');
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.2pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:13pt; margin-bottom:10px; text-decoration:underline;">DOKUMEN HASIL NEGOSIASI</div>
        <table class="plain" style="margin-bottom:10px; font-size:9.1pt;">
            <tr><td style="width:190px; padding:2px 0;">Nama Satuan pendidikan</td><td style="width:12px;">:</td><td class="bold">${esc(m.sc.sekolah || '-')}</td></tr>
            <tr><td style="padding:2px 0;">Alamat Satuan pendidikan</td><td>:</td><td>${esc(m.sc.alamat || '-')}</td></tr>
            <tr><td style="padding:2px 0;">Nama Calon Penyedia</td><td>:</td><td class="bold">${esc(m.v.nama)}</td></tr>
            <tr><td style="padding:2px 0;">Alamat Calon Penyedia</td><td>:</td><td>${esc(m.v.alamat)}</td></tr>
            <tr><td style="padding:2px 0;">Tanggal Terima Barang/Jasa</td><td>:</td><td>${esc(m.waktuSerahTerima)}</td></tr>
            <tr><td style="padding:2px 0;">Hasil Negosiasi</td><td>:</td><td>${esc(m.hasilNegosiasi || 'Telah dicapai kesepakatan harga terbaik antara sekolah dan penyedia.')}</td></tr>
        </table>
        <table class="tbl" style="font-size:8.8pt;">
            <thead>
                <tr style="background:#d9d9d9;">
                    <th style="width:32px;">No</th>
                    <th>Nama Produk</th>
                    <th style="width:68px;">Jumlah (QTY)</th>
                    <th style="width:100px;">Harga Penawaran</th>
                    <th style="width:100px;">Harga Negosiasi</th>
                    <th style="width:155px;">Keterangan</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="sig-grid-2" style="margin-top:26px; font-size:9.2pt;">
            <div>
                <div>&nbsp;</div>
                <div>Calon Penyedia,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.v.pimpinan)}</div>
                <div>${esc(m.v.nama)}</div>
            </div>
            <div>
                <div>${esc(m.kotaTtd)}, ${esc(fmtDateId(m.tglPesanan))}</div>
                <div>Pelaksana,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.ks.nama)}</div>
                <div>${esc(fmtNip(m.ks.nip))}</div>
            </div>
        </div>
    </div>`;
}

// ---------- SHEET 5: SURAT PESANAN ----------
function buildSiplahSuratPesananDoc(tx, extraClass = '') {
    const m = getSiplahTxMeta(tx);
    const items = m.items.length ? m.items : [{ nama: tx.uraian || '-', vol: 1, satuan: 'paket', harga: m.totalHarga }];
    const rows = items.map((it, i) => {
        const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
        return `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td>${esc(it.nama || '-')}</td>
            <td class="text-center">${esc(it.vol)}</td>
            <td class="text-center">${esc(it.satuan || 'Paket')}</td>
            <td class="text-right">${Math.round(Number(it.harga) || 0).toLocaleString('id-ID')}</td>
            <td class="text-right">${jml.toLocaleString('id-ID')}</td>
        </tr>`;
    }).join('');
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:13pt; margin-bottom:2px; text-decoration:underline;">SURAT PESANAN</div>
        <div class="doc-subtitle" style="margin-bottom:8px;">Nomor : <strong>${esc(m.noPesanan)}</strong></div>
        <div class="text-right" style="margin-bottom:8px; font-size:9pt;">${esc(m.kotaTtd)}, ${esc(fmtDateId(m.tglPesanan))}</div>
        <div style="margin-bottom:10px; font-size:9pt;">
            <div>Kepada Yth.</div>
            <div class="bold">${esc(m.v.nama)}</div>
            <div>${esc(m.v.alamat)}</div>
        </div>
        <div style="margin-bottom:4px; font-size:9pt;">Yang bertanda tangan di bawah ini :</div>
        <table class="plain" style="margin-bottom:8px; margin-left:14px; font-size:9pt;">
            <tr><td style="width:165px; padding:1px 0;">Nama</td><td style="width:10px;">:</td><td class="bold">${esc(m.ks.nama)}</td></tr>
            <tr><td style="padding:1px 0;">Jabatan</td><td>:</td><td>Kepala Sekolah</td></tr>
            <tr><td style="padding:1px 0;">Nama Satuan Pendidikan</td><td>:</td><td class="bold">${esc(m.sc.sekolah || '-')}</td></tr>
            <tr><td style="padding:1px 0;">Alamat</td><td>:</td><td>${esc(m.sc.alamat || '-')}</td></tr>
            <tr><td style="padding:1px 0;">No. Telepon</td><td>:</td><td>${esc(m.sc.telp || '-')}</td></tr>
        </table>
        <p style="text-align:justify; font-size:9pt; margin-bottom:8px; line-height:1.45;">
            berdasarkan hasil musyawarah dan pertimbangan Tim Pengadaan Barang dan Jasa Sekolah, kami <strong>${esc(m.sc.sekolah || '-')}</strong> bermaksud untuk memesan <strong>${esc(m.spesifikasi)}</strong> kepada <strong>${esc(m.v.nama)}</strong> melalui sumber dana BOS Reguler TA ${esc(m.tahun)} dengan rincian sebagai berikut.
        </p>
        <div class="bold" style="font-size:9.2pt; margin-bottom:4px;">RINCIAN PEKERJAAN</div>
        <table class="tbl" style="font-size:8.6pt; margin-bottom:6px;">
            <thead>
                <tr style="background:#f2f2f2;">
                    <th style="width:30px;">No.</th>
                    <th>Nama Barang/Jasa</th>
                    <th style="width:60px;">Jumlah</th>
                    <th style="width:68px;">Satuan</th>
                    <th style="width:92px;">Harga Satuan</th>
                    <th style="width:115px;">Total Harga termasuk Pajak</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
                <tr><td colspan="5" class="text-right bold">Total Harga</td><td class="text-right bold">${m.totalHarga.toLocaleString('id-ID')}</td></tr>
                <tr><td colspan="5" class="text-right">PPN</td><td class="text-right">${m.ppn.toLocaleString('id-ID')}</td></tr>
                <tr><td colspan="5" class="text-right">Biaya Pengiriman</td><td class="text-right">${m.biayaKirim.toLocaleString('id-ID')}</td></tr>
                <tr><td colspan="5" class="text-right">Asuransi</td><td class="text-right">${m.asuransi.toLocaleString('id-ID')}</td></tr>
                <tr style="background:#f1f5f9;"><td colspan="5" class="text-right bold">Total Pembayaran</td><td class="text-right bold">${fmtRp(m.totalPembayaran)}</td></tr>
            </tbody>
        </table>
        <div class="terbilang-box" style="margin-bottom:8px; font-size:8.6pt;"><strong>Terbilang :</strong> ${esc(terbilangRp(m.totalPembayaran))}</div>
        <p style="text-align:justify; font-size:9pt; margin-bottom:5px; line-height:1.45;">
            Penyerahan barang kami tunggu paling lambat tanggal <strong>${esc(fmtDateId(m.tglBatasSerah))}</strong> dan pembayaran akan kami lakukan setelah barang diterima.
        </p>
        <p style="text-align:justify; font-size:9pt; margin-bottom:14px;">
            Demikian Surat Pesanan ini kami sampaikan. Atas perhatian dan kerjasama yang terjalin baik, kami ucapkan terima kasih.
        </p>
        <div class="sig-right" style="font-size:9.1pt;">
            <div style="width:42%; text-align:center;">
                <div>Hormat kami,</div>
                <div>Kepala Sekolah,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.ks.nama)}</div>
                <div>${esc(fmtNip(m.ks.nip))}</div>
            </div>
        </div>
    </div>`;
}

// ---------- SHEET 6: PEMERIKSAAN (SURAT HASIL PEMERIKSAAN) ----------
function buildSiplahPemeriksaanDoc(tx, extraClass = '') {
    const m = getSiplahTxMeta(tx);
    const w = m.pemeriksaanWords;
    const items = m.items.length ? m.items : [{ nama: tx.uraian || '-', vol: 1 }];
    const rows = items.map((it, i) => `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td>${esc(it.nama || '-')}</td>
            <td class="text-center">${esc(it.vol)}</td>
            <td class="text-center">${esc(it.spesifikasiStatus || 'Sesuai')}</td>
            <td class="text-center">${esc(it.kondisiStatus || 'Baik')}</td>
        </tr>`).join('');
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.1pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:13pt; margin-bottom:2px; text-decoration:underline;">SURAT HASIL PEMERIKSAAN</div>
        <div class="doc-subtitle" style="margin-bottom:10px;">Nomor : <strong>${esc(m.noPemeriksaan)}</strong></div>
        <p style="margin-bottom:6px; text-align:justify;">
            Pada hari ini <strong>${esc(w.hari)}</strong> tanggal <strong>${esc(w.tglKata)}</strong> bulan <strong>${esc(w.bln)}</strong> tahun <strong>${esc(w.thnKata)}</strong>, sesuai dengan:
        </p>
        <table class="plain" style="margin-bottom:8px; margin-left:14px; font-size:9pt;">
            <tr><td style="width:170px; padding:1px 0;">Nomor Surat Pesanan</td><td style="width:10px;">:</td><td class="bold">${esc(m.noPesanan)}</td></tr>
            <tr><td style="padding:1px 0;">Tanggal</td><td>:</td><td>${esc(fmtDateId(m.tglPesanan))}</td></tr>
            <tr><td style="padding:1px 0;">Nama Pekerjaan</td><td>:</td><td>${esc(m.kategoriSiplah)}</td></tr>
            <tr><td style="padding:1px 0;">Tahun</td><td>:</td><td>${esc(m.tahun)}</td></tr>
        </table>
        <div style="margin-bottom:4px;">Yang bertandatangan di bawah ini:</div>
        <table class="plain" style="margin-bottom:8px; margin-left:14px; font-size:9pt;">
            <tr><td style="width:170px; padding:1px 0;">Nama</td><td style="width:10px;">:</td><td class="bold">${esc(m.ks.nama)}</td></tr>
            <tr><td style="padding:1px 0;">Jabatan</td><td>:</td><td>Kepala Sekolah</td></tr>
            <tr><td style="padding:1px 0;">Nama Satuan Pendidikan</td><td>:</td><td class="bold">${esc(m.sc.sekolah || '-')}</td></tr>
            <tr><td style="padding:1px 0;">Alamat Satuan Pendidikan</td><td>:</td><td>${esc(m.sc.alamat || '-')}</td></tr>
            <tr><td style="padding:1px 0;">No. Telepon</td><td>:</td><td>${esc(m.sc.telp || '-')}</td></tr>
        </table>
        <p style="margin-bottom:10px; text-align:justify; line-height:1.45;">
            Telah melakukan pemeriksaan terhadap hasil pekerjaan sesuai dengan pesanan yang dimaksud pada Rincian Pekerjaan. Demikian Surat Pemeriksaan hasil pekerjaan ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana seharusnya.
        </p>
        <div class="text-right" style="margin-bottom:4px; font-size:9pt;">${esc(m.kotaTtd)}, ${esc(fmtDateId(m.tglPemeriksaan))}</div>
        <div class="sig-grid-2" style="margin-bottom:14px; font-size:9pt;">
            <div>
                <div class="bold">PIHAK PERTAMA</div>
                <div>${esc(m.v.nama)}</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.v.pimpinan)}</div>
                <div>${esc(m.v.jabatan)}</div>
            </div>
            <div>
                <div class="bold">PIHAK KEDUA</div>
                <div>Kepala ${esc(m.sc.sekolah || '-')}</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.ks.nama)}</div>
                <div>${esc(fmtNip(m.ks.nip))}</div>
            </div>
        </div>
        <table class="tbl" style="font-size:8.7pt; margin-bottom:14px;">
            <thead>
                <tr style="background:#d9d9d9;">
                    <th style="width:34px;">No</th>
                    <th>Nama Barang/Jasa</th>
                    <th style="width:74px;">Jumlah</th>
                    <th style="width:105px;">Spesifikasi</th>
                    <th style="width:90px;">Kondisi</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="text-center" style="font-size:9pt;">
            <div class="bold">PEMERIKSA BARANG</div>
            <div class="sig-space"></div>
            <div class="bold underline">${esc(m.ks.nama)}</div>
            <div>${esc(fmtNip(m.ks.nip))}</div>
        </div>
    </div>`;
}

// ---------- SHEET 7: BAST (BERITA ACARA SERAH TERIMA + LAMPIRAN GAMBAR) ----------
function buildSiplahBastDoc(tx, extraClass = '') {
    const m = getSiplahTxMeta(tx);
    const w = m.bastWords;
    const items = m.items.length ? m.items : [{ nama: tx.uraian || '-', vol: 1 }];
    const rows = items.map((it, i) => {
        const dipesan = Number(it.vol) || 0;
        const baik = it.qtyBaik !== undefined && it.qtyBaik !== '' ? Number(it.qtyBaik) : dipesan;
        const rusak = it.qtyRusak !== undefined && it.qtyRusak !== '' ? Number(it.qtyRusak) : Math.max(0, dipesan - baik);
        return `
        <tr>
            <td class="text-center">${i + 1}</td>
            <td>${esc(it.nama || '-')}</td>
            <td class="text-center">${dipesan}</td>
            <td class="text-center">${baik}</td>
            <td class="text-center">${rusak}</td>
        </tr>`;
    }).join('');
    const showPhotos = tx.cetakLampiranGambar !== false;
    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:8.9pt;">
        ${buildKopHtml()}
        <div class="doc-title" style="font-size:13pt; margin-bottom:2px; text-decoration:underline;">BERITA ACARA SERAH TERIMA</div>
        <div class="doc-subtitle" style="margin-bottom:8px;">Nomor : <strong>${esc(m.noBast)}</strong></div>
        <p style="margin-bottom:5px; text-align:justify;">
            Pada hari ini <strong>${esc(w.hari)}</strong> tanggal <strong>${esc(w.tglNum)}</strong> bulan <strong>${esc(w.bln)}</strong> tahun <strong>${esc(w.thnKata)}</strong>, sesuai dengan:
        </p>
        <table class="plain" style="margin-bottom:6px; margin-left:14px; font-size:8.8pt;">
            <tr><td style="width:170px; padding:1px 0;">Nomor Surat Pesanan</td><td style="width:10px;">:</td><td class="bold">${esc(m.noPesanan)}</td></tr>
            <tr><td style="padding:1px 0;">Nama Pekerjaan</td><td>:</td><td>${esc(m.kategoriSiplah)}</td></tr>
            <tr><td style="padding:1px 0;">Tanggal</td><td>:</td><td>${esc(fmtDateId(m.tglPesanan))}</td></tr>
            <tr><td style="padding:1px 0;">Tanggal Barang diterima</td><td>:</td><td>${esc(fmtDateId(m.tglBast))}</td></tr>
        </table>
        <div style="margin-bottom:3px;">Yang bertandatangan di bawah ini:</div>
        <table class="plain" style="margin-bottom:6px; font-size:8.7pt;">
            <tr><td style="width:18px;">1</td><td style="width:155px;">Nama</td><td style="width:10px;">:</td><td class="bold">${esc(m.v.pimpinan)}</td></tr>
            <tr><td></td><td>Jabatan</td><td>:</td><td>${esc(m.v.jabatan)}</td></tr>
            <tr><td></td><td>Nama Penyedia</td><td>:</td><td class="bold">${esc(m.v.nama)}</td></tr>
            <tr><td></td><td>Alamat Penyedia</td><td>:</td><td>${esc(m.v.alamat)}</td></tr>
            <tr><td></td><td>No. Telepon</td><td>:</td><td>${esc(m.v.telp)}</td></tr>
            <tr><td></td><td colspan="3" class="italic">Sebagai pihak yang menyerahkan, selanjutnya disebut <strong>PIHAK PERTAMA</strong></td></tr>
            <tr><td style="padding-top:4px;">2</td><td style="padding-top:4px;">Nama</td><td style="padding-top:4px;">:</td><td style="padding-top:4px;" class="bold">${esc(m.ks.nama)}</td></tr>
            <tr><td></td><td>Jabatan</td><td>:</td><td>Kepala Sekolah</td></tr>
            <tr><td></td><td>Nama Satuan Pendidikan</td><td>:</td><td class="bold">${esc(m.sc.sekolah || '-')}</td></tr>
            <tr><td></td><td>Alamat Satuan Pendidikan</td><td>:</td><td>${esc(m.sc.alamat || '-')}</td></tr>
            <tr><td></td><td>No. Telepon</td><td>:</td><td>${esc(m.sc.telp || '-')}</td></tr>
            <tr><td></td><td colspan="3" class="italic">Sebagai pihak yang menerima, selanjutnya disebut <strong>PIHAK KEDUA</strong></td></tr>
        </table>
        <p style="margin-bottom:4px; text-align:justify; line-height:1.4;">
            PIHAK PERTAMA menyerahkan hasil pekerjaan <strong>${esc(m.spesifikasi)}</strong> kepada PIHAK KEDUA, dan PIHAK KEDUA telah menerima hasil pekerjaan tersebut dalam jumlah yang lengkap dan kondisi yang baik sesuai dengan Lampiran Rincian Pekerjaan.
        </p>
        <p style="margin-bottom:4px; text-align:justify;">Berita Acara Serah Terima ini berfungsi sebagai bukti serah terima hasil pekerjaan kepada PIHAK KEDUA, untuk selanjutnya dicatat pada buku penerimaan barang Satuan Pendidikan.</p>
        <p style="margin-bottom:10px; text-align:justify;">Demikian Berita Acara Serah Terima ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana seharusnya.</p>
        <div class="text-right" style="margin-bottom:3px; font-size:8.8pt;">${esc(m.kotaTtd)}, ${esc(fmtDateId(m.tglBast))}</div>
        <div class="sig-grid-2" style="font-size:8.8pt; margin-bottom:10px;">
            <div>
                <div class="bold">PIHAK PERTAMA</div>
                <div>Penyedia,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.v.pimpinan)}</div>
                <div>${esc(m.v.jabatan)}</div>
            </div>
            <div>
                <div class="bold">PIHAK KEDUA</div>
                <div>Pelaksana,</div>
                <div class="sig-space"></div>
                <div class="bold underline">${esc(m.ks.nama)}</div>
                <div>${esc(fmtNip(m.ks.nip))}</div>
            </div>
        </div>
        <div class="text-center" style="font-size:8.8pt; margin-bottom:10px;">
            <div class="bold">PEMERIKSA BARANG</div>
            <div class="sig-space"></div>
            <div class="bold underline">${esc(m.ks.nama)}</div>
            <div>${esc(fmtNip(m.ks.nip))}</div>
        </div>
        <div class="bold" style="font-size:9pt; margin-bottom:4px;">Lampiran Rincian Pekerjaan:</div>
        <table class="tbl" style="font-size:8.5pt; margin-bottom:10px;">
            <thead>
                <tr style="background:#d9d9d9;">
                    <th style="width:32px;">No</th>
                    <th>Nama Barang/Jasa</th>
                    <th style="width:92px;">Jumlah Dipesan</th>
                    <th style="width:110px;">Jumlah Diterima Kondisi Baik</th>
                    <th style="width:108px;">Jumlah Diterima Kondisi Rusak</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        ${showPhotos ? `
        <div style="page-break-inside:avoid; break-inside:avoid; margin-top:8px;">
            <div class="bold" style="font-size:9pt; margin-bottom:5px; text-align:center; background:#f1f5f9; border:1px solid #000; padding:3px;">Lampiran Gambar</div>
            ${_buildSiplahPhotoGridHtml(tx.photos, 'Belum ada foto dokumentasi barang yang diunggah.')}
        </div>` : ''}
    </div>`;
}

// ---------- EKSPOR EXCEL 7 SHEET DATA PENDUKUNG SIPLAH (EXCELJS) ----------
async function exportSiplahWorkbookExcel() {
    if (typeof ExcelJS === 'undefined') {
        if (typeof XLSX !== 'undefined' && typeof exportSpjToExcel === 'function') {
            exportSpjToExcel();
            return;
        }
        toast('Library ExcelJS belum siap.', 'error');
        return;
    }
    const txs = getFilteredTransactions();
    if (!txs.length) { toast('Belum ada transaksi SIPLah pada bulan ini.', 'error'); return; }
    const activeTx = getActiveTransaction() || txs[0];
    const m = getSiplahTxMeta(activeTx);
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const wb = new ExcelJS.Workbook();
    wb.creator = 'SPJ BOS Terpadu';

    const styleHeader = (cell) => {
        cell.font = { name: 'Calibri', size: 10, bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    };
    const thinBorder = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

    // 1. Sheet: data
    const wsData = wb.addWorksheet('data', { views: [{ state: 'frozen', ySplit: 9 }] });
    wsData.addRow(['', 'TAHUN ANGGARAN', String(sc.tahun || '2026')]);
    wsData.addRow([]);
    wsData.addRow(['', 'Sekolah', sc.sekolah || '-']);
    wsData.addRow(['', 'Alamat', sc.alamat || '-']);
    wsData.addRow(['', 'Kepala Sekolah', ks.nama || '-']);
    wsData.addRow(['', 'NIP', String(ks.nip || '-')]);
    wsData.addRow(['', 'Kategori Barang/Jasa', m.kategoriSiplah]);
    wsData.mergeCells('C7:F7');
    wsData.addRow([]);
    const hRow = wsData.addRow([
        'No', 'Bulan', 'No. Bukti', 'Tgl. Pesanan', 'Jumlah Barang/Jasa',
        'Spesifikasi/ruang lingkup barang/jasa', 'Waktu serah terima', 'Alokasi Anggaran',
        'Penyedia', 'nama penyedia', 'Direktur penyedia', 'link SIPLah', 'NPWP', 'Alamat', 'No. Telp'
    ]);
    hRow.eachCell(styleHeader);
    txs.forEach((tx, idx) => {
        const tm = getSiplahTxMeta(tx);
        const r = wsData.addRow([
            idx + 1, tm.bulanOnly, tx.noBukti || '', fmtDateId(tm.tglPesanan), tm.jumlahRingkas,
            tm.spesifikasi, tm.waktuSerahTerima, tm.totalPembayaran,
            tm.v.jenisPenyedia, tm.v.nama, tm.v.pimpinan, tm.v.linkSiplah, tm.v.npwp, tm.v.alamat, tm.v.telp
        ]);
        r.eachCell((c, colNo) => {
            c.border = thinBorder;
            c.alignment = { vertical: 'middle', wrapText: true, horizontal: colNo === 1 || colNo === 2 || colNo === 3 ? 'center' : (colNo === 8 ? 'right' : 'left') };
        });
        r.getCell(8).numFmt = '#,##0';
        if (tm.v.linkSiplah && /^https?:\/\//i.test(tm.v.linkSiplah)) {
            r.getCell(12).value = { text: tm.v.linkSiplah, hyperlink: tm.v.linkSiplah };
            r.getCell(12).font = { color: { argb: 'FF0563C1' }, underline: true };
        }
    });
    wsData.columns = [5, 13, 12, 18, 16, 36, 26, 16, 14, 24, 20, 32, 18, 34, 15].map(w => ({ width: w }));

    // 2. Sheet: Workplan
    const wsWp = wb.addWorksheet('Workplan');
    wsWp.mergeCells('A1:C1'); wsWp.getCell('A1').value = 'DOKUMEN PERENCANAAN'; wsWp.getCell('A1').font = { bold: true, size: 13 }; wsWp.getCell('A1').alignment = { horizontal: 'center' };
    wsWp.addRow([`No. : ${activeTx.noBukti || '-'}`, '', m.bulanLabel]);
    wsWp.addRow(['Nama Satuan pendidikan', `: ${sc.sekolah || '-'}`, '']);
    wsWp.addRow(['Alamat', `: ${sc.alamat || '-'}`, '']);
    wsWp.addRow(['Kategori Barang/Jasa', `: ${m.kategoriSiplah}`, '']);
    wsWp.addRow([]);
    const wpHdr = wsWp.addRow(['No', 'Jenis', 'Keterangan']); wpHdr.eachCell(styleHeader);
    [
        [1, 'Jumlah Barang/Jasa', m.jumlahRingkas],
        [2, 'Spesifikasi/ruang lingkup barang/jasa', m.spesifikasi],
        [3, 'Waktu serah terima', m.waktuSerahTerima],
        [4, 'Lokasi serah terima', sc.sekolah || '-'],
        [5, 'Alokasi Anggaran', m.totalPembayaran],
        [6, 'Persyaratan Penyedia', `Penyedia : ${m.v.jenisPenyedia}\na. Pemilik/Direktur: ${m.v.pimpinan}\n${m.v.nama}\n${m.v.linkSiplah}\nb. NPWP: ${m.v.npwp}\nc. Alamat: ${m.v.alamat}\nTelp.: ${m.v.telp}`]
    ].forEach(arr => {
        const r = wsWp.addRow(arr);
        r.eachCell((c, cn) => { c.border = thinBorder; c.alignment = { vertical: 'top', wrapText: true, horizontal: cn === 1 ? 'center' : 'left' }; });
        if (arr[0] === 5) r.getCell(3).numFmt = '"Rp"#,##0';
    });
    wsWp.addRow([]); wsWp.addRow(['', '', `${m.kotaTtd}, ${fmtDateId(m.tglPesanan)}`]); wsWp.addRow(['', '', 'Pelaksana,']); wsWp.addRow([]); wsWp.addRow([]);
    wsWp.addRow(['', '', ks.nama]); wsWp.addRow(['', '', fmtNip(ks.nip)]);
    wsWp.columns = [{ width: 6 }, { width: 32 }, { width: 52 }];

    const isNonSiplah = activeTx?.jalurPengadaan === 'non_siplah';
    if (isNonSiplah) {
    // 3. Sheet: Pembandingan
    const wsPb = wb.addWorksheet('Pembandingan');
    wsPb.mergeCells('A1:C1'); wsPb.getCell('A1').value = 'DOKUMEN HASIL PEMBANDINGAN'; wsPb.getCell('A1').font = { bold: true, size: 13 }; wsPb.getCell('A1').alignment = { horizontal: 'center' };
    wsPb.addRow(['Nama Satuan pendidikan', `: ${sc.sekolah || '-'}`, '']);
    wsPb.addRow(['Hasil Pembandingan', `: ${m.catatanPembandingan || '-'}`, '']);
    wsPb.addRow([]);
    const pbHdr = wsPb.addRow(['Komponen', 'PRODUK I', 'PRODUK II']); pbHdr.eachCell(styleHeader);
    [
        ['Nama Calon Penyedia', m.p1.penyedia, m.p2.penyedia],
        ['Nama Produk', m.p1.produk, m.p2.produk],
        ['Harga Total', m.p1.harga || 0, m.p2.harga || 0],
        ['Spesifikasi', m.p1.spesifikasi, m.p2.spesifikasi],
        ['Estimasi Pengiriman', m.p1.estimasi, m.p2.estimasi],
        ['Alamat Calon Penyedia', m.p1.alamat, m.p2.alamat]
    ].forEach(arr => {
        const r = wsPb.addRow(arr);
        r.eachCell(c => { c.border = thinBorder; c.alignment = { vertical: 'top', wrapText: true }; });
        if (arr[0] === 'Harga Total') { r.getCell(2).numFmt = '#,##0'; r.getCell(3).numFmt = '#,##0'; }
    });
    wsPb.addRow([]); wsPb.addRow(['', '', `${m.kotaTtd}, ${fmtDateId(m.tglPesanan)}`]); wsPb.addRow(['', '', 'Pelaksana,']); wsPb.addRow([]); wsPb.addRow([]);
    wsPb.addRow(['', '', ks.nama]); wsPb.addRow(['', '', fmtNip(ks.nip)]);
    wsPb.columns = [{ width: 26 }, { width: 34 }, { width: 34 }];

    // 4. Sheet: Negosiasi
    const wsNg = wb.addWorksheet('Negosiasi');
    wsNg.mergeCells('A1:F1'); wsNg.getCell('A1').value = 'DOKUMEN HASIL NEGOSIASI'; wsNg.getCell('A1').font = { bold: true, size: 13 }; wsNg.getCell('A1').alignment = { horizontal: 'center' };
    wsNg.addRow(['Nama Satuan pendidikan', `: ${sc.sekolah || '-'}`]);
    wsNg.addRow(['Alamat Satuan pendidikan', `: ${sc.alamat || '-'}`]);
    wsNg.addRow(['Nama Calon Penyedia', `: ${m.v.nama}`]);
    wsNg.addRow(['Alamat Calon Penyedia', `: ${m.v.alamat}`]);
    wsNg.addRow(['Tanggal Terima Barang/Jasa', `: ${m.waktuSerahTerima}`]);
    wsNg.addRow(['Hasil Negosiasi', `: ${m.hasilNegosiasi || 'Harga telah disepakati.'}`]);
    wsNg.addRow([]);
    const ngHdr = wsNg.addRow(['No', 'Nama Produk', 'Jumlah (QTY)', 'Harga Penawaran', 'Harga Negosiasi', 'Keterangan']); ngHdr.eachCell(styleHeader);
    const ngStart = wsNg.rowCount + 1;
    (m.items.length ? m.items : [{ nama: activeTx.uraian || '-', vol: 1, harga: m.totalHarga }]).forEach((it, i) => {
        const hNego = Math.round(Number(it.harga) || 0);
        const hTawar = Number(it.hargaPenawaran) > 0 ? Math.round(Number(it.hargaPenawaran)) : hNego;
        const r = wsNg.addRow([i + 1, it.nama || '-', Number(it.vol) || 0, hTawar, hNego, i === 0 ? m.keteranganNegosiasi : '']);
        r.eachCell((c, cn) => { c.border = thinBorder; c.alignment = { vertical: 'middle', wrapText: true, horizontal: cn === 1 || cn === 3 ? 'center' : (cn === 4 || cn === 5 ? 'right' : 'left') }; });
        r.getCell(4).numFmt = '#,##0'; r.getCell(5).numFmt = '#,##0';
    });
    if (wsNg.rowCount > ngStart) wsNg.mergeCells(`F${ngStart}:F${wsNg.rowCount}`);
    wsNg.columns = [{ width: 6 }, { width: 32 }, { width: 13 }, { width: 16 }, { width: 16 }, { width: 32 }];

    // 5. Sheet: Surat Pesanan
    const wsSp = wb.addWorksheet('Surat Pesanan');
    wsSp.mergeCells('A1:F1'); wsSp.getCell('A1').value = 'SURAT PESANAN'; wsSp.getCell('A1').font = { bold: true, size: 13 }; wsSp.getCell('A1').alignment = { horizontal: 'center' };
    wsSp.mergeCells('A2:F2'); wsSp.getCell('A2').value = `Nomor : ${m.noPesanan}`; wsSp.getCell('A2').alignment = { horizontal: 'center' };
    wsSp.addRow(['', '', '', '', '', `${m.kotaTtd}, ${fmtDateId(m.tglPesanan)}`]);
    wsSp.addRow(['Kepada Yth.', m.v.nama]); wsSp.addRow(['', m.v.alamat]); wsSp.addRow([]);
    const spHdr = wsSp.addRow(['No.', 'Nama Barang/Jasa', 'Jumlah', 'Satuan', 'Harga Satuan', 'Total Harga termasuk Pajak']); spHdr.eachCell(styleHeader);
    (m.items.length ? m.items : [{ nama: activeTx.uraian || '-', vol: 1, satuan: 'paket', harga: m.totalHarga }]).forEach((it, i) => {
        const jml = Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0));
        const r = wsSp.addRow([i + 1, it.nama || '-', Number(it.vol) || 0, it.satuan || 'Paket', Math.round(Number(it.harga) || 0), jml]);
        r.eachCell((c, cn) => { c.border = thinBorder; c.alignment = { horizontal: cn === 1 || cn === 3 || cn === 4 ? 'center' : (cn >= 5 ? 'right' : 'left') }; });
        r.getCell(5).numFmt = '#,##0'; r.getCell(6).numFmt = '#,##0';
    });
    [['Total Harga', m.totalHarga], ['PPN', m.ppn], ['Biaya Pengiriman', m.biayaKirim], ['Asuransi', m.asuransi], ['Total Pembayaran', m.totalPembayaran]].forEach(([lbl, val]) => {
        const r = wsSp.addRow(['', '', '', '', lbl, val]);
        r.getCell(5).font = { bold: lbl.startsWith('Total') }; r.getCell(5).border = thinBorder;
        r.getCell(6).numFmt = '#,##0'; r.getCell(6).font = { bold: lbl.startsWith('Total') }; r.getCell(6).border = thinBorder;
    });
    wsSp.addRow([`Terbilang : ${terbilangRp(m.totalPembayaran)}`]);
    wsSp.columns = [{ width: 6 }, { width: 34 }, { width: 10 }, { width: 12 }, { width: 16 }, { width: 22 }];

    // 6. Sheet: Pemeriksaan
    const wsPm = wb.addWorksheet('Pemeriksaan');
    wsPm.mergeCells('A1:E1'); wsPm.getCell('A1').value = 'SURAT HASIL PEMERIKSAAN'; wsPm.getCell('A1').font = { bold: true, size: 13 }; wsPm.getCell('A1').alignment = { horizontal: 'center' };
    wsPm.mergeCells('A2:E2'); wsPm.getCell('A2').value = `Nomor : ${m.noPemeriksaan}`; wsPm.getCell('A2').alignment = { horizontal: 'center' };
    wsPm.addRow(['Nomor Surat Pesanan', `: ${m.noPesanan}`]);
    wsPm.addRow(['Tanggal', `: ${fmtDateId(m.tglPesanan)}`]);
    wsPm.addRow(['Nama Pekerjaan', `: ${m.kategoriSiplah}`]); wsPm.addRow([]);
    const pmHdr = wsPm.addRow(['No', 'Nama Barang/Jasa', 'Jumlah', 'Spesifikasi', 'Kondisi']); pmHdr.eachCell(styleHeader);
    (m.items.length ? m.items : [{ nama: activeTx.uraian || '-', vol: 1 }]).forEach((it, i) => {
        const r = wsPm.addRow([i + 1, it.nama || '-', Number(it.vol) || 0, it.spesifikasiStatus || 'Sesuai', it.kondisiStatus || 'Baik']);
        r.eachCell((c, cn) => { c.border = thinBorder; c.alignment = { horizontal: cn === 2 ? 'left' : 'center' }; });
    });
    wsPm.columns = [{ width: 6 }, { width: 36 }, { width: 12 }, { width: 16 }, { width: 14 }];

    // 7. Sheet: BAST
    const wsBa = wb.addWorksheet('BAST');
    wsBa.mergeCells('A1:E1'); wsBa.getCell('A1').value = 'BERITA ACARA SERAH TERIMA'; wsBa.getCell('A1').font = { bold: true, size: 13 }; wsBa.getCell('A1').alignment = { horizontal: 'center' };
    wsBa.mergeCells('A2:E2'); wsBa.getCell('A2').value = `Nomor : ${m.noBast}`; wsBa.getCell('A2').alignment = { horizontal: 'center' };
    wsBa.addRow(['Nomor Surat Pesanan', `: ${m.noPesanan}`]);
    wsBa.addRow(['Tanggal Barang diterima', `: ${fmtDateId(m.tglBast)}`]);
    wsBa.addRow(['PIHAK PERTAMA (Penyedia)', `: ${m.v.pimpinan} (${m.v.nama})`]);
    wsBa.addRow(['PIHAK KEDUA (Sekolah)', `: ${ks.nama} (${sc.sekolah || '-'})`]); wsBa.addRow([]);
    const baHdr = wsBa.addRow(['No', 'Nama Barang/Jasa', 'Jumlah Dipesan', 'Jumlah Diterima Kondisi Baik', 'Jumlah Diterima Kondisi Rusak']); baHdr.eachCell(styleHeader);
    (m.items.length ? m.items : [{ nama: activeTx.uraian || '-', vol: 1 }]).forEach((it, i) => {
        const dipesan = Number(it.vol) || 0;
        const baik = it.qtyBaik !== undefined && it.qtyBaik !== '' ? Number(it.qtyBaik) : dipesan;
        const rusak = it.qtyRusak !== undefined && it.qtyRusak !== '' ? Number(it.qtyRusak) : Math.max(0, dipesan - baik);
        const r = wsBa.addRow([i + 1, it.nama || '-', dipesan, baik, rusak]);
        r.eachCell((c, cn) => { c.border = thinBorder; c.alignment = { horizontal: cn === 2 ? 'left' : 'center' }; });
    });
    wsBa.columns = [{ width: 6 }, { width: 34 }, { width: 15 }, { width: 22 }, { width: 22 }];
    }

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const bnuSlug = String(activeTx.noBukti || 'SIPLah').replace(/[^a-zA-Z0-9]+/g, '_');
    const scSlug = String(sc.sekolah || 'Sekolah').replace(/[^a-zA-Z0-9]+/g, '_');
    a.href = url;
    a.download = isNonSiplah
        ? `Data_Pendukung_NonSIPLah_${bnuSlug}_${scSlug}.xlsx`
        : `Workplan_SIPLah_${bnuSlug}_${scSlug}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast(isNonSiplah
        ? 'File Excel Non-SIPLah (7 sheet lengkap) berhasil diunduh!'
        : 'File Excel SIPLah (data + Workplan) berhasil diunduh!', 'success');
}
