// --- JADWAL & KEHADIRAN + FOTO KEGIATAN PEMBINA EKSTRAKURIKULER ---
function renderEkskulEmpPickDropdown() {
    const sel = document.getElementById('ekskul-pick-emp-select');
    if (!sel) return;
    const trainers = (Array.isArray(appState.ekskulTrainers) ? appState.ekskulTrainers : [])
        .filter(t => t && t.aktif !== false && String(t.nama || '').trim());
    const emps = (Array.isArray(appState.employees) ? appState.employees : [])
        .filter(e => e && String(e.nama || '').trim());
    const groups = [];
    if (trainers.length > 0) {
        groups.push(`<optgroup label="Pembina Ekskul Luar Sekolah (Profil)">${
            trainers.map(t => `<option value="trainer:${esc(t.id)}">${esc(t.nama)} — ${esc(t.bidang || 'Ekskul')} (Luar Sekolah)</option>`).join('')
        }</optgroup>`);
    }
    if (emps.length > 0) {
        groups.push(`<optgroup label="Guru / Pegawai Internal Sekolah">${
            emps.map(e => `<option value="emp:${esc(e.id)}">${esc(e.nama)} (${esc(e.jabatan || 'GURU')})</option>`).join('')
        }</optgroup>`);
    }
    sel.innerHTML = groups.length > 0 ? groups.join('') : '<option value="">(Belum ada pembina / pegawai)</option>';
}

function addEkskulRecFromEmployee() {
    const sel = document.getElementById('ekskul-pick-emp-select');
    if (!sel || !sel.value) return;
    const rawVal = String(sel.value);
    if (!Array.isArray(appState.ekskulRecipients)) appState.ekskulRecipients = [];

    if (rawVal.startsWith('trainer:')) {
        const tid = rawVal.slice(8);
        const tr = (appState.ekskulTrainers || []).find(t => t.id === tid);
        if (!tr) return;
        const bid = String(tr.bidang || 'EKSTRAKURIKULER').trim().toUpperCase();
        const jab = /^PEMBINA\b/i.test(bid) ? bid : `PEMBINA ${bid}`;
        appState.ekskulRecipients.push({
            id: `eks-${Date.now()}`,
            trainerId: tr.id,
            aktif: true,
            nama: String(tr.nama || '-').trim().toUpperCase(),
            nuptk: String(tr.nik || '-').trim() || '-',
            jabatan: jab,
            volume: 4,
            satuan: 'Pertemuan',
            tarif: 75000,
            pphPersen: 0
        });
        syncStateEkskulRecipientsToActivePeriod();
        saveState();
        renderEkskulPeriodsTable();
        renderEkskulRecipientsTable();
        updateHonorHeaderAndFormula();
        renderHonorActivePrintSheets();
        toast(`${tr.nama} (Pembina Luar Sekolah — ${tr.bidang || 'Ekskul'}) ditambahkan!`, 'success');
        return;
    }

    const empId = rawVal.startsWith('emp:') ? rawVal.slice(4) : rawVal;
    const emp = (appState.employees || []).find(e => e.id === empId);
    if (!emp) return;
    appState.ekskulRecipients.push({
        id: `eks-${Date.now()}`,
        aktif: true,
        nama: (emp.nama || '-').toUpperCase(),
        nuptk: emp.nip || '-',
        jabatan: 'PEMBINA EKSTRAKURIKULER',
        volume: 4,
        satuan: 'Pertemuan',
        tarif: 75000,
        pphPersen: 0
    });
    syncStateEkskulRecipientsToActivePeriod();
    saveState();
    renderEkskulPeriodsTable();
    renderEkskulRecipientsTable();
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
    toast(`${emp.nama} ditambahkan sebagai Pembina Ekstrakurikuler.`, 'success');
}

const PRAMUKA_MATERI_POOL = [
    'Upacara Latihan & Peraturan Baris-Berbaris (PBB) Dasar',
    'Tali Temali (Simpul Mati, Simpul Pangkal & Simpul Jangkar)',
    'Pengenalan Sandi Pramuka, Morse & Semaphore',
    'Pionering Tongkat & Kerja Sama Regu / Barung',
    'Dasa Darma, Tri Satya & Pembentukan Karakter Disiplin',
    'Pengenalan Kompas, Arah Mata Angin & Tanda Jejak',
    'Dasar Pertolongan Pertama (P3K) & Keterampilan Lapangan',
    'Uji Syarat Kecakapan Umum (SKU) & Permainan Edukatif',
    'Evaluasi Latihan Rutin & Penguatan Kepemimpinan Siswa'
];

function _isEkskulWorkingDay(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return false;
    if (typeof getNonWorkingDayReason === 'function') {
        if (getNonWorkingDayReason(iso)) return false;
    }
    if (typeof getSchoolBreakReasonFromCalendar === 'function') {
        if (getSchoolBreakReasonFromCalendar(iso)) return false;
    }
    const [y, m, d] = iso.split('-').map(Number);
    const dow = new Date(y, m - 1, d, 12, 0, 0).getDay();
    // Hari kerja sekolah efektif (Senin–Jumat, bukan libur nasional/cuti bersama & bukan libur semester/Idulfitri Kaldik)
    return dow >= 1 && dow <= 5;
}

function _getWorkingDaysInMonthByDows(monthKey, allowedDows = [4, 5]) {
    const [yrStr, moStr] = String(monthKey || '2026-08').split('-');
    const yr = parseInt(yrStr, 10) || 2026;
    const mo = Math.max(1, Math.min(12, parseInt(moStr, 10) || 8));
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const out = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const dt = new Date(yr, mo - 1, d, 12, 0, 0);
        const dow = dt.getDay();
        if (!allowedDows.includes(dow)) continue;
        const iso = `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (!_isEkskulWorkingDay(iso)) continue;
        out.push({ iso, hari: fmtHariId(iso), dow });
    }
    return out;
}

function renderEkskulScheduleTable() {
    const tbody = document.getElementById('ekskul-schedule-tbody');
    const per = getActiveEkskulPeriod();
    if (!tbody) return;
    if (!per) {
        tbody.innerHTML = '<tr><td colspan="10" class="py-5 text-center text-slate-400 italic">Belum ada periode pembina ekstrakurikuler pada bulan ini.</td></tr>';
        return;
    }
    const list = Array.isArray(per.schedules) ? per.schedules : [];
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" class="py-5 text-center text-slate-400 italic">Belum ada jadwal kehadiran pembina. Klik <strong>"+ Buat Jadwal Otomatis (Setiap Kamis)"</strong> atau <strong>"+ Tambah Pertemuan"</strong>.</td></tr>';
        return;
    }
    const statuses = ['Hadir', 'Izin', 'Sakit', 'Libur'];
    tbody.innerHTML = list.map((s, idx) => {
        const statusOpts = statuses.map(st => `<option value="${st}" ${(s.status || 'Hadir') === st ? 'selected' : ''}>${st}</option>`).join('');
        const stCls = (s.status || 'Hadir') === 'Hadir' ? 'text-emerald-700 font-bold' : 'text-amber-700 font-semibold';
        return `
        <tr class="bg-white hover:bg-indigo-50/30">
            <td class="p-1 text-center font-semibold text-slate-500">${idx + 1}</td>
            <td class="p-0"><input type="date" value="${esc(s.tanggal)}" onchange="updateEkskulScheduleField(${idx},'tanggal',this.value)" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" value="${esc(s.hari || fmtHariId(s.tanggal))}" oninput="updateEkskulScheduleField(${idx},'hari',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(s.waktu)}" oninput="updateEkskulScheduleField(${idx},'waktu',this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(s.bidang)}" oninput="updateEkskulScheduleField(${idx},'bidang',this.value)" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(s.pembinaNama)}" oninput="updateEkskulScheduleField(${idx},'pembinaNama',this.value)" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(s.materi)}" oninput="updateEkskulScheduleField(${idx},'materi',this.value)" class="excel-cell-input"></td>
            <td class="p-0"><input type="number" min="0" value="${esc(s.jumlahSiswa || 0)}" oninput="updateEkskulScheduleField(${idx},'jumlahSiswa',parseInt(this.value,10)||0)" class="excel-cell-input text-center"></td>
            <td class="p-0"><select onchange="updateEkskulScheduleField(${idx},'status',this.value)" class="excel-cell-input text-center bg-transparent ${stCls}">${statusOpts}</select></td>
            <td class="p-1 text-center"><button type="button" onclick="deleteEkskulScheduleRow(${idx})" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
}

function addEkskulScheduleRow() {
    const per = getActiveEkskulPeriod();
    if (!per) { toast('Pilih atau buat periode ekskul terlebih dahulu.', 'error'); return; }
    if (!Array.isArray(per.schedules)) per.schedules = [];
    const activePembina = (per.recipients || appState.ekskulRecipients || []).find(r => r.aktif);
    const mk = getHonorPeriodMonthKey(per) || '2026-08';
    const thuDates = _getWorkingDaysInMonthByDows(mk, [4]);
    const usedDates = new Set(per.schedules.map(s => s.tanggal));
    const nextSlot = thuDates.find(x => !usedDates.has(x.iso)) || thuDates[0];
    const tgl = nextSlot ? nextSlot.iso : `${mk}-06`;
    const bidangHint = (activePembina?.jabatan || 'Pramuka').replace(/^PEMBINA\s+/i, '').trim();
    const isPramuka = !bidangHint || /pramuka|ekstra|ekskul/i.test(bidangHint);
    const nextIdx = per.schedules.length % PRAMUKA_MATERI_POOL.length;
    per.schedules.push({
        id: `esch-${Date.now()}`,
        tanggal: tgl,
        hari: fmtHariId(tgl),
        waktu: '12.30 - 13.30',
        bidang: isPramuka ? 'Pramuka' : bidangHint,
        pembinaNama: activePembina?.nama || 'PEMBINA PRAMUKA',
        materi: isPramuka ? PRAMUKA_MATERI_POOL[nextIdx] : `Kegiatan Latihan Ekstrakurikuler ${bidangHint}`,
        jumlahSiswa: 30,
        status: 'Hadir'
    });
    saveState();
    renderEkskulPeriodsTable();
    renderEkskulScheduleTable();
    renderHonorActivePrintSheets();
}

function updateEkskulScheduleField(idx, field, val) {
    const per = getActiveEkskulPeriod();
    if (!per || !Array.isArray(per.schedules) || !per.schedules[idx]) return;
    per.schedules[idx][field] = val;
    if (field === 'tanggal') {
        per.schedules[idx].hari = fmtHariId(val);
        renderEkskulScheduleTable();
    } else if (field === 'status') {
        renderEkskulScheduleTable();
    }
    saveState();
    renderHonorActivePrintSheets();
}

function deleteEkskulScheduleRow(idx) {
    const per = getActiveEkskulPeriod();
    if (!per || !Array.isArray(per.schedules)) return;
    per.schedules.splice(idx, 1);
    saveState();
    renderEkskulPeriodsTable();
    renderEkskulScheduleTable();
    renderHonorActivePrintSheets();
}

function autoGenerateEkskulMonthlySchedule() {
    const per = getActiveEkskulPeriod();
    if (!per) { toast('Pilih atau buat periode ekskul terlebih dahulu.', 'error'); return; }
    const activeRecs = (per.recipients || appState.ekskulRecipients || []).filter(r => r.aktif);
    if (activeRecs.length === 0) { toast('Centang minimal 1 pembina ekskul aktif terlebih dahulu.', 'error'); return; }
    const mk = getHonorPeriodMonthKey(per) || '2026-08';

    // Jadwal 1 hari setiap minggu: hari kerja setiap Kamis (4), otomatis melewati hari libur nasional
    const thuWorking = _getWorkingDaysInMonthByDows(mk, [4]);
    if (thuWorking.length === 0) {
        toast('Tidak ditemukan hari kerja Kamis pada bulan ini.', 'error');
        return;
    }

    const generated = [];
    activeRecs.forEach((rec, pIdx) => {
        const rawBidang = (rec.jabatan || 'Pramuka').replace(/^PEMBINA\s+/i, '').trim();
        const isPramuka = !rawBidang || /pramuka|ekstra|ekskul/i.test(rawBidang);
        const bidangLabel = isPramuka ? 'Pramuka' : rawBidang;

        // 1x seminggu setiap hari kerja Kamis
        const targetDates = thuWorking;

        targetDates.forEach((slot, sIdx) => {
            generated.push({
                id: `esch-auto-${Date.now()}-${pIdx}-${sIdx}`,
                tanggal: slot.iso,
                hari: slot.hari,
                waktu: '12.30 - 13.30',
                bidang: bidangLabel,
                pembinaNama: rec.nama,
                materi: isPramuka
                    ? PRAMUKA_MATERI_POOL[sIdx % PRAMUKA_MATERI_POOL.length]
                    : `Pertemuan Ke-${sIdx + 1} Ekstrakurikuler ${bidangLabel}`,
                jumlahSiswa: 28 + ((sIdx % 4) * 2),
                status: 'Hadir'
            });
        });
    });

    generated.sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));
    per.schedules = generated;
    saveState();
    renderEkskulPeriodsTable();
    renderEkskulScheduleTable();
    renderHonorActivePrintSheets();
    toast(`Jadwal hari kerja setiap Kamis (${generated.length} pertemuan, melewati hari libur nasional) berhasil dibuat otomatis!`, 'success');
}

function syncEkskulVolumeFromSchedule() {
    const per = getActiveEkskulPeriod();
    if (!per) { toast('Pilih periode ekskul terlebih dahulu.', 'error'); return; }
    const schedules = Array.isArray(per.schedules) ? per.schedules : [];
    if (schedules.length === 0) { toast('Jadwal kehadiran masih kosong. Tambahkan pertemuan terlebih dahulu.', 'error'); return; }

    const hadirCounts = {};
    schedules.forEach(s => {
        if ((s.status || 'Hadir') !== 'Hadir') return;
        const key = (s.pembinaNama || '').trim().toUpperCase();
        if (!key) return;
        hadirCounts[key] = (hadirCounts[key] || 0) + 1;
    });

    let updated = 0;
    (appState.ekskulRecipients || []).forEach(r => {
        const rKey = (r.nama || '').trim().toUpperCase();
        let cnt = hadirCounts[rKey];
        if (typeof cnt !== 'number') {
            const matchedKey = Object.keys(hadirCounts).find(k => k.includes(rKey) || rKey.includes(k));
            if (matchedKey) cnt = hadirCounts[matchedKey];
        }
        if (typeof cnt === 'number' && cnt > 0) {
            r.volume = cnt;
            updated++;
        }
    });

    syncStateEkskulRecipientsToActivePeriod();
    saveState();
    renderEkskulPeriodsTable();
    renderEkskulRecipientsTable();
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
    toast(updated > 0 ? `Jumlah hadir (${updated} pembina) berhasil disinkronkan dari Jadwal Kehadiran!` : 'Nama pembina pada jadwal belum cocok dengan daftar pembina.', updated > 0 ? 'success' : 'info');
}

function updateEkskulPhotoLayout(val) {
    const per = getActiveEkskulPeriod();
    if (!per) return;
    per.photoLayout = ['1', '2', '4'].includes(String(val)) ? String(val) : '2';
    saveState();
    renderHonorActivePrintSheets();
}

function handleEkskulPhotoUpload(inp) {
    const per = getActiveEkskulPeriod();
    if (!per || !inp.files || inp.files.length === 0) return;
    if (!Array.isArray(per.photos)) per.photos = [];
    const files = Array.from(inp.files).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) { toast('Pilih file gambar (.jpg / .png).', 'error'); inp.value = ''; return; }

    const activePembina = (per.recipients || appState.ekskulRecipients || []).find(r => r.aktif);
    const defBidang = (activePembina?.jabatan || 'Ekstrakurikuler').replace(/^PEMBINA\s+/i, '').trim() || 'Ekstrakurikuler';
    const defTgl = (per.schedules && per.schedules[0]?.tanggal) || per.tanggalLunas || new Date().toISOString().slice(0, 10);

    let done = 0;
    files.forEach((f, idx) => {
        const reader = new FileReader();
        reader.onload = ev => {
            compressTxPhotoDataUrl(ev.target.result, (compressedUrl) => {
                const pos = per.photos.length;
                const sch = per.schedules?.[pos];
                per.photos.push({
                    id: `eph-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
                    dataUrl: compressedUrl,
                    tanggal: sch?.tanggal || defTgl,
                    bidang: sch?.bidang || defBidang,
                    pembina: sch?.pembinaNama || activePembina?.nama || '-',
                    caption: sch?.materi || `Dokumentasi Kegiatan Ekstrakurikuler #${pos + 1}`
                });
                done++;
                if (done === files.length) {
                    saveState();
                    renderEkskulPeriodsTable();
                    renderEkskulPhotosList();
                    renderHonorActivePrintSheets();
                    toast(`${files.length} foto kegiatan ekstrakurikuler ditambahkan!`, 'success');
                }
            });
        };
        reader.readAsDataURL(f);
    });
    inp.value = '';
}

function updateEkskulPhotoField(idx, field, val) {
    const per = getActiveEkskulPeriod();
    if (!per || !Array.isArray(per.photos) || !per.photos[idx]) return;
    per.photos[idx][field] = val;
    saveState();
    renderHonorActivePrintSheets();
}

function deleteEkskulPhoto(idx) {
    const per = getActiveEkskulPeriod();
    if (!per || !Array.isArray(per.photos)) return;
    per.photos.splice(idx, 1);
    saveState();
    renderEkskulPeriodsTable();
    renderEkskulPhotosList();
    renderHonorActivePrintSheets();
    toast('Foto kegiatan dihapus.', 'info');
}

function renderEkskulPhotosList() {
    const per = getActiveEkskulPeriod();
    const box = document.getElementById('ekskul-photos-list');
    const laySel = document.getElementById('ekskul-photo-layout');
    if (!box) return;
    if (laySel && per) laySel.value = String(per.photoLayout || '2');
    const photos = (per && Array.isArray(per.photos)) ? per.photos : [];
    if (photos.length === 0) {
        box.innerHTML = '<div class="p-4 rounded-xl border border-dashed border-pink-300 bg-pink-50/30 text-center text-xs text-slate-500">Belum ada foto kegiatan diunggah pada periode ini. Klik <strong>"+ Upload Foto Kegiatan"</strong> untuk melampirkan dokumentasi ke sheet <strong>FOTO_KEGIATAN</strong>.</div>';
        return;
    }
    box.innerHTML = photos.map((ph, idx) => `
        <div class="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <img src="${ph.dataUrl}" alt="Foto Ekskul ${idx + 1}" class="w-24 h-20 object-contain p-0.5 rounded-lg border border-slate-300 bg-white shrink-0">
            <div class="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Tanggal Kegiatan</label>
                    <input type="date" value="${esc(ph.tanggal || '')}" onchange="updateEkskulPhotoField(${idx},'tanggal',this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 outline-none">
                </div>
                <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Bidang Ekskul</label>
                    <input type="text" value="${esc(ph.bidang || '')}" oninput="updateEkskulPhotoField(${idx},'bidang',this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold outline-none">
                </div>
                <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Nama Pembina</label>
                    <input type="text" value="${esc(ph.pembina || '')}" oninput="updateEkskulPhotoField(${idx},'pembina',this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 outline-none">
                </div>
                <div class="sm:col-span-3">
                    <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Keterangan Foto #${idx + 1}</label>
                    <input type="text" value="${esc(ph.caption || '')}" oninput="updateEkskulPhotoField(${idx},'caption',this.value)" class="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 outline-none focus:border-pink-600" placeholder="Keterangan kegiatan ekstrakurikuler...">
                </div>
            </div>
            <button type="button" onclick="deleteEkskulPhoto(${idx})" class="px-2.5 py-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer shrink-0 self-start sm:self-center" title="Hapus Foto"><i class="fa-solid fa-trash"></i></button>
        </div>`).join('');
}

// --- IMPOR PENERIMA HONORARIUM, UPAH TUKANG, PEMBINA EKSKUL & PULSA/KUOTA ---
function openImportHonorRecipientsModal(target = 'guru') {
    importRecTarget = ['guru', 'tukang', 'ekskul', 'kuota'].includes(target) ? target : 'guru';
    const isTukang = importRecTarget === 'tukang';
    const isEkskul = importRecTarget === 'ekskul';
    const isKuota = importRecTarget === 'kuota';
    const hdr = document.getElementById('import-hrec-header');
    const titleEl = document.getElementById('import-hrec-title');
    const colsEl = document.getElementById('import-hrec-cols');
    const pasteEl = document.getElementById('import-hrec-paste');
    if (hdr) hdr.className = 'bg-[#0f172a] text-white px-4 py-3 flex items-center justify-between';
    if (titleEl) titleEl.textContent = isTukang ? 'Impor Data Master Upah Tukang / Pekerja' : (isEkskul ? 'Impor Data Pembina Ekstrakurikuler' : (isKuota ? 'Impor Data Penerima Pulsa & Kuota Internet' : 'Impor Data Penerima Honor Guru & Tendik'));
    if (colsEl) {
        colsEl.innerHTML = isTukang
            ? 'Urutan kolom: <strong>Nama Tukang/Pekerja | NIK/No. HP | Keahlian/Jenis Kerja | Jml Hari | Satuan (HOK/OH/Hari) | Upah Satuan (Rp) | PPh 21 (%)</strong>.'
            : (isEkskul
                ? 'Urutan kolom: <strong>Nama Pembina | NIP/NUPTK/NIK | Bidang Ekskul | Jml Hadir | Satuan (Pertemuan/OB) | Tarif (Rp) | PPh 21 (%)</strong>.'
                : (isKuota
                    ? 'Urutan kolom: <strong>Nama Penerima | No. HP / Provider | Jabatan | Volume | Satuan | Nominal (Rp) | PPh 21 (%)</strong>.'
                    : 'Urutan kolom: <strong>Nama | NUPTK/NIK | Jabatan | Volume | Satuan | Tarif (Rp) | PPh 21 (%)</strong>.'));
    }
    if (pasteEl) {
        pasteEl.value = '';
        pasteEl.placeholder = isTukang
            ? 'UJANG SURYANA\t-\tTUKANG BATU\t5\tHOK\t150000\t0\nDEDI KUSNADI\t-\tPEKERJA / LADEN\t5\tHOK\t120000\t0'
            : (isEkskul
                ? 'AGUS SYARIF HIDAYAT\t199708172025211088\tPEMBINA PRAMUKA\t4\tPertemuan\t75000\t0\nIIS GANTINI\t-\tPEMBINA SENI TARI\t4\tPertemuan\t75000\t0'
                : (isKuota
                    ? 'MIA SHAFIRA, S.Pd\t08xx-xxxx-xxxx\tBENDAHARA BOS\t1\tPaket\t100000\t0\nAGUS SYARIF HIDAYAT\t08xx-xxxx-xxxx\tOPERATOR SEKOLAH\t1\tPaket\t100000\t0'
                    : 'IIS GANTINI\t-\tGURU HONORER\t1\tOB\t1000000\t0\nLABIB AL FATA SALAM\t-\tTENDIK\t1\tOB\t1500000\t0'));
    }
    const fi = document.getElementById('import-hrec-file');
    if (fi) fi.value = '';
    document.getElementById('modal-import-honor-rec').classList.remove('hidden');
}

function downloadHonorRecipientTemplate() {
    if (typeof XLSX === 'undefined') { toast('Library Excel belum siap.', 'error'); return; }
    const isTukang = importRecTarget === 'tukang';
    const isEkskul = importRecTarget === 'ekskul';
    const isKuota = importRecTarget === 'kuota';
    const rows = isTukang
        ? [
            ['Nama Tukang / Pekerja', 'NIK / No. HP', 'Keahlian / Jenis Kerja', 'Jumlah Hari', 'Satuan', 'Upah Satuan (Rp)', 'PPh 21 (%)'],
            ['UJANG SURYANA', '-', 'TUKANG BATU / CAT', 5, 'HOK', 150000, 0],
            ['DEDI KUSNADI', '-', 'PEKERJA / LADEN', 5, 'HOK', 120000, 0]
        ]
        : (isEkskul
            ? [
                ['Nama Pembina Ekskul', 'NIP / NUPTK / NIK', 'Bidang Ekstrakurikuler', 'Jumlah Pertemuan', 'Satuan', 'Tarif per Pertemuan (Rp)', 'PPh 21 (%)'],
                ['AGUS SYARIF HIDAYAT', '199708172025211088', 'PEMBINA PRAMUKA', 4, 'Pertemuan', 75000, 0],
                ['IIS GANTINI', '-', 'PEMBINA SENI TARI', 4, 'Pertemuan', 75000, 0]
            ]
            : (isKuota
                ? [
                    ['Nama Penerima', 'No. HP / Provider', 'Jabatan', 'Volume', 'Satuan', 'Nominal (Rp)', 'PPh 21 (%)'],
                    ['MIA SHAFIRA, S.Pd', '08xx-xxxx-xxxx (Telkomsel)', 'BENDAHARA BOS', 1, 'Paket', 100000, 0],
                    ['AGUS SYARIF HIDAYAT', '08xx-xxxx-xxxx (Telkomsel)', 'OPERATOR SEKOLAH', 1, 'Paket', 100000, 0]
                ]
                : [
                    ['Nama Lengkap & Gelar', 'NUPTK / NIK', 'Jabatan', 'Volume', 'Satuan', 'Tarif Honor (Rp)', 'PPh 21 (%)'],
                    ['IIS GANTINI', '-', 'GURU HONORER', 1, 'OB', 1000000, 0],
                    ['LABIB AL FATA SALAM', '-', 'TENDIK', 1, 'OB', 1500000, 0]
                ]));
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 28 }, { wch: 24 }, { wch: 24 }, { wch: 14 }, { wch: 12 }, { wch: 20 }, { wch: 12 }];
    const wb = XLSX.utils.book_new();
    const sheetName = isTukang ? 'Template_Upah_Tukang' : (isEkskul ? 'Template_Pembina_Ekskul' : (isKuota ? 'Template_Penerima_Kuota' : 'Template_Penerima'));
    const fileName = isTukang ? 'Template_Upah_Tukang.xlsx' : (isEkskul ? 'Template_Pembina_Ekskul.xlsx' : (isKuota ? 'Template_Penerima_Kuota.xlsx' : 'Template_Penerima_Honorarium.xlsx'));
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, fileName);
}

function applyImportedHonorRecipients(rows) {
    const cfg = getPayModeConfig(importRecTarget);
    const valid = rows.filter(r => r.nama && r.nama.trim().length > 0);
    if (!valid.length) { toast('Tidak ada data valid ditemukan.', 'error'); return; }
    const mode = document.querySelector('input[name="import-hrec-mode"]:checked')?.value || 'append';
    const mapped = valid.map((r, idx) => ({
        id: `${cfg.rowPrefix}-imp-${Date.now()}-${idx}`,
        aktif: true,
        nama: r.nama.trim(),
        nuptk: (r.nuptk || (cfg.mode === 'kuota' ? '08xx-xxxx-xxxx' : '-')).trim() || '-',
        jabatan: (r.jabatan || cfg.defaultJabatan).trim().toUpperCase(),
        volume: Math.max(0, parseFloat(r.volume) || 1),
        satuan: (r.satuan || cfg.defaultSatuan).trim() || cfg.defaultSatuan,
        tarif: Math.max(0, parseIdNumber(r.tarif)),
        pphPersen: Math.max(0, parseFloat(r.pphPersen) || 0)
    }));
    if (mode === 'replace') appState[cfg.recKey] = mapped;
    else appState[cfg.recKey] = (appState[cfg.recKey] || []).concat(mapped);
    syncStateByPayMode(cfg.mode);
    saveState();
    closeModal('modal-import-honor-rec');
    renderPeriodsTableByMode(cfg.mode);
    renderRecipientsTableByMode(cfg.mode);
    updateHonorHeaderAndFormula();
    renderHonorActivePrintSheets();
    const msgTarget = cfg.mode === 'tukang' ? 'tukang/pekerja' : (cfg.mode === 'ekskul' ? 'pembina ekstrakurikuler' : (cfg.mode === 'kuota' ? 'penerima pulsa/kuota' : 'penerima honorarium'));
    toast(`${mapped.length} data ${msgTarget} berhasil diimpor!`, 'success');
}

function handleHonorRecipientExcelFile(inp) {
    const f = inp.files && inp.files[0];
    if (!f || typeof XLSX === 'undefined') return;
    const cfg = getPayModeConfig(importRecTarget);
    const r = new FileReader();
    r.onload = (ev) => {
        try {
            const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
            const aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
            const parsed = [];
            aoa.forEach((row, idx) => {
                const cells = row.map(c => String(c || '').trim());
                if (!cells.some(Boolean)) return;
                const j = cells.join(' ').toLowerCase();
                if (idx === 0 && (j.includes('nama') || j.includes('tarif') || j.includes('upah') || j.includes('nominal'))) return;
                const off = /^\d+$/.test(cells[0]) && cells[1] ? 1 : 0;
                parsed.push({ nama: cells[off] || '', nuptk: cells[off + 1] || '-', jabatan: cells[off + 2] || cfg.defaultJabatan, volume: cells[off + 3] || 1, satuan: cells[off + 4] || cfg.defaultSatuan, tarif: cells[off + 5] || 0, pphPersen: cells[off + 6] || 0 });
            });
            applyImportedHonorRecipients(parsed);
        } catch (err) { toast('Gagal membaca Excel: ' + err.message, 'error'); }
    };
    r.readAsArrayBuffer(f);
}

function processPasteHonorRecipients() {
    const raw = (document.getElementById('import-hrec-paste')?.value || '').trim();
    if (!raw) { toast('Tempel data penerima terlebih dahulu.', 'error'); return; }
    const cfg = getPayModeConfig(importRecTarget);
    const parsed = [];
    raw.split(/\r?\n/).filter(l => l.trim()).forEach((line, idx) => {
        const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
        const cols = line.split(sep).map(c => c.trim());
        const j = cols.join(' ').toLowerCase();
        if (idx === 0 && j.includes('nama') && (j.includes('jabatan') || j.includes('keahlian') || j.includes('upah') || j.includes('bidang') || j.includes('ekskul') || j.includes('tarif') || j.includes('nominal') || j.includes('provider') || j.includes('kuota'))) return;
        const off = /^\d+$/.test(cols[0]) && cols[1] ? 1 : 0;
        parsed.push({ nama: cols[off] || '', nuptk: cols[off + 1] || '-', jabatan: cols[off + 2] || cfg.defaultJabatan, volume: cols[off + 3] || 1, satuan: cols[off + 4] || cfg.defaultSatuan, tarif: cols[off + 5] || 0, pphPersen: cols[off + 6] || 0 });
    });
    applyImportedHonorRecipients(parsed);
}

// --- TATA LETAK & PRATINJAU LANGSUNG HONORARIUM ---
function toggleHonorLayoutPanel(key) {
    document.getElementById('honor-layout-panel-' + key)?.classList.toggle('hidden');
}

function syncHonorLayoutSliders() {
    const lh = appState.layout?.honor || getDefaultLayout().honor;
    const prefixMap = { daftar: 'hdaf' };
    Object.keys(prefixMap).forEach(key => {
        const panel = document.getElementById('honor-layout-panel-' + key);
        const cfg = lh[key];
        if (!panel || !cfg) return;
        Object.keys(cfg).forEach(prop => {
            const lbl = document.getElementById(`lbl-${prefixMap[key]}-${prop}`);
            const unit = prop === 'font' ? 'pt' : (prop === 'rowH' ? 'px' : '%');
            if (lbl) lbl.textContent = cfg[prop] + unit;
            const inp = panel.querySelector(`input[oninput*="'${prop}'"]`);
            if (inp) inp.value = cfg[prop];
        });
    });
}

function updateHonorLayoutSetting(key, prop, val) {
    if (!appState.layout) appState.layout = getDefaultLayout();
    appState.layout.honor[key][prop] = parseFloat(val);
    saveState();
    const prefixMap = { daftar: 'hdaf' };
    const lbl = document.getElementById(`lbl-${prefixMap[key]}-${prop}`);
    const unit = prop === 'font' ? 'pt' : (prop === 'rowH' ? 'px' : '%');
    if (lbl) lbl.textContent = val + unit;
    renderHonorActivePrintSheets();
}

function resetHonorLayout(key) {
    if (!appState.layout) appState.layout = getDefaultLayout();
    appState.layout.honor[key] = getDefaultLayout().honor[key];
    saveState();
    syncHonorLayoutSliders();
    renderHonorActivePrintSheets();
    toast('Tata letak honorarium dikembalikan ke awal.', 'info');
}

function renderHonorActivePrintSheets() {
    const cfg = getPayModeConfig();
    const per = getActivePeriodByMode(cfg.mode);
    const modeLabel = cfg.mode === 'listrik' ? 'pembayaran listrik (PLN)' : (cfg.mode === 'tukang' ? 'upah tukang' : (cfg.mode === 'ekskul' ? 'honor pembina ekskul' : (cfg.mode === 'kuota' ? 'pulsa / kuota internet' : 'honorarium')));
    const elD = document.getElementById('render-honor-daftar-single');
    const elJ = document.getElementById('render-honor-jadwal-single');
    const elF = document.getElementById('render-honor-foto-single');
    const elStruk = document.getElementById('render-honor-struk-listrik-single');
    if (elD) elD.innerHTML = per ? buildHonorDaftarDocHtml(per, 'paper-sheet', cfg.mode) : `<div class="p-6 text-center bg-white rounded-xl text-xs">Belum ada periode ${modeLabel} pada bulan ini.</div>`;
    if (typeof renderHonorSkSheet === 'function') renderHonorSkSheet();
    if (typeof renderEkskulSkSheet === 'function') renderEkskulSkSheet();
    if (elJ) elJ.innerHTML = (cfg.mode === 'ekskul' && per) ? buildEkskulJadwalDocHtml(per, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Pilih mode <strong>Honor Pembina Ekskul</strong> &amp; periode aktif untuk melihat Jadwal Kehadiran.</div>';
    if (elF) elF.innerHTML = (cfg.mode === 'ekskul' && per) ? buildEkskulFotoDocHtml(per, 'paper-sheet') : '<div class="p-6 text-center bg-white rounded-xl text-xs">Pilih mode <strong>Honor Pembina Ekskul</strong> &amp; periode aktif untuk melihat Dokumentasi Foto Kegiatan.</div>';
    if (elStruk && typeof buildListrikStrukDocHtml === 'function') {
        elStruk.innerHTML = (cfg.mode === 'listrik' && per)
            ? buildListrikStrukDocHtml(per, 'paper-sheet')
            : '<div class="p-6 text-center bg-white rounded-xl text-xs">Pilih menu <strong>Pembayaran Listrik (PLN)</strong> &amp; periode aktif untuk melihat Lampiran Struk PLN.</div>';
    }
    if (typeof renderEkskulCertSheet === 'function') renderEkskulCertSheet();
}

function printCurrentHonorSheet() {
    const cfg = getPayModeConfig();
    if (appState.activeHonorSheet === 'sk_honor' && cfg.mode === 'guru' && typeof printActiveHonorSk === 'function') {
        printActiveHonorSk();
        return;
    }
    const per = getActivePeriodByMode(cfg.mode);
    const labelBase = cfg.mode === 'listrik' ? 'Pembayaran Listrik PLN' : (cfg.mode === 'tukang' ? 'Upah Tukang' : (cfg.mode === 'ekskul' ? 'Honor Ekskul' : (cfg.mode === 'kuota' ? 'Pulsa & Kuota' : 'Honorarium')));
    if (!per) { toast(`Belum ada periode ${labelBase.toLowerCase()}.`, 'error'); return; }
    if (appState.activeHonorSheet === 'master') switchHonorSheet('daftar');
    const sheet = appState.activeHonorSheet;
    if (sheet === 'sk' && cfg.mode === 'ekskul' && typeof buildEkskulSkDocHtml === 'function') executePrintDirect(buildEkskulSkDocHtml(per, '', false), 'portrait', `SK Pembina Ekskul - ${per.bulanTahun}`);
    else if (sheet === 'jadwal' && cfg.mode === 'ekskul') executePrintDirect(buildEkskulJadwalDocHtml(per, ''), 'landscape', `Jadwal Kehadiran Ekskul - ${per.bulanTahun}`);
    else if (sheet === 'foto' && cfg.mode === 'ekskul') executePrintDirect(buildEkskulFotoDocHtml(per, ''), 'portrait', `Foto Kegiatan Ekskul - ${per.bulanTahun}`);
    else if (sheet === 'sertifikat' && cfg.mode === 'ekskul' && typeof buildEkskulCertDocHtml === 'function') executePrintDirect(buildEkskulCertDocHtml(per, ''), 'portrait', `Sertifikat Pembina Ekskul - ${per.bulanTahun}`);
    else if (sheet === 'struk_listrik' && cfg.mode === 'listrik' && typeof buildListrikStrukDocHtml === 'function') executePrintDirect(buildListrikStrukDocHtml(per, ''), 'portrait', `Lampiran Struk PLN (${per.nomorBnu || ''}) - ${per.bulanTahun}`);
    else if (cfg.mode === 'listrik') executePrintDirect(buildHonorDaftarDocHtml(per, '', 'listrik'), 'portrait', `Bukti Pembayaran Listrik PLN (${per.nomorBnu || ''}) - ${per.bulanTahun}`);
    else executePrintDirect(buildHonorDaftarDocHtml(per, '', cfg.mode), 'landscape', `Daftar ${labelBase} - ${per.bulanTahun}`);
}

function openHonorBatchModal() {
    const cfg = getPayModeConfig();
    const fromSel = document.getElementById('hbatch-from');
    const toSel = document.getElementById('hbatch-to');
    const pSel = document.getElementById('hbatch-paper-size');
    if (pSel) pSel.value = appState.paperSize || 'F4';
    document.getElementById('hbatch-guru-opts')?.classList.toggle('hidden', cfg.mode !== 'guru');
    document.getElementById('hbatch-ekskul-opts')?.classList.toggle('hidden', cfg.mode !== 'ekskul');
    document.getElementById('hbatch-listrik-opts')?.classList.toggle('hidden', cfg.mode !== 'listrik');
    const titleEl = document.getElementById('honor-batch-modal-title');
    if (titleEl) {
        titleEl.textContent = cfg.mode === 'listrik'
            ? 'Pratinjau & Cetak Banyak Pembayaran Listrik (PLN)'
            : (cfg.mode === 'kuota' ? 'Pratinjau & Cetak Banyak Pulsa & Kuota Internet' : 'Pratinjau & Cetak Banyak Honor, Jasa & Daya');
    }
    const daftarLbl = document.getElementById('hbatch-inc-daftar-label');
    if (daftarLbl) {
        daftarLbl.textContent = cfg.mode === 'listrik'
            ? 'Bukti Pembayaran Listrik PLN (Portrait)'
            : 'Daftar / Bukti Penerimaan (Landscape)';
    }

    const filtered = getFilteredPeriodsByMode(cfg.mode);
    const opts = filtered.map((p, idx) => `<option value="${idx}">#${idx + 1} (${esc(p.nomorBnu || '-')}) - ${esc(p.bulanTahun || '-')}</option>`).join('');
    fromSel.innerHTML = opts || '<option value="0">(Kosong)</option>';
    toSel.innerHTML = opts || '<option value="0">(Kosong)</option>';
    fromSel.value = '0';
    toSel.value = String(Math.max(0, filtered.length - 1));
    document.getElementById('modal-honor-batch').classList.remove('hidden');
    refreshHonorBatchPreview();
}

function refreshHonorBatchPreview() {
    let fromIdx = parseInt(document.getElementById('hbatch-from').value, 10) || 0;
    let toIdx = parseInt(document.getElementById('hbatch-to').value, 10) || 0;
    if (fromIdx > toIdx) [fromIdx, toIdx] = [toIdx, fromIdx];

    const cfg = getPayModeConfig();
    const labelBase = cfg.mode === 'listrik' ? 'Bukti Pembayaran Listrik PLN' : (cfg.mode === 'tukang' ? 'Daftar Upah Tukang' : (cfg.mode === 'ekskul' ? 'Daftar Honor Pembina Ekskul' : (cfg.mode === 'kuota' ? 'Bukti Penerimaan Pulsa & Kuota' : 'Daftar Honorarium')));
    const filtered = getFilteredPeriodsByMode(cfg.mode);
    const incDaftar = Boolean(document.getElementById('hbatch-inc-daftar')?.checked);
    const incSkHonor = cfg.mode === 'guru' && Boolean(document.getElementById('hbatch-inc-sk-honor')?.checked);
    const incSk = cfg.mode === 'ekskul' && Boolean(document.getElementById('hbatch-inc-sk')?.checked);
    const incJadwal = cfg.mode === 'ekskul' && Boolean(document.getElementById('hbatch-inc-jadwal')?.checked);
    const incFoto = cfg.mode === 'ekskul' && Boolean(document.getElementById('hbatch-inc-foto')?.checked);
    const incCert = cfg.mode === 'ekskul' && Boolean(document.getElementById('hbatch-inc-sertifikat')?.checked);
    const incStrukListrik = cfg.mode === 'listrik' && Boolean(document.getElementById('hbatch-inc-struk-listrik')?.checked);
    const paperLabel = (PAPER_DIMENSIONS[appState.paperSize] || PAPER_DIMENSIONS.F4).label;
    const pages = [];

    if (incSkHonor && typeof ensureHonorSkConfig === 'function' && typeof buildHonorSkDocHtml === 'function') {
        const { recs: skRecs } = ensureHonorSkConfig();
        skRecs.forEach((rec, rIdx) => {
            pages.push({
                orientation: 'portrait',
                maxW: 'max-w-[210mm]',
                badgeCls: 'bg-emerald-400 text-slate-950',
                label: `SK Honor (1 Tahun) #${rIdx + 1} — ${rec.nama} (${rec.roleLabel}) (${paperLabel} Portrait)`,
                html: buildHonorSkDocHtml(rec.key, 'paper-sheet print-page-break mx-auto', false)
            });
        });
    }

    for (let i = fromIdx; i <= toIdx; i++) {
        const per = filtered[i];
        if (!per) continue;
        if (incDaftar) {
            const isListrikMode = cfg.mode === 'listrik';
            pages.push({
                orientation: isListrikMode ? 'portrait' : 'landscape',
                maxW: isListrikMode ? 'max-w-[210mm]' : 'max-w-[297mm]',
                badgeCls: 'bg-amber-400 text-slate-950',
                label: `Periode #${i + 1} (${per.nomorBnu}) — ${labelBase} (${paperLabel} ${isListrikMode ? 'Portrait' : 'Landscape'})`,
                html: buildHonorDaftarDocHtml(per, 'paper-sheet print-page-break mx-auto', cfg.mode)
            });
        }
        if (incStrukListrik && typeof buildListrikStrukDocHtml === 'function') {
            pages.push({
                orientation: 'portrait',
                maxW: 'max-w-[210mm]',
                badgeCls: 'bg-amber-300 text-slate-950',
                label: `Periode #${i + 1} (${per.nomorBnu}) — Lampiran Struk / Resi PLN (${paperLabel} Portrait)`,
                html: buildListrikStrukDocHtml(per, 'paper-sheet print-page-break mx-auto')
            });
        }
        if (incSk && typeof buildEkskulSkDocHtml === 'function') {
            pages.push({ orientation: 'portrait', maxW: 'max-w-[210mm]', badgeCls: 'bg-blue-400 text-slate-950', label: `Periode #${i + 1} (${per.nomorBnu}) — SK / Surat Tugas Pembina (${paperLabel} Portrait)`, html: buildEkskulSkDocHtml(per, 'paper-sheet print-page-break mx-auto', false) });
        }
        if (incJadwal) {
            pages.push({ orientation: 'landscape', maxW: 'max-w-[297mm]', badgeCls: 'bg-indigo-300 text-slate-950', label: `Periode #${i + 1} (${per.nomorBnu}) — Jadwal & Kehadiran Pembina (${paperLabel} Landscape)`, html: buildEkskulJadwalDocHtml(per, 'paper-sheet print-page-break mx-auto') });
        }
        if (incFoto) {
            pages.push({ orientation: 'portrait', maxW: 'max-w-[210mm]', badgeCls: 'bg-pink-300 text-slate-950', label: `Periode #${i + 1} (${per.nomorBnu}) — Foto Kegiatan Ekskul (${paperLabel} Portrait)`, html: buildEkskulFotoDocHtml(per, 'paper-sheet print-page-break mx-auto') });
        }
        if (incCert && typeof buildEkskulCertDocHtml === 'function') {
            pages.push({ orientation: 'portrait', maxW: 'max-w-[210mm]', badgeCls: 'bg-amber-300 text-slate-950', label: `Periode #${i + 1} (${per.nomorBnu}) — Sertifikat Pembina Ekskul (${paperLabel} Portrait)`, html: buildEkskulCertDocHtml(per, 'paper-sheet print-page-break mx-auto') });
        }
    }
    currentHonorBatchPages = pages;
    document.getElementById('honor-batch-count').textContent = `${pages.length} Halaman Siap Cetak`;
    const scrollEl = document.getElementById('hbatch-preview-scroll');
    if (!pages.length) {
        scrollEl.innerHTML = '<div class="bg-white rounded-xl p-8 text-center text-sm text-slate-600 max-w-lg mx-auto">Tidak ada lembar dipilih. Centang minimal satu jenis dokumen di atas.</div>';
        return;
    }
    scrollEl.innerHTML = pages.map((p, idx) => `
        <div class="space-y-1.5">
            <div class="${p.maxW} mx-auto text-xs font-semibold text-white flex items-center justify-between gap-2 px-1">
                <span>Halaman ${idx + 1}: ${esc(p.label)}</span>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase ${p.badgeCls}">${p.orientation}</span>
            </div>
            <div class="overflow-x-auto pb-2">${p.html}</div>
        </div>`).join('');
}

function executeHonorBatchPrint(filterOrientation = 'all') {
    const list = filterOrientation === 'all' ? currentHonorBatchPages : currentHonorBatchPages.filter(p => p.orientation === filterOrientation);
    if (!list.length) { toast('Tidak ada halaman sesuai filter untuk dicetak.', 'error'); return; }
    const mode = filterOrientation === 'landscape' ? 'landscape' : (filterOrientation === 'portrait' ? 'portrait' : 'mixed');
    const labelBase = appState.activeHonorMode === 'listrik' ? 'Pembayaran Listrik PLN' : (appState.activeHonorMode === 'tukang' ? 'Upah Tukang' : (appState.activeHonorMode === 'ekskul' ? 'Honor Ekskul' : (appState.activeHonorMode === 'kuota' ? 'Pulsa & Kuota' : 'Honorarium')));
    executePrintDirect(list.map(p => p.html).join(''), mode, `Cetak Banyak ${labelBase} (${list.length} Hal)`);
}

async function exportHonorToExcel() {
    if (typeof ExcelJS === 'undefined') { toast('Library ExcelJS belum termuat. Pastikan koneksi internet aktif.', 'error'); return; }
    try {
        const cfg = getPayModeConfig();
        const isTukang = cfg.mode === 'tukang';
        const isEkskul = cfg.mode === 'ekskul';
        const isKuota = cfg.mode === 'kuota';
        const isListrik = cfg.mode === 'listrik';
        const modeLabel = isListrik ? 'Pembayaran Listrik (PLN)' : (isTukang ? 'Upah Tukang' : (isEkskul ? 'Honor Ekskul' : (isKuota ? 'Pulsa & Kuota Internet' : 'Honorarium')));
        toast(`Menyusun file Excel ${modeLabel} (.xlsx)...`, 'info');
        const wb = new ExcelJS.Workbook();
        const activePer = getActivePeriodByMode(cfg.mode);
        if (!activePer) {
            toast(`Belum ada periode ${modeLabel.toLowerCase()} untuk ${formatMonthKeyLabel(appState.activeMonth || 'all')}.`, 'error');
            return;
        }
        const periodRecs = (activePer && Array.isArray(activePer.recipients)) ? activePer.recipients : appState[cfg.recKey];
        const activeRecs = periodRecs.filter(r => r.aktif);
        const totals = getActiveHonorTotals(periodRecs);
        const ks = getKepalaSekolahForPrint();
        const bend = getBendaharaForPrint();
        const tglDok = activePer?.tanggal || activePer?.tanggalLunas || '';
        const tglLunas = activePer?.tanggalLunas || activePer?.tanggal || '';
        const paperCode = getExcelPaperCode();
        const thinBorder = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        const accentFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isListrik ? 'FFD97706' : (isTukang ? 'FFEA580C' : (isEkskul ? 'FF4F46E5' : (isKuota ? 'FF0891B2' : 'FF107C41'))) } };

        const wsM = wb.addWorksheet('MASTER', { pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
        wsM.columns = [{ width: 6 }, { width: 26 }, { width: 20 }, { width: 20 }, { width: 10 }, { width: 10 }, { width: 16 }, { width: 12 }, { width: 16 }, { width: 14 }, { width: 16 }];
        wsM.mergeCells('A1:K1'); wsM.getCell('A1').value = `DATA MASTER ${modeLabel.toUpperCase()} (${activePer?.bulanTahun || '-'}) - ${appState.school.sekolah}`;
        wsM.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } }; wsM.getCell('A1').fill = accentFill; wsM.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
        wsM.getRow(1).height = 24;
        wsM.mergeCells('A2:K2');
        wsM.getCell('A2').value = `No. BNU: ${activePer?.nomorBnu || '-'} | Tgl. Pembayaran: ${fmtDateId(tglDok)} | Tgl. Lunas Bayar: ${fmtDateId(tglLunas)}`;
        wsM.getCell('A2').font = { name: 'Calibri', size: 10, bold: true, italic: true };
        wsM.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
        ['No', cfg.colNama, cfg.colId, cfg.colJabatan, cfg.colVol, 'Satuan', cfg.colTarif, 'PPh (%)', 'Bruto (Rp)', 'Pot. Pajak', 'Netto (Rp)'].forEach((h, i) => {
            const c = wsM.getCell(3, i + 1); c.value = h; c.font = { bold: true }; c.fill = headerFill; c.border = thinBorder; c.alignment = { horizontal: 'center', vertical: 'middle' };
        });
        periodRecs.forEach((r, idx) => {
            const c = calcHonorRecipient(r);
            [idx + 1, r.nama, r.nuptk, r.jabatan, r.volume, r.satuan, r.tarif, r.pphPersen, c.bruto, c.pajak, c.netto].forEach((v, i) => {
                const cell = wsM.getCell(4 + idx, i + 1); cell.value = v; cell.border = thinBorder;
                if ([6, 8, 9, 10].includes(i)) cell.numFmt = '#,##0';
            });
        });

        const daftarSheetName = isListrik ? 'BUKTI_LISTRIK' : (isTukang ? 'DAFTAR_UPAH' : (isEkskul ? 'DAFTAR_EKSKUL' : (isKuota ? 'BUKTI_KUOTA' : 'DAFTAR_HONOR')));
        const wsH = wb.addWorksheet(daftarSheetName, { views: [{ showGridLines: false }], pageSetup: { paperSize: paperCode, orientation: isListrik ? 'portrait' : 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 1 } });
        const sigFont = { name: 'Times New Roman', size: 9.5 };
        const sigBold = { name: 'Times New Roman', size: 9.5, bold: true };
        const sigUnd = { name: 'Times New Roman', size: 9.5, bold: true, underline: true };

        if (isListrik) {
            const lCfg = appState.listrikConfig || {};
            wsH.columns = [{ width: 6 }, { width: 32 }, { width: 22 }, { width: 20 }, { width: 10 }, { width: 18 }];
            wsH.mergeCells('A1:F1'); wsH.getCell('A1').value = 'BUKTI PEMBAYARAN TAGIHAN LISTRIK (PLN)'; wsH.getCell('A1').font = { name: 'Times New Roman', size: 12, bold: true }; wsH.getCell('A1').alignment = { horizontal: 'center' };
            wsH.mergeCells('A2:F2'); wsH.getCell('A2').value = `${appState.school.sekolah} - BULAN ${(activePer?.bulanTahun || '').toUpperCase()}`; wsH.getCell('A2').font = { name: 'Times New Roman', size: 11, bold: true }; wsH.getCell('A2').alignment = { horizontal: 'center' };
            wsH.mergeCells('A3:F3');
            wsH.getCell('A3').value = `No. BNU: ${activePer?.nomorBnu || '-'} | ID Pel PLN: ${lCfg.idPelanggan || '-'} | Tarif/Daya: ${lCfg.tarifDaya || '-'} | Kanal: ${lCfg.kanalBayar || '-'}`;
            wsH.getCell('A3').font = { name: 'Times New Roman', size: 9.5 };
            wsH.getCell('A3').alignment = { horizontal: 'center' };
            ['No', 'Uraian Pembayaran Listrik', 'ID Pel / No. Token', 'Layanan / kWh', 'Vol', 'Jumlah (Rp)'].forEach((h, i) => {
                const c = wsH.getCell(5, i + 1); c.value = h; c.font = { name: 'Times New Roman', size: 9.5, bold: true }; c.fill = headerFill; c.border = thinBorder; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            });
            wsH.getRow(5).height = 24;
            activeRecs.forEach((r, idx) => {
                const rowNum = 6 + idx, c = calcHonorRecipient(r);
                wsH.getRow(rowNum).height = 22;
                [idx + 1, r.nama, r.nuptk || lCfg.idPelanggan || '-', r.jabatan || lCfg.jenisLayanan || 'Pascabayar', `${r.volume} ${r.satuan || 'Bulan'}`, c.netto].forEach((v, i) => {
                    const cell = wsH.getCell(rowNum, i + 1); cell.value = v; cell.font = { name: 'Times New Roman', size: 9.5 }; cell.border = thinBorder;
                    if (i === 5) { cell.numFmt = '#,##0'; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
                    else if ([0, 2, 3, 4].includes(i)) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    else cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                });
            });
            const totRow = 6 + activeRecs.length;
            wsH.mergeCells(totRow, 1, totRow, 5);
            wsH.getCell(totRow, 1).value = 'JUMLAH PEMBAYARAN LISTRIK (PLN)'; wsH.getCell(totRow, 1).alignment = { horizontal: 'center' };
            wsH.getCell(totRow, 6).value = totals.netto; wsH.getCell(totRow, 6).numFmt = '#,##0'; wsH.getCell(totRow, 6).alignment = { horizontal: 'right' };
            for (let col = 1; col <= 6; col++) { const cell = wsH.getCell(totRow, col); cell.font = { name: 'Times New Roman', size: 9.5, bold: true }; cell.border = thinBorder; }
            const terbRow = totRow + 1;
            wsH.mergeCells(terbRow, 1, terbRow, 6);
            wsH.getCell(terbRow, 1).value = `Terbilang: ${terbilangRp(totals.netto)}`;
            wsH.getCell(terbRow, 1).font = { name: 'Times New Roman', size: 9.5, italic: true, bold: true };
            const sigRow = terbRow + 2;
            wsH.mergeCells(sigRow + 1, 1, sigRow + 1, 3); wsH.getCell(sigRow + 1, 1).value = 'Mengetahui/Menyetujui'; wsH.getCell(sigRow + 1, 1).font = sigFont; wsH.getCell(sigRow + 1, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 2, 1, sigRow + 2, 3); wsH.getCell(sigRow + 2, 1).value = 'Kepala Sekolah,'; wsH.getCell(sigRow + 2, 1).font = sigFont; wsH.getCell(sigRow + 2, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow, 4, sigRow, 6); wsH.getCell(sigRow, 4).value = `${appState.school.kecamatan || '-'}, ${fmtDateId(tglDok)}`; wsH.getCell(sigRow, 4).font = sigFont; wsH.getCell(sigRow, 4).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 1, 4, sigRow + 1, 6); wsH.getCell(sigRow + 1, 4).value = `Dibayar Lunas Tgl. ${fmtDateId(tglLunas)}`; wsH.getCell(sigRow + 1, 4).font = sigFont; wsH.getCell(sigRow + 1, 4).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 2, 4, sigRow + 2, 6); wsH.getCell(sigRow + 2, 4).value = 'Bendahara BOS,'; wsH.getCell(sigRow + 2, 4).font = sigFont; wsH.getCell(sigRow + 2, 4).alignment = { horizontal: 'center' };
            wsH.getRow(sigRow + 3).height = 20; wsH.getRow(sigRow + 4).height = 20;
            wsH.mergeCells(sigRow + 5, 1, sigRow + 5, 3); wsH.getCell(sigRow + 5, 1).value = ks.nama; wsH.getCell(sigRow + 5, 1).font = sigUnd; wsH.getCell(sigRow + 5, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 5, 4, sigRow + 5, 6); wsH.getCell(sigRow + 5, 4).value = bend.nama; wsH.getCell(sigRow + 5, 4).font = sigUnd; wsH.getCell(sigRow + 5, 4).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 6, 1, sigRow + 6, 3); wsH.getCell(sigRow + 6, 1).value = ks.nip; wsH.getCell(sigRow + 6, 1).font = sigBold; wsH.getCell(sigRow + 6, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 6, 4, sigRow + 6, 6); wsH.getCell(sigRow + 6, 4).value = bend.nip; wsH.getCell(sigRow + 6, 4).font = sigBold; wsH.getCell(sigRow + 6, 4).alignment = { horizontal: 'center' };
        } else if (isKuota) {
            wsH.columns = [{ width: 6 }, { width: 30 }, { width: 24 }, { width: 24 }, { width: 15 }, { width: 15 }];
            wsH.mergeCells('A1:F1'); wsH.getCell('A1').value = cfg.docTitleDaftar; wsH.getCell('A1').font = { name: 'Times New Roman', size: 12, bold: true }; wsH.getCell('A1').alignment = { horizontal: 'center' };
            wsH.mergeCells('A2:F2'); wsH.getCell('A2').value = `${appState.school.sekolah} - BULAN ${(activePer?.bulanTahun || '').toUpperCase()}`; wsH.getCell('A2').font = { name: 'Times New Roman', size: 11, bold: true }; wsH.getCell('A2').alignment = { horizontal: 'center' };
            wsH.mergeCells('A3:F3');
            wsH.getCell('A3').value = `Nomor BNU: ${activePer?.nomorBnu || '-'} | Program: ${activePer?.program || '-'} | Kode Rekening: ${activePer?.kodeRekening || '-'} | Tgl. Lunas Bayar: ${fmtDateId(tglLunas)}`;
            wsH.getCell('A3').font = { name: 'Times New Roman', size: 9.5 };
            wsH.getCell('A3').alignment = { horizontal: 'center' };
            wsH.mergeCells('E4:F4');
            ['No', cfg.colNama, cfg.colId, cfg.colJabatan, 'Tanda Tangan'].forEach((h, i) => {
                const c = wsH.getCell(4, i + 1); c.value = h; c.font = { name: 'Times New Roman', size: 9.5, bold: true }; c.fill = headerFill; c.border = thinBorder; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            });
            wsH.getCell(4, 6).border = thinBorder; wsH.getCell(4, 6).fill = headerFill; wsH.getRow(4).height = 24;
            activeRecs.forEach((r, idx) => {
                const rowNum = 5 + idx, no = idx + 1;
                wsH.getRow(rowNum).height = 28;
                [no, r.nama, r.nuptk || '-', r.jabatan, no % 2 === 1 ? `${no}.` : '', no % 2 === 0 ? `${no}.` : ''].forEach((v, i) => {
                    const cell = wsH.getCell(rowNum, i + 1); cell.value = v; cell.font = { name: 'Times New Roman', size: 9.5, bold: i === 1 }; cell.border = thinBorder;
                    if ([0, 2, 3].includes(i)) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    else if (i >= 4) cell.alignment = { horizontal: 'left', vertical: 'top' };
                    else cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                });
            });
            const sigRow = 5 + activeRecs.length + 2;
            wsH.mergeCells(sigRow + 1, 1, sigRow + 1, 3); wsH.getCell(sigRow + 1, 1).value = 'Mengetahui/Menyetujui'; wsH.getCell(sigRow + 1, 1).font = sigFont; wsH.getCell(sigRow + 1, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 2, 1, sigRow + 2, 3); wsH.getCell(sigRow + 2, 1).value = 'Kepala Sekolah,'; wsH.getCell(sigRow + 2, 1).font = sigFont; wsH.getCell(sigRow + 2, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow, 4, sigRow, 6); wsH.getCell(sigRow, 4).value = `${appState.school.kecamatan || '-'}, ${fmtDateId(tglDok)}`; wsH.getCell(sigRow, 4).font = sigFont; wsH.getCell(sigRow, 4).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 1, 4, sigRow + 1, 6); wsH.getCell(sigRow + 1, 4).value = `Dibayar Lunas Tgl. ${fmtDateId(tglLunas)}`; wsH.getCell(sigRow + 1, 4).font = sigFont; wsH.getCell(sigRow + 1, 4).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 2, 4, sigRow + 2, 6); wsH.getCell(sigRow + 2, 4).value = 'Bendahara BOS,'; wsH.getCell(sigRow + 2, 4).font = sigFont; wsH.getCell(sigRow + 2, 4).alignment = { horizontal: 'center' };
            wsH.getRow(sigRow + 3).height = 20; wsH.getRow(sigRow + 4).height = 20;
            wsH.mergeCells(sigRow + 5, 1, sigRow + 5, 3); wsH.getCell(sigRow + 5, 1).value = ks.nama; wsH.getCell(sigRow + 5, 1).font = sigUnd; wsH.getCell(sigRow + 5, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 5, 4, sigRow + 5, 6); wsH.getCell(sigRow + 5, 4).value = bend.nama; wsH.getCell(sigRow + 5, 4).font = sigUnd; wsH.getCell(sigRow + 5, 4).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 6, 1, sigRow + 6, 3); wsH.getCell(sigRow + 6, 1).value = ks.nip; wsH.getCell(sigRow + 6, 1).font = sigBold; wsH.getCell(sigRow + 6, 1).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 6, 4, sigRow + 6, 6); wsH.getCell(sigRow + 6, 4).value = bend.nip; wsH.getCell(sigRow + 6, 4).font = sigBold; wsH.getCell(sigRow + 6, 4).alignment = { horizontal: 'center' };
        } else {
            wsH.columns = [{ width: 5 }, { width: 24 }, { width: 22 }, { width: 24 }, { width: 8 }, { width: 12 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 15 }, { width: 11 }, { width: 11 }];
            wsH.mergeCells('A1:L1'); wsH.getCell('A1').value = cfg.docTitleDaftar; wsH.getCell('A1').font = { name: 'Times New Roman', size: 12, bold: true }; wsH.getCell('A1').alignment = { horizontal: 'center' };
            wsH.mergeCells('A2:L2'); wsH.getCell('A2').value = `${appState.school.sekolah} - BULAN ${(activePer?.bulanTahun || '').toUpperCase()}`; wsH.getCell('A2').font = { name: 'Times New Roman', size: 11, bold: true }; wsH.getCell('A2').alignment = { horizontal: 'center' };
            wsH.mergeCells('A3:L3');
            wsH.getCell('A3').value = `Nomor BNU: ${activePer?.nomorBnu || '-'} | Program: ${activePer?.program || '-'} | Kode Rekening: ${activePer?.kodeRekening || '-'} | Tgl. Lunas Bayar: ${fmtDateId(tglLunas)}`;
            wsH.getCell('A3').font = { name: 'Times New Roman', size: 9.5 };
            wsH.getCell('A3').alignment = { horizontal: 'center' };
            wsH.mergeCells('K4:L4');
            ['No', cfg.colNama, cfg.colId, cfg.colJabatan, cfg.colVol, 'Satuan', cfg.colTarif, 'Bruto (Rp)', 'PPh 21 (Rp)', 'Diterima (Rp)', 'Tanda Tangan'].forEach((h, i) => {
                const c = wsH.getCell(4, i + 1); c.value = h; c.font = { name: 'Times New Roman', size: 9.5, bold: true }; c.fill = headerFill; c.border = thinBorder; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            });
            wsH.getCell(4, 12).border = thinBorder; wsH.getCell(4, 12).fill = headerFill; wsH.getRow(4).height = 24;
            activeRecs.forEach((r, idx) => {
                const rowNum = 5 + idx, no = idx + 1, c = calcHonorRecipient(r);
                wsH.getRow(rowNum).height = 28;
                [no, r.nama, r.nuptk, r.jabatan, r.volume, r.satuan, r.tarif, c.bruto, c.pajak, c.netto, no % 2 === 1 ? `${no}.` : '', no % 2 === 0 ? `${no}.` : ''].forEach((v, i) => {
                    const cell = wsH.getCell(rowNum, i + 1); cell.value = v; cell.font = { name: 'Times New Roman', size: 9.5 }; cell.border = thinBorder;
                    if ([6, 7, 8, 9].includes(i)) { cell.numFmt = '#,##0'; cell.alignment = { horizontal: 'right', vertical: 'middle' }; }
                    else if ([0, 2, 3, 4, 5].includes(i)) cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                    else if (i >= 10) cell.alignment = { horizontal: 'left', vertical: 'top' };
                    else cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
                });
            });
            const totRow = 5 + activeRecs.length;
            wsH.mergeCells(totRow, 1, totRow, 7); wsH.mergeCells(totRow, 11, totRow, 12);
            wsH.getCell(totRow, 1).value = 'JUMLAH'; wsH.getCell(totRow, 1).alignment = { horizontal: 'center' };
            wsH.getCell(totRow, 8).value = totals.bruto; wsH.getCell(totRow, 9).value = totals.pajak; wsH.getCell(totRow, 10).value = totals.netto;
            for (let c = 1; c <= 12; c++) { const cell = wsH.getCell(totRow, c); cell.font = { name: 'Times New Roman', size: 9.5, bold: true }; cell.border = thinBorder; if ([8, 9, 10].includes(c)) cell.numFmt = '#,##0'; }
            const terbRow = totRow + 1;
            wsH.mergeCells(terbRow, 1, terbRow, 12);
            wsH.getCell(terbRow, 1).value = `Terbilang: ${terbilangRp(totals.netto)}`;
            wsH.getCell(terbRow, 1).font = { name: 'Times New Roman', size: 9.5, italic: true, bold: true };

            const sigRow = terbRow + 2;
            wsH.mergeCells(sigRow + 1, 2, sigRow + 1, 4); wsH.getCell(sigRow + 1, 2).value = 'Mengetahui/Menyetujui'; wsH.getCell(sigRow + 1, 2).font = sigFont; wsH.getCell(sigRow + 1, 2).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 2, 2, sigRow + 2, 4); wsH.getCell(sigRow + 2, 2).value = 'Kepala Sekolah,'; wsH.getCell(sigRow + 2, 2).font = sigFont; wsH.getCell(sigRow + 2, 2).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow, 9, sigRow, 12); wsH.getCell(sigRow, 9).value = `${appState.school.kecamatan || '-'}, ${fmtDateId(tglDok)}`; wsH.getCell(sigRow, 9).font = sigFont; wsH.getCell(sigRow, 9).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 1, 9, sigRow + 1, 12); wsH.getCell(sigRow + 1, 9).value = `Dibayar Lunas Tgl. ${fmtDateId(tglLunas)}`; wsH.getCell(sigRow + 1, 9).font = sigFont; wsH.getCell(sigRow + 1, 9).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 2, 9, sigRow + 2, 12); wsH.getCell(sigRow + 2, 9).value = 'Bendahara BOS,'; wsH.getCell(sigRow + 2, 9).font = sigFont; wsH.getCell(sigRow + 2, 9).alignment = { horizontal: 'center' };
            wsH.getRow(sigRow + 3).height = 20; wsH.getRow(sigRow + 4).height = 20;
            wsH.mergeCells(sigRow + 5, 2, sigRow + 5, 4); wsH.getCell(sigRow + 5, 2).value = ks.nama; wsH.getCell(sigRow + 5, 2).font = sigUnd; wsH.getCell(sigRow + 5, 2).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 5, 9, sigRow + 5, 12); wsH.getCell(sigRow + 5, 9).value = bend.nama; wsH.getCell(sigRow + 5, 9).font = sigUnd; wsH.getCell(sigRow + 5, 9).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 6, 2, sigRow + 6, 4); wsH.getCell(sigRow + 6, 2).value = ks.nip; wsH.getCell(sigRow + 6, 2).font = sigBold; wsH.getCell(sigRow + 6, 2).alignment = { horizontal: 'center' };
            wsH.mergeCells(sigRow + 6, 9, sigRow + 6, 12); wsH.getCell(sigRow + 6, 9).value = bend.nip; wsH.getCell(sigRow + 6, 9).font = sigBold; wsH.getCell(sigRow + 6, 9).alignment = { horizontal: 'center' };
        }

        if (isEkskul) {
            const schedules = Array.isArray(activePer.schedules) ? activePer.schedules : [];
            const wsJ = wb.addWorksheet('JADWAL_KEHADIRAN', { views: [{ showGridLines: false }], pageSetup: { paperSize: paperCode, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
            wsJ.columns = [{ width: 5 }, { width: 13 }, { width: 11 }, { width: 14 }, { width: 20 }, { width: 24 }, { width: 34 }, { width: 10 }, { width: 11 }];
            wsJ.mergeCells('A1:I1'); wsJ.getCell('A1').value = `JADWAL & DAFTAR KEHADIRAN PEMBINA EKSTRAKURIKULER (${activePer?.bulanTahun || '-'}) - ${appState.school.sekolah}`; wsJ.getCell('A1').font = { name: 'Times New Roman', size: 12, bold: true }; wsJ.getCell('A1').alignment = { horizontal: 'center' };
            wsJ.mergeCells('A2:I2'); wsJ.getCell('A2').value = `No. BNU: ${activePer?.nomorBnu || '-'} | Kode Rekening: ${activePer?.kodeRekening || '-'} | Tgl. Lunas Bayar: ${fmtDateId(tglLunas)}`; wsJ.getCell('A2').font = { name: 'Times New Roman', size: 10, bold: true }; wsJ.getCell('A2').alignment = { horizontal: 'center' };
            ['No', 'Tanggal', 'Hari', 'Waktu', 'Bidang Ekskul', 'Nama Pembina', 'Materi / Uraian Kegiatan', 'Jml Siswa', 'Status'].forEach((h, i) => {
                const c = wsJ.getCell(4, i + 1); c.value = h; c.font = { name: 'Times New Roman', size: 9.5, bold: true }; c.fill = headerFill; c.border = thinBorder; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            });
            wsJ.getRow(4).height = 22;
            if (schedules.length === 0) {
                wsJ.mergeCells('A5:I5');
                const emptyCell = wsJ.getCell('A5');
                emptyCell.value = 'Belum ada jadwal kehadiran pembina pada periode ini.';
                emptyCell.font = { name: 'Times New Roman', size: 9.5, italic: true };
                emptyCell.alignment = { horizontal: 'center' };
                for (let col = 1; col <= 9; col++) wsJ.getCell(5, col).border = thinBorder;
            } else {
                schedules.forEach((s, idx) => {
                    const rowNum = 5 + idx;
                    wsJ.getRow(rowNum).height = 20;
                    [idx + 1, s.tanggal || '-', s.hari || fmtHariId(s.tanggal), s.waktu || '-', s.bidang || '-', s.pembinaNama || '-', s.materi || '-', Number(s.jumlahSiswa) || 0, s.status || 'Hadir'].forEach((v, i) => {
                        const cell = wsJ.getCell(rowNum, i + 1);
                        cell.value = v;
                        cell.font = { name: 'Times New Roman', size: 9.5 };
                        cell.border = thinBorder;
                        cell.alignment = { horizontal: [0, 1, 2, 3, 7, 8].includes(i) ? 'center' : 'left', vertical: 'middle', wrapText: true };
                    });
                });
                const sumRow = 5 + schedules.length;
                const hadirCnt = schedules.filter(s => (s.status || 'Hadir') === 'Hadir').length;
                const totalSiswa = schedules.reduce((acc, s) => acc + (Number(s.jumlahSiswa) || 0), 0);
                wsJ.mergeCells(sumRow, 1, sumRow, 7);
                wsJ.getCell(sumRow, 1).value = `REKAPITULASI (${schedules.length} Jadwal Pertemuan)`;
                wsJ.getCell(sumRow, 1).alignment = { horizontal: 'center' };
                wsJ.getCell(sumRow, 8).value = totalSiswa;
                wsJ.getCell(sumRow, 8).alignment = { horizontal: 'center' };
                wsJ.getCell(sumRow, 9).value = `${hadirCnt} Hadir`;
                wsJ.getCell(sumRow, 9).alignment = { horizontal: 'center' };
                for (let col = 1; col <= 9; col++) {
                    const cell = wsJ.getCell(sumRow, col);
                    cell.font = { name: 'Times New Roman', size: 9.5, bold: true };
                    cell.border = thinBorder;
                }
            }
        }

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${cfg.excelPrefix}_${(activePer?.nomorBnu || 'SPJ').replace(/[^a-zA-Z0-9_-]/g, '_')}_${(activePer?.bulanTahun || '2026').replace(/\s+/g, '_')}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast(`File Excel ${modeLabel} (.xlsx) berhasil diunduh!`, 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel: ' + err.message, 'error');
    }
}
