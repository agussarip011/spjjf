// ==================== KATALOG REFERENSI SSH ARKAS 2027 (BARJAS.ods & MODAL.ods) ====================
// Lazy-loaded saat modal dibuka agar startup aplikasi tetap 0 ms lebih lambat.
let _sshCatalogMode = 'barjas'; // 'barjas' | 'modal' | 'tukang'
let _sshBarjasFilter = '5.1.02.01.01.0001'; // Default: Bahan Bangunan & Konstruksi (1.313 item)
let _sshModalFilter = 'all';
let _sshLoadPromises = {};

function _lazyLoadSshScript(kind) {
    const isModal = kind === 'modal';
    const globalKey = isModal ? '__SSH_ARKAS_2027_MODAL' : '__SSH_ARKAS_2027_BARJAS';
    if (Array.isArray(window[globalKey])) return Promise.resolve(window[globalKey]);
    if (_sshLoadPromises[kind]) return _sshLoadPromises[kind];
    const src = isModal ? 'js/data/ssh-arkas-2027-modal.js' : 'js/data/ssh-arkas-2027-barjas.js';
    _sshLoadPromises[kind] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = () => resolve(Array.isArray(window[globalKey]) ? window[globalKey] : []);
        s.onerror = () => {
            delete _sshLoadPromises[kind];
            reject(new Error(`Gagal memuat katalog ${src}`));
        };
        document.head.appendChild(s);
    });
    return _sshLoadPromises[kind];
}

function _decodeRekeningFromIdBarang(idStr) {
    const m = String(idStr || '').trim().match(/-(\d{12})$/);
    if (!m) return '';
    const d = m[1];
    return `${d[0]}.${d[1]}.${d.slice(2, 4)}.${d.slice(4, 6)}.${d.slice(6, 8)}.${d.slice(8, 12)}`;
}

async function openSshCatalog2027(mode = 'barjas') {
    if (!getActiveMaintPkg()) {
        toast('Buat atau pilih Paket Pemeliharaan terlebih dahulu.', 'error');
        return;
    }
    _sshCatalogMode = ['barjas', 'modal', 'tukang'].includes(mode) ? mode : 'barjas';
    if (_sshCatalogMode === 'tukang') _sshBarjasFilter = '5.1.02.02.01.0016';
    else if (_sshCatalogMode === 'barjas' && _sshBarjasFilter === '5.1.02.02.01.0016') _sshBarjasFilter = '5.1.02.01.01.0001';

    const modal = document.getElementById('modal-ssh-catalog-2027');
    if (modal) modal.classList.remove('hidden');

    const titleEl = document.getElementById('ssh-cat-title');
    if (titleEl) {
        titleEl.innerHTML = _sshCatalogMode === 'modal'
            ? '<i class="fa-solid fa-boxes-stacked text-indigo-300 mr-1.5"></i>Referensi Barang Modal ARKAS 2027 (MODAL.ods)'
            : (_sshCatalogMode === 'tukang'
                ? '<i class="fa-solid fa-helmet-safety text-amber-300 mr-1.5"></i>Standar Tarif Upah Tukang ARKAS 2027 (SSH BARJAS)'
                : '<i class="fa-solid fa-book-open text-sky-300 mr-1.5"></i>Referensi Barang &amp; Jasa ARKAS 2027 (BARJAS.ods)');
    }

    const searchEl = document.getElementById('ssh-cat-search');
    if (searchEl) searchEl.value = '';
    const tbody = document.getElementById('ssh-cat-tbody');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Memuat katalog SSH ARKAS 2027…</td></tr>';
    }
    renderSshFilterChips();
    try {
        await _lazyLoadSshScript(_sshCatalogMode === 'modal' ? 'modal' : 'barjas');
        renderSshCatalogRows();
        requestAnimationFrame(() => searchEl?.focus());
    } catch (err) {
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-rose-600 font-semibold">${esc(err?.message || err)}</td></tr>`;
    }
}

function setSshCatalogFilter(val) {
    if (_sshCatalogMode === 'modal') _sshModalFilter = val;
    else _sshBarjasFilter = val;
    renderSshFilterChips();
    renderSshCatalogRows();
}

function renderSshFilterChips() {
    const wrap = document.getElementById('ssh-cat-chips');
    if (!wrap) return;
    if (_sshCatalogMode === 'modal') {
        const chips = [
            ['all', 'Semua Modal (616)'],
            ['5.2.02.01.03.0005', 'Pompa Air'],
            ['5.2.02.05.02.0001', 'Mebel / Lemari'],
            ['5.2.02.05.02.0004', 'Pendingin / AC / Kipas'],
            ['5.2.02.05.02.0006', 'Alat RT / Speaker'],
            ['5.2.02.05.02.0007', 'APAR / Pemadam']
        ];
        wrap.innerHTML = chips.map(([k, lbl]) => {
            const active = _sshModalFilter === k;
            return `<button type="button" onclick="setSshCatalogFilter('${k}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer whitespace-nowrap transition ${active ? 'bg-[#0d5da6] text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}">${lbl}</button>`;
        }).join('');
        return;
    }
    const chips = [
        ['5.1.02.01.01.0001', 'Bahan Bangunan (1.313)'],
        ['5.1.02.01.01.0031', 'Alat Listrik (295)'],
        ['5.1.02.03.', 'Pemeliharaan (37)'],
        ['5.1.02.02.01.0016', 'Upah Tukang (3)'],
        ['5.1.02.01.01.0030', 'Perabot Kantor (311)'],
        ['all', 'Semua Barjas (10.798)']
    ];
    wrap.innerHTML = chips.map(([k, lbl]) => {
        const active = _sshBarjasFilter === k;
        return `<button type="button" onclick="setSshCatalogFilter('${k}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer whitespace-nowrap transition ${active ? 'bg-[#0d5da6] text-white' : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}">${lbl}</button>`;
    }).join('');
}

let _sshLastFiltered = [];

function renderSshCatalogRows() {
    const tbody = document.getElementById('ssh-cat-tbody');
    const stat = document.getElementById('ssh-cat-stat');
    if (!tbody) return;
    const isModal = _sshCatalogMode === 'modal';
    const data = isModal ? (window.__SSH_ARKAS_2027_MODAL || []) : (window.__SSH_ARKAS_2027_BARJAS || []);
    const activeFilter = isModal ? _sshModalFilter : _sshBarjasFilter;
    const q = String(document.getElementById('ssh-cat-search')?.value || '').trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const matched = [];
    for (let i = 0; i < data.length; i++) {
        const row = data[i]; // [idBarang, rek, nama, sat, harga]
        if (activeFilter !== 'all') {
            if (activeFilter.endsWith('.')) {
                if (!row[1].startsWith(activeFilter)) continue;
            } else if (row[1] !== activeFilter) continue;
        }
        if (tokens.length) {
            const hay = `${row[0]} ${row[1]} ${row[2]} ${row[3]}`.toLowerCase();
            let ok = true;
            for (let t = 0; t < tokens.length; t++) {
                if (!hay.includes(tokens[t])) { ok = false; break; }
            }
            if (!ok) continue;
        }
        matched.push(row);
    }
    _sshLastFiltered = matched;
    const shown = matched.slice(0, 80);
    if (stat) {
        stat.textContent = matched.length > 80
            ? `Menampilkan 80 dari ${matched.length.toLocaleString('id-ID')} item (ketik kata kunci lebih spesifik untuk menyaring)`
            : `Ditemukan ${matched.length.toLocaleString('id-ID')} item dari referensi resmi ARKAS 2027`;
    }
    if (!shown.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-slate-400 italic">Tidak ada barang yang cocok dengan kata kunci tersebut.</td></tr>';
        return;
    }
    tbody.innerHTML = shown.map((r, idx) => `
        <tr class="hover:bg-sky-50/60 transition">
            <td class="py-2 px-2 font-mono text-[10px] text-slate-600 align-top">
                <div class="font-bold text-[#0d5da6]">${esc(r[1])}</div>
                <div class="break-all text-slate-400">${esc(r[0])}</div>
            </td>
            <td class="py-2 px-2 font-semibold text-slate-800 align-top">${esc(r[2])}</td>
            <td class="py-2 px-2 text-center whitespace-nowrap align-top">${esc(r[3])}</td>
            <td class="py-2 px-2 text-right font-bold text-slate-900 whitespace-nowrap align-top">${fmtRp(r[4], false)}</td>
            <td class="py-2 px-1.5 text-center align-top">
                <input type="number" id="ssh-vol-${idx}" min="0.5" step="0.5" value="1" aria-label="Volume" class="w-14 rounded border border-slate-300 px-1 py-1 text-center text-xs font-bold outline-none">
            </td>
            <td class="py-2 px-2 text-center align-top whitespace-nowrap">
                <button type="button" onclick="addSshCatalogRowToPackage(${idx})" class="px-2.5 py-1 rounded-lg bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-[11px] font-bold cursor-pointer transition">
                    <i class="fa-solid fa-plus mr-0.5"></i>Tambah
                </button>
            </td>
        </tr>`).join('');
}

function addSshCatalogRowToPackage(idx) {
    const pkg = getActiveMaintPkg();
    const row = _sshLastFiltered[idx];
    if (!pkg || !row) return;
    const volInp = document.getElementById(`ssh-vol-${idx}`);
    const vol = Math.max(0.5, parseFloat(volInp?.value) || 1);
    const [idBarang, rekening, nama, satuan, harga] = row;

    if (_sshCatalogMode === 'tukang' || (rekening === '5.1.02.02.01.0016' && /upah|tukang|kenek/i.test(nama))) {
        if (!Array.isArray(pkg.tukangItems)) pkg.tukangItems = [];
        const shortRole = nama.includes('-') ? nama.split('-').slice(1).join('-').trim() : nama;
        pkg.tukangItems.push({
            id: 'mt-ssh-' + Date.now() + '-' + Math.floor(Math.random() * 100),
            sourceRef: null,
            idBarang,
            nama: shortRole || 'Tukang / Pekerja',
            keahlian: shortRole || 'Tenaga Kerja Pemeliharaan',
            noBukti: '',
            vol,
            satuan: satuan || 'Orang/hari',
            tarif: harga,
            pphPersen: 0
        });
        saveState();
        renderMaintenanceModule();
        toast(`Ditambahkan ke Upah Tukang: ${shortRole} (${vol} × ${fmtRp(harga)})`, 'success');
        return;
    }

    const targetKey = _sshCatalogMode === 'modal' ? 'modalItems' : 'barjasItems';
    if (!Array.isArray(pkg[targetKey])) pkg[targetKey] = [];
    pkg[targetKey].push({
        id: `${targetKey}-ssh-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        sourceRef: null,
        idBarang,
        tanggal: pkg.tglMulai || '',
        noBukti: '',
        rekening: rekening || (_sshCatalogMode === 'modal' ? '5.2.02.05.02.0006' : '5.1.02.01.01.0001'),
        nama,
        spesifikasi: '',
        vol,
        satuan: satuan || (_sshCatalogMode === 'modal' ? 'Unit' : 'paket'),
        harga,
        penyedia: ''
    });
    saveState();
    renderMaintenanceModule();
    toast(`Ditambahkan ke Tabel ${_sshCatalogMode === 'modal' ? 'Modal' : 'Barjas'}: ${nama.slice(0, 40)} (${vol} ${satuan})`, 'success');
}
