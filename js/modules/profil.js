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

function _refreshAllViewsAfterEmployeeChange() {
    updateKepsekBadgeOnProfil();
    renderBendaharaPickDropdown();
    if (typeof renderActiveTxToMainSheet === 'function') renderActiveTxToMainSheet();
    if (typeof renderSpjActivePrintSheets === 'function') renderSpjActivePrintSheets();
    if (typeof renderKonsumsiTable === 'function') renderKonsumsiTable();
    if (typeof renderKonsumsiActivePrintSheets === 'function') renderKonsumsiActivePrintSheets();
    if (typeof renderHonorPeriodsTable === 'function') renderHonorPeriodsTable();
    if (typeof renderHonorRecipientsTable === 'function') renderHonorRecipientsTable();
    if (typeof renderEkskulEmpPickDropdown === 'function') renderEkskulEmpPickDropdown();
    if (typeof renderEkskulPeriodsTable === 'function') renderEkskulPeriodsTable();
    if (typeof renderEkskulRecipientsTable === 'function') renderEkskulRecipientsTable();
    if (typeof renderEkskulScheduleTable === 'function') renderEkskulScheduleTable();
    if (typeof renderKuotaEmpPickDropdown === 'function') renderKuotaEmpPickDropdown();
    if (typeof renderKuotaPeriodsTable === 'function') renderKuotaPeriodsTable();
    if (typeof renderKuotaRecipientsTable === 'function') renderKuotaRecipientsTable();
    if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
    if (typeof renderTransporTable === 'function') renderTransporTable();
    if (typeof renderActiveTransporToMaster === 'function') renderActiveTransporToMaster();
    if (typeof renderTransporActivePrintSheets === 'function') renderTransporActivePrintSheets();
    if (typeof renderRekapPajakPreviewOnly === 'function') renderRekapPajakPreviewOnly();
    if (typeof renderRkas12PrintPreview === 'function') renderRkas12PrintPreview();
    if (typeof renderBukuPembantuView === 'function') renderBukuPembantuView();
    if (typeof refreshDashboardStats === 'function') refreshDashboardStats();
}

function selectBendaharaFromEmployee(empId) {
    if (!empId) return;
    const emp = appState.employees.find(e => e.id === empId);
    if (!emp) return;
    const prevBend = String(appState.school.bendaharaNama || '').trim();
    appState.school.bendaharaId = emp.id;
    appState.school.bendaharaNama = emp.nama;
    appState.school.bendaharaNip = emp.nip || '-';
    document.getElementById('prof-bendahara-nama').value = emp.nama;
    document.getElementById('prof-bendahara-nip').value = emp.nip || '-';
    if (typeof syncAllModulesWithMasterEmployees === 'function') {
        const renameMap = (prevBend && prevBend !== emp.nama) ? { [prevBend]: emp.nama } : null;
        syncAllModulesWithMasterEmployees({ source: 'school_profile', renameMap });
    }
    saveState({ immediate: true });
    _refreshAllViewsAfterEmployeeChange();
    toast(`Bendahara BOS diisi dari pegawai: ${emp.nama}.`, 'success');
}

function saveSchoolProfile() {
    const getP = (id, fallback = '') => document.getElementById(id)?.value ?? fallback;
    const prevYear = String(appState.school.tahun || '2026').trim();
    const prevKepsek = String(appState.school.kepsekNama || '').trim();
    const prevBend = String(appState.school.bendaharaNama || '').trim();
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
    const renameMap = {};
    if (prevKepsek && appState.school.kepsekNama && prevKepsek !== appState.school.kepsekNama) renameMap[prevKepsek] = appState.school.kepsekNama;
    if (prevBend && appState.school.bendaharaNama && prevBend !== appState.school.bendaharaNama) renameMap[prevBend] = appState.school.bendaharaNama;
    if (typeof syncAllModulesWithMasterEmployees === 'function') {
        syncAllModulesWithMasterEmployees({ source: 'school_profile', renameMap });
    } else {
        if (typeof ensureHonorSkConfig === 'function') ensureHonorSkConfig();
        if (typeof sanitizeMeetingNotulisIds === 'function') sanitizeMeetingNotulisIds();
    }
    saveState({ immediate: true });
    renderEmployeesTable();
    _refreshAllViewsAfterEmployeeChange();
    if (typeof renderCalendarApiStatusBadge === 'function') renderCalendarApiStatusBadge();
    const nextYear = parseInt(String(appState.school.tahun || '').slice(0, 4), 10);
    if (Number.isFinite(nextYear) && (String(nextYear) !== prevYear) && typeof ensureCalendarYearsSynced === 'function') {
        ensureCalendarYearsSynced([nextYear], { background: true }).catch(() => {});
    }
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
    const prevNama = String(emp.nama || '').trim();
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
    const renameMap = (field === 'nama' && prevNama && String(val || '').trim() && prevNama !== String(val || '').trim())
        ? { [prevNama]: String(val || '').trim() }
        : null;
    if (typeof syncAllModulesWithMasterEmployees === 'function') {
        syncAllModulesWithMasterEmployees({ source: 'employee_edit', editedEmp: emp, renameMap });
    } else if (typeof ensureHonorSkConfig === 'function') {
        ensureHonorSkConfig();
    }
    saveState({ immediate: true });
    _refreshAllViewsAfterEmployeeChange();
}

function deleteEmployeeRow(idx) {
    const removed = appState.employees[idx];
    const removedNames = removed && removed.nama ? [removed.nama] : [];
    appState.employees.splice(idx, 1);
    if (typeof syncAllModulesWithMasterEmployees === 'function') {
        syncAllModulesWithMasterEmployees({ source: 'employee_delete', removedNames });
    } else if (typeof ensureHonorSkConfig === 'function') {
        ensureHonorSkConfig();
    }
    commitEmployeeNotulisSync();
    saveState({ immediate: true });
    renderEmployeesTable();
    _refreshAllViewsAfterEmployeeChange();
}

function commitEmployeeNotulisSync() {
    if (typeof sanitizeMeetingNotulisIds === 'function' && sanitizeMeetingNotulisIds() > 0) {
        saveState({ immediate: true });
        if (typeof renderKonsumsiTable === 'function') renderKonsumsiTable();
        if (typeof renderKonsumsiActivePrintSheets === 'function') renderKonsumsiActivePrintSheets();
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
            <td class="p-0"><input type="text" value="${esc(e.nama)}" oninput="updateEmployeeField(${i}, 'nama', this.value)" onchange="commitEmployeeNotulisSync()" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(e.nip)}" oninput="updateEmployeeField(${i}, 'nip', this.value)" onchange="commitEmployeeNotulisSync()" class="excel-cell-input text-center font-mono text-[11px]"></td>
            <td class="p-0">
                <select id="emp-status-${i}" onchange="updateEmployeeField(${i}, 'statusKepegawaian', this.value)" class="${statusSelectClass}">
                    ${statusOpts.map(opt => `<option value="${opt}" ${st === opt ? 'selected' : ''}>${opt}</option>`).join('')}
                </select>
            </td>
            <td class="p-0"><input type="text" list="emp-jabatan-list" value="${esc(e.jabatan)}" oninput="updateEmployeeField(${i}, 'jabatan', this.value)" onchange="commitEmployeeNotulisSync()" placeholder="GURU HONORER / OPS / PERPUS" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(e.golongan)}" oninput="updateEmployeeField(${i}, 'golongan', this.value)" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" id="emp-tugas-${i}" value="${esc(e.tugasMengajar || '')}" oninput="updateEmployeeField(${i}, 'tugasMengajar', this.value)" placeholder="Misal: Guru Kelas III" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" id="emp-ttl-${i}" value="${esc(e.ttl || '')}" oninput="updateEmployeeField(${i}, 'ttl', this.value)" placeholder="Bandung Barat, 14 Mei 1991" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" list="emp-pendidikan-list" id="emp-pend-${i}" value="${esc(e.pendidikan || '')}" oninput="updateEmployeeField(${i}, 'pendidikan', this.value)" placeholder="S1 / SMA" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" id="emp-alamat-${i}" value="${esc(e.alamat || '')}" oninput="updateEmployeeField(${i}, 'alamat', this.value)" placeholder="Kp. ... RT/RW ... Ds. ... Kec. ..." class="excel-cell-input"></td>
            <td class="p-1 text-center"><button type="button" onclick="deleteEmployeeRow(${i})" class="text-rose-600 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button></td>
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

// ==================== IMPOR PINTAR DATA GURU & TENDIK DAPODIK (EXCEL / PASTE) ====================
let _stagedEmpImport = { files: [], rows: [], schoolName: '' };

function _cleanDapodikCell(val) {
    if (val === null || val === undefined) return '';
    return String(val).replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
}

function _cleanDapodikIdNum(val) {
    const raw = _cleanDapodikCell(val).replace(/^'+/, '');
    if (!raw || raw === '-' || /^0+$/.test(raw)) return '';
    // Hindari akhiran .0 jika berasal dari format numerik Excel
    const noDec = raw.replace(/\.0+$/, '');
    const digits = noDec.replace(/\D+/g, '');
    if (digits.length >= 12 && digits.length <= 20 && /^[\d\s.\-]+$/.test(noDec)) {
        return digits;
    }
    return noDec;
}

function _titleCaseIndoText(str) {
    const clean = _cleanDapodikCell(str);
    if (!clean) return '';
    const keepUpper = new Set(['RT', 'RW', 'BTN', 'SD', 'SDN', 'SMP', 'SMPN', 'SMA', 'SMK', 'DKI', 'DIY', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'BOSP', 'BOS', 'OPS', 'TAS', 'PAI', 'PJOK']);
    return clean.split(/\s+/).map((tok) => {
        const bare = tok.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (keepUpper.has(bare)) {
            return tok.replace(/[A-Za-z]+/g, m => m.toUpperCase());
        }
        if (/^(KP|DS|KEC|KAB|KEL|JL|NO|GG|BLOK)\.?$/i.test(tok)) {
            const word = tok.replace(/\.$/, '');
            const titled = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
            return tok.endsWith('.') ? `${titled}.` : titled;
        }
        return tok.replace(/[A-Za-zÀ-ÿ]+/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
    }).join(' ');
}

function _formatDapodikBirthDate(tglRaw) {
    if (tglRaw === null || tglRaw === undefined || tglRaw === '') return '';
    const bulanArr = typeof NAMA_BULAN !== 'undefined'
        ? NAMA_BULAN
        : ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

    let y = 0, m = 0, d = 0;
    if (tglRaw instanceof Date && !isNaN(tglRaw.getTime())) {
        y = tglRaw.getFullYear();
        m = tglRaw.getMonth() + 1;
        d = tglRaw.getDate();
    } else if (typeof tglRaw === 'number' && tglRaw > 10000 && tglRaw < 70000) {
        const utcMs = Math.round((tglRaw - 25569) * 86400 * 1000);
        const dt = new Date(utcMs);
        if (!isNaN(dt.getTime())) {
            y = dt.getUTCFullYear();
            m = dt.getUTCMonth() + 1;
            d = dt.getUTCDate();
        }
    } else {
        const s = _cleanDapodikCell(tglRaw);
        if (/^\d{5}$/.test(s)) {
            const num = parseInt(s, 10);
            if (num > 10000 && num < 70000) {
                const dt = new Date(Math.round((num - 25569) * 86400 * 1000));
                if (!isNaN(dt.getTime())) {
                    y = dt.getUTCFullYear();
                    m = dt.getUTCMonth() + 1;
                    d = dt.getUTCDate();
                }
            }
        }
        if (!y) {
            const iso = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
            if (iso) {
                y = parseInt(iso[1], 10);
                m = parseInt(iso[2], 10);
                d = parseInt(iso[3], 10);
            } else {
                const dmy = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
                if (dmy) {
                    d = parseInt(dmy[1], 10);
                    m = parseInt(dmy[2], 10);
                    y = parseInt(dmy[3], 10);
                } else {
                    const shortY = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{2})$/);
                    if (shortY) {
                        const a = parseInt(shortY[1], 10);
                        const b = parseInt(shortY[2], 10);
                        const yy = parseInt(shortY[3], 10);
                        y = yy >= 30 ? (1900 + yy) : (2000 + yy);
                        if (a > 12) { d = a; m = b; } else if (b > 12) { m = a; d = b; } else { d = a; m = b; }
                    } else {
                        return s;
                    }
                }
            }
        }
    }
    if (y >= 1935 && y <= 2020 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${String(d).padStart(2, '0')} ${bulanArr[m - 1] || String(m).padStart(2, '0')} ${y}`;
    }
    return _cleanDapodikCell(tglRaw);
}

function _composeDapodikTtl(tempatRaw, tglRaw) {
    const tempat = _titleCaseIndoText(tempatRaw);
    const tgl = _formatDapodikBirthDate(tglRaw);
    if (tempat && tgl) return `${tempat}, ${tgl}`;
    return tempat || tgl || '';
}

function _composeDapodikAddress(parts) {
    const jalanRaw = _cleanDapodikCell(parts.alamatJalan);
    const rtRaw = _cleanDapodikCell(parts.rt).replace(/^0+(\d)/, '$1');
    const rwRaw = _cleanDapodikCell(parts.rw).replace(/^0+(\d)/, '$1');
    const dusunRaw = _cleanDapodikCell(parts.namaDusun);
    const desaRaw = _cleanDapodikCell(parts.desaKelurahan);
    const kecRaw = _cleanDapodikCell(parts.kecamatan);
    const kodePosRaw = _cleanDapodikCell(parts.kodePos).replace(/\.0+$/, '');

    const segs = [];
    let jalanFormatted = _titleCaseIndoText(jalanRaw);
    if (jalanFormatted) {
        const hasRtInJalan = /\bRT\.?\s*\d/i.test(jalanFormatted);
        if (!hasRtInJalan && (rtRaw || rwRaw)) {
            const rtStr = rtRaw ? `RT ${rtRaw.padStart(2, '0')}` : '';
            const rwStr = rwRaw ? `RW ${rwRaw.padStart(2, '0')}` : '';
            const rtrw = [rtStr, rwStr].filter(Boolean).join('/');
            if (rtrw) jalanFormatted = `${jalanFormatted} ${rtrw}`;
        }
        segs.push(jalanFormatted);
    } else if (rtRaw || rwRaw) {
        const rtStr = rtRaw ? `RT ${rtRaw.padStart(2, '0')}` : '';
        const rwStr = rwRaw ? `RW ${rwRaw.padStart(2, '0')}` : '';
        const rtrw = [rtStr, rwStr].filter(Boolean).join('/');
        if (rtrw) segs.push(rtrw);
    }

    // Tambahkan Dusun hanya jika bermakna (bukan sekadar "I"/"1") dan belum tercantum di Alamat Jalan
    if (dusunRaw && !/^[IVX0-9]{1,3}$/i.test(dusunRaw)) {
        const normJalan = jalanRaw.toLowerCase().replace(/[^a-z0-9]/g, '');
        const normDusun = dusunRaw.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (normDusun && (!normJalan || !normJalan.includes(normDusun))) {
            segs.push(_titleCaseIndoText(dusunRaw));
        }
    }

    if (desaRaw) {
        const desaTitled = _titleCaseIndoText(desaRaw);
        const alreadyPrefixed = /^(Desa|Ds\.|Kel\.|Kelurahan)\b/i.test(desaTitled);
        segs.push(alreadyPrefixed ? desaTitled : `Ds. ${desaTitled}`);
    }

    if (kecRaw) {
        const kecBare = kecRaw.replace(/^(Kecamatan|Kec\.?)\s+/i, '').trim();
        if (kecBare) segs.push(`Kec. ${_titleCaseIndoText(kecBare)}`);
    }

    let joined = segs.join(', ');
    if (kodePosRaw && /^\d{5}$/.test(kodePosRaw)) {
        joined = joined ? `${joined} ${kodePosRaw}` : kodePosRaw;
    }
    return joined;
}

function _mapDapodikStatusKepegawaian(rawStatus, golongan, nip) {
    const up = _cleanDapodikCell(rawStatus).toUpperCase();
    if (/PARUH\s*WAKTU|PPPK\s*PW/.test(up)) return 'PPPK PW';
    if (/\b(PPPK|P3K)\b/.test(up)) return 'PPPK';
    if (/\b(PNS|CPNS|PEGAWAI\s*NEGERI)\b/.test(up)) return 'PNS';
    if (/HONOR|GTY|PTY|GTT|PTT|KONTRAK|TIDAK\s*TETAP/.test(up)) return 'Honorer';
    return typeof inferEmployeeStatusKepegawaian === 'function'
        ? inferEmployeeStatusKepegawaian({ statusKepegawaian: rawStatus, golongan, nip })
        : 'Honorer';
}

function _detectDapodikRoleAndJabatan(jenisPtkRaw, tugasTambahanRaw, statusKepegawaian, fileKind = 'guru') {
    const jenisPtk = _cleanDapodikCell(jenisPtkRaw);
    const tugasTambahan = _cleanDapodikCell(tugasTambahanRaw);
    const jenisUp = jenisPtk.toUpperCase();
    const tugasUp = tugasTambahan.toUpperCase();
    const isTendikPtk = /TENDIK|TENAGA\s*KEPENDIDIKAN/.test(jenisUp);
    const isGuruPtk = !isTendikPtk && /\b(GURU|PENDIDIK)\b/.test(jenisUp);

    // 1. Kepala Sekolah (bisa masuk di Daftar Tendik maupun Daftar Guru lewat Tugas Tambahan / Jenis PTK!)
    if (/\b(PLT\.?|PLH\.?)\s*KEPALA\s*SEKOLAH\b/.test(tugasUp) || /\b(PLT\.?|PLH\.?)\s*KEPALA\s*SEKOLAH\b/.test(jenisUp)) {
        return { jabatan: 'PLT. KEPALA SEKOLAH', tugasMengajar: 'Plt. Kepala Sekolah', isKepsek: true, isBendahara: false, isGenericRole: false };
    }
    if (/KEPALA\s*SEKOLAH/.test(tugasUp) || /KEPALA\s*SEKOLAH/.test(jenisUp)) {
        return { jabatan: 'KEPALA SEKOLAH', tugasMengajar: 'Kepala Sekolah', isKepsek: true, isBendahara: false, isGenericRole: false };
    }

    // 2. Bendahara BOS / BOP (lewat Tugas Tambahan)
    if (/\bBENDAHARA\b/.test(tugasUp) || /\bBENDAHARA\b/.test(jenisUp)) {
        return {
            jabatan: isGuruPtk ? 'GURU / BENDAHARA' : 'BENDAHARA BOS',
            tugasMengajar: tugasTambahan || (isGuruPtk ? 'Guru / Bendahara BOS' : 'Bendahara BOS'),
            isKepsek: false,
            isBendahara: true,
            isGenericRole: false
        };
    }

    // 3. Perpustakaan
    if (/PERPUSTAKAAN|PUSTAKAWAN/.test(tugasUp) || /PERPUSTAKAAN|PUSTAKAWAN/.test(jenisUp)) {
        return { jabatan: 'TENAGA PERPUSTAKAAN', tugasMengajar: 'Tenaga Perpustakaan', isKepsek: false, isBendahara: false, isGenericRole: false };
    }

    // 4. Penjaga Sekolah / Kebersihan / Keamanan
    if (/PENJAGA|KEBERSIHAN|KEAMANAN|PESURUH|CARAKA/.test(tugasUp) || /PENJAGA|KEBERSIHAN|KEAMANAN|PESURUH|CARAKA/.test(jenisUp)) {
        return { jabatan: 'PENJAGA SEKOLAH', tugasMengajar: 'Penjaga Sekolah', isKepsek: false, isBendahara: false, isGenericRole: false };
    }

    // 5. Operator Sekolah (OPS) / TAS / Tata Usaha
    if (/OPERATOR|\bOPS\b|TENAGA\s*ADMINISTRASI|\bTAS\b|TATA\s*USAHA/.test(tugasUp) || /OPERATOR|\bOPS\b|TENAGA\s*ADMINISTRASI|\bTAS\b|TATA\s*USAHA/.test(jenisUp)) {
        return {
            jabatan: isGuruPtk ? 'GURU / OPERATOR SEKOLAH' : 'OPERATOR SEKOLAH (OPS)',
            tugasMengajar: tugasTambahan || 'Operator Sekolah (OPS)',
            isKepsek: false,
            isBendahara: false,
            isGenericRole: false
        };
    }

    // 6. Guru (PNS / PPPK / PPPK PW / Honorer)
    if (isGuruPtk || (fileKind === 'guru' && !/TENDIK|TENAGA\s*KEPENDIDIKAN/.test(jenisUp))) {
        const specificJenis = (jenisPtk && !/^guru$/i.test(jenisPtk)) ? jenisPtk : '';
        return {
            jabatan: statusKepegawaian === 'Honorer' ? 'GURU HONORER' : 'GURU',
            tugasMengajar: tugasTambahan || specificJenis,
            isKepsek: false,
            isBendahara: false,
            isGenericRole: true
        };
    }

    // 7. Tenaga Kependidikan umum
    return {
        jabatan: 'TENDIK',
        tugasMengajar: tugasTambahan || '',
        isKepsek: false,
        isBendahara: false,
        isGenericRole: true
    };
}

function _stripNameGelarForMatch(nama) {
    let s = _cleanDapodikCell(nama);
    if (!s) return '';
    // Ambil bagian sebelum koma pertama (gelar belakang umumnya setelah koma, mis. ", S.Pd")
    s = s.split(',')[0];
    // Hapus gelar depan umum
    s = s.replace(/^(?:PROF\.?|DR\.?|DRS\.?|DRA\.?|IR\.?|H\.?|HJ\.?|UST\.?)\s+/gi, '');
    // Hapus gelar belakang tanpa koma
    s = s.replace(/\s+(?:S\.?PD\.?(?:I|SD)?|S\.?AG\.?|S\.?KOM\.?|S\.?E\.?|S\.?H\.?|S\.?SOS\.?|S\.?SI\.?|S\.?T\.?|S\.?PSI\.?|S\.?PUST\.?|M\.?PD\.?|M\.?SI\.?|M\.?M\.?|A\.?MD\.?|GR\.?)\b\.?/gi, '');
    return s.replace(/[^A-Za-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
}

function _extractNameGelarSuffix(nama) {
    const s = _cleanDapodikCell(nama);
    const idx = s.indexOf(',');
    if (idx > 0) {
        const tail = s.slice(idx).trim();
        if (tail.length >= 3 && tail.length <= 28) return tail;
    }
    return '';
}

function parseEmployeesWorkbookAoa(aoa, fileName = '', sheetName = '') {
    if (!Array.isArray(aoa) || aoa.length === 0) {
        return { format: 'generic', fileName, sheetName, fileKind: 'generic', schoolName: '', rows: [] };
    }

    // 1. Deteksi baris header resmi Dapodik (biasanya baris 5 / index 4, dipindai dinamis baris 0..14)
    const dapodikMarkers = ['nuptk', 'status kepegawaian', 'jenis ptk', 'tugas tambahan', 'tempat lahir', 'tanggal lahir', 'alamat jalan', 'pangkat golongan'];
    let dapodikHeaderIdx = -1;
    let colMap = {};

    const scanLimit = Math.min(15, aoa.length);
    for (let r = 0; r < scanLimit; r++) {
        const cells = (aoa[r] || []).map(c => _cleanDapodikCell(c).toLowerCase());
        const hasNama = cells.some(c => c === 'nama' || c === 'nama ptk' || c === 'nama lengkap');
        if (!hasNama) continue;
        const markerHits = dapodikMarkers.filter(m => cells.some(c => c === m || c.includes(m))).length;
        if (markerHits >= 2) {
            dapodikHeaderIdx = r;
            cells.forEach((lbl, cIdx) => {
                if (!lbl) return;
                if (colMap[lbl] === undefined) colMap[lbl] = cIdx;
            });
            break;
        }
    }

    if (dapodikHeaderIdx >= 0) {
        const findCol = (...names) => {
            for (const n of names) {
                const key = n.toLowerCase();
                if (colMap[key] !== undefined) return colMap[key];
            }
            const keys = Object.keys(colMap);
            for (const n of names) {
                const key = n.toLowerCase();
                const hit = keys.find(k => k.includes(key));
                if (hit !== undefined) return colMap[hit];
            }
            return -1;
        };

        const iNama = findCol('nama', 'nama ptk', 'nama lengkap');
        const iNuptk = findCol('nuptk');
        const iJk = findCol('jk', 'jenis kelamin');
        const iTmpLahir = findCol('tempat lahir');
        const iTglLahir = findCol('tanggal lahir');
        const iNip = findCol('nip');
        const iStatus = findCol('status kepegawaian');
        const iJenisPtk = findCol('jenis ptk');
        const iJalan = findCol('alamat jalan', 'alamat');
        const iRt = findCol('rt');
        const iRw = findCol('rw');
        const iDusun = findCol('nama dusun', 'dusun');
        const iDesa = findCol('desa/kelurahan', 'desa', 'kelurahan');
        const iKec = findCol('kecamatan');
        const iKodePos = findCol('kode pos');
        const iHp = findCol('hp', 'no hp', 'telepon');
        const iEmail = findCol('email');
        const iTugasTambahan = findCol('tugas tambahan');
        const iGolongan = findCol('pangkat golongan', 'pangkat/golongan', 'golongan');
        const iNpwp = findCol('npwp');
        const iNik = findCol('nik');

        // Deteksi jenis file (Daftar Guru vs Daftar Tendik) & nama sekolah dari baris judul atas
        const metaLines = aoa.slice(0, dapodikHeaderIdx).map(r => _cleanDapodikCell((r || [])[0])).filter(Boolean);
        const topHint = `${metaLines[0] || ''} ${sheetName || ''} ${fileName || ''}`.toLowerCase();
        const fileKind = /tendik|tenaga\s*kependidikan/.test(topHint) ? 'tendik' : (/guru/.test(topHint) ? 'guru' : 'dapodik');
        const schoolName = metaLines.find(l => !/^daftar\s/i.test(l) && !/^kecamatan\s/i.test(l) && !/^tanggal\s+unduh/i.test(l)) || '';

        const getCell = (row, idx) => (idx >= 0 && row && idx < row.length) ? row[idx] : '';
        const rows = [];
        for (let r = dapodikHeaderIdx + 1; r < aoa.length; r++) {
            const row = aoa[r] || [];
            const nama = _cleanDapodikCell(getCell(row, iNama));
            if (!nama || /^nama$/i.test(nama)) continue;

            const nipClean = _cleanDapodikIdNum(getCell(row, iNip));
            const nuptkClean = _cleanDapodikIdNum(getCell(row, iNuptk));
            const nikClean = _cleanDapodikIdNum(getCell(row, iNik));
            const nipOrNuptk = nipClean || nuptkClean || '-';
            const golongan = _cleanDapodikCell(getCell(row, iGolongan)) || '-';
            const rawStatus = _cleanDapodikCell(getCell(row, iStatus));
            const statusKepegawaian = _mapDapodikStatusKepegawaian(rawStatus, golongan, nipOrNuptk);
            const jenisPtk = _cleanDapodikCell(getCell(row, iJenisPtk));
            const tugasTambahan = _cleanDapodikCell(getCell(row, iTugasTambahan));
            const roleInfo = _detectDapodikRoleAndJabatan(jenisPtk, tugasTambahan, statusKepegawaian, fileKind);

            const ttl = _composeDapodikTtl(getCell(row, iTmpLahir), getCell(row, iTglLahir));
            const alamat = _composeDapodikAddress({
                alamatJalan: getCell(row, iJalan),
                rt: getCell(row, iRt),
                rw: getCell(row, iRw),
                namaDusun: getCell(row, iDusun),
                desaKelurahan: getCell(row, iDesa),
                kecamatan: getCell(row, iKec),
                kodePos: getCell(row, iKodePos)
            });

            rows.push({
                nama,
                nip: nipOrNuptk,
                nuptk: nuptkClean,
                nik: nikClean,
                jk: _cleanDapodikCell(getCell(row, iJk)).toUpperCase(),
                hp: _cleanDapodikCell(getCell(row, iHp)),
                email: _cleanDapodikCell(getCell(row, iEmail)),
                npwp: _cleanDapodikCell(getCell(row, iNpwp)),
                jabatan: roleInfo.jabatan,
                golongan,
                statusKepegawaian,
                rawStatusDapodik: rawStatus,
                jenisPtk,
                tugasTambahan,
                tugasMengajar: roleInfo.tugasMengajar,
                ttl,
                pendidikan: typeof inferEmployeePendidikanDefault === 'function' ? inferEmployeePendidikanDefault({ nama }) : '',
                alamat,
                isKepsek: roleInfo.isKepsek,
                isBendahara: roleInfo.isBendahara,
                isGenericRole: roleInfo.isGenericRole,
                sourceKind: fileKind
            });
        }

        return { format: 'dapodik', fileName, sheetName, fileKind, schoolName, rows };
    }

    // 2. Fallback: Format Excel Template Biasa / CSV
    const parsed = [];
    aoa.forEach((row, idx) => {
        const cells = (row || []).map(c => _cleanDapodikCell(c));
        if (!cells.some(Boolean)) return;
        const j = cells.join(' ').toLowerCase();
        if (idx === 0 && (j.includes('nama') || j.includes('nip') || j.includes('jabatan'))) return;
        const off = /^\d+$/.test(cells[0]) && cells[1] ? 1 : 0;
        const nama = cells[off] || '';
        if (!nama) return;
        const jab = (cells[off + 2] || 'GURU').toUpperCase();
        parsed.push({
            nama,
            nip: _cleanDapodikIdNum(cells[off + 1]) || cells[off + 1] || '-',
            jabatan: jab,
            golongan: cells[off + 3] || '-',
            statusKepegawaian: cells[off + 4] || '',
            tugasMengajar: cells[off + 5] || '',
            ttl: cells[off + 6] || '',
            pendidikan: cells[off + 7] || '',
            alamat: cells[off + 8] || '',
            isKepsek: /KEPALA\s*SEKOLAH/.test(jab),
            isBendahara: /BENDAHARA/.test(jab),
            isGenericRole: false,
            sourceKind: 'generic'
        });
    });
    return { format: 'generic', fileName, sheetName, fileKind: 'generic', schoolName: '', rows: parsed };
}

function _findMatchingEmployeeIndex(list, incoming) {
    const inNip = String(incoming?.nip || '').replace(/\D+/g, '');
    const inNuptk = String(incoming?.nuptk || '').replace(/\D+/g, '');
    const inBase = _stripNameGelarForMatch(incoming?.nama);

    // 1. Cocokkan NIP 18 digit paling akurat (menangkap variasi ejaan nama seperti Syarif vs Sarip)
    if (inNip.length >= 15) {
        const idxByNip = list.findIndex(e => String(e?.nip || '').replace(/\D+/g, '') === inNip);
        if (idxByNip >= 0) return idxByNip;
    }
    // 2. Cocokkan NUPTK 16 digit
    if (inNuptk.length >= 12) {
        const idxByNuptk = list.findIndex(e => {
            const eNuptk = String(e?.nuptk || '').replace(/\D+/g, '');
            const eNip = String(e?.nip || '').replace(/\D+/g, '');
            return (eNuptk && eNuptk === inNuptk) || (eNip && eNip === inNuptk);
        });
        if (idxByNuptk >= 0) return idxByNuptk;
    }
    // 3. Cocokkan nama dasar tanpa gelar akademik (, S.Pd / , M.Pd)
    if (inBase) {
        const idxByName = list.findIndex(e => _stripNameGelarForMatch(e?.nama) === inBase);
        if (idxByName >= 0) return idxByName;
    }
    return -1;
}

function _mergeEmployeeIntoExisting(existing, incoming) {
    const oldGelar = _extractNameGelarSuffix(existing?.nama);
    const inHasGelar = Boolean(_extractNameGelarSuffix(incoming?.nama));
    let mergedNama = _cleanDapodikCell(incoming?.nama) || _cleanDapodikCell(existing?.nama);
    if (!inHasGelar && oldGelar) {
        mergedNama = `${mergedNama}${oldGelar}`;
    }

    const oldJab = _cleanDapodikCell(existing?.jabatan).toUpperCase();
    const inJab = _cleanDapodikCell(incoming?.jabatan).toUpperCase();
    const isOldGeneric = !oldJab || oldJab === 'GURU' || oldJab === 'TENDIK';
    let mergedJabatan = oldJab || inJab || 'GURU';
    if (incoming?.isKepsek || incoming?.isBendahara) {
        mergedJabatan = inJab;
    } else if (!incoming?.isGenericRole && inJab) {
        mergedJabatan = inJab;
    } else if (isOldGeneric && inJab) {
        mergedJabatan = inJab;
    }

    const oldNip = _cleanDapodikCell(existing?.nip);
    const inNip = _cleanDapodikCell(incoming?.nip);
    const mergedNip = (inNip && inNip !== '-') ? inNip : (oldNip || '-');

    const oldGol = _cleanDapodikCell(existing?.golongan);
    const inGol = _cleanDapodikCell(incoming?.golongan);
    const mergedGol = (inGol && inGol !== '-') ? inGol : (oldGol || '-');

    const mergedTugas = (incoming?.isKepsek || incoming?.isBendahara)
        ? (incoming.tugasMengajar || existing?.tugasMengajar || '')
        : (_cleanDapodikCell(existing?.tugasMengajar) || _cleanDapodikCell(incoming?.tugasMengajar));

    const merged = {
        ...existing,
        nama: mergedNama,
        nip: mergedNip,
        jabatan: mergedJabatan,
        golongan: mergedGol,
        statusKepegawaian: incoming?.statusKepegawaian || existing?.statusKepegawaian || '',
        tugasMengajar: mergedTugas,
        ttl: _cleanDapodikCell(incoming?.ttl) || _cleanDapodikCell(existing?.ttl),
        pendidikan: _cleanDapodikCell(existing?.pendidikan) || _cleanDapodikCell(incoming?.pendidikan),
        alamat: _cleanDapodikCell(incoming?.alamat) || _cleanDapodikCell(existing?.alamat),
        nuptk: _cleanDapodikCell(incoming?.nuptk) || _cleanDapodikCell(existing?.nuptk),
        nik: _cleanDapodikCell(incoming?.nik) || _cleanDapodikCell(existing?.nik),
        jk: _cleanDapodikCell(incoming?.jk) || _cleanDapodikCell(existing?.jk),
        hp: _cleanDapodikCell(incoming?.hp) || _cleanDapodikCell(existing?.hp),
        email: _cleanDapodikCell(incoming?.email) || _cleanDapodikCell(existing?.email),
        npwp: _cleanDapodikCell(incoming?.npwp) || _cleanDapodikCell(existing?.npwp),
        jenisPtk: _cleanDapodikCell(incoming?.jenisPtk) || _cleanDapodikCell(existing?.jenisPtk),
        tugasTambahan: _cleanDapodikCell(incoming?.tugasTambahan) || _cleanDapodikCell(existing?.tugasTambahan),
        hadir: existing?.hadir !== false
    };
    return typeof normalizeEmployeeRecord === 'function' ? normalizeEmployeeRecord(merged, appState.school) : merged;
}

function _sortEmployeesKepsekFirst(list) {
    return [...list].sort((a, b) => {
        const aKs = String(a?.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH') ? 0 : 1;
        const bKs = String(b?.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH') ? 0 : 1;
        return aKs - bKs;
    });
}

function _mergeRowsIntoStagedList(existingRows, incomingRows) {
    const out = existingRows.map(r => ({ ...r }));
    incomingRows.forEach(inc => {
        const idx = _findMatchingEmployeeIndex(out, inc);
        if (idx >= 0) {
            const cur = out[idx];
            // Jika file kedua (mis. Tendik) menandai Kepala Sekolah atau membawa info lebih lengkap, gabungkan!
            const merged = _mergeEmployeeIntoExisting(cur, inc);
            merged.isKepsek = Boolean(cur.isKepsek || inc.isKepsek);
            merged.isBendahara = Boolean(cur.isBendahara || inc.isBendahara);
            merged.sourceKind = cur.sourceKind === inc.sourceKind ? cur.sourceKind : 'guru+tendik';
            out[idx] = merged;
        } else {
            out.push({ ...inc });
        }
    });
    return _sortEmployeesKepsekFirst(out);
}

function renderStagedEmployeesPreview() {
    const box = document.getElementById('import-emp-preview-box');
    const summaryEl = document.getElementById('import-emp-preview-summary');
    const rolesEl = document.getElementById('import-emp-detected-roles');
    const tbody = document.getElementById('import-emp-preview-tbody');
    const btnCommit = document.getElementById('btn-commit-import-emp');
    if (!box || !tbody) return;

    const rows = _stagedEmpImport.rows || [];
    if (rows.length === 0) {
        box.classList.add('hidden');
        if (btnCommit) btnCommit.innerHTML = '<i class="fa-solid fa-check"></i><span>Proses Impor</span>';
        return;
    }

    box.classList.remove('hidden');
    const fileBadges = (_stagedEmpImport.files || []).map(f =>
        `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium text-[11px]">${esc(f.label)} (${f.count})</span>`
    ).join('');
    if (summaryEl) {
        const schTag = _stagedEmpImport.schoolName ? ` &middot; <strong class="text-slate-800">${esc(_stagedEmpImport.schoolName)}</strong>` : '';
        summaryEl.innerHTML = `<div class="flex flex-wrap items-center gap-1.5"><span class="font-bold text-[#0d5da6]">${rows.length} PTK siap diimpor</span>${schTag} ${fileBadges}</div>`;
    }

    if (rolesEl) {
        const ks = rows.find(r => r.isKepsek || String(r.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH'));
        const bend = rows.find(r => r.isBendahara || String(r.jabatan || '').toUpperCase().includes('BENDAHARA'));
        const badges = [];
        if (ks) {
            badges.push(`<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[#0d5da6] font-semibold text-[11px]">Kepala Sekolah terdeteksi: <strong>${esc(ks.nama)}</strong>${ks.nip && ks.nip !== '-' ? ` (${esc(ks.nip)})` : ''}</span>`);
        } else {
            badges.push(`<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-medium text-[11px]">Kepala Sekolah belum terdeteksi &mdash; unggah juga file <strong>Daftar Tendik</strong> bila KS ada di Tendik</span>`);
        }
        if (bend) {
            badges.push(`<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[#107c41] font-semibold text-[11px]">Bendahara BOS terdeteksi: <strong>${esc(bend.nama)}</strong></span>`);
        }
        rolesEl.innerHTML = badges.join('');
    }

    tbody.innerHTML = rows.map((r, i) => {
        const isKs = r.isKepsek || String(r.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH');
        const isBend = r.isBendahara || String(r.jabatan || '').toUpperCase().includes('BENDAHARA');
        const stCls = r.statusKepegawaian === 'Honorer'
            ? 'bg-emerald-50 text-[#107c41] border-emerald-200'
            : (r.statusKepegawaian === 'PNS' ? 'bg-blue-50 text-[#0d5da6] border-blue-200' : 'bg-slate-100 text-slate-700 border-slate-200');
        const jabBadge = isKs
            ? `<span class="px-1.5 py-0.5 rounded bg-[#0d5da6] text-white font-bold text-[10px]">${esc(r.jabatan)}</span>`
            : (isBend
                ? `<span class="px-1.5 py-0.5 rounded bg-[#107c41] text-white font-bold text-[10px]">${esc(r.jabatan)}</span>`
                : `<span class="text-slate-700 font-medium">${esc(r.jabatan)}</span>`);
        return `
        <tr class="${isKs ? 'bg-blue-50/40' : 'bg-white'}">
            <td class="px-2 py-1.5 text-center text-slate-400 tabular-nums">${i + 1}</td>
            <td class="px-2 py-1.5 font-semibold text-slate-800 whitespace-nowrap">${esc(r.nama)}</td>
            <td class="px-2 py-1.5 font-mono text-[10.5px] text-slate-600 whitespace-nowrap">${esc(r.nip || '-')}</td>
            <td class="px-2 py-1.5 text-center whitespace-nowrap"><span class="px-1.5 py-0.5 rounded border text-[10px] font-semibold ${stCls}">${esc(r.statusKepegawaian || 'Honorer')}</span></td>
            <td class="px-2 py-1.5 whitespace-nowrap">${jabBadge}</td>
            <td class="px-2 py-1.5 text-center text-slate-600 whitespace-nowrap">${esc(r.golongan || '-')}</td>
            <td class="px-2 py-1.5 text-slate-600 whitespace-nowrap">${esc(r.ttl || '-')}</td>
            <td class="px-2 py-1.5 text-slate-500 max-w-[220px] truncate" title="${esc(r.alamat || '')}">${esc(r.alamat || '-')}</td>
        </tr>`;
    }).join('');

    if (btnCommit) {
        btnCommit.innerHTML = `<i class="fa-solid fa-check"></i><span>Terapkan ${rows.length} Pegawai ke Master</span>`;
    }
}

function clearStagedEmployeeImport() {
    _stagedEmpImport = { files: [], rows: [], schoolName: '' };
    const fi = document.getElementById('import-emp-file');
    if (fi) fi.value = '';
    const fiAdd = document.getElementById('import-emp-file-more');
    if (fiAdd) fiAdd.value = '';
    renderStagedEmployeesPreview();
}

function openImportEmployeesModal() {
    clearStagedEmployeeImport();
    const pasteEl = document.getElementById('import-emp-paste');
    if (pasteEl) pasteEl.value = '';
    const syncCb = document.getElementById('import-emp-sync-profile');
    if (syncCb) syncCb.checked = true;
    const mergeRadio = document.querySelector('input[name="import-emp-mode"][value="merge"]');
    if (mergeRadio) mergeRadio.checked = true;
    document.getElementById('modal-import-employees')?.classList.remove('hidden');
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

function applyImportedEmployees(rows, opts = {}) {
    const valid = (rows || []).filter(r => r && r.nama && String(r.nama).trim().length > 0);
    if (!valid.length) { toast('Tidak ada data nama guru/pegawai valid ditemukan.', 'error'); return; }

    const mode = opts.mode || document.querySelector('input[name="import-emp-mode"]:checked')?.value || 'merge';
    const syncProfile = opts.syncProfile !== undefined
        ? Boolean(opts.syncProfile)
        : Boolean(document.getElementById('import-emp-sync-profile')?.checked ?? true);

    const normalizeIncoming = (r, idx) => {
        const base = {
            id: 'emp-' + Date.now() + '-' + idx,
            nama: _cleanDapodikCell(r.nama),
            nip: _cleanDapodikCell(r.nip) || '-',
            jabatan: (_cleanDapodikCell(r.jabatan) || 'GURU').toUpperCase(),
            golongan: _cleanDapodikCell(r.golongan) || '-',
            statusKepegawaian: _cleanDapodikCell(r.statusKepegawaian),
            tugasMengajar: _cleanDapodikCell(r.tugasMengajar),
            ttl: _cleanDapodikCell(r.ttl),
            pendidikan: _cleanDapodikCell(r.pendidikan),
            alamat: _cleanDapodikCell(r.alamat),
            nuptk: _cleanDapodikCell(r.nuptk),
            nik: _cleanDapodikCell(r.nik),
            jk: _cleanDapodikCell(r.jk),
            hp: _cleanDapodikCell(r.hp),
            email: _cleanDapodikCell(r.email),
            npwp: _cleanDapodikCell(r.npwp),
            jenisPtk: _cleanDapodikCell(r.jenisPtk),
            tugasTambahan: _cleanDapodikCell(r.tugasTambahan),
            hadir: true
        };
        return typeof normalizeEmployeeRecord === 'function' ? normalizeEmployeeRecord(base, appState.school) : base;
    };

    let addedCount = 0;
    let updatedCount = 0;
    const prevEmployeesSnapshot = Array.isArray(appState.employees) ? appState.employees.map(e => ({ nama: e?.nama || '', nip: e?.nip || '' })) : [];

    if (mode === 'replace') {
        const deduped = _mergeRowsIntoStagedList([], valid);
        appState.employees = _sortEmployeesKepsekFirst(deduped.map((r, idx) => normalizeIncoming(r, idx)));
        addedCount = appState.employees.length;
    } else if (mode === 'merge') {
        const current = Array.isArray(appState.employees) ? appState.employees.map(e => ({ ...e })) : [];
        valid.forEach((inc, idx) => {
            const matchIdx = _findMatchingEmployeeIndex(current, inc);
            if (matchIdx >= 0) {
                current[matchIdx] = _mergeEmployeeIntoExisting(current[matchIdx], inc);
                updatedCount++;
            } else {
                current.push(normalizeIncoming(inc, idx));
                addedCount++;
            }
        });
        appState.employees = _sortEmployeesKepsekFirst(current);
    } else {
        const mapped = valid.map((r, idx) => normalizeIncoming(r, idx));
        appState.employees = _sortEmployeesKepsekFirst((appState.employees || []).concat(mapped));
        addedCount = mapped.length;
    }

    // Sinkronisasi otomatis Kepala Sekolah & Bendahara BOS ke Profil Sekolah bila terdeteksi & dicentang
    const syncedNotes = [];
    if (syncProfile && appState.school) {
        const ksEmp = appState.employees.find(e => String(e?.jabatan || '').toUpperCase().includes('KEPALA SEKOLAH'));
        if (ksEmp) {
            appState.school.kepsekNama = ksEmp.nama;
            if (ksEmp.nip && ksEmp.nip !== '-') appState.school.kepsekNip = ksEmp.nip;
            syncedNotes.push(`KS: ${ksEmp.nama}`);
        }
        const bendEmp = appState.employees.find(e =>
            String(e?.tugasTambahan || '').toUpperCase().includes('BENDAHARA')
            || String(e?.jabatan || '').toUpperCase().includes('BENDAHARA')
        );
        if (bendEmp) {
            appState.school.bendaharaId = bendEmp.id;
            appState.school.bendaharaNama = bendEmp.nama;
            appState.school.bendaharaNip = bendEmp.nip || '-';
            syncedNotes.push(`Bendahara: ${bendEmp.nama}`);
        }
    }

    const removedNames = prevEmployeesSnapshot
        .map(pe => String(pe.nama || '').trim())
        .filter(Boolean);
    if (typeof syncAllModulesWithMasterEmployees === 'function') {
        syncAllModulesWithMasterEmployees({ source: 'employee_import', removedNames });
    } else {
        if (typeof ensureHonorSkConfig === 'function') ensureHonorSkConfig();
        if (typeof sanitizeMeetingNotulisIds === 'function') sanitizeMeetingNotulisIds();
    }
    saveState({ immediate: true });
    clearStagedEmployeeImport();
    closeModal('modal-import-employees');
    renderSchoolProfileFields();
    renderEmployeesTable();
    _refreshAllViewsAfterEmployeeChange();

    const detail = mode === 'merge'
        ? `${updatedCount} diperbarui, ${addedCount} baru`
        : `${addedCount} pegawai`;
    const syncSuffix = syncedNotes.length ? ` · Profil disinkronkan (${syncedNotes.join(', ')})` : '';
    toast(`Impor berhasil: ${detail}${syncSuffix}.`, 'success');
}

function handleEmployeeExcelFile(inp, appendToStage = false) {
    const files = Array.from(inp?.files || []);
    if (!files.length || typeof XLSX === 'undefined') return;

    if (!appendToStage) {
        _stagedEmpImport = { files: [], rows: [], schoolName: '' };
    }

    const readOne = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
                const allParsed = [];
                wb.SheetNames.forEach((sName) => {
                    const ws = wb.Sheets[sName];
                    // raw: false + dateNF:'yyyy-mm-dd' menjaga 18 digit NIP, 16 digit NUPTK/NIK, angka 0 depan No. HP & tanggal lahir tetap presisi
                    const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, dateNF: 'yyyy-mm-dd' });
                    const res = parseEmployeesWorkbookAoa(aoa, file.name, sName);
                    if (res.rows.length > 0) allParsed.push(res);
                });
                resolve({ fileName: file.name, sheets: allParsed });
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = () => reject(new Error(`Gagal membaca file ${file.name}`));
        reader.readAsArrayBuffer(file);
    });

    Promise.all(files.map(readOne)).then((results) => {
        let totalFound = 0;
        results.forEach(({ fileName, sheets }) => {
            sheets.forEach((res) => {
                totalFound += res.rows.length;
                if (res.schoolName && !_stagedEmpImport.schoolName) {
                    _stagedEmpImport.schoolName = res.schoolName;
                }
                const label = res.format === 'dapodik'
                    ? (res.fileKind === 'tendik' ? 'Dapodik Tendik' : (res.fileKind === 'guru' ? 'Dapodik Guru' : `Dapodik (${res.sheetName || fileName})`))
                    : (res.sheetName || fileName);
                _stagedEmpImport.files.push({ fileName, label, count: res.rows.length, format: res.format });
                _stagedEmpImport.rows = _mergeRowsIntoStagedList(_stagedEmpImport.rows, res.rows);
            });
        });

        if (inp) inp.value = '';
        if (totalFound === 0) {
            toast('Tidak ditemukan baris data guru/tendik di file Excel tersebut.', 'error');
            return;
        }
        renderStagedEmployeesPreview();
        toast(`${_stagedEmpImport.rows.length} PTK terbaca. Periksa pratinjau lalu klik "Terapkan ke Master".`, 'info');
    }).catch((err) => {
        if (inp) inp.value = '';
        toast('Gagal membaca file Excel: ' + (err?.message || err), 'error');
    });
}

function commitImportEmployeesModal() {
    if (_stagedEmpImport.rows && _stagedEmpImport.rows.length > 0) {
        applyImportedEmployees(_stagedEmpImport.rows);
        return;
    }
    processPasteEmployees();
}

function processPasteEmployees() {
    const raw = (document.getElementById('import-emp-paste')?.value || '').trim();
    if (!raw) { toast('Unggah file Excel Dapodik atau tempel daftar guru terlebih dahulu.', 'error'); return; }
    const aoa = raw.split(/\r?\n/).filter(l => l.trim()).map(line => {
        const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
        return line.split(sep).map(c => c.trim());
    });
    const res = parseEmployeesWorkbookAoa(aoa, 'Paste', 'Paste');
    applyImportedEmployees(res.rows);
}

// ==================== MASTER PEMBINA / PELATIH EKSTRAKURIKULER LUAR SEKOLAH (NON-GURU) ====================
function _formatEkskulTrainerJabatan(bidangRaw) {
    const clean = String(bidangRaw || 'EKSTRAKURIKULER').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!clean) return 'PEMBINA EKSTRAKURIKULER';
    return /^PEMBINA\b/i.test(clean) ? clean : `PEMBINA ${clean}`;
}

function renderEkskulTrainersTable() {
    const tbody = document.getElementById('ekskul-trainers-tbody');
    if (!tbody) return;
    if (!Array.isArray(appState.ekskulTrainers)) appState.ekskulTrainers = [];
    const list = appState.ekskulTrainers;
    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" class="py-5 text-center text-slate-400 italic">Belum ada Pembina / Pelatih Ekskul dari luar sekolah. Klik <strong>"+ Tambah Pembina Luar"</strong> jika ekstrakurikuler dilatih oleh tenaga non-guru dari luar sekolah.</td></tr>`;
        return;
    }
    tbody.innerHTML = list.map((rawT, i) => {
        const t = typeof normalizeEkskulTrainerRecord === 'function' ? normalizeEkskulTrainerRecord(rawT, i) : rawT;
        if (appState.ekskulTrainers[i] !== t) Object.assign(appState.ekskulTrainers[i], t);
        return `
        <tr class="bg-white hover:bg-indigo-50/20" data-trainer-id="${esc(t.id)}">
            <td class="p-1 text-center"><input type="checkbox" ${t.aktif ? 'checked' : ''} onchange="updateEkskulTrainerField(${i}, 'aktif', this.checked)" class="w-4 h-4 accent-indigo-600 cursor-pointer"></td>
            <td class="p-1 text-center font-semibold text-slate-500">${i + 1}</td>
            <td class="p-0"><input type="text" value="${esc(t.nama)}" oninput="updateEkskulTrainerField(${i}, 'nama', this.value)" placeholder="Misal: KAK HENDRA / DEDI KURNIAWAN" class="excel-cell-input font-semibold"></td>
            <td class="p-0"><input type="text" value="${esc(t.nik)}" oninput="updateEkskulTrainerField(${i}, 'nik', this.value)" placeholder="NIK / No. KTA / -" class="excel-cell-input text-center font-mono text-[11px]"></td>
            <td class="p-0"><input type="text" value="${esc(t.asalInstansi)}" oninput="updateEkskulTrainerField(${i}, 'asalInstansi', this.value)" placeholder="Pelatih Luar Sekolah (Non-Guru)" class="excel-cell-input"></td>
            <td class="p-0"><input type="text" list="ekskul-bidang-list" value="${esc(t.bidang)}" oninput="updateEkskulTrainerField(${i}, 'bidang', this.value)" placeholder="PRAMUKA / SILAT / TARI" class="excel-cell-input text-center font-semibold text-indigo-800"></td>
            <td class="p-0"><input type="text" value="${esc(t.jadwal)}" oninput="updateEkskulTrainerField(${i}, 'jadwal', this.value)" placeholder="Kamis, 12.30 - 13.30" class="excel-cell-input text-center"></td>
            <td class="p-0"><input type="text" value="${esc(t.kontak || '')}" oninput="updateEkskulTrainerField(${i}, 'kontak', this.value)" placeholder="No. HP / Alamat singkat" class="excel-cell-input"></td>
            <td class="p-1 text-center"><button type="button" onclick="deleteEkskulTrainerRow(${i})" class="text-rose-600 cursor-pointer" title="Hapus Pembina Luar"><i class="fa-solid fa-trash"></i></button></td>
        </tr>`;
    }).join('');
}

function addEkskulTrainerRow() {
    if (!Array.isArray(appState.ekskulTrainers)) appState.ekskulTrainers = [];
    appState.ekskulTrainers.push({
        id: 'etr-' + Date.now(),
        aktif: true,
        nama: '',
        nik: '-',
        asalInstansi: 'Pelatih Luar Sekolah (Non-Guru)',
        bidang: 'PRAMUKA',
        jadwal: 'Kamis, 12.30 - 13.30',
        kontak: ''
    });
    saveState({ immediate: true });
    renderEkskulTrainersTable();
    if (typeof renderEkskulEmpPickDropdown === 'function') renderEkskulEmpPickDropdown();
    setTimeout(() => {
        const lastRow = document.querySelector('#ekskul-trainers-tbody tr:last-child input[type="text"]');
        if (lastRow) lastRow.focus();
    }, 40);
}

function updateEkskulTrainerField(idx, field, val) {
    if (!Array.isArray(appState.ekskulTrainers) || !appState.ekskulTrainers[idx]) return;
    const t = appState.ekskulTrainers[idx];
    const prevNamaUp = String(t.nama || '').trim().toUpperCase();
    t[field] = field === 'aktif' ? Boolean(val) : String(val ?? '');

    // Sinkronkan secara live ke penerima Ekskul yang terikat pada trainerId ini
    const newNamaUp = String(t.nama || '').trim().toUpperCase();
    const newJab = _formatEkskulTrainerJabatan(t.bidang);
    const newNik = String(t.nik || '-').trim() || '-';
    const syncRecObj = (r) => {
        if (!r) return;
        const linked = (r.trainerId && r.trainerId === t.id)
            || (prevNamaUp && String(r.nama || '').trim().toUpperCase() === prevNamaUp);
        if (!linked) return;
        r.trainerId = t.id;
        if (newNamaUp) r.nama = newNamaUp;
        r.nuptk = newNik;
        r.jabatan = newJab;
    };
    (Array.isArray(appState.ekskulPeriods) ? appState.ekskulPeriods : []).forEach(per => {
        (Array.isArray(per?.recipients) ? per.recipients : []).forEach(syncRecObj);
    });
    (Array.isArray(appState.ekskulRecipients) ? appState.ekskulRecipients : []).forEach(syncRecObj);

    saveState({ immediate: true });
    if (typeof renderEkskulEmpPickDropdown === 'function') renderEkskulEmpPickDropdown();
    if (typeof renderEkskulRecipientsTable === 'function') renderEkskulRecipientsTable();
    if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
}

function deleteEkskulTrainerRow(idx) {
    if (!Array.isArray(appState.ekskulTrainers) || idx < 0 || idx >= appState.ekskulTrainers.length) return;
    appState.ekskulTrainers.splice(idx, 1);
    saveState({ immediate: true });
    renderEkskulTrainersTable();
    if (typeof renderEkskulEmpPickDropdown === 'function') renderEkskulEmpPickDropdown();
}

function syncEkskulTrainersToPeriods(silent = false) {
    const activeTrainers = (Array.isArray(appState.ekskulTrainers) ? appState.ekskulTrainers : [])
        .map((t, i) => typeof normalizeEkskulTrainerRecord === 'function' ? normalizeEkskulTrainerRecord(t, i) : t)
        .filter(t => t.aktif && String(t.nama || '').trim().length > 0);
    if (activeTrainers.length === 0) {
        if (!silent) toast('Isi minimal 1 Pembina Ekskul Luar Sekolah yang aktif terlebih dahulu.', 'error');
        return 0;
    }
    const periods = Array.isArray(appState.ekskulPeriods) ? appState.ekskulPeriods : [];
    let updatedPeriods = 0;

    periods.forEach(per => {
        const recs = Array.isArray(per?.recipients) ? per.recipients : [];
        if (recs.length === 0) return;
        let touched = false;

        // Jika periode masih berisi 1 placeholder generik "PEMBINA EKSTRAKURIKULER", ganti otomatis sambil menjaga nominal total BKU 100% klop!
        const isSinglePlaceholder = recs.length === 1 && /^PEMBINA\s+EKSTRAKURIKULER$/i.test(String(recs[0]?.nama || '').trim());
        if (isSinglePlaceholder) {
            const base = recs[0];
            const totalPer = Math.round((Number(base.volume) || 1) * (Number(base.tarif) || 0));
            const countT = activeTrainers.length;
            const shareBase = countT > 1 ? Math.floor(totalPer / countT) : totalPer;
            per.recipients = activeTrainers.map((t, idx) => {
                const nominal = (idx === countT - 1) ? (totalPer - shareBase * (countT - 1)) : shareBase;
                const vol = countT === 1 ? (Number(base.volume) || 1) : 1;
                const tarif = countT === 1 ? (Number(base.tarif) || nominal) : nominal;
                return {
                    id: `eks-tr-${per.bulanKey || 'm'}-${Date.now()}-${idx}`,
                    trainerId: t.id,
                    aktif: true,
                    nama: t.nama.trim().toUpperCase(),
                    nuptk: t.nik || '-',
                    jabatan: _formatEkskulTrainerJabatan(t.bidang),
                    volume: vol,
                    satuan: base.satuan || 'OB',
                    tarif,
                    pphPersen: Number(base.pphPersen) || 0
                };
            });
            touched = true;
        } else {
            recs.forEach((r, idx) => {
                const match = activeTrainers.find(t => (r.trainerId && r.trainerId === t.id) || t.nama.trim().toUpperCase() === String(r.nama || '').trim().toUpperCase())
                    || (/^PEMBINA\s+EKSTRAKURIKULER$/i.test(String(r.nama || '').trim()) ? activeTrainers[idx % activeTrainers.length] : null);
                if (match) {
                    r.trainerId = match.id;
                    r.nama = match.nama.trim().toUpperCase();
                    r.nuptk = match.nik || '-';
                    r.jabatan = _formatEkskulTrainerJabatan(match.bidang);
                    touched = true;
                }
            });
        }

        // Perbarui nama pembina pada jadwal kosong/placeholder dan tanda sinkron SK Pembina Ekskul
        if (touched) {
            const primary = activeTrainers[0];
            (Array.isArray(per.schedules) ? per.schedules : []).forEach(s => {
                if (s && (!s.pembinaNama || /^PEMBINA\s+EKSTRAKURIKULER$/i.test(String(s.pembinaNama).trim()))) {
                    s.pembinaNama = primary.nama.trim().toUpperCase();
                    if (primary.bidang) s.bidang = primary.bidang;
                }
            });
            if (per.sk && per.sk.autoGenerated) {
                per.sk._syncedSignature = '';
            }
            updatedPeriods++;
        }
    });

    if (typeof syncActiveEkskulPeriodRecipientsToState === 'function') syncActiveEkskulPeriodRecipientsToState();
    saveState({ immediate: true });
    if (typeof renderEkskulEmpPickDropdown === 'function') renderEkskulEmpPickDropdown();
    if (typeof renderEkskulPeriodsTable === 'function') renderEkskulPeriodsTable();
    if (typeof renderEkskulRecipientsTable === 'function') renderEkskulRecipientsTable();
    if (typeof renderEkskulScheduleTable === 'function') renderEkskulScheduleTable();
    if (typeof renderHonorActivePrintSheets === 'function') renderHonorActivePrintSheets();
    if (!silent) {
        toast(updatedPeriods > 0
            ? `Pembina Ekskul Luar Sekolah diterapkan ke ${updatedPeriods} periode bulan & SK Pembina Ekskul!`
            : 'Daftar Pembina Luar tersimpan di Profil dan siap dipilih di modul Honor Pembina Ekskul.', 'success');
    }
    return updatedPeriods;
}

let _activeProfilTab = 'sekolah';

function switchProfilTab(tab = 'sekolah') {
    const map = {
        sekolah: 'profil-pane-sekolah',
        pegawai: 'master-employees-card',
        ekskul: 'master-ekskul-trainers-card',
        keamanan: 'card-profil-security'
    };
    const valid = Object.prototype.hasOwnProperty.call(map, tab) ? tab : 'sekolah';
    _activeProfilTab = valid;
    Object.keys(map).forEach(k => {
        document.getElementById(map[k])?.classList.toggle('hidden', k !== valid);
        document.getElementById('profil-tab-' + k)?.classList.toggle('active', k === valid);
    });
    if (valid === 'pegawai' && typeof renderEmployeesTable === 'function') renderEmployeesTable();
    if (valid === 'ekskul' && typeof renderEkskulTrainersTable === 'function') renderEkskulTrainersTable();
}

function openProfilForEkskulTrainers() {
    if (typeof pushSpjNavFrame === 'function') {
        pushSpjNavFrame({
            kind: 'ekskul_to_profil',
            source: 'ekskul',
            originMod: 'honor',
            originSub: appState.activeHonorSheet || 'master',
            originLabel: 'Honor Pembina Ekskul',
            targetMod: 'profil',
            targetSub: '',
            bulanKey: appState.activeMonth || 'all',
            noBukti: '',
            kategori: 'ekskul',
            uraian: 'Master Pembina Ekskul Luar Sekolah',
            focusOnly: false,
            queue: [],
            queueIndex: -1
        }, { replaceTopIfSameKind: true });
    }
    window._isJumpingToBnu = true;
    try {
        if (typeof switchMainModule === 'function') switchMainModule('profil', { preserveFocus: true });
        switchProfilTab('ekskul');
        renderEkskulTrainersTable();
    } finally {
        window._isJumpingToBnu = false;
    }
    if (typeof renderSpjReturnBanner === 'function') renderSpjReturnBanner();
    setTimeout(() => {
        const card = document.getElementById('master-ekskul-trainers-card');
        if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'start' });
            card.classList.add('ring-2', 'ring-indigo-500');
            setTimeout(() => card.classList.remove('ring-2', 'ring-indigo-500'), 2600);
        }
    }, 120);
}
