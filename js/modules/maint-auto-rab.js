// ==================== AUTO-RINCI PAKET PEMELIHARAAN DARI BKU / TARGET NOMINAL (SSH ARKAS 2027) ====================
// Menyusun rincian Upah Tukang (Rp 180.000/OH & Kenek Rp 150.000/OH) + Bahan Bangunan resmi BARJAS.ods
// tepat sampai rupiah terakhir (Selisih = Rp 0), namun 100% bisa diedit, ditambah, dihapus & diacak ulang.

let _maintAutoRabDraft = { tukang: [], barjas: [], sisaPenyesuaian: 0, target: 0, sourceBnu: '' };
let _maintAutoRabSeed = 0;

const MAINT_EXCLUDE_RE = /asphalt|aspal|dozer|excavator|loader|roller|dumptruck|jembatan|marka\s*jalan|geomembran|gorong|ac-base|ac-bc|ac-wc|makam|kereta|kapal|pembangkit|traktor|precast|box\s*culvert|batang\s*pengikat|serat\s*semen|tanah\s*biasa|pengencer\s*cat/i;

const MAINT_JOB_PROFILES = {
    pengecatan: {
        label: 'Pengecatan Ruang Kelas / Gedung',
        matchRe: /\b(cat|pengecatan|tembok|dinding|plamir|warna)\b/i,
        reks: ['5.1.02.01.01.0001'],
        keywords: ['cat-cat tembok', 'cat-cat kayu', 'cat-cat besi', 'plamir', 'dempul', 'kuas-kuas', 'amplas-amplas', 'thinner-thinner', 'cat-cat']
    },
    wc_sanitasi: {
        label: 'Perbaikan WC / Sanitasi / Pipa Air',
        matchRe: /\b(wc|toilet|sanitasi|kamar\s*mandi|kloset|pipa|kran|saluran|air|tandon|pompa)\b/i,
        reks: ['5.1.02.01.01.0001'],
        keywords: ['kloset', 'kran', 'floor drain', 'pipa pvc', 'pvc', 'keramik', 'semen', 'pasir pasang', 'pintu', 'lem']
    },
    atap_plafon: {
        label: 'Perbaikan Atap / Plafon / Genteng',
        matchRe: /\b(atap|plafon|genteng|bocor|seng|spandek|talang|gypsum|reng|baja\s*ringan)\b/i,
        reks: ['5.1.02.01.01.0001'],
        keywords: ['plafon', 'list-list gypsum', 'genteng', 'seng-seng', 'reng-reng', 'besi hollow', 'paku-paku', 'baut-baut', 'talang']
    },
    pintu_jendela: {
        label: 'Perbaikan Pintu, Jendela & Kunci',
        matchRe: /\b(pintu|jendela|kusen|engsel|kunci|grendel|handle|kaca|tralis)\b/i,
        reks: ['5.1.02.01.01.0001'],
        keywords: ['engsel-engsel nylon', 'kunci-kunci', 'handle jendela', 'grendel', 'kaca-kaca', 'sekrup-sekrup', 'kuas-kuas', 'cat-cat']
    },
    lantai_dinding: {
        label: 'Perbaikan Lantai / Keramik / Dinding',
        matchRe: /\b(lantai|keramik|ubin|dinding|tembok|retak|plester|acian|bata|pagar)\b/i,
        reks: ['5.1.02.01.01.0001'],
        keywords: ['ubin-ubin keramik', 'semen', 'mortar', 'pasir', 'bata', 'cat-cat tembok', 'kuas-kuas', 'paku-paku']
    },
    listrik: {
        label: 'Perbaikan Instalasi Listrik Sekolah',
        matchRe: /\b(listrik|lampu|kabel|saklar|stop\s*kontak|mcb|korslet|fitting|kwh|instalasi)\b/i,
        reks: ['5.1.02.01.01.0031', '5.1.02.01.01.0001'],
        keywords: ['lampu-lampu led', 'kabel listrik-kabel nym', 'saklar', 'stop kontak', 'mcb-', 'fitting-fitting', 'isolasi listrik', 'steker']
    },
    umum: {
        label: 'Pemeliharaan Umum Bangunan Sekolah',
        matchRe: /.*/,
        reks: ['5.1.02.01.01.0001'],
        keywords: ['cat-cat tembok', 'ubin-ubin keramik', 'semen', 'pasir', 'paku-paku', 'engsel-engsel', 'kunci-kunci', 'kuas-kuas', 'amplas-amplas']
    }
};

function _detectMaintJobType(text) {
    const s = String(text || '');
    for (const key of ['listrik', 'wc_sanitasi', 'atap_plafon', 'pintu_jendela', 'pengecatan', 'lantai_dinding']) {
        if (MAINT_JOB_PROFILES[key].matchRe.test(s)) return key;
    }
    return 'umum';
}

function _getBkuPemeliharaanCandidates() {
    const out = [];
    const seen = new Set();
    (appState.transactions || []).forEach(tx => {
        const rek = String(tx.rekening || '');
        const prog = String(tx.program || '');
        const ur = String(tx.uraian || '');
        const tot = (tx.items || []).reduce((s, it) => s + Math.round((Number(it.vol) || 0) * (Number(it.harga) || 0)), 0);
        if (tot <= 0) return;
        const isMaint = rek.startsWith('5.1.02.03.') || rek === '5.1.02.01.01.0001' || prog.startsWith('05.08.')
            || /pemeliharaan|rehab|renov|bangunan|tukang|cat\b|pintu|pipa|wc|atap|pagar|listrik/i.test(ur);
        if (!isMaint || rek.startsWith('5.2.')) return;
        const key = `${tx.noBukti}|${tot}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ id: tx.id, source: 'SPJ', noBukti: tx.noBukti || '-', program: prog || '05.08.01.', rekening: rek, uraian: ur, nominal: tot, tanggal: tx.tanggal || '' });
    });
    (appState.drafts || []).forEach(d => {
        const rek = String(d.rekening || '');
        const prog = String(d.program || '');
        const ur = String(d.uraian || '');
        const nom = Math.round(Number(d.jumlah) || 0);
        if (nom <= 0 || rek.startsWith('5.2.')) return;
        const isMaint = rek.startsWith('5.1.02.03.') || rek === '5.1.02.01.01.0001' || rek === '5.1.02.02.01.0016' || prog.startsWith('05.08.');
        if (!isMaint) return;
        const key = `${d.noBukti}|${nom}`;
        if (seen.has(key)) return;
        seen.add(key);
        out.push({ id: d.id, source: 'BKU', noBukti: d.noBukti || '-', program: prog || '05.08.01.', rekening: rek, uraian: ur, nominal: nom, tanggal: d.tanggal || '' });
    });
    return out;
}

async function openMaintAutoRabModal() {
    if (!getActiveMaintPkg()) {
        if (typeof createNewMaintPackage === 'function') createNewMaintPackage();
    }
    const pkg = getActiveMaintPkg();
    if (!pkg) return;

    const modal = document.getElementById('modal-maint-auto-rab');
    if (modal) modal.classList.remove('hidden');

    const bkuSel = document.getElementById('autorab-bku-select');
    const cands = _getBkuPemeliharaanCandidates();
    if (bkuSel) {
        bkuSel.innerHTML = `<option value="">-- Ketik target manual, atau pilih baris BKU Pemeliharaan (${cands.length} ditemukan) --</option>`
            + cands.map((c, i) => `<option value="${i}">[${esc(c.source)} • ${esc(c.noBukti)}] ${esc(c.uraian.slice(0, 52))} — ${fmtRp(c.nominal)}</option>`).join('');
    }
    window.__maintAutoRabCands = cands;

    const inpNom = document.getElementById('autorab-target-nominal');
    const tot = calcMaintenancePackageTotals(pkg);
    if (inpNom && (!inpNom.value || Number(inpNom.value) <= 0)) {
        inpNom.value = String(pkg.paguRab > 0 ? pkg.paguRab : (tot.grandTotal > 0 ? tot.grandTotal : 5000000));
    }
    const jobSel = document.getElementById('autorab-job-type');
    if (jobSel) jobSel.value = _detectMaintJobType(pkg.namaPaket || '');

    const prevBox = document.getElementById('autorab-preview-box');
    if (prevBox) prevBox.innerHTML = '<div class="py-6 text-center text-slate-500"><i class="fa-solid fa-spinner fa-spin mr-1.5"></i>Memuat katalog harga SSH ARKAS 2027…</div>';
    try {
        await _lazyLoadSshScript('barjas');
        generateMaintAutoRabPreview(false);
    } catch (err) {
        if (prevBox) prevBox.innerHTML = `<div class="py-5 text-center text-rose-600 font-semibold">${esc(err?.message || err)}</div>`;
    }
}

function handleMaintAutoRabPickBku(idxStr) {
    const idx = parseInt(idxStr, 10);
    const cand = Number.isInteger(idx) ? (window.__maintAutoRabCands || [])[idx] : null;
    if (!cand) return;
    const inpNom = document.getElementById('autorab-target-nominal');
    const inpBnu = document.getElementById('autorab-source-bnu');
    const jobSel = document.getElementById('autorab-job-type');
    if (inpNom) inpNom.value = String(cand.nominal);
    if (inpBnu) inpBnu.value = cand.noBukti !== '-' ? cand.noBukti : '';
    if (jobSel) jobSel.value = _detectMaintJobType(cand.uraian);
    generateMaintAutoRabPreview(true);
}

function _seededPick(arr, seedOffset) {
    if (!arr.length) return null;
    return arr[Math.abs(seedOffset) % arr.length];
}

function _roundDownRp1000(val) {
    const n = Math.max(0, Math.round(Number(val) || 0));
    if (n < 1000) return n;
    return Math.floor(n / 1000) * 1000;
}

function roundActiveMaintPricesToThousand() {
    const pkg = typeof getActiveMaintPkg === 'function' ? getActiveMaintPkg() : null;
    if (!pkg) return;
    const prevGrand = calcMaintenancePackageTotals(pkg).grandTotal;
    const targetKeep = pkg.paguRab > 0 ? Math.round(Number(pkg.paguRab)) : prevGrand;
    let changed = 0;

    (pkg.tukangItems || []).forEach(it => {
        const oldT = Math.round(Number(it.tarif) || 0);
        const newT = _roundDownRp1000(oldT);
        if (newT !== oldT) { it.tarif = newT; changed++; }
        const v = Number(it.vol) || 1;
        if (v !== Math.round(v)) { it.vol = Math.max(1, Math.round(v)); changed++; }
    });
    ['barjasItems', 'modalItems'].forEach(key => {
        (pkg[key] || []).forEach(it => {
            if (/Bahan Bantu & Pelengkap Pemeliharaan/i.test(String(it.nama || ''))) return;
            const oldH = Math.round(Number(it.harga) || 0);
            const newH = _roundDownRp1000(oldH);
            if (newH !== oldH) { it.harga = newH; changed++; }
            const v = Number(it.vol) || 1;
            if (v !== Math.round(v)) { it.vol = Math.max(1, Math.round(v)); changed++; }
        });
    });

    // Sesuaikan baris pelengkap agar Grand Total tetap pas target (bebas receh ratusan!)
    const adjIdx = (pkg.barjasItems || []).findIndex(it => /Bahan Bantu & Pelengkap Pemeliharaan/i.test(String(it.nama || '')));
    const curWithoutAdj = calcMaintenancePackageTotals({
        ...pkg,
        barjasItems: (pkg.barjasItems || []).filter((_, i) => i !== adjIdx)
    }).grandTotal;
    const newRem = targetKeep - curWithoutAdj;
    if (newRem > 0) {
        if (adjIdx >= 0) {
            pkg.barjasItems[adjIdx].vol = 1;
            pkg.barjasItems[adjIdx].harga = newRem;
        } else if (changed > 0) {
            pkg.barjasItems.push({
                id: `mb-rnd-adj-${Date.now()}`, sourceRef: null, idBarang: '',
                tanggal: '', noBukti: pkg.barjasItems?.[0]?.noBukti || '',
                rekening: '5.1.02.01.01.0001',
                nama: 'Bahan Bantu & Pelengkap Pemeliharaan (Sesuaikan / Ganti Item)',
                spesifikasi: 'Penyesuaian pas target nominal', vol: 1, satuan: 'paket', harga: newRem, penyedia: ''
            });
        }
    } else if (adjIdx >= 0 && newRem === 0) {
        pkg.barjasItems.splice(adjIdx, 1);
    }

    saveState();
    renderMaintenanceModule();
    toast(`Harga satuan & jumlah berhasil dibulatkan per Rp 1.000 (bebas receh ratusan, Total tetap ${fmtRp(calcMaintenancePackageTotals(pkg).grandTotal)}).`, 'success');
}

function computeMaintAutoRabAllocation(targetRp, jobType = 'umum', laborPct = 30, seed = 0, sourceBnu = '') {
    const target = Math.max(0, Math.round(Number(targetRp) || 0));
    const catalog = Array.isArray(window.__SSH_ARKAS_2027_BARJAS) ? window.__SSH_ARKAS_2027_BARJAS : [];
    const profile = MAINT_JOB_PROFILES[jobType] || MAINT_JOB_PROFILES.umum;
    const tukangItems = [];
    const barjasItems = [];
    if (target <= 0) return { tukang: [], barjas: [], sisaPenyesuaian: 0, target: 0, sourceBnu };

    // 1. Alokasi Upah Tukang dari harga SSH resmi BARJAS.ods (Rp 180.000 & Rp 150.000/OH)
    const sshTukang = catalog.find(r => r[1] === '5.1.02.02.01.0016' && /upah\s*kerja\s*tukang/i.test(r[2]))
        || ['8.1.02.02.01.0016.10001-1-510202010016', '5.1.02.02.01.0016', 'Upah Kerja Tukang', 'Orang/hari', 180000];
    const sshKenek = catalog.find(r => r[1] === '5.1.02.02.01.0016' && /kenek/i.test(r[2]))
        || ['8.1.02.02.01.0016.10002-1-510202010016', '5.1.02.02.01.0016', 'Upah Kerja Kenek Bangunan', 'Orang/hari', 150000];

    const targetUpah = Math.round(target * (Math.max(0, Math.min(70, Number(laborPct) || 0)) / 100));
    let usedUpah = 0;
    if (targetUpah >= sshTukang[4]) {
        const pairCost = sshTukang[4] + sshKenek[4]; // 330.000 / hari (1 tukang + 1 kenek)
        let tukangDays = 0, kenekDays = 0;
        if (targetUpah >= pairCost) {
            const pairs = Math.floor(targetUpah / pairCost);
            tukangDays = pairs;
            kenekDays = pairs;
            let remU = targetUpah - pairs * pairCost;
            if (remU >= sshTukang[4]) { tukangDays += 1; }
            else if (remU >= sshKenek[4]) { kenekDays += 1; }
        } else {
            tukangDays = Math.floor(targetUpah / sshTukang[4]);
        }
        if (tukangDays > 0) {
            tukangItems.push({
                id: 'mt-auto-1-' + Date.now(), sourceRef: null, idBarang: sshTukang[0],
                nama: 'Tukang Bangunan (Sesuaikan Nama)', keahlian: 'Upah Kerja Tukang',
                noBukti: sourceBnu, vol: tukangDays, satuan: 'Orang/hari', tarif: sshTukang[4], pphPersen: 0
            });
            usedUpah += tukangDays * sshTukang[4];
        }
        if (kenekDays > 0) {
            tukangItems.push({
                id: 'mt-auto-2-' + Date.now(), sourceRef: null, idBarang: sshKenek[0],
                nama: 'Kenek / Pekerja (Sesuaikan Nama)', keahlian: 'Upah Kerja Kenek Bangunan',
                noBukti: sourceBnu, vol: kenekDays, satuan: 'Orang/hari', tarif: sshKenek[4], pphPersen: 0
            });
            usedUpah += kenekDays * sshKenek[4];
        }
    }

    // 2. Alokasi Bahan Bangunan / Barjas resmi dari BARJAS.ods
    const maxItemHarga = Math.max(250000, Math.round((target - usedUpah) * 0.45));
    const pickedIds = new Set();
    const chosenMaterials = [];
    for (const kw of profile.keywords) {
        const cands = catalog.filter(r =>
            profile.reks.includes(r[1])
            && !pickedIds.has(r[0])
            && r[2].toLowerCase().includes(kw)
            && !MAINT_EXCLUDE_RE.test(r[2])
            && r[4] >= 4000
            && r[4] <= maxItemHarga
        ).sort((a, b) => a[4] - b[4]);
        const pick = _seededPick(cands, seed + chosenMaterials.length);
        if (pick) {
            pickedIds.add(pick[0]);
            chosenMaterials.push(pick);
        }
        if (chosenMaterials.length >= 6) break;
    }
    // Fallback jika katalog kosong / kata kunci kurang
    if (!chosenMaterials.length && catalog.length) {
        const fallbackPool = catalog.filter(r => r[1] === '5.1.02.01.01.0001' && !MAINT_EXCLUDE_RE.test(r[2]) && r[4] >= 10000 && r[4] <= maxItemHarga).slice(0, 40);
        for (let i = 0; i < Math.min(5, fallbackPool.length); i++) {
            const p = _seededPick(fallbackPool, seed + i * 3);
            if (p && !pickedIds.has(p[0])) { pickedIds.add(p[0]); chosenMaterials.push(p); }
        }
    }

    let remaining = Math.max(0, target - usedUpah);
    // Bagi anggaran bahan proporsional (item awal dapat porsi lebih besar)
    const weights = chosenMaterials.map((_, i) => i === 0 ? 1.8 : (i === 1 ? 1.4 : (i === 2 ? 1.15 : 0.85)));
    const wSum = weights.reduce((a, b) => a + b, 0) || 1;
    chosenMaterials.forEach((m, i) => {
        const share = Math.round(((target - usedUpah) * weights[i]) / wSum);
        const unitPrice = Math.max(1000, _roundDownRp1000(m[4]));
        let vol = Math.max(1, Math.floor(share / unitPrice));
        while (vol > 0 && vol * unitPrice > remaining) vol--;
        if (vol > 0) {
            remaining -= vol * unitPrice;
            barjasItems.push({
                id: `mb-auto-${i}-${Date.now()}`, sourceRef: null, idBarang: m[0],
                tanggal: '', noBukti: sourceBnu, rekening: m[1],
                nama: m[2], spesifikasi: '', vol, satuan: m[3] || 'paket', harga: unitPrice, penyedia: ''
            });
        }
    });

    // 3. Isi sisa dengan item SSH kecil agar makin dekat ke target (dibulatkan per Rp 1.000)
    if (remaining >= 10000 && catalog.length) {
        const smallPool = catalog.filter(r =>
            profile.reks.includes(r[1])
            && !MAINT_EXCLUDE_RE.test(r[2])
            && r[4] >= 4000 && r[4] <= Math.min(remaining, 85000)
            && /kuas|amplas|paku|sekrup|lem|isolasi|cat|fitting|steker|engsel|kran/i.test(r[2])
        ).sort((a, b) => b[4] - a[4]);
        for (const sp of smallPool) {
            const spPrice = Math.max(1000, _roundDownRp1000(sp[4]));
            if (remaining < spPrice) continue;
            const addV = Math.min(8, Math.floor(remaining / spPrice));
            if (addV <= 0) continue;
            const existing = barjasItems.find(it => it.idBarang === sp[0]);
            if (existing) existing.vol += addV;
            else {
                barjasItems.push({
                    id: `mb-auto-fill-${barjasItems.length}-${Date.now()}`, sourceRef: null, idBarang: sp[0],
                    tanggal: '', noBukti: sourceBnu, rekening: sp[1],
                    nama: sp[2], spesifikasi: '', vol: addV, satuan: sp[3] || 'Buah', harga: spPrice, penyedia: ''
                });
            }
            remaining -= addV * spPrice;
            if (remaining < 15000) break;
        }
    }

    // 4. Penyesuaian presisi rupiah terakhir agar Total === EXACT target (Selisih Rp 0)
    if (remaining > 0) {
        barjasItems.push({
            id: `mb-auto-adj-${Date.now()}`, sourceRef: null, idBarang: '',
            tanggal: '', noBukti: sourceBnu, rekening: profile.reks[0] || '5.1.02.01.01.0001',
            nama: 'Bahan Bantu & Pelengkap Pemeliharaan (Sesuaikan / Ganti Item)',
            spesifikasi: 'Penyesuaian pas target nominal', vol: 1, satuan: 'paket', harga: remaining, penyedia: ''
        });
    }

    return { tukang: tukangItems, barjas: barjasItems, sisaPenyesuaian: remaining, target, sourceBnu };
}

function generateMaintAutoRabPreview(newVariation = false) {
    if (newVariation) _maintAutoRabSeed++;
    const target = Math.max(0, Math.round(Number(document.getElementById('autorab-target-nominal')?.value) || 0));
    const jobType = document.getElementById('autorab-job-type')?.value || 'umum';
    const laborPct = Number(document.getElementById('autorab-labor-pct')?.value ?? 30);
    const sourceBnu = String(document.getElementById('autorab-source-bnu')?.value || '').trim();
    const lblPct = document.getElementById('autorab-labor-pct-lbl');
    if (lblPct) lblPct.textContent = `${laborPct}% Upah : ${100 - laborPct}% Bahan`;

    _maintAutoRabDraft = computeMaintAutoRabAllocation(target, jobType, laborPct, _maintAutoRabSeed, sourceBnu);
    const d = _maintAutoRabDraft;
    const sumT = d.tukang.reduce((s, x) => s + Math.round(x.vol * x.tarif), 0);
    const sumB = d.barjas.reduce((s, x) => s + Math.round(x.vol * x.harga), 0);
    const box = document.getElementById('autorab-preview-box');
    if (!box) return;
    if (target <= 0) {
        box.innerHTML = '<div class="py-6 text-center text-slate-400 italic">Masukkan nominal target pemeliharaan (contoh: 5000000).</div>';
        return;
    }

    box.innerHTML = `
        <div class="grid grid-cols-3 gap-2 text-xs mb-2.5 tabular-nums">
            <div class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2"><div class="text-[10px] text-amber-800 font-semibold">Upah Tukang (${d.tukang.length} baris)</div><div class="font-extrabold text-amber-950">${fmtRp(sumT)}</div></div>
            <div class="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2"><div class="text-[10px] text-[#0d5da6] font-semibold">Bahan Barjas (${d.barjas.length} baris)</div><div class="font-extrabold text-slate-900">${fmtRp(sumB)}</div></div>
            <div class="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2"><div class="text-[10px] text-[#107c41] font-semibold">Total Pas Target (Selisih Rp 0)</div><div class="font-extrabold text-[#107c41]">${fmtRp(sumT + sumB)}</div></div>
        </div>
        <div class="border border-slate-200 rounded-xl overflow-x-auto max-h-60">
            <table class="w-full text-[11px] border-collapse tabular-nums">
                <thead class="sticky top-0 bg-slate-100">
                    <tr class="text-slate-600 font-bold border-b border-slate-200">
                        <th class="py-1.5 px-2 text-left w-20">Kelompok</th>
                        <th class="py-1.5 px-2 text-left">Uraian Item (Harga Resmi SSH 2027)</th>
                        <th class="py-1.5 px-2 w-20 text-center">Vol</th>
                        <th class="py-1.5 px-2 w-24 text-right">Harga Sat</th>
                        <th class="py-1.5 px-2 w-24 text-right">Jumlah</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    ${d.tukang.map(x => `<tr class="bg-amber-50/30"><td class="py-1 px-2 font-bold text-amber-800">Upah</td><td class="py-1 px-2 font-semibold">${esc(x.keahlian)}</td><td class="py-1 px-2 text-center">${x.vol} ${esc(x.satuan)}</td><td class="py-1 px-2 text-right">${fmtRp(x.tarif, false)}</td><td class="py-1 px-2 text-right font-bold">${fmtRp(x.vol * x.tarif, false)}</td></tr>`).join('')}
                    ${d.barjas.map(x => `<tr><td class="py-1 px-2 font-bold text-[#0d5da6]">Barjas</td><td class="py-1 px-2"><div class="font-semibold">${esc(x.nama)}</div>${x.idBarang ? `<div class="text-[9.5px] font-mono text-slate-400">${esc(x.idBarang)}</div>` : '<div class="text-[9.5px] text-amber-700 font-semibold">Baris penyesuaian sisa — bebas diedit/diganti</div>'}</td><td class="py-1 px-2 text-center">${x.vol} ${esc(x.satuan)}</td><td class="py-1 px-2 text-right">${fmtRp(x.harga, false)}</td><td class="py-1 px-2 text-right font-bold">${fmtRp(Math.round(x.vol * x.harga), false)}</td></tr>`).join('')}
                </tbody>
            </table>
        </div>`;
}

function applyMaintAutoRabToPackage() {
    const pkg = getActiveMaintPkg();
    if (!pkg || !_maintAutoRabDraft || _maintAutoRabDraft.target <= 0) {
        toast('Isi nominal target terlebih dahulu.', 'error');
        return;
    }
    const replace = Boolean(document.getElementById('chk-autorab-replace')?.checked);
    const jobType = document.getElementById('autorab-job-type')?.value || 'umum';
    const profile = MAINT_JOB_PROFILES[jobType] || MAINT_JOB_PROFILES.umum;

    pkg.paguRab = _maintAutoRabDraft.target;
    if (_maintAutoRabDraft.sourceBnu) pkg.noBukti = _maintAutoRabDraft.sourceBnu;
    if (replace) {
        pkg.tukangItems = JSON.parse(JSON.stringify(_maintAutoRabDraft.tukang));
        pkg.barjasItems = JSON.parse(JSON.stringify(_maintAutoRabDraft.barjas));
    } else {
        pkg.tukangItems = (pkg.tukangItems || []).concat(JSON.parse(JSON.stringify(_maintAutoRabDraft.tukang)));
        pkg.barjasItems = (pkg.barjasItems || []).concat(JSON.parse(JSON.stringify(_maintAutoRabDraft.barjas)));
    }
    if (!pkg.namaPaket || /Pemeliharaan Sarana & Prasarana$/i.test(pkg.namaPaket)) {
        pkg.namaPaket = profile.label;
    }
    saveState();
    closeModal('modal-maint-auto-rab');
    renderMaintenanceModule();
    toast(`Rincian otomatis pas ${fmtRp(_maintAutoRabDraft.target)} (Selisih Rp 0) berhasil diterapkan! Silakan edit & sesuaikan tiap baris.`, 'success');
}
