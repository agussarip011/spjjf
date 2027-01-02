// ==================== SMART RESUME OTOMATIS (KONEKSI GEMINI AI v1 + GENERATOR KONTEKSTUAL MULTI-VARIASI) ====================
const GEMINI_CURRENT_MODELS = [
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Direkomendasikan • Cepat & Bahasa Natural)' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra-Cepat & Hemat Kuota)' },
    { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Analisis & Diksi Mendalam)' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Penalaran Tertinggi)' }
];

const RESUME_FOCUS_ANGLES = [
    { key: 'auto', label: 'Otomatis Berganti Gaya Tiap Klik' },
    { key: 'teknis', label: 'Fokus Teknis Pelaksanaan & Pembagian Tugas' },
    { key: 'evaluasi', label: 'Fokus Evaluasi Kendala & Solusi Praktis' },
    { key: 'dampak', label: 'Fokus Inovasi & Dampak ke Peserta Didik' },
    { key: 'mutu', label: 'Fokus Instrumen, Perangkat & Standar Mutu' },
    { key: 'kolaborasi', label: 'Fokus Kolaborasi Tim & Jadwal Tindak Lanjut' },
    { key: 'akuntabilitas', label: 'Fokus Ketertiban Program RKAS & Dokumentasi' }
];

function sanitizeAiConfigObject(raw) {
    const validGeminiIds = GEMINI_CURRENT_MODELS.map(m => m.id);
    const provider = ['gemini', 'openai_compat'].includes(raw?.provider) ? raw.provider : 'gemini';
    let model = String(raw?.model || '').trim();
    if (provider === 'gemini' && !validGeminiIds.includes(model)) {
        model = 'gemini-4-hydrogen';
    } else if (provider === 'openai_compat' && !model) {
        model = 'llama3.2';
    }
    const apiKey = String(raw?.apiKey || '').trim();
    const endpoint = String(raw?.endpoint || '').trim() || 'http://localhost:11434/v1/chat/completions';
    const mode = raw?.mode === 'auto' ? 'auto' : 'offline';
    return { mode, provider, model, apiKey, endpoint };
}

function getAcademicMonthContext(isoDate) {
    const m = parseInt(String(isoDate || '').slice(5, 7), 10) || 1;
    const map = {
        1: 'awal Semester Genap untuk menyelaraskan target capaian pembelajaran semester II',
        2: 'penguatan kualitas pembelajaran aktif pada pertengahan awal Semester Genap',
        3: 'evaluasi tengah Semester Genap serta penguatan karakter peserta didik',
        4: 'pemantapan kesiapan asesmen akademik dan ketuntasan materi Semester Genap',
        5: 'persiapan penilaian sumatif akhir tahun dan penuntasan program pembelajaran',
        6: 'evaluasi akhir tahun pelajaran, pengolahan hasil belajar, dan persiapan tahun ajaran baru',
        7: 'awal Tahun Pelajaran baru, masa transisi peserta didik, dan pemetaan diagnostik awal',
        8: 'penguatan karakter kebangsaan, kedisiplinan, dan konsolidasi program Semester Ganjil',
        9: 'pemantauan mutu pembelajaran dan evaluasi tengah Semester Ganjil',
        10: 'tindak lanjut hasil supervisi akademik serta penguatan literasi dan numerasi sekolah',
        11: 'persiapan asesmen sumatif akhir Semester Ganjil dan evaluasi ketercapaian program kerja',
        12: 'penutupan evaluasi Semester Ganjil, pelaporan hasil belajar, dan ketertiban administrasi akhir tahun'
    };
    return map[m] || 'peningkatan mutu layanan pendidikan di satuan pendidikan';
}

function detectActivityBlueprintKey(cleanAcara, progCode, progOfficialName, rekening = '') {
    const text = `${cleanAcara} ${progOfficialName}`.toLowerCase();
    const code = String(progCode || '').trim();
    if (code.startsWith('04.06.13') || /\bnumerasi\b/.test(text)) return 'numerasi';
    if (code.startsWith('04.06.14') || /\bliterasi\b/.test(text)) return 'literasi';
    if (code.startsWith('04.06.24') || /\brefleksi\b/.test(text)) return 'refleksi';
    if (code.startsWith('04.06.25') || /berorientasi\s+pada\s+peserta\s+didik|berdiferensiasi/.test(text)) return 'berorientasi_murid';
    if (code.startsWith('04.06.27') || /umpan\s+balik|pelaporan\s+yang\s+berpusat/.test(text)) return 'asesmen_umpan_balik';
    if (code.startsWith('04.06.41') || /perundungan|kekerasan|bullying|tppk|ramah\s+anak/.test(text)) return 'anti_perundungan';
    if (code.startsWith('04.06.23') || /\bkurikulum\b|cara\s+mengajarkannya/.test(text)) return 'kurikulum';
    if (code.startsWith('04.06.01') || code.startsWith('04.06.02') || /komunitas\s+belajar|\bkombel\b|\bkkg\b/.test(text)) return 'kombel';
    if (code.startsWith('08.04.') || /\btka\b|kemampuan\s+akademik|\banbk\b|asesmen\s+nasional|sumatif|ujian/.test(text)) return 'tka_ujian';
    if (code.startsWith('03.01.') || /\bmpls\b|\bppdb\b|\bspmb\b|peserta\s+didik\s+baru|orientasi\s+siswa/.test(text)) return 'mpls';
    if (code.startsWith('03.03.06') || /\bpramuka\b|perkemahan|ekstrakurikuler|\bekskul\b/.test(text)) return 'pramuka';
    if (code.startsWith('03.03.21') || code.startsWith('03.03.14') || code.startsWith('03.03.19') || /\bphbn\b|\bphbi\b|ramadhan|pesantren|lomba/.test(text)) return 'phbn_lomba';
    if (code.startsWith('05.08.') || code.startsWith('05.05.02') || /pemeliharaan|perbaikan\s+ruang|renovasi|sarana\s+dan\s+prasarana/.test(text)) return 'pemeliharaan';
    if (code.startsWith('06.05.01') || /\brkas\b|\brkt\b|\bbosp?\b|perencanaan\s+program|rapor\s+pendidikan/.test(text)) return 'rkas_bos';
    if ((typeof isKonsumsiTamuEntry === 'function' && isKonsumsiTamuEntry(rekening, cleanAcara)) || /\bjamuan\s+tamu\b|\bkonsumsi\s+tamu\b/.test(text)) return 'jamuan_tamu';
    return 'spesifik_umum';
}

function analyzeMeetingContext(mtg) {
    const rawAgenda = mtg?.agenda || 'Rapat Koordinasi Sekolah';
    const cleanAcara = typeof cleanCombinedKonsumsiAgenda === 'function' ? cleanCombinedKonsumsiAgenda(rawAgenda) : rawAgenda;
    const progCode = String(mtg?.program || '').trim();
    const progOfficialName = (typeof getKegiatanNameByCode === 'function' && progCode) ? (getKegiatanNameByCode(progCode) || '') : '';
    const ks = getKepalaSekolahForPrint();
    const notulis = getNotulisForPrint(mtg);
    const peserta = getMeetingParticipants(mtg);
    const meta = typeof getSmartMeetingMeta === 'function' ? getSmartMeetingMeta(mtg) : null;
    const compSummary = typeof formatKonsumsiCompSummary === 'function' ? formatKonsumsiCompSummary(meta) : `${peserta.length} peserta`;
    const hariTgl = fmtDateId(mtg?.tanggal, true);
    const tglShort = fmtDateId(mtg?.tanggal, false);
    const tempat = mtg?.tempat || `Ruang Guru ${appState.school?.sekolah || 'Sekolah'}`;
    const waktu = mtg?.waktu || '13.00 WIB s/d Selesai';
    const monthCtx = getAcademicMonthContext(mtg?.tanggal);
    const blueprintKey = detectActivityBlueprintKey(cleanAcara, progCode, progOfficialName, mtg?.kodeKegiatan || '');
    return {
        cleanAcara, progCode, progOfficialName, ks, notulis, meta,
        pesertaCount: peserta.length, compSummary, hariTgl, tglShort,
        tempat, waktu, monthCtx, blueprintKey,
        sekolah: appState.school?.sekolah || 'Sekolah'
    };
}

function buildDynamicContextualResume(mtg, customHint = '', variantIdx = 0, forcedAngle = 'auto') {
    const c = analyzeMeetingContext(mtg);
    const angleList = RESUME_FOCUS_ANGLES.filter(a => a.key !== 'auto');
    const chosenAngle = forcedAngle !== 'auto'
        ? (angleList.find(a => a.key === forcedAngle) || angleList[0])
        : angleList[variantIdx % angleList.length];
    const v = variantIdx % 6;

    const openings = [
        `1. Rapat dibuka oleh ${c.ks.nama} selaku Kepala ${c.sekolah} pada ${c.hariTgl} di ${c.tempat}, diawali pemaparan tujuan "${c.cleanAcara}" dalam rangka ${c.monthCtx}.`,
        `1. Kepala ${c.sekolah} (${c.ks.nama}) memimpin pembukaan "${c.cleanAcara}" yang dihadiri ${c.pesertaCount} peserta (${c.compSummary}), sekaligus menegaskan arah kebijakan sekolah pada ${c.monthCtx}.`,
        `1. Kegiatan "${c.cleanAcara}" diawali pengarahan ${c.ks.nama} (Kepala Sekolah) mengenai urgensi pelaksanaan program${c.progCode ? ` kode kegiatan ${c.progCode}` : ''} agar berdampak langsung pada mutu layanan belajar di ${c.sekolah}.`,
        `1. Pimpinan rapat ${c.ks.nama} membuka secara resmi forum "${c.cleanAcara}" pada pukul ${c.waktu}, dilanjutkan peninjauan kesiapan agenda kerja bersama ${c.pesertaCount} peserta yang hadir.`,
        `1. Forum "${c.cleanAcara}" dibuka oleh Kepala Sekolah (${c.ks.nama}) dengan mengevaluasi capaian kegiatan sebelumnya serta menetapkan fokus kerja pada periode ${c.tglShort}.`,
        `1. Pembukaan dan pengantar teknis disampaikan oleh ${c.ks.nama} selaku penanggung jawab kegiatan di ${c.sekolah}, menekankan keselarasan pelaksanaan "${c.cleanAcara}" dengan target peningkatan mutu sekolah.`
    ];

    const domainBodies = {
        numerasi: [
            [
                `2. Tim pendidik membedah capaian indikator numerasi pada Rapor Pendidikan sekolah, khususnya kemampuan peserta didik dalam penalaran matematis, pengukuran, dan interpretasi data sederhana.`,
                `3. Guru kelas rendah dan kelas tinggi menyusun pemetaan miskonsepsi berhitung siswa serta merancang penggunaan alat peraga konkret dan soal cerita kontekstual dekat kehidupan sehari-hari.`,
                `4. Disepakati integrasi latihan numerasi aplikatif 10–15 menit lintas mata pelajaran setiap pekan yang dipantau berkala melalui lembar observasi kelas.`
            ],
            [
                `2. Pembahasan difokuskan pada pengembangan instrumen asesmen formatif numerasi bertingkat (level pemahaman, penerapan, dan penalaran) sesuai tahap perkembangan murid SD.`,
                `3. Praktik penyusunan skenario pembelajaran matematika berbasis pemecahan masalah nyata (*problem-based numeration*) agar murid tidak sekadar menghafal rumus.`,
                `4. Seluruh guru kelas menyepakati bank soal numerasi kontekstual per fase serta jadwal pendampingan khusus bagi murid yang masih memerlukan penguatan operasi hitung dasar.`
            ],
            [
                `2. Evaluasi kendala pembelajaran numerasi di kelas menunjukkan perlunya penguatan pemahaman konsep pecahan, geometri datar, dan membaca tabel/grafik pada fase B dan C.`,
                `3. Para guru berbagi media permainan edukatif numerasi berbahan sederhana yang terbukti meningkatkan antusiasme dan ketelitian berhitung peserta didik.`,
                `4. Ditetapkan rencana tindak lanjut berupa uji coba perangkat ajar numerasi hasil revisi mulai pekan berjalan disertai pencatatan perkembangan skor latihan murid.`
            ]
        ],
        literasi: [
            [
                `2. Evaluasi program literasi sekolah menyoroti optimalisasi pemanfaatan koleksi buku bacaan bermutu dan penataan sudut baca di masing-masing ruang kelas.`,
                `3. Guru menyepakati variasi strategi membaca terbimbing (*guided reading*), membaca nyaring (*read aloud*) untuk kelas rendah, dan ulasan isi bacaan untuk kelas tinggi.`,
                `4. Setiap wali kelas menindaklanjuti dengan pemantauan jurnal baca mingguan peserta didik guna memperkuat daya tangkap bacaan dan kosakata murid.`
            ],
            [
                `2. Bedah indikator kompetensi membaca teks informasi dan teks sastra guna meningkatkan kemampuan murid menemukan gagasan pokok serta menyimpulkan isi bacaan.`,
                `3. Diskusi perancangan lembar kerja literasi kreatif yang menghubungkan buku pengayaan perpustakaan dengan aktivitas bercerita kembali dan menulis ringkas.`,
                `4. Disepakati jadwal rotasi peminjaman buku koleksi perpustakaan ke tiap kelas serta apresiasi bulanan bagi peserta didik dengan progres literasi terbaik.`
            ],
            [
                `2. Identifikasi hambatan kelancaran membaca pada siswa kelas awal dan pemahaman bacaan inferensial pada siswa kelas atas bersama seluruh guru.`,
                `3. Perumusan program pendampingan membaca berjenjang sesuai tingkat kemampuan murid agar tidak ada siswa yang tertinggal dalam kecakapan literasi dasar.`,
                `4. Seluruh pendidik berkomitmen mengintegrasikan pertanyaan pemantik berbasis teks pada setiap awal pembelajaran dan mengevaluasinya pada pertemuan berikutnya.`
            ]
        ],
        refleksi: [
            [
                `2. Setiap guru memaparkan hasil refleksi ketercapaian tujuan pembelajaran di kelas masing-masing, mencakup metode yang sudah efektif maupun bagian yang masih perlu diperbaiki.`,
                `3. Diskusi umpan balik sejawat (*peer reflection*) merumuskan solusi atas kendala pengelolaan fokus belajar murid pada jam pelajaran siang.`,
                `4. Disepakati pengisian catatan refleksi pasca-mengajar secara konsisten sebagai dasar penyesuaian strategi mengajar pada pertemuan minggu berikutnya.`
            ],
            [
                `2. Telaah bersama jurnal refleksi guru dan respons umpan balik peserta didik untuk melihat sejauh mana suasana belajar di kelas sudah interaktif dan menyenangkan.`,
                `3. Pendidik saling bertukar pengalaman menangani keragaman kecepatan tangkap siswa melalui penyesuaian instruksi dan variasi aktivitas kelompok.`,
                `4. Ditetapkan komitmen observasi kelas secara kolaboratif antar-rekan sejawat guna membangun budaya refleksi berkelanjutan yang konstruktif di ${c.sekolah}.`
            ]
        ],
        berorientasi_murid: [
            [
                `2. Pembahasan strategi pemetaan kesiapan belajar, minat, dan profil belajar peserta didik sebagai pijakan menyusun pembelajaran berdiferensiasi di kelas.`,
                `3. Guru merancang variasi diferensiasi proses dan produk belajar sehingga murid dengan kemampuan beragam tetap memperoleh tantangan dan pendampingan yang tepat.`,
                `4. Disepakati penerapan pengelolaan kelas berpusat pada murid (*student-centered learning*) yang mendorong keberanian bertanya, kolaborasi, dan kemandirian.`
            ],
            [
                `2. Evaluasi praktik pembelajaran harian untuk mengurangi dominasi metode ceramah satu arah dan memperbanyak aktivitas eksplorasi aktif oleh peserta didik.`,
                `3. Penyusunan panduan pengelompokan belajar fleksibel serta lembar aktivitas bertingkat untuk memfasilitasi siswa yang membutuhkan bimbingan tambahan.`,
                `4. Seluruh guru kelas sepakat menerapkan rancangan skenario belajar aktif hasil lokakarya dan mendokumentasikan respons keterlibatan murid.`
            ]
        ],
        asesmen_umpan_balik: [
            [
                `2. Penyelarasan teknik penyusunan rubrik asesmen awal, asesmen formatif harian, dan asesmen sumatif agar benar-benar mengukur ketercapaian tujuan pembelajaran.`,
                `3. Pelatihan perumusan umpan balik (*feedback*) deskriptif yang spesifik dan membangun bagi murid serta komunikatif saat dilaporkan kepada orang tua.`,
                `4. Disepakati standar pengolahan hasil asesmen dan kriteria tindak lanjut remedial maupun pengayaan yang adil serta berpusat pada perkembangan individu murid.`
            ],
            [
                `2. Evaluasi kesesuaian antara indikator tujuan pembelajaran pada modul ajar dengan butir instrumen penilaian dan deskripsi capaian pada rapor peserta didik.`,
                `3. Diskusi pemanfaatan hasil asesmen formatif secara langsung untuk memperbaiki cara mengajar guru sebelum melangkah ke materi berikutnya.`,
                `4. Seluruh wali kelas menyepakati jadwal verifikasi kelengkapan dokumen penilaian dan portofolio karya murid secara tertib.`
            ]
        ],
        anti_perundungan: [
            [
                `2. Penguatan peran Tim Pencegahan dan Penanganan Kekerasan (TPPK) ${c.sekolah} dalam menciptakan lingkungan belajar yang aman, nyaman, inklusif, dan bebas perundungan.`,
                `3. Pemetaan area dan jam rawan interaksi siswa saat istirahat, disertai penyusunan alur deteksi dini, pelaporan ramah anak, serta penanganan edukatif terhadap konflik sebaya.`,
                `4. Disepakati sosialisasi kesepakatan anti-perundungan di seluruh kelas, pemasangan pesan positif sekolah ramah anak, dan komunikasi intensif dengan orang tua.`
            ],
            [
                `2. Pendalaman materi identifikasi bentuk-bentuk perundungan fisik, verbal, sosial/relasional, serta pencegahan kekerasan dan kekerasan seksual di lingkungan sekolah dasar.`,
                `3. Penyusunan prosedur pendampingan psikososial awal bagi peserta didik serta pembiasaan komunikasi empatik dan saling menghargai antar-murid.`,
                `4. Seluruh pendidik dan tenaga kependidikan menandatangani komitmen pengawasan aktif selama jam sekolah guna menjamin keamanan seluruh warga sekolah.`
            ]
        ],
        kurikulum: [
            [
                `2. Bedah struktur kurikulum nasional terkini, pemetaan Capaian Pembelajaran (CP) per fase, serta penyelarasan Alur Tujuan Pembelajaran (ATP) dari kelas I sampai kelas VI.`,
                `3. Kolaborasi penyempurnaan Modul Ajar/RPP yang memuat tujuan pembelajaran terukur, pertanyaan pemantik bermakna, dan asesmen autentik.`,
                `4. Disepakati tenggat finalisasi perangkat ajar semester berjalan untuk diverifikasi Kepala Sekolah dan diterapkan secara konsisten di setiap kelas.`
            ],
            [
                `2. Peninjauan kesesuaian beban belajar, pengorganisasian jadwal pelajaran, serta integrasi penguatan karakter/profil lulusan dalam kegiatan intrakurikuler dan kokurikuler.`,
                `3. Diskusi adaptasi materi ajar agar relevan dengan konteks lingkungan sekitar ${c.sekolah} dan karakteristik perkembangan peserta didik.`,
                `4. Para guru menyepakati pembagian tugas penyusunan perangkat ajar per fase serta jadwal reviu berkala dalam forum akademik sekolah.`
            ]
        ],
        kombel: [
            [
                `2. Pelaksanaan siklus inkuiri kolaboratif Komunitas Belajar diawali pemaparan praktik mengajar dan analisis hasil karya murid dari perwakilan kelas rendah serta kelas tinggi.`,
                `3. Diskusi sejawat menggali strategi mengatasi kesulitan konsentrasi dan partisipasi murid melalui variasi metode diskusi kelompok kecil serta media kontekstual.`,
                `4. Peserta Komunitas Belajar (${c.pesertaCount} orang) menyepakati rencana aksi perbaikan pembelajaran di kelas masing-masing yang akan direfleksikan pada pertemuan berikutnya.`
            ],
            [
                `2. Berbagi praktik baik (*best practice*) inovasi pengelolaan kelas dan pemanfaatan media pembelajaran interaktif yang telah berhasil meningkatkan keaktifan siswa.`,
                `3. Bedah bersama salah satu perangkat ajar guru untuk mempertajam langkah kegiatan inti, diferensiasi tugas, dan instrumen asesmen formatifnya.`,
                `4. Disepakati jadwal saling kunjung kelas (*peer coaching*) secara terjadwal serta topik prioritas pertemuan Komunitas Belajar periode mendatang.`
            ],
            [
                `2. Analisis data perkembangan belajar peserta didik pada periode berjalan untuk menentukan fokus intervensi pembelajaran yang paling dibutuhkan di tiap jenjang kelas.`,
                `3. Guru berkolaborasi menyusun media bantu ajar dan lembar aktivitas kontekstual yang dapat dipakai bersama antar-kelas paralel/fase yang sama.`,
                `4. Ditetapkan pembagian peran fasilitator internal untuk pertemuan Komunitas Belajar selanjutnya guna menjaga keberlanjutan budaya belajar bersama di ${c.sekolah}.`
            ]
        ],
        tka_ujian: [
            [
                `2. Koordinasi teknis pelaksanaan "${c.cleanAcara}", meliputi pengecekan kesiapan ruang ujian, perangkat komputer/jaringan, serta kelengkapan berkas daftar hadir dan berita acara.`,
                `3. Penetapan pembagian tugas proktor, teknisi, pengawas ruang, dan panitia pelaksana agar seluruh sesi asesmen berjalan lancar sesuai POS yang berlaku.`,
                `4. Disepakati langkah antisipasi kendala teknis listrik/jaringan serta tata tertib pendampingan peserta didik dan penerimaan tamu pemantau/pengawas.`
            ],
            [
                `2. Evaluasi kesiapan akademik dan mental peserta didik menjelang pelaksanaan asesmen/ujian, termasuk pemantapan simulasi teknis pengoperasian perangkat.`,
                `3. Verifikasi jadwal sesi, penataan denah tempat duduk sesuai ketentuan, serta koordinasi pelayanan konsumsi dan ketertiban lingkungan selama kegiatan berlangsung.`,
                `4. Seluruh panitia dan pengawas menyepakati standar pelaporan harian hasil pelaksanaan kegiatan kepada Kepala Sekolah dan dinas terkait.`
            ]
        ],
        mpls: [
            [
                `2. Pembahasan rancangan jadwal dan materi Masa Pengenalan Lingkungan Sekolah (MPLS) yang edukatif, menyenangkan, ramah anak, dan bebas dari segala bentuk kekerasan.`,
                `3. Pembagian tugas panitia dan guru pendamping dalam mengenalkan fasilitas sekolah, tata krama, pembiasaan positif, serta pemetaan awal kesiapan belajar murid baru.`,
                `4. Disepakati mekanisme komunikasi dan pelibatan orang tua/wali murid baru pada hari pertama masuk sekolah agar transisi belajar anak berlangsung nyaman.`
            ],
            [
                `2. Evaluasi kelengkapan administrasi penerimaan murid baru serta kesiapan ruang kelas I, sarana sanitasi, dan media kegiatan pengenalan lingkungan sekolah.`,
                `3. Penyusunan aktivitas pengenalan warga sekolah, permainan kolaboratif penumbuh rasa percaya diri, dan asesmen diagnostik non-kognitif awal bagi siswa baru.`,
                `4. Seluruh panitia menyepakati pembagian penanggung jawab harian, pengaturan keamanan penjemputan siswa, serta dokumentasi kegiatan MPLS.`
            ]
        ],
        pramuka: [
            [
                `2. Pembahasan teknis kegiatan kepramukaan "${c.cleanAcara}", mencakup susunan mata acara, pembagian regu/barung, serta penugasan pembina dan guru pendamping.`,
                `3. Pemeriksaan kesiapan perlengkapan lapangan (tenda, peralatan kepanduan, P3K, penerangan, dan logistik konsumsi) dengan mengutamakan keselamatan peserta didik.`,
                `4. Disepakati tata tertib kegiatan, pengawasan berlapis pada setiap pos aktivitas, serta evaluasi penanaman nilai kemandirian, disiplin, dan gotong royong murid.`
            ],
            [
                `2. Koordinasi materi latihan keterampilan kepramukaan dan pembentukan karakter kepemimpinan siswa agar kegiatan berjalan aktif, tertib, serta menggembirakan.`,
                `3. Pengaturan manajemen risiko cuaca, kesehatan peserta didik, perizinan orang tua, serta pembagian jadwal piket guru selama rangkaian kegiatan berlangsung.`,
                `4. Seluruh panitia dan pembina menyepakati standar kebersihan lokasi pasca-kegiatan serta penyusunan laporan dokumentasi pelaksanaan.`
            ]
        ],
        phbn_lomba: [
            [
                `2. Penyusunan rincian acara dan teknis pelaksanaan "${c.cleanAcara}", termasuk jenis kegiatan edukatif peserta didik, kriteria penilaian, dan susunan kepanitiaan.`,
                `3. Pembagian tugas guru dalam pendampingan siswa, penataan tempat acara, ketertiban peserta, serta pengelolaan konsumsi dan dokumentasi.`,
                `4. Disepakati jadwal pelaksanaan secara rinci agar kegiatan menumbuhkan semangat positif, sportivitas, dan kebersamaan seluruh warga ${c.sekolah}.`
            ],
            [
                `2. Koordinasi persiapan pembinaan peserta didik dan pematangan sarana pendukung untuk menyukseskan agenda "${c.cleanAcara}".`,
                `3. Evaluasi kebutuhan teknis di lapangan serta pengaturan alur kegiatan supaya tidak mengganggu ketertiban umum dan tetap mengedepankan nilai pendidikan karakter.`,
                `4. Seluruh panitia menyepakati tanggung jawab masing-masing seksi dan jadwal evaluasi pasca-pelaksanaan kegiatan.`
            ]
        ],
        pemeliharaan: [
            [
                `2. Peninjauan titik kerusakan dan rincian pekerjaan pada "${c.cleanAcara}", meliputi spesifikasi bahan bangunan, cakupan perbaikan ruang/fasilitas, serta estimasi waktu pengerjaan.`,
                `3. Koordinasi teknis antara pihak sekolah dan pekerja/tukang terkait standar kerapian hasil kerja, pengamanan area agar aman bagi siswa, dan pengawasan harian.`,
                `4. Disepakati jadwal pemeriksaan hasil pekerjaan sebelum serah terima serta kelengkapan dokumentasi foto 0%, 50%, dan 100% sesuai ketentuan SPJ BOSP.`
            ],
            [
                `2. Evaluasi kondisi sarana prasarana sekolah yang sedang diperbaiki guna memastikan fungsi ruang belajar dan fasilitas penunjang kembali layak serta nyaman digunakan.`,
                `3. Pengaturan penyesuaian aktivitas di sekitar lokasi pemeliharaan, penempatan material secara aman, dan ketertiban pencatatan HOK/material bangunan.`,
                `4. Tim sekolah menyepakati pemantauan mutu pengerjaan hingga tuntas serta perawatan berkala pasca-perbaikan.`
            ]
        ],
        rkas_bos: [
            [
                `2. Telaah rekomendasi prioritas pada Rapor Pendidikan sekolah (Perencanaan Berbasis Data) sebagai dasar penyusunan dan penajaman alokasi anggaran RKAS BOSP.`,
                `3. Pembahasan rincian kebutuhan belanja operasi dan modal per komponen Juknis BOSP, termasuk pemenuhan alokasi buku, pemeliharaan sarpras, dan pengembangan mutu guru.`,
                `4. Disepakati rincian program kerja prioritas sekolah beserta komitmen ketertiban penatausahaan BKU, kelengkapan bukti SPJ, dan pelaporan pajak tepat waktu.`
            ],
            [
                `2. Evaluasi kesesuaian rencana jadwal eksekusi anggaran per tahap/bulan dengan kebutuhan riil operasional pembelajaran di ${c.sekolah}.`,
                `3. Verifikasi bersama antara Kepala Sekolah, Bendahara, Operator, dan perwakilan guru/komite agar tidak ada kegiatan prioritas yang terlewat atau mengendap.`,
                `4. Seluruh peserta rapat menyetujui draf rincian program anggaran untuk ditetapkan dan dilaksanakan secara transparan serta akuntabel.`
            ]
        ],
        jamuan_tamu: [
            [
                `2. Penerimaan dan koordinasi bersama tamu undangan / tim dinas terkait (${c.compSummary}) di ${c.sekolah} dalam rangka pembinaan, pemantauan, serta penyelarasan program pendidikan.`,
                `3. Pemaparan kondisi layanan pembelajaran, kelengkapan administrasi satuan pendidikan, dan tanya jawab masukan teknis guna penguatan mutu sekolah.`,
                `4. Disepakati catatan rekomendasi pembinaan dan langkah tindak lanjut sekolah yang didokumentasikan secara tertib sebagai bahan evaluasi bersama.`
            ],
            [
                `2. Pelaksanaan rapat koordinasi bersama unsur tamu undangan (${c.compSummary}) mengenai dukungan program kerja sekolah dan sinergi peningkatan mutu layanan peserta didik.`,
                `3. Diskusi terbuka terhadap kendala operasional di lapangan, verifikasi data kegiatan, serta penyelarasan jadwal tindak lanjut antar-pihak terkait.`,
                `4. Seluruh peserta pertemuan menyepakati berita acara koordinasi dan rekomendasi tindak lanjut untuk dilaksanakan di ${c.sekolah}.`
            ]
        ],
        spesifik_umum: [
            [
                `2. Pembahasan teknis pelaksanaan "${c.cleanAcara}"${c.progOfficialName ? ` dalam lingkup program ${c.progOfficialName}` : ''}, meliputi sasaran kegiatan, tahapan kerja, dan pembagian peran pelaksana.`,
                `3. Diskusi identifikasi kebutuhan pendukung serta langkah antisipasi kendala teknis di lapangan oleh ${c.pesertaCount} peserta rapat agar pelaksanaan berjalan optimal.`,
                `4. Disepakati jadwal pelaksanaan, standar dokumentasi kegiatan, dan mekanisme evaluasi tindak lanjut bersama.`
            ],
            [
                `2. Penajaman substansi kegiatan "${c.cleanAcara}" agar selaras dengan kalender akademik sekolah serta berdampak nyata pada kelancaran layanan pendidikan di ${c.sekolah}.`,
                `3. Koordinasi sinergi antar-guru dan tenaga kependidikan dalam menyiapkan instrumen kerja, sarana kegiatan, serta ketertiban administrasi pendukung.`,
                `4. Seluruh peserta menyepakati rincian tugas masing-masing dan berkomitmen melaksanakan keputusan rapat secara bertanggung jawab.`
            ]
        ]
    };

    const angleClosings = {
        teknis: `5. Rapat ditutup dengan penetapan pembagian tugas teknis setiap personel, jadwal pelaksanaan terperinci, serta penugasan ${c.notulis.nama} mendokumentasikan risalah keputusan rapat.`,
        evaluasi: `5. Sebagai penutup, Kepala Sekolah menegaskan agar solusi perbaikan yang telah dirumuskan segera diterapkan dan dievaluasi kembali progresnya pada rapat koordinasi berikutnya.`,
        dampak: `5. Rapat diakhiri dengan komitmen bersama seluruh peserta (${c.pesertaCount} orang) untuk memastikan hasil "${c.cleanAcara}" memberi dampak nyata bagi peningkatan kualitas belajar murid.`,
        mutu: `5. Keputusan akhir rapat menetapkan standar kelengkapan instrumen, perangkat pendukung, serta dokumentasi mutu kegiatan yang diverifikasi oleh Kepala Sekolah.`,
        kolaborasi: `5. Rapat ditutup dengan kesepakatan jadwal monitoring tindak lanjut secara kolaboratif antar-pendidik dan tenaga kependidikan di ${c.sekolah}.`,
        akuntabilitas: `5. Rapat ditutup dalam keadaan tertib dengan penekanan pada ketepatan pelaksanaan sesuai RKAS, kelengkapan bukti fisik/dokumentasi kegiatan, dan pelaporan tepat waktu.`
    };

    const pool = domainBodies[c.blueprintKey] || domainBodies.spesifik_umum;
    const bodyPoints = pool[variantIdx % pool.length];
    const lines = [openings[v], ...bodyPoints];
    if (customHint && customHint.trim()) {
        lines.push(`5. Penekanan & keputusan khusus rapat: ${customHint.trim().replace(/\.$/, '')}.`);
    } else {
        lines.push(angleClosings[chosenAngle.key] || angleClosings.teknis);
    }
    return { text: lines.join('\n'), angleLabel: chosenAngle.label };
}

function _extractGeminiInteractionText(data) {
    if (!data || typeof data !== 'object') return '';
    if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
    if (Array.isArray(data.steps)) {
        const chunks = [];
        data.steps.forEach(st => {
            if (st && st.type === 'model_output' && Array.isArray(st.content)) {
                st.content.forEach(part => {
                    if (part && part.type === 'text' && typeof part.text === 'string') chunks.push(part.text);
                });
            }
        });
        if (chunks.join('').trim()) return chunks.join('').trim();
    }
    if (Array.isArray(data.outputs)) {
        const legacy = data.outputs.filter(o => o && o.type === 'text' && o.text).map(o => o.text).join('\n');
        if (legacy.trim()) return legacy.trim();
    }
    return '';
}

async function callOnlineAiForResume(prompt, systemInstruction, cfgOverride = null) {
    const cfg = sanitizeAiConfigObject(cfgOverride || aiConfig);
    if (cfg.provider === 'openai_compat') {
        const headers = { 'Content-Type': 'application/json' };
        if (cfg.apiKey) headers['Authorization'] = `Bearer ${cfg.apiKey}`;
        const res = await fetch(cfg.endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model: cfg.model || 'llama3.2',
                temperature: 0.88,
                messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: prompt }
                ]
            })
        });
        if (!res.ok) {
            const errTxt = await res.text().catch(() => '');
            throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 140) || 'Gagal menghubungi endpoint AI'}`);
        }
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content || '';
        if (!text.trim()) throw new Error('Respons AI kosong.');
        return { text: text.trim(), modelUsed: cfg.model };
    }

    // Google Gemini Official Interactions API v1 (Current SDK/REST Standard)
    if (!cfg.apiKey) throw new Error('API Key Gemini belum diisi.');
    const modelName = cfg.model || 'gemini-4-hydrogen';
    const res = await fetch('https://generativelanguage.googleapis.com/v1/interactions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': cfg.apiKey
        },
        body: JSON.stringify({
            model: modelName,
            system_instruction: systemInstruction,
            input: prompt,
            store: false,
            generation_config: {
                temperature: 0.88
            }
        })
    });
    if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
            const errJson = await res.json();
            msg = errJson?.error?.message || msg;
        } catch (e) {}
        throw new Error(msg);
    }
    const data = await res.json();
    const text = _extractGeminiInteractionText(data);
    if (!text) throw new Error('Respons Gemini tidak memuat teks output.');
    return { text, modelUsed: modelName };
}

async function generateResumeText(mtg, customHint = '', forcedAngle = '') {
    const cfg = sanitizeAiConfigObject(aiConfig);
    aiConfig = cfg;
    const nextVariant = (Number(mtg?._resumeVariantIdx) || 0);
    if (mtg) mtg._resumeVariantIdx = nextVariant + 1;

    const uiAngle = forcedAngle || document.getElementById('resume-style-angle')?.value || 'auto';
    const angleList = RESUME_FOCUS_ANGLES.filter(a => a.key !== 'auto');
    const activeAngleObj = uiAngle !== 'auto'
        ? (angleList.find(a => a.key === uiAngle) || angleList[0])
        : angleList[nextVariant % angleList.length];

    const c = analyzeMeetingContext(mtg);
    const prevResume = String(mtg?.resume || '').trim();

    const canUseOnlineAi = cfg.mode === 'auto' && (
        (cfg.provider === 'gemini' && Boolean(cfg.apiKey) && navigator.onLine) ||
        (cfg.provider === 'openai_compat' && Boolean(cfg.endpoint))
    );

    if (canUseOnlineAi) {
        try {
            const sysInst = 'Anda adalah Notulis & Sekretaris Resmi Satuan Pendidikan di Indonesia yang ahli menyusun Notulen / Resume Rapat SPJ BOSP yang formal, lugas, spesifik, autentik sesuai substansi acara, dan bebas kalimat klise generik. Tuliskan tepat 5 poin bernomor (1. ... s.d. 5. ...), satu paragraf ringkas-padat per poin, tanpa tanda bintang markdown (**), tanpa judul pembuka/penutup tambahan.';
            const prompt = [
                `Susun 5 poin Notulen / Resume Rapat resmi Bahasa Indonesia yang SANGAT SPESIFIK dan IDENTIK dengan kegiatan berikut:`,
                `- Sekolah: ${c.sekolah}`,
                `- Acara / Kegiatan Utama: ${c.cleanAcara}`,
                c.progCode ? `- Kode & Program RKAS: ${c.progCode} ${c.progOfficialName}` : '',
                `- Hari / Tanggal: ${c.hariTgl} (Konteks kalender akademik: ${c.monthCtx})`,
                `- Waktu & Tempat: ${c.waktu} di ${c.tempat}`,
                `- Pimpinan Rapat: ${c.ks.nama} (Kepala Sekolah)`,
                `- Notulis: ${c.notulis.nama}`,
                `- Peserta Hadir: ${typeof formatNotulenPesertaLabel === 'function' ? formatNotulenPesertaLabel(c.pesertaCount, c.meta) : `${c.pesertaCount} Orang`}`,
                `- Sudut Pandang / Penekanan Variasi Ke-${nextVariant + 1}: ${activeAngleObj.label}`,
                customHint && customHint.trim() ? `- Arahan / Poin Khusus Tambahan: ${customHint.trim()}` : '',
                prevResume ? `\nCATATAN GENERATE ULANG (PENTING): Ini adalah generate ulang ke-${nextVariant + 1}. JANGAN mengulang kalimat pembuka, struktur kalimat, maupun diksi yang sama dengan draf sebelumnya berikut ini. Buat rumusan baru yang lebih tajam, lebih hidup, dan tetap 100% sesuai acara "${c.cleanAcara}":\n"""\n${prevResume.slice(0, 700)}\n"""` : '',
                `\nAturan Format Output: Langsung tulis poin 1. sampai 5. (dipisahkan baris baru, tanpa format bold/markdown, istilah teknis pendidikan/administrasi harus tepat dengan topik "${c.cleanAcara}").`
            ].filter(Boolean).join('\n');

            const onlineRes = await callOnlineAiForResume(prompt, sysInst, cfg);
            const cleaned = onlineRes.text
                .replace(/\*\*/g, '')
                .replace(/^#+\s*.+$/gm, '')
                .trim();
            if (cleaned) {
                return {
                    text: cleaned,
                    source: 'online',
                    modelUsed: onlineRes.modelUsed,
                    variantNum: nextVariant + 1,
                    angleLabel: activeAngleObj.label
                };
            }
        } catch (err) {
            const dyn = buildDynamicContextualResume(mtg, customHint, nextVariant, uiAngle);
            return {
                text: dyn.text,
                source: 'offline_fallback',
                errorMsg: err?.message || String(err),
                variantNum: nextVariant + 1,
                angleLabel: dyn.angleLabel
            };
        }
    }

    const dyn = buildDynamicContextualResume(mtg, customHint, nextVariant, uiAngle);
    return {
        text: dyn.text,
        source: 'offline',
        variantNum: nextVariant + 1,
        angleLabel: dyn.angleLabel
    };
}

function buildOfflineSmartResume(mtg, customHint = '') {
    const vIdx = Number(mtg?._resumeVariantIdx) || 0;
    if (mtg) mtg._resumeVariantIdx = vIdx + 1;
    return buildDynamicContextualResume(mtg, customHint, vIdx, 'auto').text;
}

async function generateAiResumeForActiveKonsumsi() {
    const mtg = getActiveMeeting();
    if (!mtg) return;
    const btn = document.getElementById('btn-sheet-ai-resume');
    const oldHtml = btn ? btn.innerHTML : '';
    const inlineHint = document.getElementById('resume-inline-hint')?.value || '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Menyusun Variasi Baru...</span>';
    }
    try {
        const res = await generateResumeText(mtg, inlineHint);
        mtg.resume = res.text;
        findPairedConsumptionMeetings(mtg).forEach(other => {
            if (!other.resume || other.cetakResume === false) other.resume = res.text;
        });
        saveState();
        renderKonsumsiActivePrintSheets();
        if (res.source === 'online') {
            toast(`Notulen disusun via AI (${res.modelUsed}) • Variasi #${res.variantNum} (${res.angleLabel})!`, 'success');
        } else if (res.source === 'offline_fallback') {
            toast(`Koneksi AI gagal (${res.errorMsg}) — dialihkan ke Generator Kontekstual Variasi #${res.variantNum}.`, 'warning');
        } else {
            toast(`Notulen diperbarui (Variasi #${res.variantNum} • ${res.angleLabel})! Klik lagi untuk variasi kalimat berbeda.`, 'success');
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i><span>Buat / Variasi Baru</span>';
        }
    }
}

async function batchGenerateAllMeetingsSmartResume() {
    const list = (typeof getFilteredMeetings === 'function' ? getFilteredMeetings() : appState.meetings) || [];
    const targets = list.filter(m => m && m.cetakResume !== false);
    if (!targets.length) {
        toast('Tidak ada agenda rapat aktif untuk dibuatkan notulen.', 'error');
        return;
    }
    const btn = document.getElementById('btn-batch-all-resume');
    const old = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Menyusun 0/${targets.length}...</span>`;
    }
    try {
        let onlineCnt = 0;
        for (let i = 0; i < targets.length; i++) {
            const m = targets[i];
            if ((Number(m._resumeVariantIdx) || 0) === 0) m._resumeVariantIdx = i;
            if (btn) btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Menyusun ${i + 1}/${targets.length}...</span>`;
            const res = await generateResumeText(m, '');
            m.resume = res.text;
            if (res.source === 'online') onlineCnt++;
        }
        saveState();
        renderKonsumsiTable();
        renderKonsumsiActivePrintSheets();
        toast(`Berhasil menyusun ${targets.length} notulen unik sesuai masing-masing acara (${onlineCnt > 0 ? `${onlineCnt} via AI Online` : 'Generator Kontekstual Multi-Variasi'})!`, 'success');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = old;
        }
    }
}

function openResumeEditor(id) {
    const m = appState.meetings.find(x => x.id === id);
    if (!m) return;
    editingResumeMtgId = id;
    document.getElementById('res-ed-agenda').textContent = typeof cleanCombinedKonsumsiAgenda === 'function' ? cleanCombinedKonsumsiAgenda(m.agenda) : m.agenda;
    const selNot = document.getElementById('res-ed-notulis');
    const eligibleNotulis = typeof getEligibleNotulisEmployees === 'function' ? getEligibleNotulisEmployees() : appState.employees;
    const defNot = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId(m.notulisId) : (m.notulisId || eligibleNotulis[0]?.id || '');
    selNot.innerHTML = eligibleNotulis.map(e => `<option value="${esc(e.id)}" ${e.id === defNot ? 'selected' : ''}>${esc(e.nama)} (${esc(e.jabatan)})</option>`).join('');
    document.getElementById('res-ed-tempat').value = m.tempat || ('Ruang Guru ' + (appState.school.sekolah || 'Sekolah'));
    document.getElementById('res-ed-hint').value = '';
    document.getElementById('res-ed-text').value = m.resume || '';
    document.getElementById('modal-resume-editor').classList.remove('hidden');
}

function openActiveResumeModal() {
    const m = getActiveMeeting();
    if (m) openResumeEditor(m.id);
}

async function autoGenerateResumeInEditor() {
    const m = appState.meetings.find(x => x.id === editingResumeMtgId);
    if (!m) return;
    const btn = document.getElementById('btn-modal-ai-generate');
    const old = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyusun Variasi...';
    }
    try {
        const hint = document.getElementById('res-ed-hint')?.value || '';
        const modalAngle = document.getElementById('res-ed-angle')?.value || 'auto';
        const prevTextInBox = document.getElementById('res-ed-text')?.value || '';
        if (prevTextInBox) m.resume = prevTextInBox;
        const res = await generateResumeText(m, hint, modalAngle);
        document.getElementById('res-ed-text').value = res.text;
        if (res.source === 'online') {
            toast(`Variasi #${res.variantNum} disusun via AI (${res.modelUsed})!`, 'success');
        } else if (res.source === 'offline_fallback') {
            toast(`AI gagal dihubungi (${res.errorMsg}) — menggunakan Variasi Kontekstual #${res.variantNum}.`, 'warning');
        } else {
            toast(`Variasi #${res.variantNum} (${res.angleLabel}) berhasil dibuat! Klik lagi untuk kalimat berbeda.`, 'success');
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = old;
        }
    }
}

function saveResumeEditor() {
    const m = appState.meetings.find(x => x.id === editingResumeMtgId);
    if (m) {
        m.resume = document.getElementById('res-ed-text').value;
        m.notulisId = document.getElementById('res-ed-notulis').value;
        m.tempat = document.getElementById('res-ed-tempat').value.trim() || ('Ruang Guru ' + (appState.school.sekolah || 'Sekolah'));
        findPairedConsumptionMeetings(m).forEach(other => {
            other.notulisId = m.notulisId;
            other.tempat = m.tempat;
        });
        saveState();
        renderKonsumsiTable();
        renderKonsumsiActivePrintSheets();
        toast('Notulen rapat tersimpan!', 'success');
    }
    closeModal('modal-resume-editor');
}

function updateAiModeBadge() {
    const badge = document.getElementById('ai-mode-badge');
    if (!badge) return;
    const cfg = sanitizeAiConfigObject(aiConfig);
    const isGeminiReady = cfg.mode === 'auto' && cfg.provider === 'gemini' && Boolean(cfg.apiKey);
    const isCustomReady = cfg.mode === 'auto' && cfg.provider === 'openai_compat' && Boolean(cfg.endpoint);
    if (isGeminiReady) {
        badge.innerHTML = `<i class="fa-solid fa-bolt mr-1"></i>AI Terhubung (${esc(cfg.model)})`;
        badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200 cursor-pointer';
    } else if (isCustomReady) {
        badge.innerHTML = `<i class="fa-solid fa-plug mr-1"></i>AI Endpoint (${esc(cfg.model)})`;
        badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 cursor-pointer';
    } else {
        badge.innerHTML = `<i class="fa-solid fa-sparkles mr-1"></i>Kontekstual Multi-Variasi (Klik untuk Hubungkan AI)`;
        badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 cursor-pointer';
    }
}

function syncAiSettingsProviderFields() {
    const mode = document.getElementById('ai-setting-mode')?.value || 'auto';
    const provider = document.getElementById('ai-setting-provider')?.value || 'gemini';
    const wrapOnline = document.getElementById('ai-online-fields-wrap');
    const wrapGemini = document.getElementById('ai-gemini-model-wrap');
    const wrapCustom = document.getElementById('ai-custom-endpoint-wrap');
    if (wrapOnline) wrapOnline.classList.toggle('hidden', mode === 'offline');
    if (wrapGemini) wrapGemini.classList.toggle('hidden', provider !== 'gemini');
    if (wrapCustom) wrapCustom.classList.toggle('hidden', provider !== 'openai_compat');
}

function toggleAiKeyVisibility() {
    const inp = document.getElementById('ai-setting-key');
    const ic = document.getElementById('ai-key-eye-icon');
    if (!inp) return;
    const toText = inp.type === 'password';
    inp.type = toText ? 'text' : 'password';
    if (ic) ic.className = toText ? 'fa-solid fa-eye-slash text-xs' : 'fa-solid fa-eye text-xs';
}

function openAiSettingsModal() {
    const cfg = sanitizeAiConfigObject(aiConfig);
    const modeEl = document.getElementById('ai-setting-mode');
    const provEl = document.getElementById('ai-setting-provider');
    const modEl = document.getElementById('ai-setting-model');
    const keyEl = document.getElementById('ai-setting-key');
    const endEl = document.getElementById('ai-setting-endpoint');
    const cModEl = document.getElementById('ai-setting-custom-model');
    const statusBox = document.getElementById('ai-test-status-box');

    if (modeEl) modeEl.value = cfg.apiKey ? cfg.mode : 'auto';
    if (provEl) provEl.value = cfg.provider || 'gemini';
    if (modEl) modEl.value = GEMINI_CURRENT_MODELS.some(m => m.id === cfg.model) ? cfg.model : 'gemini-4-hydrogen';
    if (keyEl) keyEl.value = cfg.apiKey || '';
    if (endEl) endEl.value = cfg.endpoint || 'http://localhost:11434/v1/chat/completions';
    if (cModEl) cModEl.value = cfg.provider === 'openai_compat' ? (cfg.model || 'llama3.2') : 'llama3.2';
    if (statusBox) { statusBox.className = 'hidden'; statusBox.innerHTML = ''; }

    syncAiSettingsProviderFields();
    document.getElementById('modal-ai-settings')?.classList.remove('hidden');
}

function _readModalAiDraftConfig() {
    let mode = document.getElementById('ai-setting-mode')?.value || 'auto';
    const provider = document.getElementById('ai-setting-provider')?.value || 'gemini';
    const apiKey = (document.getElementById('ai-setting-key')?.value || '').trim();
    const endpoint = (document.getElementById('ai-setting-endpoint')?.value || '').trim() || 'http://localhost:11434/v1/chat/completions';
    const model = provider === 'gemini'
        ? (document.getElementById('ai-setting-model')?.value || 'gemini-4-hydrogen')
        : ((document.getElementById('ai-setting-custom-model')?.value || '').trim() || 'llama3.2');
    // Jika user sudah menempelkan API Key Gemini, otomatis aktifkan koneksi AI
    if (provider === 'gemini' && apiKey && mode === 'offline') {
        mode = 'auto';
    }
    return sanitizeAiConfigObject({ mode, provider, model, apiKey, endpoint });
}

async function testAiConnectionInModal() {
    const statusBox = document.getElementById('ai-test-status-box');
    const btn = document.getElementById('btn-test-ai-conn');
    const draftCfg = _readModalAiDraftConfig();
    if (statusBox) {
        statusBox.className = 'rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-700';
        statusBox.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-1.5 text-[#0d5da6]"></i>Menguji koneksi ke server AI...';
    }
    if (btn) btn.disabled = true;
    try {
        const res = await callOnlineAiForResume(
            'Balas dengan 1 kalimat singkat: Koneksi Smart Resume SPJ BOS siap digunakan.',
            'Jawab singkat dalam Bahasa Indonesia tanpa markdown.',
            { ...draftCfg, mode: 'auto' }
        );
        if (statusBox) {
            statusBox.className = 'rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900 space-y-0.5';
            statusBox.innerHTML = `<div class="font-bold"><i class="fa-solid fa-circle-check text-[#107c41] mr-1"></i>Koneksi AI Berhasil (${esc(res.modelUsed)})</div><div class="text-emerald-800">${esc(res.text.slice(0, 120))}</div>`;
        }
    } catch (err) {
        if (statusBox) {
            statusBox.className = 'rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-900 space-y-0.5';
            statusBox.innerHTML = `<div class="font-bold"><i class="fa-solid fa-triangle-exclamation text-rose-600 mr-1"></i>Gagal Terhubung ke AI</div><div>${esc(err?.message || String(err))}</div>`;
        }
    } finally {
        if (btn) btn.disabled = false;
    }
}

function saveAiSettingsModal() {
    aiConfig = _readModalAiDraftConfig();
    saveAiConfig();
    updateAiModeBadge();
    closeModal('modal-ai-settings');
    if (aiConfig.mode === 'auto' && ((aiConfig.provider === 'gemini' && aiConfig.apiKey) || aiConfig.provider === 'openai_compat')) {
        toast(`Koneksi AI aktif (${aiConfig.model})! Klik "Buat / Variasi Baru" pada sheet Resume.`, 'success');
    } else {
        toast('Mode Generator Kontekstual Multi-Variasi disimpan.', 'info');
    }
}
