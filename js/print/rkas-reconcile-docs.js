// ==================== TAMPILAN UI, CETAK RESMI & EKSPOR EXCEL PENYISIRAN SISA RKAS ====================
function _formatStatusBadgeRkas(status) {
    if (status === 'zero') {
        return '<span class="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-[10.5px] font-bold whitespace-nowrap">Terlewat 0%</span>';
    }
    if (status === 'partial') {
        return '<span class="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] font-bold whitespace-nowrap">Sisa Menggantung</span>';
    }
    if (status === 'over') {
        return '<span class="px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200 text-purple-800 text-[10.5px] font-bold whitespace-nowrap">Melebihi Pagu / Cek Kode</span>';
    }
    return '<span class="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#107c41] text-[10.5px] font-bold whitespace-nowrap">Tuntas 100%</span>';
}

function _formatKategoriModulLabel(kat) {
    const map = {
        spj: 'SPJ Barang/Jasa',
        konsumsi: 'Konsumsi Rapat',
        honor: 'Honor Guru/Tendik',
        tukang: 'Upah Tukang',
        ekskul: 'Honor Ekskul',
        kuota: 'Pulsa / Kuota',
        transpor: 'Transpor / SPPD'
    };
    return map[kat] || 'SPJ Barang/Jasa';
}

function renderRkasReconcileBadge() {
    const badge = document.getElementById('badge-rkas-sisa-count');
    if (!badge) return;
    const rec = computeRkasVsBkuReconciliation();
    if (!rec.hasRkasItems) {
        badge.textContent = '0';
        badge.className = 'ml-1 px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold';
        return;
    }
    if (rec.totalRealisasi > rec.totalRkas + 1000) {
        badge.textContent = 'Cek RKAS';
        badge.className = 'ml-1 px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold';
    } else if (rec.counts.unspentTotal > 0) {
        badge.textContent = `${rec.counts.unspentTotal} Sisa`;
        badge.className = 'ml-1 px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold';
    } else {
        badge.textContent = 'Klop';
        badge.className = 'ml-1 px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold';
    }
}

function _isRkasBkuSchoolOrPaguMismatch(rec) {
    if (!rec || !rec.hasRkasItems) return false;
    const npsnMismatch = Boolean(rec.rkasSchoolNpsn && rec.bkuSchoolNpsn && rec.rkasSchoolNpsn !== rec.bkuSchoolNpsn);
    if (npsnMismatch) return true;
    return rec.totalRkas > 0 && (rec.totalRealisasi > rec.totalRkas + 1000 || (rec.counts.over >= 5 && rec.sisaNettoRkas < -1000));
}

function renderRkasReconcileSummaryBanner() {
    renderRkasReconcileBadge();
    const box = document.getElementById('bku-rkas-endapan-alert');
    if (!box) return;
    const rec = computeRkasVsBkuReconciliation();
    if (!rec.hasRkasItems || (appState.drafts || []).length === 0) {
        box.className = 'hidden';
        box.innerHTML = '';
        return;
    }
    box.classList.remove('hidden');
    if (_isRkasBkuSchoolOrPaguMismatch(rec)) {
        const npsnMismatch = Boolean(rec.rkasSchoolNpsn && rec.bkuSchoolNpsn && rec.rkasSchoolNpsn !== rec.bkuSchoolNpsn);
        const canRestore2026 = !npsnMismatch && String(appState?.school?.tahun || '2026') === '2026' && Math.abs(rec.totalRealisasi - 162240000) <= 1000 && typeof resetRkas12ToVerified2026 === 'function';
        const titleHtml = npsnMismatch
            ? `RKAS &amp; BKU Berasal dari Sekolah Berbeda (<span class="text-rose-700 font-extrabold">NPSN ${esc(rec.rkasSchoolNpsn)} vs ${esc(rec.bkuSchoolNpsn)}</span>)`
            : `Indikasi RKAS &amp; BKU Tidak Sepasang (Selisih <span class="text-rose-700 font-extrabold">${fmtRp(rec.sisaNettoRkas)}</span>)`;
        const descHtml = npsnMismatch
            ? `BKU aktif milik <strong>${esc(rec.bkuSchoolName || ('NPSN ' + rec.bkuSchoolNpsn))}</strong> (${fmtRp(rec.totalRealisasi)}), sedangkan Kertas Kerja RKAS tersimpan masih milik <strong>${esc(rec.rkasSchoolName || ('NPSN ' + rec.rkasSchoolNpsn))}</strong> (${fmtRp(rec.totalRkas)}). Unggah file <strong>Kertas Kerja RKAS</strong> milik sekolah aktif di Kotak B agar rekonsiliasi 100% klop.`
            : `Pagu Kertas Kerja RKAS tersimpan (<strong>${fmtRp(rec.totalRkas)}</strong>) lebih kecil dari realisasi BKU aktif (<strong>${fmtRp(rec.totalRealisasi)}</strong>). Biasanya terjadi bila Anda mengunggah ulang BKU sekolah lain tanpa ikut mengganti file <strong>Kertas Kerja RKAS</strong> di Kotak B.`;
        box.className = 'rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
        box.innerHTML = `
            <div class="flex items-start gap-3 min-w-0">
                <div class="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                    <i class="fa-solid fa-triangle-exclamation text-sm"></i>
                </div>
                <div class="min-w-0 text-xs">
                    <div class="font-bold text-slate-900">${titleHtml}</div>
                    <p class="text-[11px] text-slate-600 mt-0.5">${descHtml}</p>
                </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                ${canRestore2026 ? `<button type="button" onclick="resetRkas12ToVerified2026()" class="px-3 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold cursor-pointer transition">Pulihkan RKAS 2026</button>` : ''}
                <button type="button" onclick="document.getElementById('inp-file-rkas-main')?.click()" class="px-3.5 py-2 rounded-xl bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition">
                    <span>Upload RKAS Sekolah Ini</span>
                </button>
            </div>`;
        return;
    }
    if (rec.totalSisaPositif > 0) {
        box.className = 'rounded-2xl border border-amber-300 bg-amber-50/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
        box.innerHTML = `
            <div class="flex items-start gap-3 min-w-0">
                <div class="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                    <i class="fa-solid fa-magnifying-glass-dollar text-sm"></i>
                </div>
                <div class="min-w-0 text-xs">
                    <div class="font-bold text-slate-900">
                        Deteksi Sisa Anggaran RKAS &amp; Dana Mengendap: <span class="text-rose-700 font-extrabold">${fmtRp(rec.totalSisaPositif)}</span> belum naik ke BKU
                    </div>
                    <p class="text-[11px] text-slate-600 mt-0.5">
                        Terdapat <strong>${rec.counts.zero} kegiatan terlewat (0%)</strong> dan <strong>${rec.counts.partial} kegiatan bersisa eceran/parsial</strong> (${rec.counts.unspentItems} item barang/jasa) • Saldo Bank BKU saat ini: <strong>${fmtRp(rec.saldoMengendapBank)}</strong>.
                    </p>
                </div>
            </div>
            <button type="button" onclick="switchSpjTab('rekonsiliasi')" class="px-3.5 py-2 rounded-xl bg-[#0d5da6] hover:bg-[#0b4f90] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shrink-0 transition">
                <span>Sisir Sisa RKAS</span><i class="fa-solid fa-arrow-right text-[10px]"></i>
            </button>`;
    } else {
        box.className = 'rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs';
        box.innerHTML = `
            <div class="font-semibold text-emerald-950 inline-flex items-center gap-2">
                <i class="fa-solid fa-circle-check text-[#107c41]"></i>
                <span>Seluruh anggaran RKAS (${fmtRp(rec.totalRkas)}) telah 100% terealisasi di BKU tanpa dana mengendap.</span>
            </div>
            <button type="button" onclick="switchSpjTab('rekonsiliasi')" class="text-[#0d5da6] font-bold hover:underline cursor-pointer">Lihat Detail &rarr;</button>`;
    }
}

function renderRkasReconcileView() {
    renderRkasReconcileBadge();
    const pane = document.getElementById('spj-pane-rekonsiliasi');
    if (!pane) return;

    const prevSearchEl = document.getElementById('rkas-rec-search');
    const searchVal = prevSearchEl ? prevSearchEl.value : '';
    const wasFocused = prevSearchEl && document.activeElement === prevSearchEl;
    const selPos = prevSearchEl ? prevSearchEl.selectionStart : 0;

    const rec = computeRkasVsBkuReconciliation();
    const q = searchVal.trim().toLowerCase();

    // Temuan Pintar (Diagnostik Otomatis)
    const partialSmall = rec.kegiatanRows.filter(k => k.status === 'partial').sort((a, b) => a.sisa - b.sisa);
    const zeroList = rec.kegiatanRows.filter(k => k.status === 'zero');
    const monthShortfalls = rec.monthlyAnalysis.filter(m => m.hasTarget && m.selisihBulan > 0);

    let findingsHtml = '';
    if (rec.totalSisaPositif === 0 && rec.totalOverRealisasi === 0) {
        findingsHtml = `
        <div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-950 flex items-center gap-2.5">
            <i class="fa-solid fa-circle-check text-[#107c41] text-base"></i>
            <div><strong>100% Tuntas &amp; Klop:</strong> Seluruh kegiatan dan rincian kertas kerja RKAS telah masuk ke BKU tanpa sisa dana mengendap di tabungan.</div>
        </div>`;
    } else {
        const bullets = [];
        if (zeroList.length > 0) {
            const sumZero = zeroList.reduce((s, k) => s + k.sisa, 0);
            const sampleZero = zeroList.slice(0, 3).map(k => `<strong>${esc(k.kode)}</strong> ${esc(k.nama.slice(0, 42))} (${fmtRp(k.sisa)})`).join(', ');
            bullets.push(`<li><strong>${zeroList.length} Kegiatan Terlewat Total (0% = ${fmtRp(sumZero)}):</strong> belum pernah direalisasikan sama sekali di BKU — di antaranya ${sampleZero}${zeroList.length > 3 ? ', dst.' : '.'}</li>`);
        }
        if (partialSmall.length > 0) {
            const sumPart = partialSmall.reduce((s, k) => s + k.sisa, 0);
            const examples = partialSmall.slice(0, 3).map(k => {
                const mLbl = k.lastActiveMonth && typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(k.lastActiveMonth) : (k.lastActiveMonth || 'bulan lalu');
                return `<strong>${esc(k.kode)}</strong> sisa <strong>${fmtRp(k.sisa)}</strong> (terakhir transaksi ${esc(mLbl)})`;
            }).join('; ');
            bullets.push(`<li><strong>${partialSmall.length} Kegiatan Bersisa Eceran / Menggantung (${fmtRp(sumPart)}):</strong> kegiatan sudah jalan sebagian namun masih ada sisa yang belum naik ke BKU — contoh: ${examples}.</li>`);
        }
        if (rec.tahap1.endapan > 0) {
            bullets.push(`<li><strong>Endapan Akhir Tahap 1 (Juni):</strong> dari dana masuk Tahap 1 (${fmtRp(rec.tahap1.masuk)}), terealisasi Jan–Jun sebesar ${fmtRp(rec.tahap1.belanja)} sehingga sempat mengendap <strong>${fmtRp(rec.tahap1.endapan)}</strong> di rekening.</li>`);
        }
        if (monthShortfalls.length > 0) {
            const msTxt = monthShortfalls.map(m => `<strong>${esc(m.monthName)}</strong> kurang ${fmtRp(m.selisihBulan)}`).join(', ');
            bullets.push(`<li><strong>Selisih Target Bulanan:</strong> bulan yang realisasi BKU-nya di bawah rencana bulanan: ${msTxt}.</li>`);
        }
        if (_isRkasBkuSchoolOrPaguMismatch(rec)) {
            const canRestore2026 = String(appState?.school?.tahun || '2026') === '2026' && Math.abs(rec.totalRealisasi - 162240000) <= 1000 && typeof resetRkas12ToVerified2026 === 'function';
            bullets.unshift(`<li class="text-rose-800"><strong>Indikasi Kertas Kerja RKAS Tidak Sepasang dengan BKU (${fmtRp(rec.sisaNettoRkas)}):</strong> total realisasi BKU (${fmtRp(rec.totalRealisasi)}) melebihi Pagu RKAS tersimpan (${fmtRp(rec.totalRkas)} — <em>${esc(rec.sourceLabel)}</em>). Unggah ulang Kertas Kerja RKAS milik sekolah yang sama pada tombol <strong>1. Upload Kertas Kerja RKAS</strong>${canRestore2026 ? ' atau <button type="button" onclick="resetRkas12ToVerified2026()" class="underline font-bold text-[#0d5da6] cursor-pointer">pulihkan RKAS TA 2026 terverifikasi</button>' : ''}.</li>`);
        } else if (rec.totalOverRealisasi > 0) {
            bullets.push(`<li class="text-rose-800"><strong>Perhatian Kelebihan Kode (${fmtRp(rec.totalOverRealisasi)}):</strong> terdapat ${rec.counts.over} kegiatan yang nilai BKU-nya melebihi RKAS (periksa kemungkinan salah pilih Kode Kegiatan/Rekening saat input BKU).</li>`);
        }
        findingsHtml = `
        <div class="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs text-slate-800 space-y-1.5">
            <div class="font-bold text-slate-900 flex items-center gap-2">
                <i class="fa-solid fa-bell text-amber-600"></i>
                <span>Hasil Analisis Penyisiran Otomatis RKAS vs BKU &amp; Tabungan Bank</span>
            </div>
            <ul class="list-disc pl-5 space-y-1 text-[11.5px] leading-relaxed text-slate-700">${bullets.join('')}</ul>
        </div>`;
    }

    // Konten Sub-View Aktif
    let bodyContentHtml = '';
    if (_rkasRecSubView === 'kegiatan') {
        const filteredKeg = rec.kegiatanRows.filter(k => {
            if (_rkasRecStatusFilter === 'unspent' && k.sisa <= 0) return false;
            if (_rkasRecStatusFilter === 'zero' && k.status !== 'zero') return false;
            if (_rkasRecStatusFilter === 'partial' && k.status !== 'partial') return false;
            if (_rkasRecStatusFilter === 'over' && k.status !== 'over') return false;
            if (_rkasRecStatusFilter === 'done' && k.status !== 'done') return false;
            if (!q) return true;
            if (k.kode.toLowerCase().includes(q) || k.nama.toLowerCase().includes(q)) return true;
            return k.itemGroups.some(g => g.uraian.toLowerCase().includes(q) || g.rekening.toLowerCase().includes(q));
        });

        const rowsHtml = filteredKeg.length === 0
            ? `<tr><td colspan="8" class="py-8 text-center text-slate-500 font-medium">Tidak ada kegiatan pada filter ini. Klik filter <strong>Semua Kegiatan</strong> untuk melihat seluruh ${rec.kegiatanRows.length} kegiatan.</td></tr>`
            : filteredKeg.map((k, idx) => {
                const isOpen = _rkasRecExpandedProgs.has(k.kode) || Boolean(q);
                const lastMLbl = k.lastActiveMonth
                    ? (typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(k.lastActiveMonth) : k.lastActiveMonth)
                    : 'Belum pernah';
                const sisaCls = k.sisa > 0 ? 'text-rose-700 font-extrabold' : (k.sisa < 0 ? 'text-purple-700 font-extrabold' : 'text-[#107c41] font-bold');

                let detailHtml = '';
                if (isOpen) {
                    const subRows = k.itemGroups.map(g => {
                        const gSisaCls = g.sisa > 0 ? 'text-rose-700 font-bold' : (g.sisa < 0 ? 'text-purple-700 font-bold' : 'text-emerald-700 font-semibold');
                        const bnuInfo = g.bnuList.length
                            ? `${g.bnuList.slice(0, 4).join(', ')}${g.bnuList.length > 4 ? ` (+${g.bnuList.length - 4})` : ''}`
                            : 'Belum ada BNU';
                        const rowBg = g.sisa > 0 ? 'bg-amber-50/45' : (g.sisa < 0 ? 'bg-purple-50/40' : 'bg-white');
                        return `
                        <tr class="${rowBg} border-t border-slate-100 text-[11px]">
                            <td class="py-2 px-3 font-mono text-slate-500">${esc(g.rekening || '-')}</td>
                            <td class="py-2 px-3 text-slate-800">
                                <div class="font-semibold">${esc(g.uraian)}</div>
                                <div class="text-[10px] text-slate-500">Modul: ${esc(_formatKategoriModulLabel(g.kategori))} &bull; Bukti BKU: ${esc(bnuInfo)}</div>
                            </td>
                            <td class="py-2 px-3 text-right tabular-nums font-medium text-slate-700">${fmtRp(g.anggaranRkas)}</td>
                            <td class="py-2 px-3 text-right tabular-nums font-medium text-slate-700">${fmtRp(g.realisasiBku)}</td>
                            <td class="py-2 px-3 text-right tabular-nums ${gSisaCls}">${g.sisa === 0 ? 'Rp 0 (Lunas)' : fmtRp(g.sisa)}</td>
                            <td class="py-2 px-3 text-center">${_formatStatusBadgeRkas(g.status)}</td>
                        </tr>`;
                    }).join('');
                    detailHtml = `
                    <tr class="bg-slate-50/90">
                        <td colspan="8" class="p-3 border-b border-slate-200">
                            <div class="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                                <table class="w-full text-left border-collapse">
                                    <thead>
                                        <tr class="bg-slate-100 text-[10.5px] font-bold text-slate-600 uppercase">
                                            <th class="py-1.5 px-3 w-36">Kode Rekening</th>
                                            <th class="py-1.5 px-3">Rincian Barang / Jasa di Kertas Kerja RKAS</th>
                                            <th class="py-1.5 px-3 text-right w-32">Anggaran RKAS</th>
                                            <th class="py-1.5 px-3 text-right w-32">Naik ke BKU</th>
                                            <th class="py-1.5 px-3 text-right w-36">Sisa Belum Naik</th>
                                            <th class="py-1.5 px-3 text-center w-32">Status Item</th>
                                        </tr>
                                    </thead>
                                    <tbody>${subRows}</tbody>
                                </table>
                            </div>
                        </td>
                    </tr>`;
                }

                return `
                <tr onclick="toggleRkasRecKegiatanDetail('${esc(k.kode)}')" class="hover:bg-slate-50 cursor-pointer transition ${k.sisa > 0 ? 'bg-white' : 'bg-slate-50/30'}">
                    <td class="py-2.5 px-2.5 text-center text-slate-500 font-semibold">${idx + 1}</td>
                    <td class="py-2.5 px-2.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                        <i class="fa-solid fa-chevron-${isOpen ? 'down' : 'right'} text-[10px] text-slate-400 mr-1.5"></i>${esc(k.kode)}
                    </td>
                    <td class="py-2.5 px-3">
                        <div class="font-semibold text-slate-900">${esc(k.nama)}</div>
                        <div class="text-[10.5px] text-slate-500 mt-0.5">${k.itemGroups.length} rincian item${k.unspentSubCount > 0 ? ` &bull; <span class="text-rose-700 font-semibold">${k.unspentSubCount} item belum tuntas</span>` : ''}</div>
                    </td>
                    <td class="py-2.5 px-2.5 text-right tabular-nums font-semibold text-slate-800 whitespace-nowrap">${fmtRp(k.anggaran)}</td>
                    <td class="py-2.5 px-2.5 text-right tabular-nums font-semibold text-emerald-800 whitespace-nowrap">${fmtRp(k.realisasi)}</td>
                    <td class="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap ${sisaCls}">${fmtRp(k.sisa)}</td>
                    <td class="py-2.5 px-2.5 text-center text-[11px] text-slate-600 whitespace-nowrap">${esc(lastMLbl)}</td>
                    <td class="py-2.5 px-2.5 text-center">${_formatStatusBadgeRkas(k.status)}</td>
                </tr>${detailHtml}`;
            }).join('');

        bodyContentHtml = `
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
                ${[
                    ['unspent', `Belum Lunas / Mengendap (${rec.counts.unspentTotal})`],
                    ['zero', `Terlewat 0% (${rec.counts.zero})`],
                    ['partial', `Sisa Eceran / Parsial (${rec.counts.partial})`],
                    ['done', `Tuntas 100% (${rec.counts.done})`],
                    ['all', `Semua Kegiatan (${rec.counts.totalKegiatan})`]
                ].map(([key, lbl]) => `
                    <button type="button" onclick="setRkasRecStatusFilter('${key}')" class="px-3 py-1.5 rounded-lg font-semibold cursor-pointer transition ${_rkasRecStatusFilter === key ? 'bg-[#0f172a] text-white' : 'bg-slate-100 hover:bg-slate-200/70 text-slate-700'}">${esc(lbl)}</button>
                `).join('')}
            </div>
            <div class="flex items-center gap-1.5 text-xs">
                <button type="button" onclick="expandAllRkasRecKegiatan(true)" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold cursor-pointer">Buka Semua Rincian</button>
                <button type="button" onclick="expandAllRkasRecKegiatan(false)" class="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold cursor-pointer">Lipat</button>
            </div>
        </div>
        <div class="overflow-x-auto rounded-xl border border-slate-200">
            <table class="w-full text-xs border-collapse">
                <thead>
                    <tr class="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th class="py-2.5 px-2.5 text-center w-10">No</th>
                        <th class="py-2.5 px-2.5 text-left w-28">Kd. Kegiatan</th>
                        <th class="py-2.5 px-3 text-left min-w-[240px]">Nama Kegiatan RKAS (Klik baris untuk buka rincian barang)</th>
                        <th class="py-2.5 px-2.5 text-right w-32">Anggaran RKAS</th>
                        <th class="py-2.5 px-2.5 text-right w-32">Realisasi BKU</th>
                        <th class="py-2.5 px-2.5 text-right w-36">Sisa Mengendap</th>
                        <th class="py-2.5 px-2.5 text-center w-32">Terakhir di BKU</th>
                        <th class="py-2.5 px-2.5 text-center w-32">Status</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">${rowsHtml}</tbody>
                <tfoot>
                    <tr class="bg-slate-900 text-white font-bold text-xs">
                        <td colspan="3" class="py-2.5 px-3 text-right uppercase">TOTAL KESELURUHAN RKAS VS BKU TAHUNAN</td>
                        <td class="py-2.5 px-2.5 text-right tabular-nums">${fmtRp(rec.totalRkas)}</td>
                        <td class="py-2.5 px-2.5 text-right tabular-nums text-emerald-300">${fmtRp(rec.totalRealisasi)}</td>
                        <td class="py-2.5 px-2.5 text-right tabular-nums text-amber-300">${fmtRp(rec.sisaNettoRkas)}</td>
                        <td colspan="2" class="py-2.5 px-2.5 text-center text-[11px]">Serapan: ${fmtPctId(rec.totalRkas > 0 ? (rec.totalRealisasi / rec.totalRkas) * 100 : 0)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>`;
    } else if (_rkasRecSubView === 'rincian') {
        const itemsList = rec.flatUnspentItems.filter(it => {
            if (!q) return true;
            return it.uraian.toLowerCase().includes(q) || it.program.toLowerCase().includes(q) || it.rekening.toLowerCase().includes(q) || it.namaKegiatan.toLowerCase().includes(q);
        });
        const itemRowsHtml = itemsList.length === 0
            ? `<tr><td colspan="8" class="py-8 text-center text-slate-500 font-medium">Tidak ada item rincian tertinggal. Seluruh barang/jasa telah terealisasi sesuai RKAS!</td></tr>`
            : itemsList.map((it, idx) => {
                const mHist = it.monthsList.length
                    ? it.monthsList.map(m => (typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(m) : m)).join(', ')
                    : (it.kegiatanLastMonth ? `Kegiatan jalan di ${typeof formatMonthKeyLabel === 'function' ? formatMonthKeyLabel(it.kegiatanLastMonth) : it.kegiatanLastMonth}` : 'Belum pernah');
                const sCls = it.sisa > 0 ? 'text-rose-700 font-extrabold' : 'text-purple-700 font-bold';
                return `
                <tr class="hover:bg-slate-50">
                    <td class="py-2 px-2.5 text-center text-slate-500 font-semibold">${idx + 1}</td>
                    <td class="py-2 px-2.5 font-mono font-bold text-slate-800 whitespace-nowrap">${esc(it.program)}</td>
                    <td class="py-2 px-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">${esc(it.rekening || '-')}</td>
                    <td class="py-2 px-3">
                        <div class="font-semibold text-slate-900">${esc(it.uraian)}</div>
                        <div class="text-[10.5px] text-slate-500">${esc(it.namaKegiatan)}</div>
                    </td>
                    <td class="py-2 px-2.5 text-center"><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10.5px] font-semibold whitespace-nowrap">${esc(_formatKategoriModulLabel(it.kategori))}</span></td>
                    <td class="py-2 px-2.5 text-right tabular-nums text-slate-700 whitespace-nowrap">${fmtRp(it.anggaranRkas)}</td>
                    <td class="py-2 px-2.5 text-right tabular-nums text-emerald-800 whitespace-nowrap">${fmtRp(it.realisasiBku)}</td>
                    <td class="py-2 px-2.5 text-right tabular-nums whitespace-nowrap ${sCls}">${fmtRp(it.sisa)}</td>
                    <td class="py-2 px-2.5 text-[11px] text-slate-600">${esc(mHist)}</td>
                </tr>`;
            }).join('');

        bodyContentHtml = `
        <div class="text-xs text-slate-600 pb-1">
            Daftar langsung seluruh <strong>item barang / honor / konsumsi / jasa</strong> yang belum naik ke BKU atau masih menyisakan saldo eceran agar mudah disisir dan dikeluarkan sebelum tutup buku akhir tahun:
        </div>
        <div class="overflow-x-auto rounded-xl border border-slate-200">
            <table class="w-full text-xs border-collapse">
                <thead>
                    <tr class="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th class="py-2.5 px-2.5 text-center w-10">No</th>
                        <th class="py-2.5 px-2.5 text-left w-24">Kegiatan</th>
                        <th class="py-2.5 px-2.5 text-left w-36">Kode Rekening</th>
                        <th class="py-2.5 px-3 text-left min-w-[240px]">Nama Barang / Rincian Belum Naik BKU</th>
                        <th class="py-2.5 px-2.5 text-center w-32">Modul SPJ</th>
                        <th class="py-2.5 px-2.5 text-right w-28">Pagu Item</th>
                        <th class="py-2.5 px-2.5 text-right w-28">Sudah BKU</th>
                        <th class="py-2.5 px-2.5 text-right w-32">Sisa Harus Naik</th>
                        <th class="py-2.5 px-2.5 text-left w-40">Jejak Bulan</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">${itemRowsHtml}</tbody>
            </table>
        </div>`;
    } else {
        const mRowsHtml = rec.monthlyAnalysis.map(m => {
            const diffTxt = !m.hasTarget
                ? '<span class="text-slate-400">Isi rencana &rarr;</span>'
                : (m.selisihBulan > 0
                    ? `<span class="text-rose-700 font-extrabold">Kurang ${fmtRp(m.selisihBulan)}</span>`
                    : (m.selisihBulan < 0 ? `<span class="text-indigo-700 font-bold">+${fmtRp(Math.abs(m.selisihBulan))}</span>` : '<span class="text-[#107c41] font-bold">Klop Rp 0</span>'));
            const hangTxt = m.hangingActivities.length > 0
                ? `<div class="text-amber-800 font-semibold">${m.hangingActivities.length} kegiatan masih sisa ${fmtRp(m.hangingSum)}</div>
                   <div class="text-[10.5px] text-slate-500">${m.hangingActivities.map(k => `${esc(k.kode)} (${fmtRp(k.sisa)})`).join(', ')}</div>`
                : '<span class="text-slate-400">-</span>';
            return `
            <tr class="hover:bg-slate-50 ${m.monthIndex === 6 ? 'border-b-2 border-slate-300' : ''}">
                <td class="py-2 px-3 font-bold text-slate-800">${esc(m.monthName)} ${esc(rec.tahun)}</td>
                <td class="py-2 px-2.5 text-right tabular-nums text-emerald-800 font-semibold">${m.penerimaanBos > 0 ? fmtRp(m.penerimaanBos) : '-'}</td>
                <td class="py-1.5 px-2.5 text-right">
                    <input type="number" min="0" step="10000" value="${m.rencanaBulan > 0 ? m.rencanaBulan : ''}" placeholder="Target bulan (opsional)" onchange="updateRkasMonthlyTarget('${esc(m.monthKey)}', this.value)" class="w-40 text-right rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-[#0d5da6]">
                </td>
                <td class="py-2 px-2.5 text-right tabular-nums font-bold text-slate-900">${m.belanjaBku > 0 ? fmtRp(m.belanjaBku) : 'Rp 0'}</td>
                <td class="py-2 px-2.5 text-right tabular-nums whitespace-nowrap">${diffTxt}</td>
                <td class="py-2 px-2.5 text-right tabular-nums font-bold ${m.endSaldo > 0 ? 'text-amber-800' : 'text-slate-700'}">${fmtRp(m.endSaldo)}</td>
                <td class="py-2 px-3 text-xs">${hangTxt}</td>
            </tr>`;
        }).join('');

        bodyContentHtml = `
        <div class="text-xs text-slate-600 pb-1">
            Pantau dana masuk, target anggaran per bulan (misal Januari rencana Rp 12.000.000 vs realisasi Rp 11.900.000 &rarr; langsung terdeteksi <strong>Kurang Rp 100.000</strong>), saldo yang mengendap di bank tiap akhir bulan, serta kegiatan yang menggantung dari bulan tersebut:
        </div>
        <div class="overflow-x-auto rounded-xl border border-slate-200">
            <table class="w-full text-xs border-collapse">
                <thead>
                    <tr class="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <th class="py-2.5 px-3 text-left w-36">Bulan</th>
                        <th class="py-2.5 px-2.5 text-right w-32">Dana BOS Masuk</th>
                        <th class="py-2.5 px-2.5 text-right w-44">Rencana Anggaran Bulan</th>
                        <th class="py-2.5 px-2.5 text-right w-32">Realisasi BKU</th>
                        <th class="py-2.5 px-2.5 text-right w-36">Selisih Bulan Ini</th>
                        <th class="py-2.5 px-2.5 text-right w-36">Mengendap di Bank</th>
                        <th class="py-2.5 px-3 text-left min-w-[220px]">Kegiatan Parsial Menggantung dari Bulan Ini</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">${mRowsHtml}</tbody>
            </table>
        </div>`;
    }

    const bankKlopWithRkas = Math.abs(rec.selisihKasVsSisaRkas) <= 100;
    const bankSubNote = bankKlopWithRkas
        ? 'Klop 100% dengan Sisa Anggaran RKAS'
        : `Dana Masuk Bank: ${fmtRp(rec.totalDanaMasukBank)}`;

    pane.innerHTML = `
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div class="space-y-1">
                    <h3 class="font-extrabold text-base text-slate-900 flex flex-wrap items-center gap-2">
                        <i class="fa-solid fa-magnifying-glass-dollar text-[#0d5da6]"></i>
                        <span>Penyisiran Sisa Anggaran RKAS vs BKU Tahunan &amp; Deteksi Dana Mengendap</span>
                        <span class="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold">${esc(rec.sourceLabel)}</span>
                    </h3>
                    <p class="text-xs text-slate-500">
                        Membandingkan Rincian Kertas Kerja RKAS Tahunan dengan BKU Tahunan untuk menemukan kegiatan terlewat (0%) maupun sisa eceran yang belum naik ke BKU dan mengendap di rekening.
                    </p>
                </div>
                <div class="flex flex-wrap items-center gap-2 shrink-0">
                    <label class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-300" title="Unggah PDF atau Excel Kertas Kerja / Rincian Kertas Kerja RKAS Tahunan">
                        <i class="fa-solid fa-file-circle-check text-[#0d5da6]"></i><span>1. Upload Kertas Kerja RKAS</span>
                        <input type="file" accept=".pdf,.xlsx,.xls,.csv" onchange="handleRkasRincianFileUpload(this)" class="hidden">
                    </label>
                    <button type="button" onclick="switchSpjTab('import'); document.getElementById('inp-file-bku')?.click();" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-300" title="Unggah atau perbarui file BKU Tahunan ARKAS">
                        <i class="fa-solid fa-file-invoice text-amber-600"></i><span>2. Upload BKU Tahunan</span>
                    </button>
                    <button type="button" onclick="exportRkasReconcileToExcel()" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 transition bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-300">
                        <i class="fa-solid fa-file-excel text-[#107c41]"></i><span>Excel (.xlsx)</span>
                    </button>
                    <button type="button" onclick="printRkasReconcileReport()" class="px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-sm transition bg-[#0d5da6] hover:bg-[#0b4f90] text-white border border-transparent">
                        <i class="fa-solid fa-print"></i><span>Cetak Daftar Sisa</span>
                    </button>
                </div>
            </div>

            <!-- 4 Kartu KPI Rekonsiliasi & Endapan Tabungan (Tenang & Konsisten) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 text-xs tabular-nums">
                <div class="rounded-xl border border-slate-200 bg-white p-4">
                    <div class="text-xs font-medium text-slate-500">Total Anggaran RKAS</div>
                    <div class="text-lg font-extrabold text-[#0f172a] mt-1">${fmtRp(rec.totalRkas)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${rec.counts.totalKegiatan} kegiatan terdaftar di Kertas Kerja</div>
                </div>
                <div class="rounded-xl border border-slate-200 bg-white p-4">
                    <div class="text-xs font-medium text-slate-500">Sudah Naik ke BKU</div>
                    <div class="text-lg font-extrabold text-[#107c41] mt-1">${fmtRp(rec.totalRealisasi)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${fmtPctId(rec.totalRkas > 0 ? (rec.totalRealisasi / rec.totalRkas) * 100 : 0)} terserap &bull; ${rec.counts.done} kegiatan tuntas</div>
                </div>
                <div class="rounded-xl border ${rec.totalSisaPositif > 0 ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200 bg-white'} p-4">
                    <div class="text-xs font-medium text-slate-500">Belum Terealisasi di RKAS</div>
                    <div class="text-lg font-extrabold ${rec.totalSisaPositif > 0 ? 'text-rose-700' : 'text-[#107c41]'} mt-1">${fmtRp(rec.totalSisaPositif)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${rec.counts.zero} terlewat (0%) + ${rec.counts.partial} sisa parsial (${rec.counts.unspentItems} item)</div>
                </div>
                <div class="rounded-xl border border-slate-200 bg-white p-4">
                    <div class="text-xs font-medium text-slate-500">Saldo Mengendap di Bank (BKU)</div>
                    <div class="text-lg font-extrabold text-[#0f172a] mt-1">${fmtRp(rec.saldoMengendapBank)}</div>
                    <div class="text-[11px] text-slate-500 mt-0.5">${esc(bankSubNote)}</div>
                </div>
            </div>

            ${findingsHtml}

            <!-- Bar Sub-View & Pencarian -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-slate-100">
                <div class="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 gap-1 border border-slate-200 text-xs">
                    <button type="button" onclick="setRkasRecSubView('kegiatan')" class="px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${_rkasRecSubView === 'kegiatan' ? 'bg-[#0d5da6] text-white shadow-2xs' : 'text-slate-700 hover:bg-white'}">
                        1. Per Kegiatan &amp; Rincian (${rec.counts.unspentTotal} Sisa)
                    </button>
                    <button type="button" onclick="setRkasRecSubView('rincian')" class="px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${_rkasRecSubView === 'rincian' ? 'bg-[#0d5da6] text-white shadow-2xs' : 'text-slate-700 hover:bg-white'}">
                        2. Checklist Barang Tertinggal (${rec.counts.unspentItems} Item)
                    </button>
                    <button type="button" onclick="setRkasRecSubView('bulanan')" class="px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${_rkasRecSubView === 'bulanan' ? 'bg-[#0d5da6] text-white shadow-2xs' : 'text-slate-700 hover:bg-white'}">
                        3. Kontrol Endapan Bulanan (Jan–Des)
                    </button>
                </div>
                <div class="relative w-full sm:w-64">
                    <i class="fa-solid fa-magnifying-glass text-slate-400 text-xs absolute left-3 top-2.5 pointer-events-none"></i>
                    <input type="search" id="rkas-rec-search" value="${esc(searchVal)}" oninput="renderRkasReconcileView()" placeholder="Cari kode, kegiatan, barang..." class="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-medium text-slate-800 outline-none focus:border-[#0d5da6]">
                </div>
            </div>

            ${bodyContentHtml}
        </div>`;

    if (wasFocused) {
        const nextInp = document.getElementById('rkas-rec-search');
        if (nextInp) {
            nextInp.focus();
            try { nextInp.setSelectionRange(selPos, selPos); } catch (e) {}
        }
    }
}

// ==================== CETAK RESMI & EKSPOR EXCEL PENYISIRAN SISA RKAS ====================
function printRkasReconcileReport() {
    const rec = computeRkasVsBkuReconciliation();
    const sc = appState.school || {};
    const ks = getKepalaSekolahForPrint();
    const bend = getBendaharaForPrint();
    const kopHtml = typeof buildKopHtml === 'function' ? buildKopHtml() : '';
    const unspentKeg = rec.kegiatanRows.filter(k => k.sisa !== 0);
    const tglStr = fmtDateId(new Date().toISOString().slice(0, 10));
    const kotaStr = String(sc.kota || 'Bandung Barat').replace(/^kabupaten\s+/i, '').trim();

    const rowsHtml = unspentKeg.length === 0
        ? `<tr><td colspan="7" style="border:1px solid #000; padding:10px; text-align:center;">Seluruh kegiatan RKAS telah 100% terealisasi di BKU (Rp 0 sisa mengendap).</td></tr>`
        : unspentKeg.map((k, idx) => {
            const subItems = k.itemGroups.filter(g => g.sisa !== 0).map(g => `&bull; ${esc(g.uraian)} (Sisa: <strong>${fmtRp(g.sisa)}</strong>)`).join('<br>');
            const stTxt = k.status === 'zero' ? 'Terlewat 0%' : (k.status === 'partial' ? 'Sisa Parsial' : 'Lebih Pagu');
            return `
            <tr>
                <td style="border:1px solid #000; padding:4px 5px; text-align:center; vertical-align:top;">${idx + 1}</td>
                <td style="border:1px solid #000; padding:4px 6px; font-family:monospace; font-weight:bold; vertical-align:top;">${esc(k.kode)}</td>
                <td style="border:1px solid #000; padding:4px 6px; vertical-align:top;">
                    <div style="font-weight:bold;">${esc(k.nama)}</div>
                    ${subItems ? `<div style="font-size:8pt; color:#333; margin-top:2px;">${subItems}</div>` : ''}
                </td>
                <td style="border:1px solid #000; padding:4px 6px; text-align:right; vertical-align:top; white-space:nowrap;">${fmtRp(k.anggaran, false)}</td>
                <td style="border:1px solid #000; padding:4px 6px; text-align:right; vertical-align:top; white-space:nowrap;">${fmtRp(k.realisasi, false)}</td>
                <td style="border:1px solid #000; padding:4px 6px; text-align:right; font-weight:bold; vertical-align:top; white-space:nowrap;">${fmtRp(k.sisa, false)}</td>
                <td style="border:1px solid #000; padding:4px 6px; text-align:center; vertical-align:top;">${esc(stTxt)}</td>
            </tr>`;
        }).join('');

    const html = `
    <div class="doc-page is-landscape" style="font-family:Arial, Helvetica, sans-serif; color:#000; font-size:9pt; padding:12mm 14mm;">
        ${kopHtml}
        <div style="text-align:center; font-weight:bold; font-size:10.5pt; margin:8px 0 10px;">
            <div>LAPORAN PENYISIRAN SISA ANGGARAN RKAS &amp; DANA MENGENDAP BKU BOSP</div>
            <div style="font-size:9pt; font-weight:normal;">Tahun Anggaran ${esc(rec.tahun)} &bull; Pagu RKAS: ${fmtRp(rec.totalRkas)} &bull; Realisasi BKU: ${fmtRp(rec.totalRealisasi)} &bull; Sisa Belum Naik: <strong>${fmtRp(rec.totalSisaPositif)}</strong> (Saldo Bank: ${fmtRp(rec.saldoMengendapBank)})</div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:8.6pt; margin-bottom:16px;">
            <thead>
                <tr style="background:#e2e8f0;">
                    <th style="border:1px solid #000; padding:5px; width:4%;">No</th>
                    <th style="border:1px solid #000; padding:5px; width:10%;">Kd. Kegiatan</th>
                    <th style="border:1px solid #000; padding:5px;">Uraian Kegiatan &amp; Rincian Barang Belum Terealisasi</th>
                    <th style="border:1px solid #000; padding:5px; width:13%;">Anggaran RKAS</th>
                    <th style="border:1px solid #000; padding:5px; width:13%;">Realisasi BKU</th>
                    <th style="border:1px solid #000; padding:5px; width:13%;">Sisa Mengendap</th>
                    <th style="border:1px solid #000; padding:5px; width:10%;">Keterangan</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml}
                <tr style="background:#fef3c7; font-weight:bold;">
                    <td colspan="3" style="border:1px solid #000; padding:5px 7px; text-align:right;">TOTAL SISA ANGGARAN BELUM TEREALISASI DI BKU</td>
                    <td style="border:1px solid #000; padding:5px 6px; text-align:right;">${fmtRp(unspentKeg.reduce((s, k) => s + k.anggaran, 0), false)}</td>
                    <td style="border:1px solid #000; padding:5px 6px; text-align:right;">${fmtRp(unspentKeg.reduce((s, k) => s + k.realisasi, 0), false)}</td>
                    <td style="border:1px solid #000; padding:5px 6px; text-align:right;">${fmtRp(unspentKeg.reduce((s, k) => s + k.sisa, 0), false)}</td>
                    <td style="border:1px solid #000; padding:5px 6px; text-align:center;">${unspentKeg.length} Kegiatan</td>
                </tr>
            </tbody>
        </table>
        <table style="width:100%; font-size:9pt; margin-top:10px;">
            <tr>
                <td style="width:55%; vertical-align:top;">
                    <div>Mengetahui,</div>
                    <div>Kepala Sekolah</div>
                    <div style="height:52px;"></div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(ks.nama)}</div>
                    <div>NIP. ${esc(ks.nip)}</div>
                </td>
                <td style="width:45%; vertical-align:top; padding-left:30px;">
                    <div>${esc(kotaStr)}, ${esc(tglStr)}</div>
                    <div>Bendahara BOSP,</div>
                    <div style="height:52px;"></div>
                    <div style="font-weight:bold; text-decoration:underline;">${esc(bend.nama)}</div>
                    <div>NIP. ${esc(bend.nip)}</div>
                </td>
            </tr>
        </table>
    </div>`;
    executePrintDirect(html, 'landscape', `Laporan Sisa RKAS & Dana Mengendap TA ${rec.tahun}`);
}

async function exportRkasReconcileToExcel() {
    if (typeof ExcelJS === 'undefined') {
        toast('Library ExcelJS belum termuat.', 'error');
        return;
    }
    try {
        const rec = computeRkasVsBkuReconciliation();
        const sc = appState.school || {};
        const wb = new ExcelJS.Workbook();
        const thin = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

        // Sheet 1: Rekap Sisa Per Kegiatan
        const ws1 = wb.addWorksheet('SISA_KEGIATAN_RKAS');
        ws1.columns = [
            { width: 6 }, { width: 14 }, { width: 52 }, { width: 18 },
            { width: 18 }, { width: 18 }, { width: 12 }, { width: 18 }, { width: 22 }
        ];
        ws1.mergeCells('A1:I1');
        ws1.getCell('A1').value = `ANALISIS SISA ANGGARAN RKAS VS BKU TAHUNAN & DANA MENGENDAP TA ${rec.tahun} - ${sc.sekolah || ''}`;
        ws1.getCell('A1').font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
        ws1.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D5DA6' } };
        ws1.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
        ws1.getRow(1).height = 24;

        ['No', 'Kd. Kegiatan', 'Nama Kegiatan RKAS', 'Anggaran RKAS', 'Realisasi BKU', 'Sisa Mengendap', '% Serap', 'Bulan Terakhir', 'Status'].forEach((h, i) => {
            const c = ws1.getCell(3, i + 1);
            c.value = h;
            c.font = { bold: true, size: 10 };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
            c.border = thin;
            c.alignment = { horizontal: 'center', vertical: 'middle' };
        });

        rec.kegiatanRows.forEach((k, idx) => {
            const rn = 4 + idx;
            const stLbl = k.status === 'zero' ? 'TERLEWAT 0%' : (k.status === 'partial' ? 'SISA MENGGANTUNG' : (k.status === 'over' ? 'MELEBIHI PAGU' : 'TUNTAS 100%'));
            const vals = [idx + 1, k.kode, k.nama, k.anggaran, k.realisasi, null, null, k.lastActiveMonth || '-', stLbl];
            vals.forEach((v, i) => {
                const c = ws1.getCell(rn, i + 1);
                c.border = thin;
                if (i === 5) {
                    c.value = { formula: `D${rn}-E${rn}`, result: k.sisa };
                    c.numFmt = '#,##0';
                    if (k.sisa > 0) c.font = { bold: true, color: { argb: 'FFB91C1C' } };
                } else if (i === 6) {
                    c.value = { formula: `IF(D${rn}>0,E${rn}/D${rn},0)`, result: k.anggaran > 0 ? k.realisasi / k.anggaran : 0 };
                    c.numFmt = '0.00%';
                } else {
                    c.value = v;
                    if (i === 3 || i === 4) c.numFmt = '#,##0';
                }
            });
        });

        // Sheet 2: Checklist Rincian Barang Belum Naik BKU
        const ws2 = wb.addWorksheet('BARANG_BELUM_NAIK_BKU');
        ws2.columns = [
            { width: 6 }, { width: 14 }, { width: 20 }, { width: 46 },
            { width: 42 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 20 }
        ];
        ['No', 'Kd. Kegiatan', 'Kode Rekening', 'Nama Barang / Rincian Belum Naik', 'Nama Kegiatan', 'Anggaran Item', 'Sudah Naik BKU', 'Sisa Harus Naik', 'Modul SPJ'].forEach((h, i) => {
            const c = ws2.getCell(1, i + 1);
            c.value = h;
            c.font = { bold: true, size: 10 };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
            c.border = thin;
        });
        rec.flatUnspentItems.forEach((it, idx) => {
            const rn = 2 + idx;
            [idx + 1, it.program, it.rekening, it.uraian, it.namaKegiatan, it.anggaranRkas, it.realisasiBku, it.sisa, _formatKategoriModulLabel(it.kategori)].forEach((v, i) => {
                const c = ws2.getCell(rn, i + 1);
                c.value = v;
                c.border = thin;
                if (i >= 5 && i <= 7) c.numFmt = '#,##0';
            });
        });

        // Sheet 3: Kontrol Endapan Bulanan
        const ws3 = wb.addWorksheet('ENDAPAN_BULANAN');
        ws3.columns = [{ width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 18 }, { width: 20 }, { width: 38 }];
        ['Bulan', 'Dana BOS Masuk', 'Rencana Bulan', 'Realisasi BKU', 'Selisih Bulan', 'Mengendap di Bank', 'Kegiatan Menggantung'].forEach((h, i) => {
            const c = ws3.getCell(1, i + 1);
            c.value = h;
            c.font = { bold: true };
            c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
            c.border = thin;
        });
        rec.monthlyAnalysis.forEach((m, idx) => {
            const rn = 2 + idx;
            const hang = m.hangingActivities.map(k => `${k.kode} (${k.sisa})`).join(', ') || '-';
            [m.monthName, m.penerimaanBos, m.rencanaBulan, m.belanjaBku, m.selisihBulan, m.endSaldo, hang].forEach((v, i) => {
                const c = ws3.getCell(rn, i + 1);
                c.value = v;
                c.border = thin;
                if (i >= 1 && i <= 5) c.numFmt = '#,##0';
            });
        });

        const buffer = await wb.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Sisa_RKAS_dan_Dana_Mengendap_TA_${rec.tahun}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        toast('File Excel Penyisiran Sisa RKAS & Dana Mengendap (.xlsx) berhasil diunduh!', 'success');
    } catch (err) {
        toast('Gagal mengekspor Excel: ' + (err?.message || err), 'error');
    }
}
