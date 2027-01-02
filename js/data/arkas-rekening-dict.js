// ==================== KAMUS KODE REKENING ARKAS BOSP ====================
const ARKAS_REKENING_DICT = {
    '5.1': 'Belanja Operasional',
    '5.1.02.01.01.0001': 'Belanja Bahan-Bahan Bangunan dan Konstruksi',
    '5.1.02.01.01.0002': 'Belanja Bahan-Bahan Kimia',
    '5.1.02.01.01.0004': 'Belanja Bahan-Bahan Bakar dan Pelumas',
    '5.1.02.01.01.0005': 'Belanja Bahan-Bahan Baku Praktek KBM',
    '5.1.02.01.01.0008': 'Belanja Bahan-Bahan/Bibit Tanaman',
    '5.1.02.01.01.0009': 'Belanja Bahan-Isi Tabung Pemadam Kebakaran',
    '5.1.02.01.01.0010': 'Belanja Bahan-Isi Tabung Gas',
    '5.1.02.01.01.0011': 'Belanja Bahan-Bahan/Bibit Ternak/Bibit Ikan',
    '5.1.02.01.01.0012': 'Belanja Bahan-Bahan Lainnya',
    '5.1.02.01.01.0013': 'Belanja Suku Cadang-Suku Cadang Alat Angkutan',
    '5.1.02.01.01.0016': 'Belanja Suku Cadang-Suku Cadang Alat Laboratorium',
    '5.1.02.01.01.0017': 'Belanja Suku Cadang-Suku Cadang Alat Pemancar',
    '5.1.02.01.01.0018': 'Belanja Suku Cadang-Suku Cadang Alat Studio dan Komunikasi',
    '5.1.02.01.01.0019': 'Belanja Suku Cadang-Suku Cadang Alat Pertanian',
    '5.1.02.01.01.0020': 'Belanja Suku Cadang-Suku Cadang Alat Bengkel',
    '5.1.02.01.01.0024': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor',
    '5.1.02.01.01.0025': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Kertas dan Cover',
    '5.1.02.01.01.0026': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Cetak dan Penggandaan',
    '5.1.02.01.01.0027': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Benda Pos',
    '5.1.02.01.01.0029': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Komputer',
    '5.1.02.01.01.0030': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Perabot Kantor',
    '5.1.02.01.01.0031': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Listrik',
    '5.1.02.01.01.0032': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Perlengkapan Dinas',
    '5.1.02.01.01.0034': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Perlengkapan Pendukung Olahraga',
    '5.1.02.01.01.0035': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Suvenir/Cendera Mata',
    '5.1.02.01.01.0036': 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat/Bahan untuk Kegiatan Kantor Lainnya',
    '5.1.02.01.01.0037': 'Belanja Obat-Obat-Obatan',
    '5.1.02.01.01.0039': 'Belanja Barang untuk Dijual/Diserahkan kepada Masyarakat',
    '5.1.02.01.01.0043': 'Belanja Natura dan Pakan-Natura',
    '5.1.02.01.01.0045': 'Belanja Natura dan Pakan-Natura dan Pakan Lainnya',
    '5.1.02.01.01.0052': 'Belanja Makanan dan Minuman Rapat / Konsumsi Tamu',
    '5.1.02.01.01.0053': 'Belanja Makanan dan Minuman Jamuan Tamu / Konsumsi Tamu',
    '5.1.02.01.01.0054': 'Belanja Makanan dan Minuman Penambah Daya Tahan Tubuh',
    '5.1.02.01.01.0055': 'Belanja Makanan dan Minuman pada Fasilitas Pelayanan Urusan Pendidikan',
    '5.1.02.01.01.0056': 'Belanja Makanan dan Minuman pada Fasilitas Pelayanan Urusan Sosial',
    '5.1.02.01.01.0057': 'Belanja Makanan dan Minuman Aktivitas Lapangan / Kegiatan',
    '5.1.02.01.01.0058': 'Belanja Makanan dan Minuman Aktivitas Lapangan',
    '5.1.02.01.01.0064': 'Belanja Pakaian Dinas Lapangan (PDL)',
    '5.1.02.01.01.0066': 'Belanja Pakaian Dinas Upacara (PDU)',
    '5.1.02.01.01.0067': 'Belanja Pakaian Penyelamatan',
    '5.1.02.01.01.0069': 'Belanja Pakaian Teknik',
    '5.1.02.01.01.0071': 'Belanja Pakaian Kerja Laboratorium',
    '5.1.02.01.01.0072': 'Belanja Pakaian Kerja Bengkel',
    '5.1.02.01.01.0074': 'Belanja Pakaian Adat Daerah',
    '5.1.02.01.01.0075': 'Belanja Pakaian Batik Tradisional',
    '5.1.02.01.01.0076': 'Belanja Pakaian Olahraga',
    '5.1.02.01.01.0077': 'Belanja Pakaian Paskibraka',
    '5.1.02.01.02.0003': 'Belanja Komponen-Komponen Peralatan',
    '5.1.02.02.01.0003': 'Honorarium Narasumber atau Pembahas, Moderator, Pembawa Acara, dan Panitia',
    '5.1.02.02.01.0004': 'Honorarium Tim Pelaksana Kegiatan dan Sekretariat Tim Pelaksana Kegiatan',
    '5.1.02.02.01.0006': 'Honorarium Penyuluhan atau Pendampingan',
    '5.1.02.02.01.0007': 'Honorarium Rohaniwan',
    '5.1.02.02.01.0008': 'Honorarium Tim Penyusunan Jurnal, Buletin, Majalah, Pengelola Teknologi Informasi dan Pengelola Website',
    '5.1.02.02.01.0009': 'Honorarium Penyelenggara Ujian',
    '5.1.02.02.01.0011': 'Honorarium Penyelenggaraan Kegiatan Pendidikan dan Pelatihan',
    '5.1.02.02.01.0013': 'Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
    '5.1.02.02.01.0014': 'Belanja Jasa Tenaga Kesehatan',
    '5.1.02.02.01.0015': 'Belanja Jasa Tenaga Laboratorium',
    '5.1.02.02.01.0016': 'Belanja Jasa Tenaga Penanganan Prasarana dan Sarana Umum / Upah Tukang',
    '5.1.02.02.01.0025': 'Belanja Jasa Tenaga Kesenian dan Kebudayaan',
    '5.1.02.02.01.0026': 'Belanja Jasa Tenaga Administrasi',
    '5.1.02.02.01.0027': 'Belanja Jasa Tenaga Operator Komputer',
    '5.1.02.02.01.0028': 'Belanja Jasa Tenaga Pelatih Olahraga / Ekstrakurikuler',
    '5.1.02.02.01.0029': 'Belanja Jasa Tenaga Ahli / Pembayaran Honor Pembina Ekstrakurikuler',
    '5.1.02.02.01.0030': 'Belanja Jasa Tenaga Kebersihan',
    '5.1.02.02.01.0031': 'Belanja Jasa Tenaga Keamanan',
    '5.1.02.02.01.0035': 'Belanja Jasa Tenaga Teknisi Mekanik dan Listrik',
    '5.1.02.02.01.0036': 'Belanja Jasa Audit/Surveillance ISO',
    '5.1.02.02.01.0037': 'Belanja Jasa Juri Perlombaan/Pertandingan',
    '5.1.02.02.01.0038': 'Belanja Jasa Tata Rias',
    '5.1.02.02.01.0041': 'Belanja Jasa Pemasangan Instalasi Telepon, Air, dan Listrik',
    '5.1.02.02.01.0042': 'Belanja Jasa Pelaksanaan Transaksi Keuangan',
    '5.1.02.02.01.0047': 'Belanja Jasa Penyelenggaraan Acara / Ekspedisi',
    '5.1.02.02.01.0049': 'Belanja Jasa Pencucian Pakaian, Alat Kesenian dan Kebudayaan, serta Alat Rumah Tangga',
    '5.1.02.02.01.0050': 'Belanja Jasa Kalibrasi',
    '5.1.02.02.01.0051': 'Belanja Jasa Pengolahan Sampah',
    '5.1.02.02.01.0052': 'Belanja Jasa Pembersihan, Pengendalian Hama, dan Fumigasi',
    '5.1.02.02.01.0057': 'Belanja Jasa Operator Kapal',
    '5.1.02.02.01.0059': 'Belanja Tagihan Telepon',
    '5.1.02.02.01.0060': 'Belanja Tagihan Air',
    '5.1.02.02.01.0061': 'Belanja Tagihan Listrik',
    '5.1.02.02.01.0062': 'Belanja Langganan Jurnal/Surat Kabar/Majalah',
    '5.1.02.02.01.0063': 'Belanja Kawat/Faksimili/Internet/TV Berlangganan',
    '5.1.02.02.01.0064': 'Belanja Paket/Pengiriman',
    '5.1.02.02.01.0065': 'Belanja Penambahan Daya',
    '5.1.02.02.01.0066': 'Belanja Registrasi/Keanggotaan',
    '5.1.02.02.01.0067': 'Belanja Pembayaran Bea, dan Perizinan',
    '5.1.02.02.01.0071': 'Belanja Lembur',
    '5.1.02.02.02.0008': 'Belanja Asuransi Barang Milik Daerah',
    '5.1.02.02.03.0002': 'Belanja Sewa Tanah untuk Bangunan Gedung Perdagangan/Perusahaan/Pendidikan',
    '5.1.02.02.04.0001': 'Belanja Sewa Tractor',
    '5.1.02.02.04.0010': 'Belanja Sewa Alat Pengangkat',
    '5.1.02.02.04.0012': 'Belanja Sewa Alat Besar Darat Lainnya',
    '5.1.02.02.04.0022': 'Belanja Sewa Electric Generating Set',
    '5.1.02.02.04.0023': 'Belanja Sewa Pompa',
    '5.1.02.02.04.0031': 'Belanja Sewa Peralatan Selam',
    '5.1.02.02.04.0036': 'Belanja Sewa Kendaraan Bermotor Penumpang',
    '5.1.02.02.04.0037': 'Belanja Sewa Kendaraan Bermotor Angkutan Barang',
    '5.1.02.02.04.0038': 'Belanja Sewa Kendaraan Bermotor Beroda Dua',
    '5.1.02.02.04.0039': 'Belanja Sewa Kendaraan Bermotor Beroda Tiga',
    '5.1.02.02.04.0117': 'Belanja Sewa Alat Kantor Lainnya',
    '5.1.02.02.04.0118': 'Belanja Sewa Mebel',
    '5.1.02.02.04.0123': 'Belanja Sewa Alat Rumah Tangga Lainnya (Home Use)',
    '5.1.02.02.04.0132': 'Belanja Sewa Peralatan Studio Audio',
    '5.1.02.02.04.0133': 'Belanja Sewa Peralatan Studio Video dan Film',
    '5.1.02.02.04.0134': 'Belanja Sewa Peralatan Studio Gambar',
    '5.1.02.02.04.0137': 'Belanja Sewa Alat Studio Lainnya',
    '5.1.02.02.04.0140': 'Belanja Sewa Alat Komunikasi Radio HF/FM',
    '5.1.02.02.04.0308': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Bahasa Indonesia',
    '5.1.02.02.04.0309': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Matematika',
    '5.1.02.02.04.0310': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Dasar',
    '5.1.02.02.04.0311': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Lanjutan',
    '5.1.02.02.04.0312': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Menengah',
    '5.1.02.02.04.0313': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPA Atas',
    '5.1.02.02.04.0314': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:IPS',
    '5.1.02.02.04.0315': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Agama',
    '5.1.02.02.04.0316': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Keterampilan',
    '5.1.02.02.04.0317': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Kesenian',
    '5.1.02.02.04.0318': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:Olahraga',
    '5.1.02.02.04.0319': 'Belanja Sewa Alat Peraga Praktik Sekolah Bidang Studi:PKN',
    '5.1.02.02.04.0320': 'Belanja Sewa Alat Peraga Luar Biasa (Tuna Netra, Terapi Fisik, Tuna Daksa, dan Tuna Rungu)',
    '5.1.02.02.04.0321': 'Belanja Sewa Alat Peraga Kejuruan',
    '5.1.02.02.04.0322': 'Belanja Sewa Alat Peraga PAUD/TK',
    '5.1.02.02.04.0355': 'Belanja Sewa Peralatan Umum',
    '5.1.02.02.04.0406': 'Belanja Sewa Komputer Unit Lainnya',
    '5.1.02.02.04.0411': 'Belanja Sewa Peralatan Komputer Lainnya',
    '5.1.02.02.05.0009': 'Belanja Sewa Bangunan Gedung Tempat Pertemuan',
    '5.1.02.02.05.0011': 'Belanja Sewa Bangunan Gedung Tempat Olahraga',
    '5.1.02.02.05.0030': 'Belanja Sewa Bangunan Gedung Tempat Kerja Lainnya',
    '5.1.02.02.12.0001': 'Belanja Kursus Singkat/Pelatihan',
    '5.1.02.03.02.0036': 'Belanja Pemeliharaan Alat Angkutan-Alat Angkutan Darat Bermotor-Kendaraan Bermotor Penumpang',
    '5.1.02.03.02.0113': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Mesin Ketik',
    '5.1.02.03.02.0115': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Alat Reproduksi (Penggandaan) / Pemeliharaan Printer',
    '5.1.02.03.02.0116': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Alat Penyimpan Perlengkapan Kantor',
    '5.1.02.03.02.0117': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Kantor-Alat Kantor Lainnya',
    '5.1.02.03.02.0118': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Mebel',
    '5.1.02.03.02.0120': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Pembersih',
    '5.1.02.03.02.0121': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Pendingin',
    '5.1.02.03.02.0123': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Rumah Tangga Lainnya (Home Use)',
    '5.1.02.03.02.0124': 'Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat Rumah Tangga-Alat Pemadam Kebakaran',
    '5.1.02.03.02.0308': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:Bahasa Indonesia',
    '5.1.02.03.02.0309': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:Matematika',
    '5.1.02.03.02.0310': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:IPA Dasar',
    '5.1.02.03.02.0311': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:IPA Lanjutan',
    '5.1.02.03.02.0312': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:IPA Menengah',
    '5.1.02.03.02.0313': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:IPA Atas',
    '5.1.02.03.02.0314': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:IPS',
    '5.1.02.03.02.0315': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:Agama',
    '5.1.02.03.02.0316': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:Keterampilan',
    '5.1.02.03.02.0317': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:Kesenian',
    '5.1.02.03.02.0318': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:Olahraga',
    '5.1.02.03.02.0319': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Praktik Sekolah:PKN',
    '5.1.02.03.02.0320': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Luar Biasa',
    '5.1.02.03.02.0321': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga Kejuruan',
    '5.1.02.03.02.0322': 'Belanja Pemeliharaan Alat Laboratorium-Alat Peraga PAUD/TK',
    '5.1.02.03.02.0404': 'Belanja Pemeliharaan Komputer-Komputer Unit-Komputer Jaringan',
    '5.1.02.03.02.0405': 'Belanja Pemeliharaan Komputer-Komputer Unit-Personal Computer',
    '5.1.02.03.02.0407': 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Mainframe',
    '5.1.02.03.02.0408': 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Mini Computer',
    '5.1.02.03.02.0409': 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Personal Computer',
    '5.1.02.03.02.0410': 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Jaringan',
    '5.1.02.03.02.0411': 'Belanja Pemeliharaan Komputer-Peralatan Komputer-Peralatan Komputer Lainnya',
    '5.1.02.03.02.0463': 'Belanja Pemeliharaan Alat Peraga-Alat Peraga Pelatihan dan Percontohan-Alat Peraga Pelatihan',
    '5.1.02.03.02.0504': 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga Atletik',
    '5.1.02.03.02.0505': 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Permainan',
    '5.1.02.03.02.0506': 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Senam',
    '5.1.02.03.02.0507': 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga Air',
    '5.1.02.03.02.0508': 'Belanja Pemeliharaan Peralatan Olahraga-Peralatan Olahraga Udara',
    '5.1.02.03.03.0001': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Kantor',
    '5.1.02.03.03.0002': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gudang',
    '5.1.02.03.03.0005': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Laboratorium',
    '5.1.02.03.03.0006': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Kesehatan',
    '5.1.02.03.03.0008': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Ibadah',
    '5.1.02.03.03.0009': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Pertemuan',
    '5.1.02.03.03.0010': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Pendidikan',
    '5.1.02.03.03.0011': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Olahraga',
    '5.1.02.03.03.0013': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung untuk Pos Jaga',
    '5.1.02.03.03.0016': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Perpustakaan',
    '5.1.02.03.03.0030': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Gedung Tempat Kerja Lainnya',
    '5.1.02.03.03.0033': 'Belanja Pemeliharaan Bangunan Gedung-Bangunan Parkir',
    '5.1.02.03.03.0036': 'Belanja Pemeliharaan Bangunan Gedung-Taman',
    '5.1.02.03.04.0075': 'Belanja Pemeliharaan Instalasi-Instalasi Air Permukaan',
    '5.1.02.03.04.0076': 'Belanja Pemeliharaan Instalasi-Instalasi Air Sumber/Mata Air',
    '5.1.02.03.05.0001': 'Belanja Pemeliharaan Bahan Perpustakaan-Buku Umum',
    '5.1.02.03.05.0021': 'Belanja Pemeliharaan Bahan Perpustakaan-Musik Lainnya',
    '5.1.02.03.05.0028': 'Belanja Pemeliharaan Barang Bercorak Kesenian-Alat Musik',
    '5.1.02.03.05.0030': 'Belanja Pemeliharaan Barang Bercorak Kesenian-Alat Peraga Kesenian',
    '5.1.02.04.01.0001': 'Belanja Perjalanan Dinas Biasa / Luar Daerah',
    '5.1.02.04.01.0003': 'Belanja Perjalanan Dinas Dalam Kota / Dalam Daerah',
    '5.1.02.04.01.0004': 'Belanja Perjalanan Dinas Paket Meeting Dalam Kota',
    '5.1.02.04.01.0005': 'Belanja Perjalanan Dinas Paket Meeting Luar Kota',
    '5.2.02.01.03.0003': 'Belanja Modal Compressor',
    '5.2.02.01.03.0004': 'Belanja Modal Electric Generating Set',
    '5.2.02.01.03.0005': 'Belanja Modal Pompa',
    '5.2.02.03.03.0010': 'Belanja Modal Alat Timbangan/Biara',
    '5.2.02.05.01.0001': 'Belanja Modal Mesin Ketik',
    '5.2.02.05.01.0002': 'Belanja Modal Mesin Hitung/Mesin Jumlah',
    '5.2.02.05.01.0003': 'Belanja Modal Alat Reproduksi (Penggandaan)',
    '5.2.02.05.01.0004': 'Belanja Modal Alat Penyimpan Perlengkapan Kantor',
    '5.2.02.05.01.0005': 'Belanja Modal Alat Kantor Lainnya',
    '5.2.02.05.02.0001': 'Belanja Modal Mebel',
    '5.2.02.05.02.0002': 'Belanja Modal Alat Pengukur Waktu',
    '5.2.02.05.02.0003': 'Belanja Modal Alat Pembersih',
    '5.2.02.05.02.0004': 'Belanja Modal Alat Pendingin',
    '5.2.02.05.02.0005': 'Belanja Modal Alat Dapur',
    '5.2.02.05.02.0006': 'Belanja Modal Alat Rumah Tangga Lainnya (Home Use)',
    '5.2.02.05.02.0007': 'Belanja Modal Alat Pemadam Kebakaran',
    '5.2.02.06.01.0001': 'Belanja Modal Peralatan Studio Audio',
    '5.2.02.06.01.0002': 'Belanja Modal Peralatan Studio Video dan Film',
    '5.2.02.06.01.0003': 'Belanja Modal Peralatan Studio Gambar',
    '5.2.02.06.01.0004': 'Belanja Modal Peralatan Cetak',
    '5.2.02.06.02.0001': 'Belanja Modal Alat Komunikasi Telephone',
    '5.2.02.06.02.0002': 'Belanja Modal Alat Komunikasi Radio SSB',
    '5.2.02.06.02.0003': 'Belanja Modal Alat Komunikasi Radio HF/FM',
    '5.2.02.06.03.0003': 'Belanja Modal Peralatan Pemancar VHF/FM',
    '5.2.02.06.03.0008': 'Belanja Modal Peralatan Antena VHF/FM',
    '5.2.02.06.03.0010': 'Belanja Modal Peralatan Antena SHF/Parabola',
    '5.2.02.06.03.0019': 'Belanja Modal Switcher Antena',
    '5.2.02.08.01.0006': 'Belanja Modal Alat Laboratorium Bahan Bangunan Konstruksi',
    '5.2.02.08.01.0011': 'Belanja Modal Alat Laboratorium Umum',
    '5.2.02.08.01.0012': 'Belanja Modal Alat Laboratorium Mikrobiologi',
    '5.2.02.08.01.0013': 'Belanja Modal Alat Laboratorium Kimia',
    '5.2.02.08.01.0020': 'Belanja Modal Alat Laboratorium Fisika',
    '5.2.02.08.01.0041': 'Belanja Modal Alat Laboratorium Pertanian',
    '5.2.02.08.01.0042': 'Belanja Modal Alat Laboratorium Elektronika dan Daya',
    '5.2.02.08.01.0048': 'Belanja Modal Alat Laboratorium Biologi',
    '5.2.02.08.03.0001': 'Alat Peraga Praktek Sekolah Bidang Studi:Bahasa Indonesia',
    '5.2.02.08.03.0002': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Matematika',
    '5.2.02.08.03.0003': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Dasar',
    '5.2.02.08.03.0004': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Lanjutan',
    '5.2.02.08.03.0005': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Menengah',
    '5.2.02.08.03.0006': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPA Atas',
    '5.2.02.08.03.0007': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:IPS',
    '5.2.02.08.03.0008': 'Alat Peraga Praktek Sekolah Bidang Studi:Agama',
    '5.2.02.08.03.0009': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Keterampilan',
    '5.2.02.08.03.0010': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Kesenian',
    '5.2.02.08.03.0011': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:Olahraga',
    '5.2.02.08.03.0012': 'Belanja Modal Alat Peraga Praktek Sekolah Bidang Studi:PKN',
    '5.2.02.08.03.0013': 'Belanja Modal Alat Peraga Luar Biasa (Tuna Netra, Terapi Fisik, Tuna Daksa, dan Tuna Rungu)',
    '5.2.02.08.03.0014': 'Belanja Modal Alat Peraga Kejuruan',
    '5.2.02.08.03.0015': 'Belanja Modal Alat Peraga PAUD/TK',
    '5.2.02.08.03.0016': 'Belanja Modal Alat Peraga Praktik Sekolah Lainnya',
    '5.2.02.10.01.0001': 'Belanja Modal Komputer Jaringan',
    '5.2.02.10.01.0002': 'Belanja Modal Personal Computer',
    '5.2.02.10.02.0001': 'Belanja Modal Peralatan Mainframe',
    '5.2.02.10.02.0002': 'Belanja Modal Peralatan Mini Computer',
    '5.2.02.10.02.0003': 'Belanja Modal Peralatan Personal Computer',
    '5.2.02.10.02.0004': 'Belanja Modal Peralatan Jaringan',
    '5.2.02.10.02.0005': 'Belanja Modal Peralatan Komputer Lainnya',
    '5.2.02.16.01.0001': 'Belanja Modal Alat Peraga Pelatihan',
    '5.2.02.16.01.0002': 'Belanja Modal Alat Peraga Percontohan',
    '5.2.02.18.01.0001': 'Belanja Modal Rambu Bersuar',
    '5.2.02.18.01.0002': 'Belanja Modal Rambu Tidak Bersuar',
    '5.2.02.19.01.0001': 'Belanja Modal Peralatan Olahraga Atletik',
    '5.2.02.19.01.0002': 'Belanja Modal Peralatan Permainan',
    '5.2.02.19.01.0003': 'Belanja Modal Peralatan Senam',
    '5.2.02.19.01.0004': 'Belanja Modal Peralatan Olahraga Air',
    '5.2.02.19.01.0005': 'Belanja Modal Peralatan Olahraga Udara',
    '5.2.04.02.06.0005': 'Belanja Modal Bangunan Pelengkap Air Bersih/Air Baku',
    '5.2.04.03.01.0005': 'Belanja Modal Instalasi Air Bersih/Air Baku Lainnya',
    '5.2.04.03.05.0002': 'Belanja Modal Instalasi Pembangkit Listrik Tenaga Diesel (PLTD)',
    '5.2.04.04.02.0002': 'Belanja Modal Jaringan Distribusi',
    '5.2.04.04.02.0003': 'Belanja Modal Jaringan Listrik Lainnya',
    '5.2.04.04.03.0005': 'Belanja Modal Jaringan Telepon Lainnya',
    '5.2.05.01.01.0001': 'Belanja Modal Buku Umum',
    '5.2.05.01.01.0002': 'Belanja Modal Buku Filsafat',
    '5.2.05.01.01.0003': 'Belanja Modal Buku Agama',
    '5.2.05.01.01.0004': 'Belanja Modal Buku Ilmu Sosial',
    '5.2.05.01.01.0005': 'Belanja Modal Buku Ilmu Bahasa',
    '5.2.05.01.01.0006': 'Belanja Modal Buku Matematika dan Pengetahuan Alam',
    '5.2.05.01.01.0007': 'Belanja Modal Buku Ilmu Pengetahuan Praktis',
    '5.2.05.01.01.0008': 'Belanja Modal Buku Arsitektur, Kesenian, dan Olahraga',
    '5.2.05.01.01.0009': 'Belanja Modal Buku Geografi, Biografi, dan Sejarah',
    '5.2.05.01.01.0010': 'Belanja Modal Serial',
    '5.2.05.01.02.0001': 'Belanja Modal Audio Visual',
    '5.2.05.01.02.0002': 'Belanja Modal Bentuk Mikro (Microform)',
    '5.2.05.01.03.0001': 'Belanja Modal Bahan Kartografi',
    '5.2.05.01.03.0002': 'Belanja Modal Naskah (Manuskrip)/Asli',
    '5.2.05.01.03.0003': 'Belanja Modal Lukisan dan Ukiran',
    '5.2.05.01.04.0001': 'Belanja Modal Karya Musik',
    '5.2.05.02.01.0001': 'Belanja Modal Alat Musik',
    '5.2.05.02.01.0002': 'Belanja Modal Lukisan',
    '5.2.05.02.01.0003': 'Belanja Modal Alat Peraga Kesenian',
    '5.2.05.02.02.0001': 'Belanja Modal Pahatan',
    '5.2.05.02.02.0002': 'Belanja Modal Maket, Miniatur, Replika, Foto Dokumen, dan Benda Bersejarah',
    '5.2.05.02.02.0003': 'Belanja Modal Barang Kerajinan',
    '5.2.05.08.01.0005': 'Belanja Modal Software'
};

function getArkasRekeningName(kode) {
    const clean = String(kode || '').replace(/\s+/g, '').trim();
    return ARKAS_REKENING_DICT[clean] || '';
}

function populateArkasRekeningDatalist() {
    const dl = document.getElementById('arkas-rekening-datalist');
    if (!dl || dl.children.length > 0) return;
    dl.innerHTML = Object.entries(ARKAS_REKENING_DICT)
        .map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`)
        .join('');
}

// ==================== MESIN ADAPTASI PINTAR ARKAS 2027+ (AUTO-LEARNING & MULTI-SIGNAL) ====================
function getDefaultCustomArkasRules() {
    return [
        {
            id: 'rule-default-0029',
            rekening: '5.1.02.02.01.0029',
            program: '',
            keyword: 'pemutakhiran data wilayah',
            kategori: 'ekskul',
            customLabel: 'Pembayaran Honorarium Pembina Ekstrakurikuler',
            note: 'Kode Tenaga Ahli ARKAS untuk Honor Pembina Ekstrakurikuler'
        }
    ];
}

function getJenisForKategori(cat, rekening = '') {
    const rek = String(rekening || '').replace(/\s+/g, '');
    if (cat === 'ekskul') return 'Honor Pembina Ekskul';
    if (cat === 'honor' || cat === 'kuota' || cat === 'listrik') return 'Belanja Jasa';
    if (cat === 'tukang') return rek.startsWith('5.1.02.03.') ? 'Belanja Pemeliharaan' : 'Belanja Jasa';
    if (cat === 'transpor') return 'Perjalanan Dinas';
    if (cat === 'konsumsi') return 'Belanja Barang';
    if (rek.startsWith('5.2.')) return 'Belanja Modal';
    if (rek.startsWith('5.1.02.03.')) return 'Belanja Pemeliharaan';
    if (rek.startsWith('5.1.02.02.')) return 'Belanja Jasa';
    return 'Belanja Barang';
}

// ==================== KATEGORI PASTI TERKUNCI & MESIN DETEKSI UNIVERSAL 4-LAPIS (SIPLAH VS TF LANGSUNG) ====================
const DIRECT_TF_NON_SIPLAH_REKENING = new Set([
    '5.1.02.02.12.0001', // Belanja Kursus Singkat/Pelatihan (Pendaftaran Workshop)
    '5.1.02.02.01.0037', // Pendaftaran Lomba / Jasa Juri Perlombaan
    '5.1.02.02.01.0059', // Tagihan Telepon
    '5.1.02.02.01.0060', // Tagihan Air / PDAM
    '5.1.02.02.01.0062', // Langganan Jurnal / Surat Kabar / Majalah
    '5.1.02.02.01.0063', // Internet / WiFi / Bandwidth Berlangganan (baris non-kuota)
    '5.1.02.02.01.0064', // Paket / Pengiriman
    '5.1.02.02.01.0065', // Penambahan Daya Listrik
    '5.1.02.02.01.0066', // Registrasi / Keanggotaan
    '5.1.02.02.01.0067'  // Pembayaran Bea & Perizinan
]);

// ==================== TAKSONOMI REKENING-FIRST PERMENDAGRI 90 / ARKAS (ANTI-PEMBAJAKAN KATA KUNCI) ====================
// Sumber tunggal klasifikasi pasti berdasarkan kode rekening resmi agar kata kunci pada uraian
// (mis. "Alat Untuk Makan" di 0030, "Kwitansi Honor" di 0024, "Formulir SPPD" di 0026, "Sewa Bus" di 02.04.0036)
// TIDAK PERNAH membajak transaksi ke modul yang salah.
const ARKAS_KONSUMSI_REKENING_RE = /^5\.1\.02\.01\.01\.005[2-8]$/;
const ARKAS_KONSUMSI_TAMU_REKENING_RE = /^5\.1\.02\.01\.01\.005[23]$/;
const ARKAS_EXACT_HONOR_REKENING_SET = new Set([
    '5.1.02.02.01.0003', // Honorarium Narasumber / Pembahas / Moderator / Panitia
    '5.1.02.02.01.0004', // Honorarium Tim Pelaksana Kegiatan
    '5.1.02.02.01.0006', // Honorarium Penyuluhan / Pendampingan
    '5.1.02.02.01.0007', // Honorarium Rohaniwan
    '5.1.02.02.01.0008', // Honorarium Tim Penyusunan Jurnal / Pengelola Website
    '5.1.02.02.01.0009', // Honorarium Penyelenggara Ujian
    '5.1.02.02.01.0011', // Honorarium Penyelenggaraan Diklat
    '5.1.02.02.01.0013', // Belanja Jasa Tenaga Pendidikan / Honorarium Guru & Tendik
    '5.1.02.02.01.0014', // Belanja Jasa Tenaga Kesehatan
    '5.1.02.02.01.0015', // Belanja Jasa Tenaga Laboratorium
    '5.1.02.02.01.0026', // Belanja Jasa Tenaga Administrasi
    '5.1.02.02.01.0027', // Belanja Jasa Tenaga Operator Komputer
    '5.1.02.02.01.0030', // Belanja Jasa Tenaga Kebersihan
    '5.1.02.02.01.0031', // Belanja Jasa Tenaga Keamanan / Penjaga Sekolah
    '5.1.02.02.01.0071'  // Belanja Lembur
]);
const ARKAS_EXACT_EKSKUL_REKENING_SET = new Set([
    '5.1.02.02.01.0025', // Belanja Jasa Tenaga Kesenian dan Kebudayaan
    '5.1.02.02.01.0028', // Belanja Jasa Tenaga Pelatih Olahraga / Ekstrakurikuler
    '5.1.02.02.01.0029'  // Belanja Jasa Tenaga Ahli / Pembina Ekstrakurikuler
]);
const ARKAS_STRICT_SPJ_JASA_01_SET = new Set([
    '5.1.02.02.01.0035', // Teknisi Mekanik dan Listrik (Servis/Jasa Penyedia)
    '5.1.02.02.01.0036', // Audit / Surveillance ISO
    '5.1.02.02.01.0037', // Jasa Juri / Pendaftaran Perlombaan / Perkemahan
    '5.1.02.02.01.0038', // Jasa Tata Rias
    '5.1.02.02.01.0041', // Pemasangan Instalasi Telepon, Air, dan Listrik (bukan tagihan PLN 0061)
    '5.1.02.02.01.0042', // Jasa Pelaksanaan Transaksi Keuangan
    '5.1.02.02.01.0047', // Jasa Penyelenggaraan Acara / Pengiriman / Ekspedisi
    '5.1.02.02.01.0049', // Jasa Pencucian / Laundry
    '5.1.02.02.01.0050', // Jasa Kalibrasi
    '5.1.02.02.01.0051', // Jasa Pengolahan Sampah
    '5.1.02.02.01.0052', // Jasa Pembersihan / Pengendalian Hama / Fumigasi
    '5.1.02.02.01.0057', // Jasa Operator Kapal
    '5.1.02.02.01.0059', // Tagihan Telepon
    '5.1.02.02.01.0060', // Tagihan Air / PDAM
    '5.1.02.02.01.0062', // Langganan Jurnal / Surat Kabar / Majalah
    '5.1.02.02.01.0064', // Paket / Pengiriman
    '5.1.02.02.01.0065', // Penambahan Daya Listrik (bukan tagihan PLN bulanan 0061)
    '5.1.02.02.01.0066', // Registrasi / Keanggotaan
    '5.1.02.02.01.0067'  // Pembayaran Bea dan Perizinan
]);
const ARKAS_KUOTA_DISAMBIG_RE = /\b(pulsa|kuota|paket\s*data|isi\s*ulang\s*(internet|kuota|pulsa)|kuota\s*internet|pulsa\s*internet)\b/i;

function isRekeningStrictlySpj(rekening) {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    if (!rek) return false;
    // 1. Seluruh Belanja Modal (5.2.*) mutlak SPJ Barang/Modal
    if (rek.startsWith('5.2.')) return true;
    // 2. Seluruh Belanja Barang Pakai Habis (5.1.02.01.*) KECUALI Makanan & Minuman (0052-0058) mutlak SPJ Barang
    if (rek.startsWith('5.1.02.01.')) return !ARKAS_KONSUMSI_REKENING_RE.test(rek);
    // 3. Seluruh Belanja Pemeliharaan (5.1.02.03.*) mutlak SPJ Pemeliharaan (upah harian HOK ada di 5.1.02.02.01.0016)
    if (rek.startsWith('5.1.02.03.')) return true;
    // 4. Belanja Jasa non-tenaga: Asuransi (02), Sewa (03-05), Kursus/Pelatihan (12), dsb. selain 5.1.02.02.01.*
    if (rek.startsWith('5.1.02.02.') && !rek.startsWith('5.1.02.02.01.')) return true;
    // 5. Belanja Jasa 5.1.02.02.01.* yang secara definitif bukan honor/tukang/ekskul/listrik/kuota
    if (ARKAS_STRICT_SPJ_JASA_01_SET.has(rek)) return true;
    return false;
}

// ==================== SUMBER TUNGGAL KATEGORI PASTI BERDASARKAN KODE REKENING ARKAS ====================
// Menjamin drafts, bkuLedger, Referensi BKU, Audit BNU, dan Buka SPJ SELALU 100% seragam.
function resolveCanonicalLockedCategory(rekening, uraian = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const ur = String(uraian || '').trim();
    if (rek === '5.1.02.02.01.0013') return 'honor';
    if (rek === '5.1.02.02.01.0016') return 'tukang';
    if (rek === '5.1.02.02.01.0029') return 'ekskul';
    if (rek === '5.1.02.02.01.0061') return 'listrik';
    if (rek.startsWith('5.1.02.04.')) return 'transpor';
    if (ARKAS_KONSUMSI_REKENING_RE.test(rek)) return 'konsumsi';
    if (rek === '5.1.02.02.01.0063' && ARKAS_KUOTA_DISAMBIG_RE.test(ur)) return 'kuota';
    // Hanya bila kode rekening kosong atau tidak masuk taksonomi SPJ ketat, izinkan sinyal teks eksplisit
    if (!rek) {
        if (/\b(pemutakhiran\s+data\s+wilayah|beban\s+jasa\s+tenaga\s+ahli)\b/i.test(ur)) return 'ekskul';
        if (/\b(tagihan\s+listrik|token\s+listrik|listrik\s+pln|listrik\s+kwh|rekening\s+listrik)\b/i.test(ur) && !/\b(kabel|lampu|stop\s*kontak|saklar|fitting|mcb|instalasi|tambah\s*daya|penambahan\s*daya)\b/i.test(ur)) return 'listrik';
    }
    return '';
}

function resolveCanonicalCategoryByRekening(rekening, uraian = '', existingCat = '', program = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const ur = String(uraian || '').trim();
    const cur = String(existingCat || '').trim();
    const prog = String(program || '').replace(/\s+/g, '').trim();

    // 1. Hormati aturan kustom manual sekolah (jika ada yang cocok selain default 0029)
    const learned = matchCustomArkasRule(rek, ur.toLowerCase(), prog);
    if (learned && learned.id !== 'rule-default-0029') {
        return learned.kategori;
    }

    // 2. Kategori terkunci mutlak per kode rekening
    const locked = resolveCanonicalLockedCategory(rek, ur);
    if (locked) return locked;

    // 3. Perlindungan total Rekening-First: seluruh Barang (non-0052..0058), Modal (5.2.*), Pemeliharaan (5.1.02.03.*),
    //    Sewa/Asuransi/Pelatihan (5.1.02.02.02..12), & Jasa Non-Honor (0035..0067) TIDAK BOLEH nyasar ke modul lain!
    if (isRekeningStrictlySpj(rek)) {
        if (cur === 'spj' || cur === 'non_siplah') return cur;
        return DIRECT_TF_NON_SIPLAH_REKENING.has(rek) ? 'non_siplah' : 'spj';
    }

    // 4. Baris Internet tetap (5.1.02.02.01.0063 non-kuota) tidak boleh salah masuk ke listrik/konsumsi/honor/tukang/ekskul/transpor
    if (rek === '5.1.02.02.01.0063') {
        if (cur === 'spj' || cur === 'non_siplah' || cur === 'kuota') return cur;
        return 'non_siplah';
    }

    if (cur && ['spj', 'non_siplah', 'konsumsi', 'honor', 'tukang', 'ekskul', 'kuota', 'listrik', 'transpor'].includes(cur)) {
        return cur;
    }
    return smartClassifyArkas2027(rek, ur, prog).kategori || 'spj';
}

function isLockedCategoryRekening(rekening, kategori = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const kat = String(kategori || '').trim();
    if (kat === 'honor' && (!rek || rek === '5.1.02.02.01.0013')) return true;
    if (rek === '5.1.02.02.01.0013') return true;
    if (kat === 'tukang' && (!rek || rek === '5.1.02.02.01.0016')) return true;
    if (rek === '5.1.02.02.01.0016') return true;
    if (kat === 'ekskul' && (!rek || rek === '5.1.02.02.01.0029')) return true;
    if (rek === '5.1.02.02.01.0029') return true;
    if (kat === 'listrik' && (!rek || rek === '5.1.02.02.01.0061')) return true;
    if (rek === '5.1.02.02.01.0061') return true;
    if (kat === 'transpor' && (!rek || rek.startsWith('5.1.02.04.'))) return true;
    if (rek.startsWith('5.1.02.04.')) return true;
    return false;
}

function getLockedCategoryMeta(rekening, kategori = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const kat = String(kategori || '').trim();
    if (kat === 'honor' || rek === '5.1.02.02.01.0013') {
        return {
            key: 'honor',
            label: 'Honor Guru/Tendik',
            badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            icon: 'fa-money-check-dollar',
            tooltip: `Kategori pasti dari kode rekening ${rek || '5.1.02.02.01.0013'} (Honorarium Guru & Tendik)`
        };
    }
    if (kat === 'tukang' || rek === '5.1.02.02.01.0016') {
        return {
            key: 'tukang',
            label: 'Upah Tukang',
            badgeCls: 'bg-orange-50 text-orange-800 border-orange-200',
            icon: 'fa-hammer',
            tooltip: `Kategori pasti dari kode rekening ${rek || '5.1.02.02.01.0016'} (Upah Kerja Tukang / Pemeliharaan)`
        };
    }
    if (kat === 'ekskul' || rek === '5.1.02.02.01.0029') {
        return {
            key: 'ekskul',
            label: 'Honor Ekskul',
            badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200',
            icon: 'fa-medal',
            tooltip: `Kategori pasti dari kode rekening ${rek || '5.1.02.02.01.0029'} (Honor Pembina Ekstrakurikuler)`
        };
    }
    if (kat === 'listrik' || rek === '5.1.02.02.01.0061') {
        return {
            key: 'listrik',
            label: 'Listrik (PLN)',
            badgeCls: 'bg-amber-50 text-amber-800 border-amber-300',
            icon: 'fa-bolt',
            tooltip: `Kategori pasti dari kode rekening ${rek || '5.1.02.02.01.0061'} (Pembayaran Tagihan Listrik PLN)`
        };
    }
    return {
        key: 'transpor',
        label: 'Transpor & SPPD',
        badgeCls: 'bg-teal-50 text-teal-800 border-teal-200',
        icon: 'fa-route',
        tooltip: `Kategori pasti dari kode rekening ${rek || '5.1.02.04.*'} (Perjalanan Dinas / Transpor)`
    };
}

function isKonsumsiRekeningOrCat(rekening, kategori = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    return kategori === 'konsumsi' || /^5\.1\.02\.01\.01\.005[2-8]$/.test(rek);
}

function buildBkuPajakBnuSet(bkuLedger = [], pajakItems = []) {
    const set = new Set();
    const normKey = (mk, nb) => {
        const b = String(nb || '').replace(/\s+/g, '').trim().toUpperCase();
        const m = String(mk || '').trim().slice(0, 7);
        if (!b || b === '-' || !m) return '';
        return `${m}::${b}`;
    };
    (Array.isArray(pajakItems) ? pajakItems : []).forEach(p => {
        if (!p || !(Number(p.nominalPajak) > 0)) return;
        const k = normKey(p.bulanKey || String(p.tanggal || '').slice(0, 7), p.noBukti);
        if (k) set.add(k);
    });
    (Array.isArray(bkuLedger) ? bkuLedger : []).forEach(r => {
        if (!r) return;
        const ur = String(r.uraian || '');
        if (/pajak\s+bunga/i.test(ur)) return;
        // Pajak yang dipotong otomatis oleh pasar daring SIPLah bukan bukti pembayaran Non-SIPLah
        if (/\(transaksi\s+siplah\)/i.test(ur)) return;
        const isPajakRow = r.rowType === 'pajak' || /^(setor|terima|pungut|potong)\s+(pph|ppn|pajak\b)/i.test(ur.trim());
        if (!isPajakRow) return;
        const k = normKey(r.bulanKey || String(r.tanggal || '').slice(0, 7), r.noBukti);
        if (k) set.add(k);
    });
    return set;
}

function detectSiplahChannelForBnu(itemsInput, pajakBnuSetOrLedger = null, pajakItems = [], schoolSiplahPrefs = null) {
    const arr = Array.isArray(itemsInput) ? itemsInput.filter(Boolean) : (itemsInput ? [itemsInput] : []);
    const relevant = arr.filter(it => it.kategori !== 'kuota');
    const list = relevant.length > 0 ? relevant : arr;
    if (list.length === 0) {
        return { jalur: 'siplah', source: 'default_siplah', reason: 'Default pengadaan SIPLah' };
    }

    // Lapisan 1: Pilihan manual per-BNU oleh bendahara
    const manualItem = list.find(it => it.jalurManualOverride === true && (it.jalurPengadaan === 'siplah' || it.jalurPengadaan === 'non_siplah'));
    if (manualItem) {
        return {
            jalur: manualItem.jalurPengadaan,
            source: 'manual',
            reason: manualItem.jalurPengadaan === 'non_siplah'
                ? 'Dipilih manual sebagai Non-SIPLah (7 Sheet) oleh bendahara'
                : 'Dipilih manual sebagai SIPLah (Workplan) oleh bendahara'
        };
    }

    // Lapisan 2: Fakta Hukum & Kas BKU Nasional (100% Berlaku untuk Semua Sekolah)
    const first = list[0];
    const bnuUp = String(first.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
    const mk = String(first.bulanKey || String(first.tanggal || '').slice(0, 7)).trim();
    if (/^BPU/i.test(bnuUp)) {
        return {
            jalur: 'non_siplah',
            source: 'bpu_tunai',
            reason: 'Otomatis Non-SIPLah: Transaksi Kas Tunai (BPU) tidak melalui pasar daring SIPLah'
        };
    }
    const pajakSet = pajakBnuSetOrLedger instanceof Set
        ? pajakBnuSetOrLedger
        : buildBkuPajakBnuSet(Array.isArray(pajakBnuSetOrLedger) ? pajakBnuSetOrLedger : [], pajakItems);
    if (bnuUp && mk && pajakSet.has(`${mk}::${bnuUp}`)) {
        return {
            jalur: 'non_siplah',
            source: 'pajak_bku',
            reason: 'Otomatis Non-SIPLah: Pajak disetor langsung oleh sekolah di BKU (PMK 58/2022)'
        };
    }

    // Lapisan 3: Kebiasaan Khusus Sekolah Ini (schoolSiplahPrefs)
    const prefs = (schoolSiplahPrefs && typeof schoolSiplahPrefs === 'object') ? schoolSiplahPrefs : null;
    if (prefs) {
        for (const it of list) {
            const rek = String(it.rekening || '').replace(/\s+/g, '').trim();
            if (rek && (prefs[rek] === 'siplah' || prefs[rek] === 'non_siplah')) {
                return {
                    jalur: prefs[rek],
                    source: 'school_pref',
                    reason: `Kebiasaan sekolah ini untuk kode ${rek}: ${prefs[rek] === 'non_siplah' ? 'Non-SIPLah (TF Langsung)' : 'SIPLah (Workplan)'}`
                };
            }
        }
    }

    // Lapisan 4: Default Nasional ARKAS & Permendikbudristek 18/2022
    const directTfItem = list.find(it => DIRECT_TF_NON_SIPLAH_REKENING.has(String(it.rekening || '').replace(/\s+/g, '').trim()));
    if (directTfItem) {
        const rek = String(directTfItem.rekening || '').replace(/\s+/g, '').trim();
        return {
            jalur: 'non_siplah',
            source: 'rekening_tf',
            reason: `Otomatis Non-SIPLah (TF Langsung): Kode ${rek} merupakan utilitas / pendaftaran non-marketplace`
        };
    }

    return {
        jalur: 'siplah',
        source: 'default_siplah',
        reason: 'Otomatis SIPLah (Workplan): BNU non-tunai barang/jasa/modal tanpa setor pajak sekolah'
    };
}

function applyAutoSiplahDetectionToCollection(drafts = [], bkuLedger = [], pajakItems = [], schoolSiplahPrefs = null, targetMonths = null) {
    const pajakSet = buildBkuPajakBnuSet(bkuLedger, pajakItems);
    const monthFilter = Array.isArray(targetMonths) && targetMonths.length > 0 ? new Set(targetMonths) : null;
    const isInScope = (mk) => !monthFilter || monthFilter.has(mk);

    const bnuGroups = new Map();
    const addToGroup = (row) => {
        if (!row) return;
        const mk = String(row.bulanKey || String(row.tanggal || '').slice(0, 7)).trim();
        if (!isInScope(mk)) return;
        const bnu = String(row.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
        if (!bnu) return;
        const gk = `${mk}::${bnu}`;
        if (!bnuGroups.has(gk)) bnuGroups.set(gk, []);
        bnuGroups.get(gk).push(row);
    };

    (Array.isArray(drafts) ? drafts : []).forEach(addToGroup);
    (Array.isArray(bkuLedger) ? bkuLedger : []).forEach(r => {
        if (r && r.rowType === 'belanja') addToGroup(r);
    });

    const detectedByGroup = new Map();
    bnuGroups.forEach((rows, gk) => {
        const nonLocked = rows.filter(r => !isLockedCategoryRekening(r.rekening, r.kategori) && r.kategori !== 'kuota');
        if (nonLocked.length === 0) return;
        detectedByGroup.set(gk, detectSiplahChannelForBnu(nonLocked, pajakSet, pajakItems, schoolSiplahPrefs));
    });

    const applyToRow = (row) => {
        if (!row) return;
        const mk = String(row.bulanKey || String(row.tanggal || '').slice(0, 7)).trim();
        if (!isInScope(mk)) return;
        const bnu = String(row.noBukti || '').replace(/\s+/g, '').trim().toUpperCase();
        const kat = String(row.kategori || 'spj');
        if (isLockedCategoryRekening(row.rekening, kat) || kat === 'kuota') return;
        const det = bnu ? detectedByGroup.get(`${mk}::${bnu}`) : detectSiplahChannelForBnu([row], pajakSet, pajakItems, schoolSiplahPrefs);
        if (!det) return;
        row.jalurPengadaan = det.jalur;
        row.jalurReason = det.reason;
        if (kat === 'spj' || kat === 'non_siplah') {
            row.kategori = det.jalur === 'non_siplah' ? 'non_siplah' : 'spj';
        }
    };

    (Array.isArray(drafts) ? drafts : []).forEach(applyToRow);
    (Array.isArray(bkuLedger) ? bkuLedger : []).forEach(r => {
        if (r && r.rowType === 'belanja') applyToRow(r);
    });
    return detectedByGroup;
}

function matchCustomArkasRule(rekening, uraian, program = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const ur = String(uraian || '').toLowerCase().trim();
    const prog = String(program || '').replace(/\s+/g, '').trim();
    const rules = (typeof appState !== 'undefined' && Array.isArray(appState?.customArkasRules) && appState.customArkasRules.length > 0)
        ? appState.customArkasRules
        : getDefaultCustomArkasRules();

    for (let i = 0; i < rules.length; i++) {
        const r = rules[i];
        if (!r || !r.kategori) continue;
        const rRek = String(r.rekening || '').replace(/\s+/g, '').trim();
        const rProg = String(r.program || '').replace(/\s+/g, '').trim();
        const rKw = String(r.keyword || '').toLowerCase().trim();
        if (!rRek && !rProg && !rKw) continue;
        const rekOk = !rRek || (rRek.endsWith('*') ? rek.startsWith(rRek.slice(0, -1)) : rek === rRek);
        const progOk = !rProg || prog.startsWith(rProg.replace(/\.$/, ''));
        const kwOk = !rKw || ur.includes(rKw);
        if (rekOk && progOk && kwOk) return r;
    }
    return null;
}

function smartClassifyArkas2027(rekening, uraian, program = '') {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const u = String(uraian || '').toLowerCase().trim();
    const prog = String(program || '').replace(/\s+/g, '').trim();

    // Lapis 1: Memori Aturan Sekolah (Auto-Learning customArkasRules — prioritas tertinggi)
    const learned = matchCustomArkasRule(rek, u, prog);
    if (learned) {
        return {
            kategori: learned.kategori,
            jenis: getJenisForKategori(learned.kategori, rek),
            customLabel: learned.customLabel || '',
            confidence: 'high',
            source: 'custom_rule'
        };
    }

    const hasEkskulKw = /\b(ekskul|ekstra\s*kurikuler|extra\s*kurikuler|ekstra\s*kulikuler|extra\s*kulikuler|ekstrakurikuler|extrakulikurer|ekstrakulikuler)\b/i.test(u);
    const hasPembinaKw = /\b(pembina|pelatih|instruktur)\s+(ekstra|ekskul|pramuka|olahraga|seni|tari|silat|karate|futsal|drumband|paskibra|hadroh|marawis|btq|tahfidz)\b/i.test(u);
    const isValidArkasRek = /^5\.[12]\.\d{2}\./.test(rek);

    // Lapis 2: Klasifikasi Deterministik Rekening-First (Permendagri 90 / ARKAS 4 / 2027)
    // Ketika kode rekening resmi tersedia, struktur kode rekening adalah hukum primer — kebal pembajakan kata kunci uraian.
    if (isValidArkasRek) {
        // 2a. Belanja Makanan & Minuman (5.1.02.01.01.0052 - 0058) -> Konsumsi (0052/0053 = Konsumsi Tamu)
        if (ARKAS_KONSUMSI_TAMU_REKENING_RE.test(rek)) {
            return { kategori: 'konsumsi', jenis: 'Belanja Barang', subKategori: 'konsumsi_tamu', customLabel: 'Konsumsi Tamu', confidence: 'high', source: 'exact' };
        }
        if (ARKAS_KONSUMSI_REKENING_RE.test(rek)) {
            return { kategori: 'konsumsi', jenis: 'Belanja Barang', confidence: 'high', source: 'exact' };
        }

        // 2b. Belanja Perjalanan Dinas (5.1.02.04.*) -> Transpor & SPPD
        if (rek.startsWith('5.1.02.04.')) {
            return { kategori: 'transpor', jenis: 'Perjalanan Dinas', confidence: 'high', source: 'exact' };
        }

        // 2c. Seluruh Barang Pakai Habis (non-0052..0058), Modal (5.2.*), Pemeliharaan (5.1.02.03.*),
        //     Sewa/Asuransi/Pelatihan (5.1.02.02.02..12), & Jasa Non-Honor (0035..0067) -> MUTLAK SPJ!
        if (isRekeningStrictlySpj(rek)) {
            const isKnownCode = Boolean(ARKAS_REKENING_DICT[rek]);
            return {
                kategori: 'spj',
                jenis: getJenisForKategori('spj', rek),
                confidence: isKnownCode ? 'high' : 'review',
                source: isKnownCode ? 'exact_rekening_spj' : 'rekening_prefix_spj'
            };
        }

        // 2d. Belanja Jasa Kantor & Tenaga (5.1.02.02.01.*) — Pemetaan eksak per kode akhiran
        if (rek === '5.1.02.02.01.0016') {
            return { kategori: 'tukang', jenis: 'Belanja Jasa', confidence: 'high', source: 'exact' };
        }
        if (rek === '5.1.02.02.01.0061') {
            return { kategori: 'listrik', jenis: 'Belanja Jasa', confidence: 'high', source: 'exact' };
        }
        if (rek === '5.1.02.02.01.0063') {
            if (ARKAS_KUOTA_DISAMBIG_RE.test(u)) {
                return { kategori: 'kuota', jenis: 'Belanja Jasa', confidence: 'high', source: 'exact' };
            }
            return { kategori: 'spj', jenis: 'Belanja Jasa', confidence: 'high', source: 'exact_rekening_spj' };
        }
        if (ARKAS_EXACT_EKSKUL_REKENING_SET.has(rek)) {
            return { kategori: 'ekskul', jenis: 'Honor Pembina Ekskul', customLabel: 'Pembayaran Honorarium Pembina Ekstrakurikuler', confidence: 'high', source: 'exact' };
        }
        if (ARKAS_EXACT_HONOR_REKENING_SET.has(rek)) {
            // Disambiguasi ringan: bila kode tenaga non-0013 (mis. 0026 Administrasi/Pendidikan atau 0009) eksplisit memuat Pembina/Guru Ekstrakurikuler
            if (rek !== '5.1.02.02.01.0013' && (hasPembinaKw || (hasEkskulKw && !/\bpendaftaran\b/i.test(u)))) {
                return { kategori: 'ekskul', jenis: 'Honor Pembina Ekskul', customLabel: 'Pembayaran Honorarium Pembina Ekstrakurikuler', confidence: 'high', source: 'exact' };
            }
            return { kategori: 'honor', jenis: 'Belanja Jasa', confidence: 'high', source: 'exact' };
        }

        // Lapis 3: Kode Baru 5.1.02.02.01.XXXX (ARKAS 2027+ yang belum terdaftar di kamus eksak)
        const progMatch = prog.match(/^\d{1,2}\.(\d{1,2})(?:\.(\d{1,2}))?/);
        const kompCode = progMatch ? progMatch[1].padStart(2, '0') : '';
        const isJasaTenagaPrefix = /^5\.1\.02\.02\.01\./.test(rek) && !/\b(listrik|internet|wifi|bandwidth|air|telepon|sampah|langganan|sewa|pendaftaran|lomba)\b/i.test(u);

        if (kompCode === '12' && isJasaTenagaPrefix) {
            return { kategori: 'honor', jenis: 'Belanja Jasa', confidence: 'high', source: 'program_signal' };
        }
        if (kompCode === '08' && isJasaTenagaPrefix) {
            return { kategori: 'tukang', jenis: 'Belanja Jasa', confidence: 'high', source: 'program_signal' };
        }
        if ((/^0?3\.0?3\.(13|19)/.test(prog) || (kompCode === '03' && /\b(tenaga|jasa|ahli|kesenian|olahraga|pelatih|pembina|instruktur)\b/i.test(u))) && isJasaTenagaPrefix) {
            return { kategori: 'ekskul', jenis: 'Honor Pembina Ekskul', customLabel: 'Pembayaran Honorarium Pembina Ekstrakurikuler', confidence: 'high', source: 'program_signal' };
        }
        if (kompCode === '07' && /^5\.1\.02\.02\.01\./.test(rek) && /\b(data|seluler|operator|bendahara|gb)\b/i.test(u) && !/\b(wifi|50\s*mbps|bandwidth)\b/i.test(u)) {
            return { kategori: 'kuota', jenis: 'Belanja Jasa', confidence: 'medium', source: 'program_signal' };
        }
        const isKnownCode = Boolean(ARKAS_REKENING_DICT[rek]);
        return {
            kategori: 'spj',
            jenis: getJenisForKategori('spj', rek),
            confidence: isKnownCode ? 'high' : 'review',
            source: isKnownCode ? 'dict_fallback' : 'unknown_code'
        };
    }

    // Lapis 4: Fallback Kata Kunci Terproteksi (HANYA ketika kode rekening kosong / tidak tersedia)
    const isKonsumsiUtensil = /\b(alat\s+(?:untuk\s+)?makan|peralatan\s+makan|gelas|piring|sendok|garpu|mangkok|mangkuk|cangkir|teko|termos|dispenser|kompor|wajan|panci|rak\s+piring|toples)\b/i.test(u);
    const isPhysicalGoodsCue = /\b(cetak|fotokopi|fotocopy|buku|map|amplop|kwitansi|formulir|stempel|seragam|baju|pakaian|kaos|spanduk|banner|sewa|rental|bbm|bensin|solar|cat\s+tembok|semen|kabel|lampu|modem|router|flashdisk)\b/i.test(u);

    if (!isKonsumsiUtensil && !isPhysicalGoodsCue && /\b(jamuan\s+tamu|konsumsi\s+tamu|makan(an)?\s+dan\s+minuman\s+rapat\s*-\s*jamuan|jamuan\s+(makan|snack)\s+box)\b/i.test(u)) {
        return { kategori: 'konsumsi', jenis: 'Belanja Barang', subKategori: 'konsumsi_tamu', customLabel: 'Konsumsi Tamu', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isKonsumsiUtensil && !isPhysicalGoodsCue && /\b(konsumsi|makan|makanan|snack|kudapan|mamin|nasi\s*box|nasi\s*kotak|jamuan|catering|katering)\b/i.test(u)) {
        return { kategori: 'konsumsi', jenis: 'Belanja Barang', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isPhysicalGoodsCue && /\b(tukang|upah|honor\s+tukang|ongkos\s+tukang|jasa\s+tukang|pekerja\s+bangunan|pekerja\s+pemeliharaan|kuli|kenek|laden|hok)\b/i.test(u)) {
        return { kategori: 'tukang', jenis: 'Belanja Jasa', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isPhysicalGoodsCue && (/\b(pemutakhiran\s+data\s+wilayah|beban\s+jasa\s+tenaga\s+ahli)\b/i.test(u) || ((hasPembinaKw || hasEkskulKw) && !/\bpendaftaran\b/i.test(u)))) {
        return { kategori: 'ekskul', jenis: 'Honor Pembina Ekskul', customLabel: 'Pembayaran Honorarium Pembina Ekstrakurikuler', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isPhysicalGoodsCue && /\b(tagihan\s+listrik|token\s+listrik|listrik\s+pln|listrik\s+kwh|rekening\s+listrik)\b/i.test(u) && !/\b(instalasi|tambah\s*daya|penambahan\s*daya)\b/i.test(u)) {
        return { kategori: 'listrik', jenis: 'Belanja Jasa', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isPhysicalGoodsCue && ARKAS_KUOTA_DISAMBIG_RE.test(u)) {
        return { kategori: 'kuota', jenis: 'Belanja Jasa', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isPhysicalGoodsCue && /\bhonor(arium)?\b/i.test(u)) {
        return { kategori: 'honor', jenis: 'Belanja Jasa', confidence: 'medium', source: 'keyword_fallback' };
    }
    if (!isPhysicalGoodsCue && /\b(transpor|transport|transportasi|perjalanan\s+dinas|sppd)\b/i.test(u)) {
        return { kategori: 'transpor', jenis: 'Perjalanan Dinas', confidence: 'medium', source: 'keyword_fallback' };
    }

    return {
        kategori: 'spj',
        jenis: getJenisForKategori('spj', rek),
        confidence: 'review',
        source: 'unknown_code'
    };
}

function extractDistinctiveKeywordForSharedRek(rekening, uraian) {
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const u = String(uraian || '').trim();
    if (!rek || typeof appState === 'undefined') return '';
    const sameRekDrafts = (appState.drafts || []).filter(d => String(d.rekening || '').replace(/\s+/g, '') === rek);
    const distinctUraians = Array.from(new Set(sameRekDrafts.map(d => String(d.uraian || '').trim().toLowerCase())));
    if (distinctUraians.length <= 1) return '';
    if (u.includes('-')) {
        const afterDash = u.split('-').slice(1).join('-').trim();
        if (afterDash.length >= 4) return afterDash.slice(0, 38).toLowerCase();
    }
    return u.slice(0, 35).toLowerCase();
}

function learnCustomArkasRule(rekening, uraian, program, kategori, customLabel = '') {
    if (typeof appState === 'undefined' || !kategori) return null;
    if (!Array.isArray(appState.customArkasRules)) appState.customArkasRules = getDefaultCustomArkasRules();
    const rek = String(rekening || '').replace(/\s+/g, '').trim();
    const prog = String(program || '').replace(/\s+/g, '').trim();
    const kw = extractDistinctiveKeywordForSharedRek(rek, uraian);
    if (!rek && !kw) return null;

    const existingIdx = appState.customArkasRules.findIndex(r =>
        String(r.rekening || '') === rek && String(r.keyword || '').toLowerCase() === kw
    );
    const defaultLbl = kategori === 'ekskul' ? 'Pembayaran Honorarium Pembina Ekstrakurikuler' : customLabel;
    const ruleObj = {
        id: existingIdx >= 0 ? appState.customArkasRules[existingIdx].id : ('rule-' + Date.now()),
        rekening: rek,
        program: kw ? '' : prog,
        keyword: kw,
        kategori,
        customLabel: defaultLbl,
        note: `Otomatis dipelajari dari BKU (${uraian ? String(uraian).slice(0, 48) : rek})`
    };
    if (existingIdx >= 0) appState.customArkasRules[existingIdx] = ruleObj;
    else appState.customArkasRules.unshift(ruleObj);

    if (rek && !ARKAS_REKENING_DICT[rek] && uraian) {
        ARKAS_REKENING_DICT[rek] = String(uraian).split('-')[0].trim() || String(uraian).slice(0, 60);
    }

    // Terapkan otomatis ke seluruh baris sejenis di semua bulan pada tahun aktif
    let updatedRows = 0;
    (appState.drafts || []).forEach(d => {
        const dRek = String(d.rekening || '').replace(/\s+/g, '').trim();
        const dUr = String(d.uraian || '').toLowerCase();
        if (dRek === rek && (!kw || dUr.includes(kw))) {
            if (d.kategori !== kategori) updatedRows++;
            d.kategori = kategori;
            d.jenis = getJenisForKategori(kategori, dRek);
        }
    });
    (appState.bkuLedger || []).forEach(r => {
        if (r.rowType !== 'belanja') return;
        const rRek = String(r.rekening || '').replace(/\s+/g, '').trim();
        const rUr = String(r.uraian || '').toLowerCase();
        if (rRek === rek && (!kw || rUr.includes(kw))) {
            r.kategori = kategori;
            r.jenis = getJenisForKategori(kategori, rRek);
        }
    });
    return { rule: ruleObj, updatedRows };
}

function detectNewOrAmbiguousArkasCodes(draftsList = null) {
    const list = Array.isArray(draftsList) ? draftsList : (typeof appState !== 'undefined' ? (appState.drafts || []) : []);
    const map = new Map();
    list.forEach(d => {
        const rek = String(d?.rekening || '').replace(/\s+/g, '').trim();
        if (!rek) return;
        const isKnownDict = Boolean(ARKAS_REKENING_DICT[rek]);
        const hasLearnedRule = Boolean(matchCustomArkasRule(rek, d.uraian, d.program));
        if (isKnownDict || hasLearnedRule) return;
        if (!map.has(rek)) {
            map.set(rek, {
                rekening: rek,
                program: d.program || '',
                sampleUraian: d.uraian || '',
                kategori: d.kategori || 'spj',
                count: 0,
                total: 0
            });
        }
        const entry = map.get(rek);
        entry.count++;
        entry.total += (Number(d.jumlah) || 0);
    });
    return Array.from(map.values());
}

function renderBkuNewCodesReviewBanner() {
    const el = document.getElementById('bku-new-codes-review-banner');
    if (!el) return;
    const unknownList = detectNewOrAmbiguousArkasCodes();
    const rulesCountEl = document.getElementById('badge-arkas-rules-count');
    if (rulesCountEl && typeof appState !== 'undefined') {
        rulesCountEl.textContent = String((appState.customArkasRules || []).length);
    }
    if (unknownList.length === 0) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
    }
    const dists = typeof BKU_DISTRIBUTORS !== 'undefined' ? BKU_DISTRIBUTORS : [];
    const rowsHtml = unknownList.map(item => {
        const opts = dists.map(d => `<option value="${esc(d.key)}" ${item.kategori === d.key ? 'selected' : ''}>${esc(d.filterLabel || d.label)}</option>`).join('');
        return `
        <div class="p-2.5 rounded-xl bg-white border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-1.5">
                    <span class="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-900 font-mono font-extrabold text-[11px]">${esc(item.rekening)}</span>
                    ${item.program ? `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[10px]">Prog: ${esc(item.program)}</span>` : ''}
                    <span class="text-[11px] font-bold text-slate-500">${item.count} transaksi (${fmtRp(item.total)})</span>
                </div>
                <div class="text-xs font-semibold text-slate-800 mt-1 truncate">${esc(item.sampleUraian)}</div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <select onchange="confirmNewArkasCodeCategory('${esc(item.rekening)}', this.value)" class="rounded-lg border-2 border-indigo-300 bg-indigo-50/60 px-2.5 py-1 text-xs font-bold text-indigo-950 outline-none cursor-pointer">
                    ${opts}
                </select>
                <button type="button" onclick="confirmNewArkasCodeCategory('${esc(item.rekening)}', '${esc(item.kategori)}')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">
                    <i class="fa-solid fa-check mr-1"></i>Simpan Aturan
                </button>
            </div>
        </div>`;
    }).join('');

    el.className = 'm-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50/80 p-4 text-indigo-950 space-y-2.5';
    el.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
                <span class="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xs"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
                <div>
                    <div class="font-extrabold text-xs sm:text-sm">Asisten Adaptasi Pintar ARKAS: Terdeteksi ${unknownList.length} Kode Rekening Baru</div>
                    <p class="text-[11px] text-indigo-800">Pilih/konfirmasi penempatan modul untuk kode baru di bawah agar aplikasi mengingatnya secara permanen.</p>
                </div>
            </div>
            <button type="button" onclick="openArkasRulesModal()" class="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-900 text-xs font-bold cursor-pointer">
                <i class="fa-solid fa-sliders mr-1"></i>Kelola Semua Aturan
            </button>
        </div>
        <div class="space-y-2">${rowsHtml}</div>`;
}

function confirmNewArkasCodeCategory(rekening, kategori) {
    const sample = (appState.drafts || []).find(d => String(d.rekening || '').replace(/\s+/g, '') === rekening);
    learnCustomArkasRule(rekening, sample?.uraian || '', sample?.program || '', kategori);
    if (typeof autoDistributeAllDrafts === 'function') autoDistributeAllDrafts(true);
    if (typeof saveState === 'function') saveState({ immediate: true });
    if (typeof initAllViews === 'function') initAllViews();
    toast(`Aturan kode ${rekening} disimpan ke memori aplikasi sebagai ${kategori.toUpperCase()}!`, 'success');
}

function openArkasRulesModal() {
    renderArkasRulesModalTable();
    document.getElementById('modal-arkas-rules')?.classList.remove('hidden');
}

function renderArkasRulesModalTable() {
    const tbody = document.getElementById('arkas-rules-tbody');
    if (!tbody || typeof appState === 'undefined') return;
    const rules = Array.isArray(appState.customArkasRules) ? appState.customArkasRules : [];
    const dists = typeof BKU_DISTRIBUTORS !== 'undefined' ? BKU_DISTRIBUTORS : [];
    if (rules.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-slate-400 italic">Belum ada aturan khusus. Aturan otomatis bertambah saat Anda mengubah kategori BNU di tabel BKU.</td></tr>';
        return;
    }
    tbody.innerHTML = rules.map(r => {
        const dist = dists.find(d => d.key === r.kategori);
        return `
        <tr class="border-b border-slate-100 hover:bg-slate-50">
            <td class="py-2 px-2.5 font-mono font-bold text-xs text-slate-800">${esc(r.rekening || '*')}</td>
            <td class="py-2 px-2.5 font-mono text-xs text-slate-600">${esc(r.program || '-')}</td>
            <td class="py-2 px-2.5 text-xs text-slate-700">${esc(r.keyword || '(Semua Uraian)')}${r.customLabel ? `<div class="text-[10px] font-bold text-indigo-700 mt-0.5">Ket: ${esc(r.customLabel)}</div>` : ''}</td>
            <td class="py-2 px-2.5 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${esc(dist?.badgeCls || 'bg-blue-100 text-blue-800')}">${esc(dist?.label || r.kategori)}</span></td>
            <td class="py-2 px-2 text-center">
                <button type="button" onclick="deleteCustomArkasRule('${esc(r.id)}')" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Hapus aturan"><i class="fa-solid fa-trash-can"></i></button>
            </td>
        </tr>`;
    }).join('');
}

function saveNewArkasRuleFromModal(ev) {
    if (ev) ev.preventDefault();
    const rek = (document.getElementById('inp-rule-rekening')?.value || '').trim();
    const prog = (document.getElementById('inp-rule-program')?.value || '').trim();
    const kw = (document.getElementById('inp-rule-keyword')?.value || '').trim().toLowerCase();
    const kat = document.getElementById('inp-rule-kategori')?.value || 'spj';
    const lbl = (document.getElementById('inp-rule-label')?.value || '').trim();
    if (!rek && !prog && !kw) {
        toast('Isi minimal Kode Rekening, Kode Program, atau Kata Kunci Uraian.', 'error');
        return;
    }
    if (!Array.isArray(appState.customArkasRules)) appState.customArkasRules = getDefaultCustomArkasRules();
    appState.customArkasRules.unshift({
        id: 'rule-' + Date.now(),
        rekening: rek,
        program: prog,
        keyword: kw,
        kategori: kat,
        customLabel: lbl || (kat === 'ekskul' ? 'Pembayaran Honorarium Pembina Ekstrakurikuler' : ''),
        note: 'Ditambahkan manual'
    });
    // Terapkan ke drafts tahun aktif
    (appState.drafts || []).forEach(d => {
        const m = matchCustomArkasRule(d.rekening, d.uraian, d.program);
        if (m) {
            d.kategori = m.kategori;
            d.jenis = getJenisForKategori(m.kategori, d.rekening);
        }
    });
    (appState.bkuLedger || []).forEach(r => {
        if (r.rowType !== 'belanja') return;
        const m = matchCustomArkasRule(r.rekening, r.uraian, r.program);
        if (m) {
            r.kategori = m.kategori;
            r.jenis = getJenisForKategori(m.kategori, r.rekening);
        }
    });
    if (typeof autoDistributeAllDrafts === 'function') autoDistributeAllDrafts(true);
    saveState();
    initAllViews();
    renderArkasRulesModalTable();
    ['inp-rule-rekening', 'inp-rule-program', 'inp-rule-keyword', 'inp-rule-label'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    toast('Aturan kode ARKAS baru disimpan & disinkronkan ke seluruh modul!', 'success');
}

function deleteCustomArkasRule(id) {
    if (!Array.isArray(appState.customArkasRules)) return;
    appState.customArkasRules = appState.customArkasRules.filter(r => r.id !== id);
    saveState();
    renderArkasRulesModalTable();
    renderBkuNewCodesReviewBanner();
    toast('Aturan kode dihapus.', 'info');
}

// ==================== MANAJEMEN MULTI-TAHUN ANGGARAN ALA ARKAS (2025, 2026, 2027+) ====================
function buildWorkspaceSnapshotFromCurrent(yearStr, existingMeta = null) {
    const yr = String(yearStr || appState?.school?.tahun || '2026').trim();
    const is2026 = yr === '2026';
    return {
        year: yr,
        title: existingMeta?.title || (Number(yr) >= 2027 ? `Kertas Kerja BOSP Reguler ${yr}` : `RKAS BOSP Reguler ${yr}`),
        statusBadge: existingMeta?.statusBadge || (Number(yr) >= 2027 ? 'Draf' : 'Sudah Disahkan'),
        subtitle: existingMeta?.subtitle || (is2026 ? 'Ver. Pergeseran - 22 Sep 2026' : (Number(yr) >= 2027 ? `Ajukan pengesahan sebelum 31 Des ${yr}` : `Ver. Pergeseran - ${yr}`)),
        activeMonth: appState.activeMonth || 'all',
        drafts: JSON.parse(JSON.stringify(appState.drafts || [])),
        bkuLedger: JSON.parse(JSON.stringify(appState.bkuLedger || [])),
        transactions: JSON.parse(JSON.stringify(appState.transactions || [])),
        meetings: JSON.parse(JSON.stringify(appState.meetings || [])),
        honorPeriods: JSON.parse(JSON.stringify(appState.honorPeriods || [])),
        honorRecipients: JSON.parse(JSON.stringify(appState.honorRecipients || [])),
        tukangPeriods: JSON.parse(JSON.stringify(appState.tukangPeriods || [])),
        tukangRecipients: JSON.parse(JSON.stringify(appState.tukangRecipients || [])),
        ekskulPeriods: JSON.parse(JSON.stringify(appState.ekskulPeriods || [])),
        ekskulRecipients: JSON.parse(JSON.stringify(appState.ekskulRecipients || [])),
        kuotaPeriods: JSON.parse(JSON.stringify(appState.kuotaPeriods || [])),
        kuotaRecipients: JSON.parse(JSON.stringify(appState.kuotaRecipients || [])),
        listrikPeriods: JSON.parse(JSON.stringify(appState.listrikPeriods || [])),
        listrikRecipients: JSON.parse(JSON.stringify(appState.listrikRecipients || [])),
        transporItems: JSON.parse(JSON.stringify(appState.transporItems || [])),
        maintenancePackages: JSON.parse(JSON.stringify(appState.maintenancePackages || [])),
        pajakItems: JSON.parse(JSON.stringify(appState.pajakItems || [])),
        pajakConfig: JSON.parse(JSON.stringify(appState.pajakConfig || {})),
        honorSkConfig: JSON.parse(JSON.stringify(appState.honorSkConfig || {})),
        completedBnuKeys: JSON.parse(JSON.stringify(appState.completedBnuKeys || {})),
        rkas12: JSON.parse(JSON.stringify(appState.rkas12 || (typeof getEmptyRkas12State === 'function' && !is2026 ? getEmptyRkas12State(yr) : getDefaultRkas12State()))),
        rkasRincian: JSON.parse(JSON.stringify(appState.rkasRincian || null))
    };
}

function createEmptyFiscalWorkspace(yearStr, customTitle = '', customStatus = 'Draf', customSubtitle = '') {
    const yr = String(yearStr || '2027').trim();
    const emptyRkas = typeof getEmptyRkas12State === 'function'
        ? getEmptyRkas12State(yr)
        : {
            ...getDefaultRkas12State(),
            tahun: yr,
            pagu: 0,
            sourceLabel: `Belum ada RKAS TA ${yr} (Silakan impor RKAS/BKU TA ${yr})`,
            tglDok: `${yr}-01-15`,
            items: (getDefaultRkas12State().items || []).map(it => ({ ...it, operasi: 0, modal: 0, rincian: '' }))
        };
    return {
        year: yr,
        title: customTitle || (Number(yr) >= 2027 ? `Kertas Kerja BOSP Reguler ${yr}` : `RKAS BOSP Reguler ${yr}`),
        statusBadge: customStatus || (Number(yr) >= 2027 ? 'Draf' : 'Sudah Disahkan'),
        subtitle: customSubtitle || (Number(yr) >= 2027 ? `Ajukan pengesahan sebelum 31 Des ${yr}` : `Ver. Pergeseran - ${yr}`),
        activeMonth: 'all',
        drafts: [],
        bkuLedger: [],
        transactions: [],
        meetings: [],
        honorPeriods: [],
        honorRecipients: [],
        tukangPeriods: [],
        tukangRecipients: [],
        ekskulPeriods: [],
        ekskulRecipients: [],
        kuotaPeriods: [],
        kuotaRecipients: [],
        listrikPeriods: [],
        listrikRecipients: [],
        transporItems: [],
        maintenancePackages: [],
        pajakItems: [],
        pajakConfig: {
            periodeFilter: 'all',
            modeRincian: 'per_bnu',
            tampilBulanKosong: false,
            _emptyDefaultV2: true,
            jenjang: '',
            kotaTtd: (typeof appState !== 'undefined' && appState?.school?.kota) ? appState.school.kota.toUpperCase() : 'BANDUNG BARAT',
            tanggalTtd: '',
            bulkDateIso: ''
        },
        completedBnuKeys: {},
        honorSkConfig: typeof _getDefaultHonorSkConfigObj === 'function' ? _getDefaultHonorSkConfigObj(yr) : { activeRecipientKey: '', tanggalIso: `${yr}-01-02`, masaBerlakuSampaiIso: `${yr}-12-31`, nomorPrefix: '814.1', kepsekTtl: '', fontSizePt: 11.5, showPihakKeduaSig: false, profiles: {} },
        rkas12: emptyRkas,
        rkasRincian: {
            tahun: yr,
            pagu: 0,
            sourceLabel: `Belum ada Rincian Kertas Kerja TA ${yr}`,
            hasMonthlyColumns: false,
            monthlyTargets: {},
            kegiatan: [],
            items: []
        }
    };
}

function saveCurrentToFiscalWorkspace() {
    if (typeof appState === 'undefined' || !appState) return;
    if (!appState.fiscalWorkspaces || typeof appState.fiscalWorkspaces !== 'object') {
        appState.fiscalWorkspaces = {};
    }
    const curYear = String(appState.school?.tahun || '2026').trim();
    const prevMeta = appState.fiscalWorkspaces[curYear] || null;
    appState.fiscalWorkspaces[curYear] = buildWorkspaceSnapshotFromCurrent(curYear, prevMeta);
}

function switchFiscalYearWorkspace(targetYear, silent = false) {
    const yr = String(targetYear || '').trim();
    if (!/^\d{4}$/.test(yr) || typeof appState === 'undefined') return false;
    saveCurrentToFiscalWorkspace();

    if (!appState.fiscalWorkspaces[yr]) {
        appState.fiscalWorkspaces[yr] = createEmptyFiscalWorkspace(yr);
    }
    const ws = appState.fiscalWorkspaces[yr];
    const emptyTpl = createEmptyFiscalWorkspace(yr);

    appState.school.tahun = yr;
    appState.activeMonth = ws.activeMonth || 'all';
    appState.drafts = JSON.parse(JSON.stringify(ws.drafts || []));
    appState.bkuLedger = JSON.parse(JSON.stringify(ws.bkuLedger || []));
    appState.transactions = JSON.parse(JSON.stringify(ws.transactions || []));
    appState.meetings = JSON.parse(JSON.stringify(ws.meetings || []));
    appState.honorPeriods = JSON.parse(JSON.stringify(ws.honorPeriods || []));
    appState.tukangPeriods = JSON.parse(JSON.stringify(ws.tukangPeriods || []));
    appState.ekskulPeriods = JSON.parse(JSON.stringify(ws.ekskulPeriods || []));
    appState.kuotaPeriods = JSON.parse(JSON.stringify(ws.kuotaPeriods || []));
    appState.listrikPeriods = JSON.parse(JSON.stringify(ws.listrikPeriods || []));
    appState.transporItems = JSON.parse(JSON.stringify(ws.transporItems || []));
    appState.maintenancePackages = JSON.parse(JSON.stringify(ws.maintenancePackages || []));
    appState.pajakItems = JSON.parse(JSON.stringify(ws.pajakItems || []));
    appState.pajakConfig = (ws.pajakConfig && typeof ws.pajakConfig === 'object' && Object.keys(ws.pajakConfig).length > 0)
        ? JSON.parse(JSON.stringify(ws.pajakConfig))
        : JSON.parse(JSON.stringify(emptyTpl.pajakConfig));
    appState.completedBnuKeys = (ws.completedBnuKeys && typeof ws.completedBnuKeys === 'object' && !Array.isArray(ws.completedBnuKeys))
        ? JSON.parse(JSON.stringify(ws.completedBnuKeys))
        : {};
    appState.honorSkConfig = ws.honorSkConfig && typeof ws.honorSkConfig === 'object'
        ? JSON.parse(JSON.stringify(ws.honorSkConfig))
        : (typeof _getDefaultHonorSkConfigObj === 'function' ? _getDefaultHonorSkConfigObj(yr) : { activeRecipientKey: '', tanggalIso: `${yr}-01-02`, masaBerlakuSampaiIso: `${yr}-12-31`, nomorPrefix: '814.1', kepsekTtl: '', fontSizePt: 11.5, showPihakKeduaSig: false, profiles: {} });

    // Sinkronkan daftar penerima tiap mode dari periode aktif tahun tujuan (kosong bersih jika tahun baru belum punya periode)
    const resolveYearRecs = (periods, savedRecs) => {
        if (Array.isArray(periods) && periods.length > 0 && Array.isArray(periods[0].recipients)) {
            return JSON.parse(JSON.stringify(periods[0].recipients));
        }
        return Array.isArray(savedRecs) ? JSON.parse(JSON.stringify(savedRecs)) : [];
    };
    appState.honorRecipients = resolveYearRecs(appState.honorPeriods, ws.honorRecipients);
    appState.tukangRecipients = resolveYearRecs(appState.tukangPeriods, ws.tukangRecipients);
    appState.ekskulRecipients = resolveYearRecs(appState.ekskulPeriods, ws.ekskulRecipients);
    appState.kuotaRecipients = resolveYearRecs(appState.kuotaPeriods, ws.kuotaRecipients);
    appState.listrikRecipients = resolveYearRecs(appState.listrikPeriods, ws.listrikRecipients);

    // Pastikan RKAS 12 Komponen untuk tahun baru (non-2026) yang belum punya transaksi tidak mewarisi pagu & rincian bawaan 2026 (namun tetap menjaga edit manual pengguna)
    const rawRkas12 = ws.rkas12 ? JSON.parse(JSON.stringify(ws.rkas12)) : JSON.parse(JSON.stringify(emptyTpl.rkas12));
    const isInherited2026Seed = yr !== '2026'
        && appState.drafts.length === 0
        && (!ws.rkasRincian || !Array.isArray(ws.rkasRincian.items) || ws.rkasRincian.items.length === 0)
        && (typeof isUntouchedDefault2026Rkas12 === 'function' ? isUntouchedDefault2026Rkas12(rawRkas12) : false);
    appState.rkas12 = isInherited2026Seed ? JSON.parse(JSON.stringify(emptyTpl.rkas12)) : rawRkas12;
    appState.rkas12.tahun = yr;

    appState.rkasRincian = ws.rkasRincian && Array.isArray(ws.rkasRincian.items) && (ws.rkasRincian.items.length > 0 || yr !== '2026')
        ? JSON.parse(JSON.stringify(ws.rkasRincian))
        : (yr === '2026' && typeof getDefaultRkasRincian2026 === 'function' ? getDefaultRkasRincian2026() : emptyTpl.rkasRincian);
    if (yr !== '2026' && (!appState.rkasRincian.items || appState.rkasRincian.items.length === 0) && (!appState.rkasRincian.kegiatan || appState.rkasRincian.kegiatan.length === 0) && (Number(appState.rkas12?.pagu) || 0) === 0) {
        appState.rkasRincian.pagu = 0;
    }
    if (typeof dashboardDonutSelectedCat !== 'undefined') dashboardDonutSelectedCat = '';
    appState.activeTxIndex = 0;
    appState.activeMeetingIndex = 0;
    appState.activeHonorPeriodIndex = 0;
    appState.activeTukangPeriodIndex = 0;
    appState.activeEkskulPeriodIndex = 0;
    appState.activeKuotaPeriodIndex = 0;
    appState.activeListrikPeriodIndex = 0;
    appState.activeTransporIndex = 0;
    appState.activeMaintPkgIndex = 0;

    if (typeof clearActiveBnuFocus === 'function') clearActiveBnuFocus(false);
    if (typeof saveState === 'function') saveState({ immediate: true });
    if (typeof initAllViews === 'function') initAllViews();
    if (typeof renderCalendarApiStatusBadge === 'function') renderCalendarApiStatusBadge();
    if (typeof ensureCalendarYearsSynced === 'function') {
        ensureCalendarYearsSynced([parseInt(yr, 10)], { background: true }).catch(() => {});
    }
    if (!silent && typeof toast === 'function') {
        toast(`Berpindah ke ${ws.title} (Tahun Anggaran ${yr} • ${(ws.drafts || []).length} transaksi belanja).`, 'success');
    }
    return true;
}

function openAddFiscalYearModal() {
    const existingYears = Object.keys(appState?.fiscalWorkspaces || {}).map(Number).filter(Boolean);
    const maxYr = existingYears.length > 0 ? Math.max(...existingYears) : 2026;
    const nextYr = String(maxYr + 1);
    const inpYr = document.getElementById('inp-fy-year');
    const inpTitle = document.getElementById('inp-fy-title');
    const inpStatus = document.getElementById('inp-fy-status');
    const inpSub = document.getElementById('inp-fy-subtitle');
    if (inpYr) inpYr.value = nextYr;
    if (inpTitle) inpTitle.value = `Kertas Kerja BOSP Reguler ${nextYr}`;
    if (inpStatus) inpStatus.value = 'Draf';
    if (inpSub) inpSub.value = `Ajukan pengesahan sebelum 31 Des ${nextYr}`;
    document.getElementById('modal-fiscal-year')?.classList.remove('hidden');
}

function submitAddFiscalYearModal(ev) {
    if (ev) ev.preventDefault();
    const yr = (document.getElementById('inp-fy-year')?.value || '').trim();
    const title = (document.getElementById('inp-fy-title')?.value || '').trim();
    const status = document.getElementById('inp-fy-status')?.value || 'Draf';
    const sub = (document.getElementById('inp-fy-subtitle')?.value || '').trim();
    if (!/^20\d{2}$/.test(yr)) {
        toast('Masukkan Tahun Anggaran 4 digit yang valid (misal 2027 atau 2028).', 'error');
        return;
    }
    saveCurrentToFiscalWorkspace();
    if (appState.fiscalWorkspaces[yr]) {
        appState.fiscalWorkspaces[yr].title = title || appState.fiscalWorkspaces[yr].title;
        appState.fiscalWorkspaces[yr].statusBadge = status;
        appState.fiscalWorkspaces[yr].subtitle = sub || appState.fiscalWorkspaces[yr].subtitle;
    } else {
        appState.fiscalWorkspaces[yr] = createEmptyFiscalWorkspace(yr, title, status, sub);
    }
    document.getElementById('modal-fiscal-year')?.classList.add('hidden');
    switchFiscalYearWorkspace(yr);
}

function deleteFiscalYearWorkspace(yearStr, ev = null) {
    if (ev) ev.stopPropagation();
    const yr = String(yearStr || '').trim();
    const ws = appState?.fiscalWorkspaces?.[yr];
    if (!ws) return;
    if (yr === '2026' && ws.statusBadge === 'Sudah Disahkan') {
        toast('RKAS & BKU BOSP Reguler 2026 (Sudah Disahkan) dikunci agar arsip 2026 tetap aman.', 'info');
        return;
    }
    if (typeof confirm === 'function' && !confirm(`Hapus tahun anggaran "${ws.title}" (${yr}) dari daftar?`)) return;
    delete appState.fiscalWorkspaces[yr];
    const remaining = Object.keys(appState.fiscalWorkspaces).sort((a, b) => Number(b) - Number(a));
    const fallbackYr = remaining.includes('2026') ? '2026' : (remaining[0] || '2026');
    if (String(appState.school?.tahun) === yr) {
        switchFiscalYearWorkspace(fallbackYr, true);
    } else {
        saveState();
        renderArkasFiscalYearCards();
    }
    toast(`Tahun Anggaran ${yr} dihapus. Data ${fallbackYr} aktif.`, 'info');
}

function renderArkasFiscalYearCards() {
    if (typeof appState === 'undefined' || !appState) return;
    saveCurrentToFiscalWorkspace();
    const curYear = String(appState.school?.tahun || '2026').trim();
    const wsMap = appState.fiscalWorkspaces || {};
    const years = Object.keys(wsMap).sort((a, b) => Number(b) - Number(a));

    // Update dropdown header TA di kanan atas
    const hdrMenu = document.getElementById('header-fy-dropdown-list');
    if (hdrMenu) {
        hdrMenu.innerHTML = years.map(yr => {
            const w = wsMap[yr];
            const isAct = yr === curYear;
            const bCnt = (w.drafts || []).length;
            const badgeCls = w.statusBadge === 'Sudah Disahkan' ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800';
            return `
            <button type="button" onclick="switchFiscalYearWorkspace('${esc(yr)}'); document.getElementById('header-fy-dropdown')?.classList.add('hidden');" class="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center justify-between gap-2 cursor-pointer ${isAct ? 'bg-blue-50/90 font-extrabold text-[#0d5da6]' : 'text-slate-700 font-semibold'}">
                <div class="min-w-0">
                    <div class="text-xs truncate">${esc(w.title || ('BOSP Reguler ' + yr))}</div>
                    <div class="text-[10px] text-slate-400">${bCnt} transaksi belanja</div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${badgeCls}">${esc(w.statusBadge || 'Draf')}</span>
            </button>`;
        }).join('');
    }

    const panel = document.getElementById('arkas-multiyear-panel');
    if (!panel) return;

    const cardsHtml = years.map(yr => {
        const w = wsMap[yr];
        const isAct = yr === curYear;
        const isDisahkan = w.statusBadge === 'Sudah Disahkan';
        const draftsCnt = (w.drafts || []).length;
        const ledgerCnt = (w.bkuLedger || []).length;
        const totalBelanja = (w.drafts || []).reduce((s, d) => s + (Number(d.jumlah) || 0), 0);
        const badgeCls = isDisahkan
            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
            : 'bg-sky-100 text-sky-700 border border-sky-200';
        const subColor = isDisahkan ? 'text-slate-500' : 'text-blue-600';
        const statText = draftsCnt > 0
            ? ` • ${ledgerCnt || draftsCnt} Transaksi BKU (${draftsCnt} Belanja: ${fmtRp(totalBelanja)})`
            : ' • Belum ada BKU diunggah (Klik untuk membuka & upload BKU)';

        return `
        <div onclick="switchFiscalYearWorkspace('${esc(yr)}')" class="group rounded-xl border ${isAct ? 'border-2 border-[#0d5da6] bg-blue-50/35 shadow-sm' : 'border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-blue-300'} px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition">
            <div class="flex items-start gap-3 min-w-0">
                <div class="mt-0.5 text-slate-700 text-base shrink-0">
                    <i class="fa-regular fa-file-lines ${isAct ? 'text-[#0d5da6]' : 'text-slate-600'}"></i>
                </div>
                <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-bold text-xs sm:text-sm text-slate-900">${esc(w.title || ('RKAS BOSP Reguler ' + yr))}</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeCls}">${esc(w.statusBadge || 'Draf')}</span>
                        ${isAct ? '<span class="px-2 py-0.5 rounded-full bg-[#0d5da6] text-white text-[10px] font-extrabold"><i class="fa-solid fa-circle-check mr-1 text-[9px]"></i>Sedang Dibuka</span>' : ''}
                    </div>
                    <div class="text-[11px] ${subColor} mt-1 font-medium truncate">
                        ${esc(w.subtitle || '')}<span class="text-slate-500">${esc(statText)}</span>
                    </div>
                </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                <button type="button" onclick="switchFiscalYearWorkspace('${esc(yr)}')" title="Buka Tahun Anggaran ${esc(yr)}" class="w-8 h-8 rounded-lg ${isAct ? 'bg-[#0d5da6] text-white' : 'bg-white hover:bg-blue-50 text-slate-700 border border-slate-200'} flex items-center justify-center cursor-pointer transition">
                    <i class="fa-solid fa-up-right-from-square text-xs"></i>
                </button>
                <button type="button" onclick="deleteFiscalYearWorkspace('${esc(yr)}', event)" title="${isDisahkan && yr === '2026' ? 'Arsip 2026 Dikunci (Sudah Disahkan)' : 'Hapus Tahun Anggaran'}" class="w-8 h-8 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 ${isDisahkan && yr === '2026' ? 'text-slate-300 cursor-not-allowed' : 'text-slate-500 hover:text-rose-600 cursor-pointer'} flex items-center justify-center transition">
                    <i class="fa-solid fa-trash-can text-xs"></i>
                </button>
                <button type="button" onclick="switchFiscalYearWorkspace('${esc(yr)}', true); switchMainModule('pendukung'); switchPendukungSheet('komponen'); printRkas12Doc();" title="Cetak Daya Serap 12 Komponen TA ${esc(yr)}" class="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer transition">
                    <i class="fa-solid fa-print text-xs"></i>
                </button>
            </div>
        </div>`;
    }).join('');

    panel.innerHTML = `
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-5 space-y-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div class="flex flex-wrap items-center gap-4 text-xs font-bold">
                    <span class="text-[#0d5da6] border-b-2 border-[#0d5da6] pb-2 -mb-2.5 inline-flex items-center gap-1.5">
                        <i class="fa-solid fa-folder-tree"></i><span>BOSP Reguler (Multi-Tahun)</span>
                    </span>
                    <span class="text-slate-400 font-medium hidden sm:inline">Arsip &amp; Kertas Kerja Tahun Anggaran Tersimpan (Data 2026 Tidak Hilang)</span>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="openArkasRulesModal()" class="h-8 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition" title="Kamus &amp; Memori Auto-Learning Kode Program/Rekening ARKAS 2027+">
                        <i class="fa-solid fa-brain text-indigo-600"></i>
                        <span>Aturan Kode ARKAS</span>
                        <span id="badge-arkas-rules-count" class="px-1.5 py-0.2 rounded-full bg-indigo-200 text-indigo-950 text-[10px] font-bold">${(appState.customArkasRules || []).length}</span>
                    </button>
                    <button type="button" onclick="openAddFiscalYearModal()" class="h-8 px-3 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 shadow-2xs transition">
                        <i class="fa-solid fa-plus text-[10px]"></i>
                        <span>Tambah Tahun Selanjutnya</span>
                    </button>
                </div>
            </div>
            <div class="space-y-2.5">${cardsHtml}</div>
        </div>`;
}
