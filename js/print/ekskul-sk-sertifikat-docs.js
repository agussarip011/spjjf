// ==================== MODUL SK / SURAT TUGAS PEMBINA & UPLOAD SERTIFIKAT EKSKUL (LPJ BOSP) ====================
// Terintegrasi otomatis dengan Profil Sekolah (Kop 2 Logo, Kepala Sekolah), Master Pembina Ekskul, Cetak F4/A4 & Ekspor Word (.doc).

function _getEkskulSkSchoolCode() {
    const cfgCode = String(appState.transporConfig?.kodeSekolahSurat || '').trim();
    if (cfgCode) return cfgCode.toUpperCase();
    const nm = String(appState.school?.sekolah || 'SDN').toUpperCase().replace(/^SD\s+NEGERI\s+/i, '').replace(/^SDN\s+/i, '').trim();
    return `SDN-${nm.replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'SEK'}`;
}

function _getEkskulSkPrefix() {
    const scName = String(appState.school?.sekolah || '').toUpperCase();
    if (/\b(SMP|MTS)\b/.test(scName)) return '421.3';
    if (/\b(TK|PAUD|RA)\b/.test(scName)) return '421.1';
    return '421.2';
}

function _computeEkskulTahunPelajaran(per) {
    const iso = String(per?.tanggal || per?.tanggalLunas || '').trim();
    const yr = parseInt(iso.slice(0, 4) || appState.school?.tahun || '2026', 10) || 2026;
    const mo = parseInt(iso.slice(5, 7) || '7', 10) || 7;
    // Jan-Jun = Tahun Pelajaran (yr-1)/yr; Jul-Des = yr/(yr+1)
    return mo <= 6 ? `${yr - 1}/${yr}` : `${yr}/${yr + 1}`;
}

// Susun teks jadwal latihan dari tabel G (Jadwal & Daftar Kehadiran) untuk 1 pembina/bidang.
// Contoh hasil: "Kamis, 12.00 - 13.00" atau "Kamis & Jumat, 12.00 - 13.00" atau "Kamis 12.00 - 13.00; Jumat 14.00 - 15.00".
function _composeEkskulJadwalFromSchedules(schedules, nama, bidang) {
    const rows = Array.isArray(schedules) ? schedules.filter(s => s && (s.hari || s.tanggal)) : [];
    if (!rows.length) return '';
    const nKey = String(nama || '').trim().toUpperCase();
    const bKey = String(bidang || '').trim().toUpperCase();
    let ref = rows.filter(s => nKey && String(s.pembinaNama || '').trim().toUpperCase() === nKey);
    if (!ref.length && bKey) ref = rows.filter(s => String(s.bidang || '').trim().toUpperCase() === bKey);
    if (!ref.length) ref = rows;

    const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    const byDay = new Map();
    ref.forEach(s => {
        const hari = String(s.hari || (typeof fmtHariId === 'function' ? fmtHariId(s.tanggal) : '') || '').trim();
        if (!hari) return;
        const waktu = String(s.waktu || '').trim();
        if (!byDay.has(hari)) byDay.set(hari, new Map());
        const wm = byDay.get(hari);
        wm.set(waktu, (wm.get(waktu) || 0) + 1);
    });
    if (!byDay.size) return '';
    const days = [...byDay.keys()].sort((a, b) => {
        const ia = dayOrder.indexOf(a), ib = dayOrder.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    // Waktu paling sering dipakai per hari
    const dayWaktu = days.map(d => {
        const wm = byDay.get(d);
        const best = [...wm.entries()].sort((a, b) => b[1] - a[1])[0];
        return { hari: d, waktu: best ? best[0] : '' };
    });
    const allSame = dayWaktu.every(x => x.waktu === dayWaktu[0].waktu);
    if (allSame) {
        const w = dayWaktu[0].waktu;
        return `${days.join(' & ')}${w ? `, ${w}` : ''}`;
    }
    return dayWaktu.map(x => `${x.hari}${x.waktu ? ` ${x.waktu}` : ''}`).join('; ');
}

// Selalu segarkan kolom Jadwal Latihan SK dari tabel G, kecuali sel yang diketik manual (jadwalManual).
function _refreshEkskulSkJadwalFromSchedules(per, sk) {
    if (!per || !sk || !Array.isArray(sk.assignees)) return false;
    const schedules = Array.isArray(per.schedules) ? per.schedules : [];
    if (!schedules.length) return false;
    let changed = false;
    sk.assignees.forEach(a => {
        if (!a || a.jadwalManual) return;
        const next = _composeEkskulJadwalFromSchedules(schedules, a.nama, a.bidang);
        if (next && next !== a.jadwal) {
            a.jadwal = next;
            changed = true;
        }
    });
    return changed;
}

function _buildEkskulSkAssignees(per) {
    const recs = (Array.isArray(per?.recipients) && per.recipients.length > 0)
        ? per.recipients
        : (appState.ekskulRecipients || []);
    const active = recs.filter(r => r.aktif !== false);
    const src = active.length > 0 ? active : recs;
    const schedules = Array.isArray(per?.schedules) ? per.schedules : [];

    if (!src.length) {
        return [{ nama: 'PEMBINA EKSTRAKURIKULER', nip: '-', bidang: 'Ekstrakurikuler Sekolah', jadwal: 'Sesuai Jadwal Sekolah' }];
    }
    const trainers = Array.isArray(appState.ekskulTrainers) ? appState.ekskulTrainers : [];
    return src.map(r => {
        const nama = String(r.nama || 'PEMBINA EKSTRAKURIKULER').trim();
        const nip = String(r.nuptk || '-').trim() || '-';
        const rawJab = String(r.jabatan || 'Pembina Ekstrakurikuler').trim();
        const bidang = rawJab.replace(/^PEMBINA\s+/i, '').trim() || rawJab;
        const matchedTrainer = trainers.find(t => t && ((r.trainerId && t.id === r.trainerId) || String(t.nama || '').trim().toUpperCase() === nama.toUpperCase()));

        const isPramuka = /pramuka|ekstra|ekskul/i.test(bidang);
        const jadwal = _composeEkskulJadwalFromSchedules(schedules, nama, bidang)
            || String(matchedTrainer?.jadwal || '').trim()
            || (isPramuka ? 'Kamis, 12.30 - 13.30' : '1x / Minggu (Sesuai Jadwal)');

        return { nama, nip, bidang, jadwal };
    });
}

function _computeEkskulSkSignature(per) {
    const recs = (Array.isArray(per?.recipients) && per.recipients.length > 0) ? per.recipients : (appState.ekskulRecipients || []);
    const recSig = recs.filter(r => r.aktif !== false).map(r => `${r.nama}|${r.nuptk}|${r.jabatan}`).join(';');
    return `${appState.school?.sekolah || ''}|${per?.bulanKey || ''}|${per?.nomorBnu || ''}|${recSig}`;
}

function buildSmartEkskulSkData(per) {
    const sc = appState.school || {};
    const sekolah = sc.sekolah || 'SD NEGERI CIPTAGUMATI';
    const ta = _computeEkskulTahunPelajaran(per);
    const isoRef = String(per?.tanggal || per?.tanggalLunas || `${sc.tahun || '2026'}-07-15`).trim();
    const yr = String(isoRef.slice(0, 4) || sc.tahun || '2026');
    const mk = /^\d{4}-\d{2}/.test(isoRef) ? isoRef.slice(0, 7) : `${yr}-07`;
    // Tanggal penetapan SK awal bulan berjalan atau H-2 kerja sebelum tanggal pembayaran
    const tglSkIso = typeof findPreviousWorkingDay === 'function'
        ? findPreviousWorkingDay(`${mk}-02`, 0)
        : `${mk}-02`;
    const rom = typeof toRomanMonth === 'function' ? toRomanMonth(tglSkIso) : 'VII';
    const idx = Math.max(0, (appState.ekskulPeriods || []).findIndex(p => p.id === per?.id));
    const seq = String(idx + 1).padStart(3, '0');
    const nomorSk = `${_getEkskulSkPrefix()}/SK-EKS-${seq}/${_getEkskulSkSchoolCode()}/${rom}/${yr}`;

    return {
        nomorSk,
        tanggalSkIso: tglSkIso,
        tahunPelajaran: ta,
        tahunAnggaran: yr,
        tentang: `PENUGASAN PEMBINA / PELATIH KEGIATAN EKSTRAKURIKULER\n${sekolah.toUpperCase()} TAHUN PELAJARAN ${ta}`,
        menimbangA: `bahwa untuk mengembangkan potensi, bakat, minat, kemampuan, kepribadian, kerja sama, dan kemandirian peserta didik secara optimal, perlu diselenggarakan kegiatan ekstrakurikuler di ${sekolah};`,
        menimbangB: `bahwa untuk kelancaran pelaksanaan kegiatan ekstrakurikuler sebagaimana dimaksud pada huruf a, perlu menetapkan dan menugaskan Pembina/Pelatih Ekstrakurikuler Tahun Pelajaran ${ta};`,
        mengingat: [
            'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional;',
            'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 4 Tahun 2022;',
            'Peraturan Menteri Pendidikan dan Kebudayaan Nomor 62 Tahun 2014 tentang Kegiatan Ekstrakurikuler pada Pendidikan Dasar dan Pendidikan Menengah;',
            'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 12 Tahun 2024 tentang Kurikulum pada Pendidikan Anak Usia Dini, Jenjang Pendidikan Dasar, dan Jenjang Pendidikan Menengah;',
            'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 63 Tahun 2023 tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan (BOSP);',
            `Rencana Kegiatan dan Anggaran Sekolah (RKAS) serta Program Kerja ${sekolah} Tahun Anggaran ${yr}.`
        ],
        menetapkan: `PENUGASAN PEMBINA / PELATIH EKSTRAKURIKULER ${sekolah.toUpperCase()} TAHUN PELAJARAN ${ta}.`,
        kesatu: `Menugaskan nama-nama sebagaimana tercantum pada tabel di bawah ini sebagai Pembina/Pelatih Ekstrakurikuler di ${sekolah} Tahun Pelajaran ${ta}.`,
        kedua: 'Pembina/Pelatih berkewajiban menyusun program latihan, melaksanakan pembinaan sesuai jadwal, mencatat daftar hadir peserta didik, serta melaporkan hasil kegiatan secara berkala kepada Kepala Sekolah.',
        ketiga: `Segala biaya/honorarium yang timbul akibat pelaksanaan tugas ini dibebankan pada anggaran Dana BOSP / RKAS ${sekolah} sesuai ketentuan peraturan perundang-undangan yang berlaku.`,
        keempat: `Keputusan/Surat Tugas ini mulai berlaku sejak tanggal ditetapkan sampai dengan berakhirnya Tahun Pelajaran ${ta}, dengan ketentuan apabila di kemudian hari terdapat kekeliruan akan diadakan perbaikan sebagaimana mestinya.`,
        assignees: _buildEkskulSkAssignees(per),
        autoGenerated: true,
        _syncedSignature: _computeEkskulSkSignature(per)
    };
}

function ensureEkskulSkData(per) {
    if (!per) return null;
    const sig = _computeEkskulSkSignature(per);
    if (!per.sk || typeof per.sk !== 'object' || !Array.isArray(per.sk.mengingat)) {
        per.sk = buildSmartEkskulSkData(per);
        return per.sk;
    }
    if (per.sk.autoGenerated && per.sk._syncedSignature && per.sk._syncedSignature !== sig) {
        per.sk = buildSmartEkskulSkData(per);
    }
    _refreshEkskulSkJadwalFromSchedules(per, per.sk);
    return per.sk;
}

// ==================== BUILDER HTML SK / SURAT TUGAS PEMBINA EKSKUL ====================
function buildEkskulSkDocHtml(per, extraClass = '', editable = false) {
    if (!per) return '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada periode honor pembina ekskul.</div>';
    const sk = ensureEkskulSkData(per);
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const ce = (field) => editable ? ` contenteditable="true" onblur="saveEkskulSkInlineField('${field}', this.innerText)"` : '';
    const tglStr = fmtDateId(sk.tanggalSkIso || per.tanggal || '', false);
    const kec = sc.kecamatan || sc.kota || '';

    const mengingatHtml = (sk.mengingat || []).map((item, idx) => `
        <tr>
            <td style="width:18px; vertical-align:top; padding:1px 2px;">${idx + 1}.</td>
            <td style="text-align:justify; padding:1px 0;"${editable ? ` contenteditable="true" onblur="updateEkskulSkMengingat(${idx}, this.innerText)"` : ''}>${esc(item)}</td>
        </tr>`).join('');

    const assignees = Array.isArray(sk.assignees) ? sk.assignees : [];
    const rowsHtml = assignees.length ? assignees.map((a, idx) => `
        <tr>
            <td class="text-center">${idx + 1}</td>
            <td class="bold"${editable ? ` contenteditable="true" onblur="updateEkskulSkAssigneeCell(${idx},'nama',this.innerText)"` : ''}>${esc(a.nama)}</td>
            <td class="text-center"${editable ? ` contenteditable="true" onblur="updateEkskulSkAssigneeCell(${idx},'nip',this.innerText)"` : ''}>${esc(a.nip || '-')}</td>
            <td class="text-center bold"${editable ? ` contenteditable="true" onblur="updateEkskulSkAssigneeCell(${idx},'bidang',this.innerText)"` : ''}>${esc(a.bidang)}</td>
            <td class="text-center"${editable ? ` contenteditable="true" onblur="updateEkskulSkAssigneeCell(${idx},'jadwal',this.innerText)"` : ''}>${esc(a.jadwal || '-')}</td>
        </tr>`).join('') : '<tr><td colspan="5" class="text-center italic">Belum ada pembina ekstrakurikuler aktif.</td></tr>';

    const rowControls = editable ? `
        <div class="no-print" style="display:flex; flex-wrap:wrap; gap:6px; margin:5px 0 8px 0; font-family:Inter,sans-serif;">
            <button type="button" onclick="addEkskulSkAssigneeRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:11px; font-weight:700; cursor:pointer;">+ Tambah Pembina</button>
            <button type="button" onclick="removeLastEkskulSkAssigneeRow()" style="padding:4px 10px; border-radius:6px; border:1px solid #fecdd3; background:#fff1f2; color:#be123c; font-size:11px; font-weight:700; cursor:pointer;">&minus; Hapus Baris</button>
            <button type="button" onclick="syncEkskulSkAssigneesFromMaster()" style="padding:4px 10px; border-radius:6px; border:1px solid #bbf7d0; background:#f0fdf4; color:#166534; font-size:11px; font-weight:700; cursor:pointer;">Sinkron dari Master Pembina</button>
        </div>` : '';

    return `
    <div class="doc-page is-portrait ${extraClass}" style="font-size:9.3pt; line-height:1.36; padding:10mm 13mm;">
        <!--EKS_SK_KOP_START-->${buildKopHtml()}<!--EKS_SK_KOP_END-->

        <div class="doc-title" style="font-size:11.5pt; margin:2px 0 2px 0;">SURAT KEPUTUSAN / SURAT TUGAS KEPALA SEKOLAH</div>
        <div class="doc-subtitle" style="font-size:9.5pt; margin-bottom:8px;">Nomor : <span${ce('nomorSk')}>${esc(sk.nomorSk)}</span></div>

        <div class="text-center bold" style="font-size:9.5pt; line-height:1.32; margin-bottom:10px;">
            <div>TENTANG</div>
            <div style="white-space:pre-line;"${ce('tentang')}>${esc(sk.tentang)}</div>
        </div>

        <table class="plain" style="font-size:9.2pt; margin-bottom:6px;">
            <tr>
                <td style="width:88px; vertical-align:top;" class="bold">Menimbang</td>
                <td style="width:12px; vertical-align:top;">:</td>
                <td style="padding:0;">
                    <table class="plain" style="font-size:9.2pt;">
                        <tr>
                            <td style="width:18px; vertical-align:top; padding:1px 2px;">a.</td>
                            <td style="text-align:justify; padding:1px 0;"${ce('menimbangA')}>${esc(sk.menimbangA)}</td>
                        </tr>
                        <tr>
                            <td style="width:18px; vertical-align:top; padding:1px 2px;">b.</td>
                            <td style="text-align:justify; padding:1px 0;"${ce('menimbangB')}>${esc(sk.menimbangB)}</td>
                        </tr>
                    </table>
                </td>
            </tr>
            <tr>
                <td style="padding-top:4px; vertical-align:top;" class="bold">Mengingat</td>
                <td style="padding-top:4px; vertical-align:top;">:</td>
                <td style="padding:4px 0 0 0;">
                    <table class="plain" style="font-size:9.2pt;">
                        ${mengingatHtml}
                    </table>
                </td>
            </tr>
        </table>

        <div class="text-center bold" style="letter-spacing:0.6px; margin:8px 0 6px 0; font-size:9.6pt;">MEMUTUSKAN / MENUGASKAN :</div>

        <table class="plain" style="font-size:9.2pt; margin-bottom:4px;">
            <tr>
                <td style="width:88px; vertical-align:top;" class="bold">Menetapkan</td>
                <td style="width:12px; vertical-align:top;">:</td>
                <td class="bold" style="text-align:justify;"${ce('menetapkan')}>${esc(sk.menetapkan)}</td>
            </tr>
            <tr>
                <td style="padding-top:4px; vertical-align:top;" class="bold">KESATU</td>
                <td style="padding-top:4px; vertical-align:top;">:</td>
                <td style="padding-top:4px; text-align:justify;"${ce('kesatu')}>${esc(sk.kesatu)}</td>
            </tr>
        </table>

        <table class="tbl" style="font-size:8.6pt; margin:5px 0 5px 0;">
            <thead>
                <tr>
                    <th style="width:28px;">No</th>
                    <th style="width:30%;">Nama Pembina / Pelatih</th>
                    <th style="width:22%;">NIP / NUPTK / NIK</th>
                    <th style="width:24%;">Bidang Ekstrakurikuler</th>
                    <th style="width:20%;">Jadwal Latihan</th>
                </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
        </table>
        ${rowControls}

        <table class="plain" style="font-size:9.2pt; margin-top:4px;">
            <tr>
                <td style="width:88px; vertical-align:top;" class="bold">KEDUA</td>
                <td style="width:12px; vertical-align:top;">:</td>
                <td style="text-align:justify;"${ce('kedua')}>${esc(sk.kedua)}</td>
            </tr>
            <tr>
                <td style="padding-top:3px; vertical-align:top;" class="bold">KETIGA</td>
                <td style="padding-top:3px; vertical-align:top;">:</td>
                <td style="padding-top:3px; text-align:justify;"${ce('ketiga')}>${esc(sk.ketiga)}</td>
            </tr>
            <tr>
                <td style="padding-top:3px; vertical-align:top;" class="bold">KEEMPAT</td>
                <td style="padding-top:3px; vertical-align:top;">:</td>
                <td style="padding-top:3px; text-align:justify;"${ce('keempat')}>${esc(sk.keempat)}</td>
            </tr>
        </table>

        <!--EKS_SK_SIG_START--><div class="sig-right" style="margin-top:14px; font-size:9.3pt;">
            <div style="width:255px;">
                <table class="plain" style="font-size:9.2pt; margin-bottom:4px;">
                    <tr><td style="width:88px;">Ditetapkan di</td><td style="width:10px;">:</td><td>${esc(kec)}</td></tr>
                    <tr><td>Pada tanggal</td><td>:</td><td>${esc(tglStr)}</td></tr>
                </table>
                <div style="text-align:center;">
                    <div>Kepala ${esc(sc.sekolah || 'Sekolah')},</div>
                    <div class="sig-space" style="height:44px;"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(fmtNip(ks.nip))}</div>
                </div>
            </div>
        </div><!--EKS_SK_SIG_END-->
    </div>`;
}

// ==================== UI & EDITOR SK PEMBINA EKSKUL ====================
function renderEkskulSkSheet() {
    const el = document.getElementById('render-honor-sk-single');
    if (!el) return;
    if (appState.activeHonorMode !== 'ekskul') {
        el.innerHTML = '<div class="p-6 text-center bg-white rounded-xl text-xs">Pilih mode <strong>Honor Pembina Ekskul</strong> untuk mengelola SK / Surat Tugas Pembina.</div>';
        return;
    }
    const per = getActiveEkskulPeriod();
    if (!per) {
        el.innerHTML = '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada periode honor pembina ekskul pada bulan ini.</div>';
        return;
    }
    const sk = ensureEkskulSkData(per);
    const setVal = (id, v) => { const inp = document.getElementById(id); if (inp && document.activeElement !== inp) inp.value = v ?? ''; };
    setVal('ekskul-sk-nomor', sk.nomorSk);
    setVal('ekskul-sk-tanggal', sk.tanggalSkIso);
    setVal('ekskul-sk-ta', sk.tahunPelajaran);

    el.innerHTML = buildEkskulSkDocHtml(per, 'paper-sheet', true);
}

function updateEkskulSkQuickField(field, val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    if (field === 'tanggalSkIso') {
        sk.tanggalSkIso = val;
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(val || ''))) {
            const parts = String(sk.nomorSk || '').split('/');
            if (parts.length >= 5) {
                parts[parts.length - 2] = typeof toRomanMonth === 'function' ? toRomanMonth(val) : parts[parts.length - 2];
                parts[parts.length - 1] = val.slice(0, 4);
                sk.nomorSk = parts.join('/');
            }
        }
    } else if (field === 'tahunPelajaran') {
        const oldTa = sk.tahunPelajaran || '';
        const newTa = String(val || '').trim();
        sk.tahunPelajaran = newTa;
        if (oldTa && newTa && oldTa !== newTa) {
            ['tentang', 'menimbangB', 'menetapkan', 'kesatu', 'keempat'].forEach(k => {
                if (typeof sk[k] === 'string') sk[k] = sk[k].split(oldTa).join(newTa);
            });
        }
    } else {
        sk[field] = String(val || '').trim();
    }
    sk.autoGenerated = false;
    saveState();
    renderEkskulSkSheet();
}

function regenerateEkskulSkAuto() {
    const per = getActiveEkskulPeriod();
    if (!per) { toast('Pilih periode ekskul terlebih dahulu.', 'error'); return; }
    per.sk = buildSmartEkskulSkData(per);
    saveState();
    renderEkskulSkSheet();
    toast(`SK Pembina Ekskul (${per.sk.nomorSk}) berhasil disusun otomatis dari Profil & Data Pembina!`, 'success');
}

function copyEkskulSkToAllPeriods() {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    const list = appState.ekskulPeriods || [];
    let cnt = 0;
    list.forEach(p => {
        if (p.id === per.id) return;
        p.sk = JSON.parse(JSON.stringify(sk));
        cnt++;
    });
    saveState();
    toast(cnt > 0 ? `SK Pembina disalin ke ${cnt} periode bulan ekskul lainnya!` : 'Hanya ada 1 periode ekskul saat ini.', 'success');
}

function saveEkskulSkInlineField(field, val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    const txt = String(val || '').replace(/\r/g, '').trim();
    if (sk[field] === txt) return;
    sk[field] = txt;
    sk.autoGenerated = false;
    saveState();
    if (field === 'nomorSk') { const el = document.getElementById('ekskul-sk-nomor'); if (el) el.value = txt; }
}

function updateEkskulSkMengingat(idx, val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    if (!Array.isArray(sk.mengingat) || idx < 0 || idx >= sk.mengingat.length) return;
    sk.mengingat[idx] = String(val || '').replace(/\r/g, '').trim();
    sk.autoGenerated = false;
    saveState();
}

function updateEkskulSkAssigneeCell(idx, prop, val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    if (!sk.assignees?.[idx]) return;
    const cleanVal = String(val || '').replace(/\r/g, '').trim();
    if (prop === 'jadwal') {
        // Kosongkan sel = kembali otomatis mengikuti tabel G; isi berbeda = dikunci manual
        const autoVal = _composeEkskulJadwalFromSchedules(per.schedules, sk.assignees[idx].nama, sk.assignees[idx].bidang);
        if (!cleanVal || cleanVal === autoVal) {
            sk.assignees[idx].jadwalManual = false;
            sk.assignees[idx].jadwal = autoVal || cleanVal;
        } else if (cleanVal !== sk.assignees[idx].jadwal) {
            sk.assignees[idx].jadwalManual = true;
            sk.assignees[idx].jadwal = cleanVal;
        }
        saveState();
        return;
    }
    sk.assignees[idx][prop] = cleanVal;
    sk.autoGenerated = false;
    saveState();
}

function addEkskulSkAssigneeRow() {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    if (!Array.isArray(sk.assignees)) sk.assignees = [];
    sk.assignees.push({ nama: 'Nama Pembina Ekskul', nip: '-', bidang: 'Ekstrakurikuler', jadwal: 'Sesuai Jadwal Sekolah' });
    sk.autoGenerated = false;
    saveState();
    renderEkskulSkSheet();
}

function removeLastEkskulSkAssigneeRow() {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    if (!Array.isArray(sk.assignees) || sk.assignees.length <= 1) {
        toast('Minimal tersisa 1 pembina pada daftar SK.', 'info');
        return;
    }
    sk.assignees.pop();
    sk.autoGenerated = false;
    saveState();
    renderEkskulSkSheet();
}

function syncEkskulSkAssigneesFromMaster() {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const sk = ensureEkskulSkData(per);
    sk.assignees = _buildEkskulSkAssignees(per);
    saveState();
    renderEkskulSkSheet();
    toast('Daftar Pembina & Jadwal Latihan pada SK disinkronkan dari Master Pembina & tabel G Jadwal!', 'success');
}

function buildEkskulSkWordHtml(per) {
    const sk = ensureEkskulSkData(per);
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const kec = sc.kecamatan || sc.kota || '';
    const tglStr = fmtDateId(sk.tanggalSkIso || per.tanggal || '', false);
    const paperSizeMap = { F4: '21.5cm 33.0cm', A4: '21.0cm 29.7cm', Legal: '21.6cm 35.6cm', Letter: '21.6cm 27.9cm' };
    const pageSz = paperSizeMap[appState.paperSize] || paperSizeMap.F4;

    const kopTable = typeof _buildWordCompatibleKopTable === 'function'
        ? _buildWordCompatibleKopTable()
        : `<div style="text-align:center; font-weight:bold; font-size:13pt; border-bottom:2pt double #000; padding-bottom:6pt; margin-bottom:10pt;">${esc(sc.sekolah || '')}</div>`;

    const wordSig = `
    <table style="width:100%; border-collapse:collapse; margin-top:16pt; font-size:9.5pt;">
        <tr>
            <td style="width:52%;"></td>
            <td style="width:48%; vertical-align:top;">
                <table style="width:100%; border-collapse:collapse; margin-bottom:4pt; font-size:9.5pt;">
                    <tr><td style="width:84pt;">Ditetapkan di</td><td style="width:10pt;">:</td><td>${esc(kec)}</td></tr>
                    <tr><td>Pada tanggal</td><td>:</td><td>${esc(tglStr)}</td></tr>
                </table>
                <div style="text-align:center;">
                    <div>Kepala ${esc(sc.sekolah || 'Sekolah')},</div>
                    <div style="height:44pt;">&nbsp;</div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                    <div>${esc(fmtNip(ks.nip))}</div>
                </div>
            </td>
        </tr>
    </table>`;

    let inner = buildEkskulSkDocHtml(per, '', false);
    inner = inner.replace(/<!--EKS_SK_KOP_START-->[\s\S]*?<!--EKS_SK_KOP_END-->/, kopTable);
    inner = inner.replace(/<!--EKS_SK_SIG_START-->[\s\S]*?<!--EKS_SK_SIG_END-->/, wordSig);

    const css = `
        @page WordSection1 { size: ${pageSz}; margin: 1.4cm 1.7cm 1.5cm 1.7cm; }
        div.WordSection1 { page: WordSection1; }
        body { font-family: 'Times New Roman', Times, serif; font-size: 9.5pt; line-height: 1.35; color: #000000; }
        .doc-title { text-align: center; font-weight: bold; text-transform: uppercase; font-size: 11.5pt; text-decoration: underline; margin-top: 2pt; }
        .doc-subtitle { text-align: center; font-size: 9.5pt; margin-bottom: 8pt; }
        .bold { font-weight: bold; }
        .italic { font-style: italic; }
        .underline { text-decoration: underline; }
        .text-center { text-align: center; }
        table.plain { width: 100%; border-collapse: collapse; }
        table.plain td { vertical-align: top; padding: 1.5pt 2pt; border: none; font-family: 'Times New Roman', Times, serif; font-size: 9.5pt; }
        table.tbl { width: 100%; border-collapse: collapse; margin-top: 5pt; margin-bottom: 5pt; }
        table.tbl th, table.tbl td { border: 1pt solid #000000; padding: 3.5pt 5pt; vertical-align: middle; font-family: 'Times New Roman', Times, serif; font-size: 9pt; }
        table.tbl th { background-color: #f1f5f9; font-weight: bold; text-align: center; }
    `;
    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>SK Pembina Ekskul ${esc(sc.sekolah || '')}</title><style>${css}</style></head>
<body><div class="WordSection1">${inner}</div></body>
</html>`;
}

function exportEkskulSkToWord() {
    const per = getActiveEkskulPeriod();
    if (!per) { toast('Belum ada periode ekskul dipilih.', 'error'); return; }
    try {
        const html = buildEkskulSkWordHtml(per);
        const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
        const safeSc = String(appState.school?.sekolah || 'Sekolah').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 24);
        const safeBnu = String(per.nomorBnu || 'Ekskul').replace(/[^A-Za-z0-9_-]+/g, '_');
        const fileName = `SK_Pembina_Ekskul_${safeBnu}_${safeSc}.doc`;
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
        toast('Gagal mengekspor SK ke Word: ' + (err?.message || err), 'error');
    }
}

// ==================== UPLOAD & CETAK SERTIFIKAT PEMBINA EKSTRAKURIKULER (LPJ BOSP) ====================
function ensureEkskulCertificates(per) {
    if (!per) return [];
    if (!Array.isArray(per.certificates)) per.certificates = [];
    if (per.certLayout !== '1' && per.certLayout !== '2') per.certLayout = '1';
    return per.certificates;
}

async function _convertCertificateFileToDataUrls(file) {
    const lower = String(file.name || '').toLowerCase();
    if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
        if (typeof pdfjsLib === 'undefined') {
            throw new Error('Library PDF.js belum termuat untuk membaca file PDF sertifikat.');
        }
        pdfjsLib.GlobalWorkerOptions.workerSrc = window.__OFFLINE_VENDOR_READY
            ? 'vendor/pdf.worker.min.js'
            : 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const buf = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
        const maxPages = Math.min(pdf.numPages, 4);
        const out = [];
        for (let p = 1; p <= maxPages; p++) {
            const page = await pdf.getPage(p);
            const vp = page.getViewport({ scale: 1.65 });
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(vp.width);
            canvas.height = Math.round(vp.height);
            const ctx = canvas.getContext('2d');
            await page.render({ canvasContext: ctx, viewport: vp }).promise;
            out.push({
                dataUrl: canvas.toDataURL('image/jpeg', 0.86),
                pageSuffix: maxPages > 1 ? ` (Hal. ${p})` : ''
            });
        }
        return out;
    }
    // Gambar biasa (.jpg/.png/.webp)
    return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
        reader.onload = ev => {
            if (typeof compressTxPhotoDataUrl === 'function') {
                compressTxPhotoDataUrl(ev.target.result, (compressedUrl) => {
                    resolve([{ dataUrl: compressedUrl, pageSuffix: '' }]);
                });
            } else {
                resolve([{ dataUrl: ev.target.result, pageSuffix: '' }]);
            }
        };
        reader.readAsDataURL(file);
    });
}

async function handleEkskulCertUpload(inp) {
    const per = getActiveEkskulPeriod();
    const files = Array.from(inp?.files || []);
    if (!per || files.length === 0) return;

    const certs = ensureEkskulCertificates(per);
    const activeRecs = ((Array.isArray(per.recipients) && per.recipients.length > 0) ? per.recipients : (appState.ekskulRecipients || [])).filter(r => r.aktif !== false);
    const pickSel = document.getElementById('ekskul-cert-pick-pembina');
    const chosenIdx = pickSel ? parseInt(pickSel.value, 10) : 0;
    const targetRec = activeRecs[chosenIdx] || activeRecs[0] || null;
    const defPembina = targetRec?.nama || 'PEMBINA EKSTRAKURIKULER';
    const defBidang = String(targetRec?.jabatan || 'Ekstrakurikuler').replace(/^PEMBINA\s+/i, '').trim() || 'Ekstrakurikuler';

    let added = 0;
    try {
        toast(`Memproses ${files.length} berkas sertifikat (Gambar / PDF)...`, 'info');
        for (const f of files) {
            const isImg = f.type.startsWith('image/');
            const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
            if (!isImg && !isPdf) continue;
            const rendered = await _convertCertificateFileToDataUrls(f);
            const cleanBaseName = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
            rendered.forEach((item, rIdx) => {
                certs.push({
                    id: `ecert-${Date.now()}-${added}-${rIdx}`,
                    dataUrl: item.dataUrl,
                    pembinaNama: defPembina,
                    bidang: defBidang,
                    judul: (cleanBaseName || `Sertifikat Kompetensi Pembina ${defBidang}`) + item.pageSuffix,
                    nomorSertifikat: '',
                    penerbit: '',
                    tahun: String(appState.school?.tahun || '2026')
                });
                added++;
            });
        }
        if (added > 0) {
            saveState();
            renderEkskulCertSheet();
            toast(`${added} lembar sertifikat pembina berhasil diunggah untuk lampiran LPJ!`, 'success');
        } else {
            toast('Pilih berkas gambar (.jpg/.png/.webp) atau dokumen .pdf.', 'error');
        }
    } catch (err) {
        toast('Gagal memproses sertifikat: ' + (err?.message || err), 'error');
    } finally {
        if (inp) inp.value = '';
    }
}

function updateEkskulCertLayout(val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    per.certLayout = val === '2' ? '2' : '1';
    saveState();
    renderEkskulCertSheet();
}

function updateEkskulCertField(idx, field, val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const certs = ensureEkskulCertificates(per);
    if (!certs[idx]) return;
    certs[idx][field] = val;
    saveState();
    const previewEl = document.getElementById('render-honor-sertifikat-single');
    if (previewEl) previewEl.innerHTML = buildEkskulCertDocHtml(per, 'paper-sheet');
}

function deleteEkskulCert(idx) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const certs = ensureEkskulCertificates(per);
    certs.splice(idx, 1);
    saveState();
    renderEkskulCertSheet();
    toast('Sertifikat dihapus.', 'info');
}

function copyEkskulCertsToAllPeriods() {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    const certs = ensureEkskulCertificates(per);
    if (certs.length === 0) {
        toast('Unggah minimal 1 sertifikat terlebih dahulu sebelum menyalin ke semua bulan.', 'info');
        return;
    }
    const list = appState.ekskulPeriods || [];
    let cnt = 0;
    list.forEach(p => {
        if (p.id === per.id) return;
        p.certificates = JSON.parse(JSON.stringify(certs));
        p.certLayout = per.certLayout || '1';
        cnt++;
    });
    saveState();
    toast(cnt > 0 ? `${certs.length} sertifikat pembina disalin ke ${cnt} periode bulan ekskul lainnya!` : 'Hanya ada 1 periode ekskul saat ini.', 'success');
}

function renderEkskulCertEditorList(per) {
    const box = document.getElementById('ekskul-certs-editor-list');
    if (!box) return;
    const certs = ensureEkskulCertificates(per);

    const layoutSel = document.getElementById('ekskul-cert-layout');
    if (layoutSel) layoutSel.value = per?.certLayout === '2' ? '2' : '1';

    const pickSel = document.getElementById('ekskul-cert-pick-pembina');
    if (pickSel) {
        const recs = ((Array.isArray(per?.recipients) && per.recipients.length > 0) ? per.recipients : (appState.ekskulRecipients || [])).filter(r => r.aktif !== false);
        pickSel.innerHTML = recs.length
            ? recs.map((r, i) => `<option value="${i}">${esc(r.nama)} (${esc(r.jabatan || 'Pembina')})</option>`).join('')
            : '<option value="0">Pembina Ekstrakurikuler</option>';
    }

    if (certs.length === 0) {
        box.innerHTML = '<div class="p-4 text-center text-xs text-slate-400 italic border border-dashed border-slate-300 rounded-xl bg-slate-50/70">Belum ada sertifikat pembina yang diunggah. Klik <strong>+ Upload Sertifikat (Gambar / PDF)</strong> di atas untuk melampirkan bukti kompetensi pembina pada LPJ.</div>';
        return;
    }

    box.innerHTML = certs.map((c, idx) => `
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 flex flex-col sm:flex-row gap-3 items-start">
            <div class="w-full sm:w-28 h-20 rounded-lg border border-slate-300 bg-white overflow-hidden shrink-0 flex items-center justify-center p-1">
                ${c.dataUrl ? `<img src="${esc(c.dataUrl)}" alt="Sertifikat ${idx + 1}" class="max-w-full max-h-full object-contain">` : '<i class="fa-solid fa-certificate text-slate-300 text-xl"></i>'}
            </div>
            <div class="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs w-full">
                <div class="sm:col-span-4">
                    <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Nama Pembina</label>
                    <input type="text" value="${esc(c.pembinaNama || '')}" oninput="updateEkskulCertField(${idx},'pembinaNama',this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-800 outline-none focus:border-[#0d5da6]">
                </div>
                <div class="sm:col-span-3">
                    <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Bidang Ekskul</label>
                    <input type="text" value="${esc(c.bidang || '')}" oninput="updateEkskulCertField(${idx},'bidang',this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-[#0d5da6]">
                </div>
                <div class="sm:col-span-5">
                    <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Judul / Jenis Sertifikat</label>
                    <input type="text" value="${esc(c.judul || '')}" oninput="updateEkskulCertField(${idx},'judul',this.value)" placeholder="Misal: Sertifikat KMD Pramuka / Pelatih" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-[#0d5da6]">
                </div>
                <div class="sm:col-span-5">
                    <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Nomor Sertifikat (Opsional)</label>
                    <input type="text" value="${esc(c.nomorSertifikat || '')}" oninput="updateEkskulCertField(${idx},'nomorSertifikat',this.value)" placeholder="No. Sertifikat / Piagam" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-mono text-slate-800 outline-none focus:border-[#0d5da6]">
                </div>
                <div class="sm:col-span-5">
                    <label class="block text-[10px] font-semibold text-slate-500 mb-0.5">Lembaga Penerbit (Opsional)</label>
                    <input type="text" value="${esc(c.penerbit || '')}" oninput="updateEkskulCertField(${idx},'penerbit',this.value)" placeholder="Misal: Kwarcab Kab. Bandung Barat" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-[#0d5da6]">
                </div>
                <div class="sm:col-span-2 flex items-end justify-end">
                    <button type="button" onclick="deleteEkskulCert(${idx})" class="w-full sm:w-auto px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1">
                        <i class="fa-solid fa-trash-can text-[11px]"></i><span>Hapus</span>
                    </button>
                </div>
            </div>
        </div>`).join('');
}

function buildEkskulCertDocHtml(per, extraClass = '') {
    if (!per) return '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada periode honor pembina ekskul.</div>';
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const certs = ensureEkskulCertificates(per);
    const perPage = per.certLayout === '2' ? 2 : 1;
    const tglDok = per.tanggal || per.tanggalLunas || '';

    if (certs.length === 0) {
        return `
        <div class="doc-page is-portrait ${extraClass}">
            ${buildKopHtml()}
            <div class="doc-title" style="font-size:11.5pt;">LAMPIRAN SERTIFIKAT / BUKTI KOMPETENSI PEMBINA EKSTRAKURIKULER</div>
            <div class="doc-subtitle">Lampiran LPJ BOSP Honorarium Pembina Ekstrakurikuler &bull; BNU ${esc(per.nomorBnu || '-')} (${esc(per.bulanTahun || '-')})</div>
            <div style="border:1.5px dashed #64748b; padding:52px 24px; text-align:center; background:#f8fafc; margin:18px 0;">
                <div class="bold" style="font-size:10pt; color:#334155;">LAMPIRAN SERTIFIKAT PEMBINA EKSTRAKURIKULER</div>
                <div style="font-size:8.5pt; color:#64748b; margin-top:6px;">Unggah berkas sertifikat (.JPG / .PNG / .PDF) melalui panel di atas agar tampil utuh dan siap cetak LPJ.</div>
            </div>
            <div class="sig-right" style="margin-top:14px; font-size:9.3pt;">
                <div style="width:245px; text-align:center;">
                    <div>${esc(sc.kecamatan || '')}, ${esc(fmtDateId(tglDok))}</div>
                    <div>Mengetahui, Kepala Sekolah,</div>
                    <div class="sig-space" style="height:46px;"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(fmtNip(ks.nip))}</div>
                </div>
            </div>
        </div>`;
    }

    const pages = [];
    for (let i = 0; i < certs.length; i += perPage) {
        const chunk = certs.slice(i, i + perPage);
        const isLast = i + perPage >= certs.length;
        const pageBreakCls = (!isLast && !extraClass.includes('print-page-break'))
            ? `${extraClass} print-page-break mb-6`
            : `${extraClass}${!isLast ? ' mb-6' : ''}`;
        const slotH = perPage === 1 ? 470 : 235;
        const maxImgH = slotH - 12;

        const cardsHtml = chunk.map((c, cIdx) => {
            const metaLine = [
                c.nomorSertifikat ? `No: ${c.nomorSertifikat}` : '',
                c.penerbit ? `Penerbit: ${c.penerbit}` : ''
            ].filter(Boolean).join(' • ');
            return `
            <div style="border:1px solid #000; background:#fff; margin-bottom:10px; page-break-inside:avoid; break-inside:avoid;">
                <div style="border-bottom:1px solid #000; padding:5px 8px; background:#f8fafc; font-size:8.8pt;">
                    <div class="bold">${esc(c.judul || `Sertifikat Pembina #${i + cIdx + 1}`)}</div>
                    <div style="font-size:8.2pt; color:#334155;">Pembina: <strong>${esc(c.pembinaNama || '-')}</strong> &bull; Bidang: <strong>${esc(c.bidang || '-')}</strong>${metaLine ? ` &bull; ${esc(metaLine)}` : ''}</div>
                </div>
                <div style="height:${slotH}px; padding:6px; display:flex; align-items:center; justify-content:center; background:#fff; overflow:hidden;">
                    <img src="${esc(c.dataUrl || '')}" alt="Sertifikat ${i + cIdx + 1}" style="max-width:98%; max-height:${maxImgH}px; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto;">
                </div>
            </div>`;
        }).join('');

        pages.push(`
        <div class="doc-page is-portrait ${pageBreakCls}" style="font-size:9.3pt;">
            ${buildKopHtml()}
            <div class="doc-title" style="font-size:11.2pt; margin-bottom:2px;">LAMPIRAN SERTIFIKAT / BUKTI KOMPETENSI PEMBINA EKSTRAKURIKULER</div>
            <div class="doc-subtitle" style="margin-bottom:8px;">Lampiran LPJ BOSP &bull; BNU ${esc(per.nomorBnu || '-')} (${esc(per.bulanTahun || '-')})${certs.length > perPage ? ` &mdash; Lembar ${Math.floor(i / perPage) + 1} / ${Math.ceil(certs.length / perPage)}` : ''}</div>
            ${cardsHtml}
            <div class="sig-right" style="margin-top:8px; font-size:9.2pt;">
                <div style="width:245px; text-align:center;">
                    <div>${esc(sc.kecamatan || '')}, ${esc(fmtDateId(tglDok))}</div>
                    <div>Mengetahui, Kepala Sekolah,</div>
                    <div class="sig-space" style="height:42px;"></div>
                    <div class="bold underline">${esc(ks.nama)}</div>
                    <div>${esc(fmtNip(ks.nip))}</div>
                </div>
            </div>
        </div>`);
    }
    return pages.join('');
}

function renderEkskulCertSheet() {
    const previewEl = document.getElementById('render-honor-sertifikat-single');
    if (!previewEl) return;
    if (appState.activeHonorMode !== 'ekskul') {
        previewEl.innerHTML = '<div class="p-6 text-center bg-white rounded-xl text-xs">Pilih mode <strong>Honor Pembina Ekskul</strong> untuk mengunggah &amp; mencetak Sertifikat Pembina.</div>';
        return;
    }
    const per = getActiveEkskulPeriod();
    renderEkskulCertEditorList(per);
    previewEl.innerHTML = per
        ? buildEkskulCertDocHtml(per, 'paper-sheet')
        : '<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada periode honor pembina ekskul pada bulan ini.</div>';
}
