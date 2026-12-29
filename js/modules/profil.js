// ==================== PROFIL SEKOLAH, LOGO OFFSET & MASTER PEGAWAI ====================
function renderSchoolProfileFields() {
    const sc = appState.school;
    const setP = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setP('prof-instansi', sc.instansi);
    setP('prof-sekolah', sc.sekolah);
    setP('prof-npsn', sc.npsn);
    setP('prof-npwp', sc.npwp);
    setP('prof-telp', sc.telp);
    setP('prof-alamat', sc.alamat);
    setP('prof-alamat-surat', sc.alamatSurat);
    setP('prof-kecamatan', sc.kecamatan);
    setP('prof-kota', sc.kota);
    setP('prof-tahun', sc.tahun || '2026');
    setP('prof-sumber-dana', sc.sumberDana);
    setP('prof-kepsek-nama', sc.kepsekNama);
    setP('prof-kepsek-nip', sc.kepsekNip);
    setP('prof-bendahara-nama', sc.bendaharaNama);
    setP('prof-bendahara-nip', sc.bendaharaNip);

    updatePaperSelectControls();
    updateKepsekBadgeOnProfil();
    renderBendaharaPickDropdown();
    syncLogoOffsetControls();

    document.getElementById('prev-logo-kiri').innerHTML = sc.logoKiri ? `<img src="${sc.logoKiri}" class="w-full h-full object-contain">` : 'Kosong';
    document.getElementById('prev-logo-kanan').innerHTML = sc.logoKanan ? `<img src="${sc.logoKanan}" class="w-full h-full object-contain">` : 'Kosong';
}

function updateKepsekBadgeOnProfil() {
    const badge = document.getElementById('prof-auto-kepsek-badge');
    if (!badge) return;
    const found = appState.employees.find(e => (e.jabatan || '').trim().toUpperCase().includes('KEPALA SEKOLAH'));
    badge.textContent = found ? `${found.nama} (${fmtNip(found.nip)})` : 'Belum diatur di Pegawai';
}

function renderBendaharaPickDropdown() {
    const sel = document.getElementById('prof-bendahara-pick');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Pilih Pegawai --</option>' +
        appState.employees.map(e => `<option value="${esc(e.id)}" ${e.id === appState.school.bendaharaId ? 'selected' : ''}>${esc(e.nama)}</option>`).join('');
}

function selectBendaharaFromEmployee(empId) {
    if (!empId) return;
    const emp = appState.employees.find(e => e.id === empId);
    if (!emp) return;
    appState.school.bendaharaId = emp.id;
    appState.school.bendaharaNama = emp.nama;
    appState.school.bendaharaNip = emp.nip || '-';
    document.getElementById('prof-bendahara-nama').value = emp.nama;
    document.getElementById('prof-bendahara-nip').value = emp.nip || '-';
    saveState({ immediate: true });
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    renderKonsumsiActivePrintSheets();
    renderHonorActivePrintSheets();
    renderTransporActivePrintSheets();
    if (typeof renderRkas12PrintPreview === 'function') renderRkas12PrintPreview();
    toast(`Bendahara BOS diisi dari pegawai: ${emp.nama}.`, 'success');
}

function saveSchoolProfile() {
    const getP = (id, fallback = '') => document.getElementById(id)?.value ?? fallback;
    appState.school.instansi = getP('prof-instansi');
    appState.school.sekolah = getP('prof-sekolah');
    appState.school.npsn = getP('prof-npsn');
    appState.school.npwp = getP('prof-npwp', appState.school.npwp || '');
    appState.school.telp = getP('prof-telp', appState.school.telp || '');
    appState.school.alamat = getP('prof-alamat');
    appState.school.alamatSurat = getP('prof-alamat-surat', appState.school.alamatSurat || '');
    appState.school.kecamatan = getP('prof-kecamatan');
    appState.school.kota = getP('prof-kota');
    appState.school.tahun = getP('prof-tahun', '2026');
    appState.school.sumberDana = getP('prof-sumber-dana');
    appState.school.kepsekNama = getP('prof-kepsek-nama');
    appState.school.kepsekNip = getP('prof-kepsek-nip');
    appState.school.bendaharaNama = getP('prof-bendahara-nama');
    appState.school.bendaharaNip = getP('prof-bendahara-nip');
    saveState({ immediate: true });
    renderActiveTxToMainSheet();
    renderSpjActivePrintSheets();
    renderKonsumsiActivePrintSheets();
    renderHonorActivePrintSheets();
    renderTransporActivePrintSheets();
    if (typeof renderRkas12PrintPreview === 'function') renderRkas12PrintPreview();
    refreshDashboardStats();
}

function updateLogoOffset(val) {
    const num = Math.max(0, Math.min(22, parseInt(val, 10) || 0));
    appState.school.logoOffset = num;
    saveState({ immediate: true });
    syncLogoOffsetControls();
    renderKonsumsiActivePrintSheets();
    renderHonorActivePrintSheets();
    renderTransporActivePrintSheets();
}

function syncLogoOffsetControls() {
    const val = typeof appState.school.logoOffset === 'number' ? appState.school.logoOffset : 4;
    document.querySelectorAll('.logo-offset-slider').forEach(el => { el.value = val; });
    document.querySelectorAll('.logo-offset-label').forEach(el => { el.textContent = val + '%'; });
}

function handleLogoUpload(side, inp) {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
        compressLogoDataUrl(ev.target.result, (compressedUrl) => {
            if (side === 'kiri') appState.school.logoKiri = compressedUrl;
            else appState.school.logoKanan = compressedUrl;
            saveState({ immediate: true });
            renderSchoolProfileFields();
            renderKonsumsiActivePrintSheets();
            renderHonorActivePrintSheets();
            renderTransporActivePrintSheets();
            inp.value = '';
            toast(`Logo Kop ${side === 'kiri' ? 'Kiri' : 'Kanan'} terpasang!`, 'success');
        });
    };
    r.readAsDataURL(f);
}

function clearLogo(side) {
    if (side === 'kiri') appState.school.logoKiri = '';
    else appState.school.logoKanan = '';
    saveState({ immediate: true });
    renderSchoolProfileFields();
    renderKonsumsiActivePrintSheets();
    renderHonorActivePrintSheets();
    renderTransporActivePrintSheets();
}

function updatePaperSelectControls() {
    const sz = appState.paperSize || 'F4';
    ['spj-paper-size', 'konsumsi-paper-size', 'honor-paper-size', 'transpor-paper-size', 'maint-paper-size', 'kbatch-paper-size', 'hbatch-paper-size'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = sz;
    });
}

function updatePaperSize(sz) {
    if (!PAPER_DIMENSIONS[sz]) return;
    appState.paperSize = sz;
    saveState();
    updatePaperSelectControls();
    if (!document.getElementById('modal-konsumsi-batch')?.classList.contains('hidden')) refreshKonsumsiBatchPreview();
    if (!document.getElementById('modal-honor-batch')?.classList.contains('hidden')) refreshHonorBatchPreview();
    if (typeof renderMaintActivePrintSheets === 'function') renderMaintActivePrintSheets();
    toast(`Ukuran kertas cetak: ${(PAPER_DIMENSIONS[sz] || PAPER_DIMENSIONS.F4).label}.`, 'info');
}

function updateEmployeeField(idx, field, val) {
    const emp = appState.employees[idx];
    if (!emp) return;
    emp[field] = val;
    if (field === 'nip' && !String(emp.ttl || '').trim() && typeof extractBirthDateFromNipSimple === 'function') {
        const autoTtl = extractBirthDateFromNipSimple(val, appState.school?.kota || 'Bandung Barat');
        if (autoTtl) {
            emp.ttl = autoTtl;
            const ttlEl = document.getElementById(`emp-ttl-${idx}`);
            if (ttlEl) ttlEl.value = autoTtl;
        }
    }
    if (field === 'statusKepegawaian') {
        const selEl = document.getElementById(`emp-status-${idx}`);
        if (selEl) {
            selEl.className = val === 'Honorer'
                ? 'excel-cell-input text-center font-bold text-[#107c41] bg-emerald-50/70 cursor-pointer'
                : 'excel-cell-input text-center font-semibold text-slate-700 bg-white cursor-pointer';
        }
    }
    saveState({ immediate: true });
    if (field === 'nama' || field === 'nip' || field === 'jabatan') {
        updateKepsekBadgeOnProfil();
    }
    if (field === 'nama') {
        renderBendaharaPickDropdown();
    }
    if (typeof renderHonorActivePrintSheets === 'function') {
        renderHonorActivePrintSheets();
    }
}

function renderEmployeesTable() {
    const tbody = document.getElementById('employees-tbody');
    if (!tbody) return;
    const statusOpts = ['PNS', 'PPPK', 'PPPK PW', 'Honorer'];
    tbody.innerHTML = appState.employees.map((rawEmp, i) => {
        const e = typeof normalizeEmployeeRecord === 'function'
            ? normalizeEmployeeRecord(rawEmp, appState.school)
            : rawEmp;
        if (appState.employees[i] !== e) Object.assign(appState.employees[i], e);
        const st = e.statusKepegawaian || 'Honorer';
        const isHon = st === 'Honorer';
        const empKey = String(e.nama || '').replace(/\s+/g, ' ').trim().toUpperCase();
        const statusSelectClass = isHon
            ? 'excel-cell-input text-center font-bold text-[#107c41] bg-emerald-50/70 cursor-pointer'
            : 'excel-cell-input text-center font-semibold text-slate-700 bg-white cursor-pointer';
        return `
        <tr class="bg-white" data-emp-key="${esc(empKey)}">
            <td class="p-1 text-center"><input type="checkbox" ${e.hadir ? 'checked' : ''} onchange="appState.employees[${i}].hadir=this.checked; saveState(); renderKonsumsiActivePrintSheets();" class="w-4 h-4 accent-[#107c41] cursor-pointer"></td>
            <td class="p-1 text-center font-semibold text-slate-500">${i + 1}</td>
            <td class="p-0"><input type="text" value="${esc(e.nama)}" oninput="updateEmployeeField(${i}, 'nama', this.value)" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(e.nip)}" oninput="updateEmployeeField(${i}, 'nip', this.value)" class="excel-cell-input text-center font-mono text-[11px]"></td>
            <td class="p-0">
                <select id="emp-status-${i}" onchange="updateEmployeeField(${i}, 'statusKepegawaian', this.value)" class="${statusSelectClass}">
                    ${statusOpts.map(opt => `<option value="${opt}" ${st === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>
            </td>
            <td class="p-0"><input type="text" list="emp-jabatan-list" value="${esc(e.jabatan)}" oninput="updateEmployeeField(${i}, 'jabatan', this.value)" placeholder="GURU HONORER / OPS / PERPUS" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(e.golongan)}" oninput="updateEmployeeField(${i}, 'golongan', this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" id="emp-tugas-${i}" value="${esc(e.tugasMengajar || '')}" oninput="updateEmployeeField(${i}, 'tugasMengajar', this.value)" placeholder="Misal: Guru Kelas III" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" id="emp-ttl-${i}" value="${esc(e.ttl || '')}" oninput="updateEmployeeField(${i}, 'ttl', this.value)" placeholder="Bandung Barat, 14 Mei 1991" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" list="emp-pendidikan-list" id="emp-pend-${i}" value="${esc(e.pendidikan || '')}" oninput="updateEmployeeField(${i}, 'pendidikan', this.value)" placeholder="S1 / SMA" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" id="emp-alamat-${i}" value="${esc(e.alamat || '')}" oninput="updateEmployeeField(${i}, 'alamat', this.value)" placeholder="Kp. ... RT/RW ... Ds. ... Kec. ..." class="excel-cell-input"></td>
            <td class="p-1 text-center"><button type="button" onclick="appState.employees.splice(${i},1); saveState({ immediate: true }); renderEmployeesTable(); updateKepsekBadgeOnProfil(); renderBendaharaPickDropdown(); if(typeof renderHonorActivePrintSheets==='function') renderHonorActivePrintSheets();" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
}

function toggleAllEmployeesHadir(checked) {
    appState.employees.forEach(e => { e.hadir = checked; });
    saveState();
    renderEmployeesTable();
    renderKonsumsiActivePrintSheets();
    toast(checked ? 'Semua pegawai dicentang hadir.' : 'Semua centang hadir dikosongkan.', 'info');
}

function addEmployeeRow() {
    appState.employees.push({
        id: 'emp-' + Date.now(),
        nama: 'NAMA PEGAWAI BARU',
        nip: '-',
        jabatan: 'GURU HONORER',
        golongan: '-',
        statusKepegawaian: 'Honorer',
        tugasMengajar: '',
        ttl: '',
        pendidikan: 'S1',
        alamat: '',
        hadir: true
    });
    saveState({ immediate: true });
    renderEmployeesTable();
    renderBendaharaPickDropdown();
    if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
}

function syncHonorerFromDaftarHonorToEmployees() {
    const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toUpperCase();
    const existingKeys = new Set((appState.employees || []).map(e => norm(e?.nama)));
    const candidateMap = new Map();
    const pushRec = (r) => {
        const nama = String(r?.nama || '').replace(/\s+/g, ' ').trim();
        const key = norm(nama);
        if (!key || key === 'NAMA PENERIMA BARU' || existingKeys.has(key) || candidateMap.has(key)) return;
        const nuptk = String(r?.nuptk || '-').trim() || '-';
        const status = typeof inferEmployeeStatusKepegawaian === 'function'
            ? inferEmployeeStatusKepegawaian({ nip: nuptk, golongan: '-', jabatan: r?.jabatan || '' })
            : 'Honorer';
        if (status !== 'Honorer') return;
        const rawJab = String(r?.jabatan || 'GURU HONORER').trim();
        const role = typeof classifyEligibleHonorerRole === 'function'
            ? classifyEligibleHonorerRole(rawJab, 'Honorer', '')
            : 'guru';
        if (!role) return;
        const cleanJab = (role === 'perpus') ? 'TENAGA PERPUSTAKAAN'
            : (role === 'ops') ? 'OPERATOR SEKOLAH (OPS)'
                : (role === 'penjaga') ? 'PENJAGA SEKOLAH'
                    : (/GURU/i.test(rawJab) && !/TENDIK/i.test(rawJab) ? rawJab : 'GURU HONORER');
        candidateMap.set(key, {
            id: 'emp-hon-' + Date.now() + '-' + candidateMap.size,
            nama,
            nip: nuptk,
            jabatan: cleanJab,
            golongan: '-',
            statusKepegawaian: 'Honorer',
            tugasMengajar: role === 'ops' ? 'Operator Sekolah (OPS)' : (role === 'perpus' ? 'Tenaga Perpustakaan' : (role === 'penjaga' ? 'Penjaga Sekolah' : '')),
            ttl: '',
            pendidikan: typeof inferEmployeePendidikanDefault === 'function' ? (inferEmployeePendidikanDefault({ nama }) || 'S1') : 'S1',
            alamat: '',
            hadir: true
        });
    };
    (Array.isArray(appState.honorPeriods) ? appState.honorPeriods : []).forEach(p => {
        (Array.isArray(p?.recipients) ? p.recipients : []).forEach(pushRec);
    });
    (Array.isArray(appState.honorRecipients) ? appState.honorRecipients : []).forEach(pushRec);

    const added = Array.from(candidateMap.values());
    if (!added.length) {
        toast('Semua penerima Honorer di Daftar Honor sudah tercatat di Master Pegawai.', 'info');
        return;
    }
    appState.employees = appState.employees.concat(added);
    saveState({ immediate: true });
    renderEmployeesTable();
    renderBendaharaPickDropdown();
    if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
    toast(`${added.length} penerima Honorer dari Daftar Honor ditambahkan ke Master Pegawai. Silakan lengkapi TTL, Tugas/Kelas, Pendidikan & Alamat.`, 'success');
}

function openImportEmployeesModal() {
    document.getElementById('import-emp-paste').value = '';
    const fi = document.getElementById('import-emp-file');
    if (fi) fi.value = '';
    document.getElementById('modal-import-employees').classList.remove('hidden');
}

function downloadEmployeeTemplate() {
    if (typeof XLSX === 'undefined') { toast('Library Excel belum siap.', 'error'); return; }
    const ws = XLSX.utils.aoa_to_sheet([
        ['Nama Lengkap & Gelar', 'NIP / NUPTK', 'Jabatan', 'Gol. / Ruang', 'Status (PNS/PPPK/PPPK PW/Honorer)', 'Tugas / Mengajar Kelas', 'Tempat, Tgl Lahir', 'Pendidikan', 'Alamat Lengkap'],
        ['BUDI SANTOSO, S.Pd', '198501012010011001', 'GURU', 'III/c', 'PNS', 'Guru Kelas VI', 'Bandung Barat, 01 Januari 1985', 'S1', 'Kp. Contoh RT 01/02'],
        ['IIS GANTINI, S.Pd', '-', 'GURU HONORER', '-', 'Honorer', 'Guru Kelas III', 'Bandung Barat, 14 Mei 1991', 'S1', 'Kp. Warungjati RT 04/06 Kec. Cikalongwetan'],
        ['LABIB AL FATA SALAM', '-', 'OPERATOR SEKOLAH (OPS)', '-', 'Honorer', 'Operator Sekolah (OPS)', 'Bandung Barat, 10 Maret 1998', 'S1', 'Kec. Cikalongwetan Kab. Bandung Barat']
    ]);
    ws['!cols'] = [{ wch: 28 }, { wch: 22 }, { wch: 24 }, { wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 28 }, { wch: 12 }, { wch: 36 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Guru');
    XLSX.writeFile(wb, 'Template_Impor_Guru.xlsx');
}

function applyImportedEmployees(rows) {
    const valid = rows.filter(r => r.nama && r.nama.trim().length > 0);
    if (!valid.length) { toast('Tidak ada data nama guru valid ditemukan.', 'error'); return; }
    const mode = document.querySelector('input[name="import-emp-mode"]:checked')?.value || 'append';
    const mapped = valid.map((r, idx) => {
        const base = {
            id: 'emp-' + Date.now() + '-' + idx,
            nama: r.nama.trim(),
            nip: (r.nip || '-').trim() || '-',
            jabatan: (r.jabatan || 'GURU').trim().toUpperCase(),
            golongan: (r.golongan || '-').trim() || '-',
            statusKepegawaian: (r.statusKepegawaian || '').trim(),
            tugasMengajar: (r.tugasMengajar || '').trim(),
            ttl: (r.ttl || '').trim(),
            pendidikan: (r.pendidikan || '').trim(),
            alamat: (r.alamat || '').trim(),
            hadir: true
        };
        return typeof normalizeEmployeeRecord === 'function' ? normalizeEmployeeRecord(base, appState.school) : base;
    });
    if (mode === 'replace') appState.employees = mapped;
    else appState.employees = appState.employees.concat(mapped);
    saveState({ immediate: true });
    closeModal('modal-import-employees');
    renderEmployeesTable();
    updateKepsekBadgeOnProfil();
    renderBendaharaPickDropdown();
    if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
    toast(`${mapped.length} data guru/pegawai berhasil diimpor!`, 'success');
}

function handleEmployeeExcelFile(inp) {
    const f = inp.files && inp.files[0];
    if (!f || typeof XLSX === 'undefined') return;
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
                if (idx === 0 && (j.includes('nama') || j.includes('nip') || j.includes('jabatan'))) return;
                const off = /^\d+$/.test(cells[0]) && cells[1] ? 1 : 0;
                parsed.push({
                    nama: cells[off] || '',
                    nip: cells[off + 1] || '-',
                    jabatan: cells[off + 2] || 'GURU',
                    golongan: cells[off + 3] || '-',
                    statusKepegawaian: cells[off + 4] || '',
                    tugasMengajar: cells[off + 5] || '',
                    ttl: cells[off + 6] || '',
                    pendidikan: cells[off + 7] || '',
                    alamat: cells[off + 8] || ''
                });
            });
            applyImportedEmployees(parsed);
        } catch (err) { toast('Gagal membaca file Excel: ' + err.message, 'error'); }
    };
    r.readAsArrayBuffer(f);
}

function processPasteEmployees() {
    const raw = (document.getElementById('import-emp-paste')?.value || '').trim();
    if (!raw) { toast('Tempel daftar guru terlebih dahulu.', 'error'); return; }
    const parsed = [];
    raw.split(/\r?\n/).filter(l => l.trim()).forEach((line, idx) => {
        const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
        const cols = line.split(sep).map(c => c.trim());
        const j = cols.join(' ').toLowerCase();
        if (idx === 0 && j.includes('nama') && (j.includes('nip') || j.includes('jabatan'))) return;
        const off = /^\d+$/.test(cols[0]) && cols[1] ? 1 : 0;
        parsed.push({
            nama: cols[off] || '',
            nip: cols[off + 1] || '-',
            jabatan: cols[off + 2] || 'GURU',
            golongan: cols[off + 3] || '-',
            statusKepegawaian: cols[off + 4] || '',
            tugasMengajar: cols[off + 5] || '',
            ttl: cols[off + 6] || '',
            pendidikan: cols[off + 7] || '',
            alamat: cols[off + 8] || ''
        });
    });
    applyImportedEmployees(parsed);
}
