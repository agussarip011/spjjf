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
    saveState();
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
    saveState();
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
    saveState();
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
            saveState();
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
    saveState();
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

function renderEmployeesTable() {
    document.getElementById('employees-tbody').innerHTML = appState.employees.map((e, i) => `
        <tr class="bg-white">
            <td class="p-1 text-center"><input type="checkbox" ${e.hadir ? 'checked' : ''} onchange="appState.employees[${i}].hadir=this.checked; saveState(); renderKonsumsiActivePrintSheets();" class="w-4 h-4 accent-[#107c41] cursor-pointer"></td>
            <td class="p-1 text-center font-semibold text-slate-500">${i + 1}</td>
            <td class="p-0"><input type="text" value="${esc(e.nama)}" oninput="appState.employees[${i}].nama=this.value; saveState(); updateKepsekBadgeOnProfil(); renderBendaharaPickDropdown();" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(e.nip)}" oninput="appState.employees[${i}].nip=this.value; saveState(); updateKepsekBadgeOnProfil();" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(e.jabatan)}" oninput="appState.employees[${i}].jabatan=this.value; saveState(); updateKepsekBadgeOnProfil();" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(e.golongan)}" oninput="appState.employees[${i}].golongan=this.value; saveState();" class="excel-cell-input text-center"></td>
            <td class="p-1 text-center"><button type="button" onclick="appState.employees.splice(${i},1); saveState(); renderEmployeesTable(); updateKepsekBadgeOnProfil(); renderBendaharaPickDropdown();" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`).join('');
}

function toggleAllEmployeesHadir(checked) {
    appState.employees.forEach(e => { e.hadir = checked; });
    saveState();
    renderEmployeesTable();
    renderKonsumsiActivePrintSheets();
    toast(checked ? 'Semua pegawai dicentang hadir.' : 'Semua centang hadir dikosongkan.', 'info');
}

function addEmployeeRow() {
    appState.employees.push({ id: 'emp-' + Date.now(), nama: 'NAMA GURU BARU', nip: '-', jabatan: 'GURU', golongan: '-', hadir: true });
    saveState();
    renderEmployeesTable();
    renderBendaharaPickDropdown();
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
        ['Nama Lengkap & Gelar', 'NIP / NUPTK', 'Jabatan', 'Gol. / Ruang'],
        ['BUDI SANTOSO, S.Pd', '198501012010011001', 'GURU', 'III/c'],
        ['SITI AMINAH, S.Pd', '199005122022212005', 'GURU', 'PPPK/IX']
    ]);
    ws['!cols'] = [{ wch: 30 }, { wch: 24 }, { wch: 18 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Guru');
    XLSX.writeFile(wb, 'Template_Impor_Guru.xlsx');
}

function applyImportedEmployees(rows) {
    const valid = rows.filter(r => r.nama && r.nama.trim().length > 0);
    if (!valid.length) { toast('Tidak ada data nama guru valid ditemukan.', 'error'); return; }
    const mode = document.querySelector('input[name="import-emp-mode"]:checked')?.value || 'append';
    const mapped = valid.map((r, idx) => ({
        id: 'emp-' + Date.now() + '-' + idx,
        nama: r.nama.trim(),
        nip: (r.nip || '-').trim() || '-',
        jabatan: (r.jabatan || 'GURU').trim().toUpperCase(),
        golongan: (r.golongan || '-').trim() || '-',
        hadir: true
    }));
    if (mode === 'replace') appState.employees = mapped;
    else appState.employees = appState.employees.concat(mapped);
    saveState();
    closeModal('modal-import-employees');
    renderEmployeesTable();
    updateKepsekBadgeOnProfil();
    renderBendaharaPickDropdown();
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
                parsed.push({ nama: cells[off] || '', nip: cells[off + 1] || '-', jabatan: cells[off + 2] || 'GURU', golongan: cells[off + 3] || '-' });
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
        parsed.push({ nama: cols[off] || '', nip: cols[off + 1] || '-', jabatan: cols[off + 2] || 'GURU', golongan: cols[off + 3] || '-' });
    });
    applyImportedEmployees(parsed);
}
