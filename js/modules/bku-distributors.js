// ==================== DISTRIBUSI OTOMATIS 1-KLIK DARI BKU KE 3 MODUL ====================
function autoGroupDraftsToSpj(silent = false, targetMonths = null) {
    const sourceDrafts = Array.isArray(targetMonths)
        ? appState.drafts.filter(d => targetMonths.includes(getDraftMonthKey(d)))
        : getFilteredDrafts();
    const spjDrafts = sourceDrafts.filter(d => d.kategori === 'spj' || d.kategori === 'non_siplah');
    if (spjDrafts.length === 0) {
        if (!silent) toast('Tidak ada baris kategori SIPLah / Non-SIPLah di draf bulan aktif.', 'error');
        return 0;
    }

    const groups = {};
    const validSpjKeys = new Set();
    const scopeMonths = new Set();
    spjDrafts.forEach(d => {
        const mKey = getDraftMonthKey(d);
        const bnu = (d.noBukti || d.id).trim();
        const key = `${mKey}||${bnu.toUpperCase()}`;
        scopeMonths.add(mKey);
        validSpjKeys.add(key);
        if (!groups[key]) groups[key] = { mKey, bnu, rows: [] };
        groups[key].rows.push(d);
    });
    // Dual-Dokumen Klop BNU: jika dalam 1 BNU yang sama ada baris WiFi/Internet (spj/non_siplah)
    // DAN baris Paket Data/Pulsa (kuota), gabungkan rincian kuota ke transaksi Workplan/PBJ
    // agar nominal Workplan 100% klop dengan BKU, sementara Bukti Penerima Kuota tetap tercetak terpisah!
    sourceDrafts.filter(d => d.kategori === 'kuota').forEach(d => {
        const mKey = getDraftMonthKey(d);
        const bnu = (d.noBukti || '').trim();
        if (!bnu) return;
        const key = `${mKey}||${bnu.toUpperCase()}`;
        if (groups[key]) groups[key].rows.push(d);
    });

    // Bersihkan transaksi SPJ pada bulan terkait yang BNU-nya sudah pindah kategori atau duplikat
    // Pertahankan transaksi PBJ Konsumsi (isKonsumsiPbj) & PBJ Kuota (isKuotaPbj) yang BNU-nya masih ada!
    const allScopeMonths = new Set(sourceDrafts.map(d => getDraftMonthKey(d)));
    const konsDraftMap = new Map();
    sourceDrafts.filter(d => d.kategori === 'konsumsi').forEach(d => {
        const k = `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`;
        if (!konsDraftMap.has(k)) konsDraftMap.set(k, []);
        konsDraftMap.get(k).push(d);
    });
    const kuotaDraftMap = new Map();
    sourceDrafts.filter(d => d.kategori === 'kuota').forEach(d => {
        const k = `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`;
        if (!kuotaDraftMap.has(k)) kuotaDraftMap.set(k, []);
        kuotaDraftMap.get(k).push(d);
    });
    const seenTxKeys = new Set();
    appState.transactions = (appState.transactions || []).filter(t => {
        const mKey = getTxMonthKey(t);
        const bnu = (t.noBukti || '').trim().toUpperCase();
        const key = `${mKey}||${bnu}`;
        const konsRows = konsDraftMap.get(key);
        const isKonsPbj = Boolean(t.isKonsumsiPbj) || (Boolean(konsRows) && /^5\.1\.02\.01\.01\.005[2-8]$/.test(String(t.rekening || '').replace(/\s+/g, '')));
        if (isKonsPbj && konsRows) {
            t.isKonsumsiPbj = true;
            const kJalur = konsRows.some(r => r.jalurPengadaan === 'non_siplah') ? 'non_siplah' : 'siplah';
            t.jalurPengadaan = kJalur;
            if (kJalur === 'non_siplah' && (!t.kategoriSiplah || /melalui\s+SIPLah/i.test(t.kategoriSiplah))) {
                t.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)';
            } else if (kJalur === 'siplah' && t.kategoriSiplah === 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)') {
                t.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
            }
            if (seenTxKeys.has(key)) return false;
            seenTxKeys.add(key);
            return true;
        }
        const kuotaRows = kuotaDraftMap.get(key);
        if (Boolean(t.isKuotaPbj) && kuotaRows && !validSpjKeys.has(key)) {
            if (seenTxKeys.has(key)) return false;
            seenTxKeys.add(key);
            return true;
        }
        if (allScopeMonths.has(mKey) && /^(BNU|BPU)/i.test(bnu) && !validSpjKeys.has(key)) return false;
        if (seenTxKeys.has(key)) return false;
        seenTxKeys.add(key);
        return true;
    });

    let addedCount = 0;
    const defaultVendorId = appState.vendors[0]?.id || '';
    Object.values(groups).forEach(g => {
        const { mKey, bnu, rows } = g;
        const first = rows[0];
        const expectedTotal = rows.reduce((s, r) => s + (Number(r.jumlah) || 0), 0);
        const uraianGabung = rows.length === 1
            ? first.uraian
            : rows.map(r => r.uraian).slice(0, 3).join(', ') + (rows.length > 3 ? `, dkk (${rows.length} item)` : '');
        const existingTx = appState.transactions.find(t => getTxMonthKey(t) === mKey && (t.noBukti || '').trim().toUpperCase() === bnu.toUpperCase());
        const jalurPengadaan = rows.some(r => r.kategori === 'non_siplah') ? 'non_siplah' : 'siplah';
        if (existingTx) {
            existingTx.jalurPengadaan = jalurPengadaan;
            if (jalurPengadaan === 'non_siplah' && (!existingTx.kategoriSiplah || /melalui\s+SIPLah/i.test(existingTx.kategoriSiplah))) {
                existingTx.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)';
            } else if (jalurPengadaan === 'siplah' && existingTx.kategoriSiplah === 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)') {
                existingTx.kategoriSiplah = 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah';
            }
            const curTotal = (existingTx.items || []).reduce((s, it) => s + ((Number(it.vol) || 1) * (Number(it.harga) || 0)), 0);
            if (curTotal !== expectedTotal || existingTx.tanggal !== first.tanggal) {
                existingTx.tanggal = first.tanggal;
                existingTx.program = first.program || existingTx.program;
                existingTx.rekening = first.rekening || existingTx.rekening;
                existingTx.jenis = first.jenis || existingTx.jenis;
                existingTx.uraian = uraianGabung;
                existingTx.tglPesanan = first.tanggal;
                existingTx.tglBast = first.tanggal;
                existingTx.tglKwitansi = first.tanggal;
                existingTx.items = rows.map(r => typeof inferSpjItemVolumeFromRkas === 'function'
                    ? inferSpjItemVolumeFromRkas(r.uraian, r.jumlah, r.program, r.rekening)
                    : { nama: r.uraian, vol: 1, satuan: 'paket', harga: r.jumlah });
            }
            return;
        }
        const idxStr = String(appState.transactions.length + 1);
        const yr = (first.tanggal || appState.school.tahun || '2026').slice(0, 4);
        const rom = toRomanMonth(first.tanggal);
        const tahapInfo = getBosTahapFromIso(first.tanggal);
        const katSlug = (first.jenis || '').toLowerCase().includes('pemeliharaan') ? 'pemeliharaan'
            : ((first.jenis || '').toLowerCase().includes('modal') ? 'modal'
            : ((first.jenis || '').toLowerCase().includes('perjalanan') ? 'sppd'
            : ((first.jenis || '').toLowerCase().includes('jasa') ? 'jasa' : 'barang')));

        appState.transactions.push({
            id: 'tx-bku-' + Date.now() + '-' + addedCount,
            bulanKey: mKey,
            jalurPengadaan,
            kategoriSiplah: jalurPengadaan === 'non_siplah'
                ? 'Pengadaan Barang/Jasa di Sekolah (Non-SIPLah)'
                : 'Pengadaan Barang/Jasa di Sekolah melalui SIPLah',
            jenis: first.jenis || 'Belanja Barang',
            noBukti: bnu,
            program: first.program || '03.03.06.',
            tanggal: first.tanggal,
            sumberDana: appState.school.sumberDana || 'Bantuan Operasional Sekolah (BOS)',
            tahapLabel: tahapInfo.label,
            rekening: first.rekening,
            vendorId: defaultVendorId,
            uraian: uraianGabung,
            uraianKwitansi: '',
            noUrut: idxStr,
            kodeKategori: katSlug,
            kodeTahap: tahapInfo.kode,
            lamaPengerjaan: '1 Hari',
            tglPesanan: first.tanggal,
            noPesanan: `${idxStr}/${katSlug}/${tahapInfo.kode}/${rom}/${yr}`,
            tglBast: first.tanggal,
            noBast: `${idxStr}//BAST/${katSlug}/${tahapInfo.kode}/${rom}/${yr}`,
            noShp: `${idxStr}//SHP/${katSlug}/${tahapInfo.kode}/${rom}/${yr}`,
            tglKwitansi: first.tanggal,
            noKwitansi: `${idxStr}/KW/BOS/${yr}`,
            biayaKirim: 0,
            cetakLampiranGambar: true,
            photoLayout: '2',
            photos: [],
            items: rows.map(r => typeof inferSpjItemVolumeFromRkas === 'function'
                ? inferSpjItemVolumeFromRkas(r.uraian, r.jumlah, r.program, r.rekening)
                : { nama: r.uraian, vol: 1, satuan: 'paket', harga: r.jumlah }),
            taxes: []
        });
        addedCount++;
    });

    if (typeof syncPajakRekapToTransactions === 'function') syncPajakRekapToTransactions();
    if (!silent) {
        saveState();
        renderAllMonthBars();
        renderTransactionsTable();
        renderActiveTxToMainSheet();
        renderSpjActivePrintSheets();
        switchSpjTab('transaksi');
        toast(addedCount > 0 ? `${addedCount} transaksi SPJ baru (digabung per No. Bukti) berhasil dibuat!` : 'Semua No. Bukti SPJ dari draf sudah ada di Daftar Transaksi.', addedCount > 0 ? 'success' : 'info');
    }
    return addedCount;
}

function createMeetingObjectsFromDraftList(draftRows, defaultNotulis, defaultQty) {
    const created = [];
    const pairCounters = {};
    const empCount = Number(defaultQty) > 0 ? Number(defaultQty) : (appState.employees.filter(e => e.hadir).length || 10);

    // Pre-klasifikasi cerdas berbasis BNU agar sekolah lain yang menulis uraian generik ("Makan Minum Rapat" x2 tanpa kata "Snack")
    // tetap dipisahkan akurat menjadi Makan (nominal lebih besar, Resume ON) & Snack (nominal lebih kecil, Resume OFF)!
    const subtypeByDraftIdx = draftRows.map(d =>
        typeof detectKonsumsiSubtypeFromText === 'function'
            ? detectKonsumsiSubtypeFromText(d.uraian)
            : (/\b(snack|snak|kudapan|kue|ringan)\b|snackbox/i.test(d.uraian) ? 'snack' : 'makan')
    );
    const bnuIndexGroups = new Map();
    draftRows.forEach((d, idx) => {
        const key = `${getDraftMonthKey(d)}||${String(d.noBukti || idx).replace(/\s+/g, '').trim().toUpperCase()}`;
        if (!bnuIndexGroups.has(key)) bnuIndexGroups.set(key, []);
        bnuIndexGroups.get(key).push(idx);
    });
    bnuIndexGroups.forEach(idxList => {
        if (idxList.length === 2) {
            const [iA, iB] = idxList;
            const tA = subtypeByDraftIdx[iA], tB = subtypeByDraftIdx[iB];
            const nA = Math.max(0, Math.round(Number(draftRows[iA].jumlah) || 0));
            const nB = Math.max(0, Math.round(Number(draftRows[iB].jumlah) || 0));
            if (tA !== 'snack' && tB !== 'snack' && nA > 0 && nB > 0 && nA !== nB) {
                const hiIdx = nA > nB ? iA : iB;
                const loIdx = nA > nB ? iB : iA;
                const ratio = Math.max(nA, nB) / Math.min(nA, nB);
                if (ratio >= 1.15 && ratio <= 4.0) {
                    subtypeByDraftIdx[hiIdx] = 'makan';
                    subtypeByDraftIdx[loIdx] = 'snack';
                }
            }
        }
    });

    draftRows.forEach((d, idx) => {
        const isSnack = subtypeByDraftIdx[idx] === 'snack';
        const mKey = getDraftMonthKey(d);
        const bnuUp = (d.noBukti || idx).trim().toUpperCase();
        const rekClean = String(d.rekening || '').replace(/\s+/g, '').trim();
        const baseKey = `${mKey}-${bnuUp}-${isSnack ? 'S' : 'M'}`;
        pairCounters[baseKey] = (pairCounters[baseKey] || 0) + 1;
        const pairIdx = pairCounters[baseKey];
        const nominal = Number(d.jumlah) || 0;
        // Cari pasangan Makan <-> Snack pada No. Bukti & rekening yang sama untuk Pair-Aware Tariff Inference
        const pairedDraftIdx = draftRows.findIndex((other, oIdx) => {
            if (oIdx === idx) return false;
            const oIsSnack = subtypeByDraftIdx[oIdx] === 'snack';
            if (oIsSnack === isSnack) return false;
            const oMKey = getDraftMonthKey(other);
            const oBnuUp = (other.noBukti || '').trim().toUpperCase();
            const oRek = String(other.rekening || '').replace(/\s+/g, '').trim();
            return oMKey === mKey && oBnuUp === bnuUp && (!rekClean || !oRek || oRek === rekClean);
        });
        const pairedDraft = pairedDraftIdx >= 0 ? draftRows[pairedDraftIdx] : null;
        const smart = typeof inferSmartKonsumsiFromNominal === 'function'
            ? inferSmartKonsumsiFromNominal(nominal, d.uraian, d.rekening, empCount, d.program, '', {
                pairedNominal: Number(pairedDraft?.jumlah) || 0,
                forceSubtype: isSnack ? 'snack' : 'makan'
            })
            : { jumlahPeserta: empCount, volumePerOrang: 1, hargaSatuan: isSnack ? 20000 : 30000, totalPorsi: empCount, ketTamu: 'Narasumber / Pengawas Pembina', hargaSource: 'estimasi' };

        const mtg = {
            id: 'mtg-bku-' + Date.now() + '-' + idx + '-' + Math.floor(Math.random() * 1000),
            sourceDraftId: d.id || '',
            bulanKey: mKey,
            pairGroupId: `pair-${mKey}-${bnuUp}-${pairIdx}`,
            konsumsiSubtype: isSnack ? 'snack' : 'makan',
            nomorBnu: d.noBukti,
            program: d.program || '04.06.01.',
            kodeKegiatan: d.rekening,
            tanggal: d.tanggal,
            tanggalLunas: d.tanggal,
            waktu: (/\b(komunitas\s+belajar|kombel)\b/i.test(String(d.uraian || '')) || String(d.program || '').startsWith('04.06'))
                ? '12.30 s/d Selesai'
                : (isSnack ? '10.00 s/d Selesai' : '12.30 s/d Selesai'),
            tempat: 'Ruang Guru ' + (appState.school.sekolah || 'Sekolah'),
            agenda: d.uraian,
            jumlahPeserta: smart.jumlahPeserta,
            volumePerOrang: smart.volumePerOrang,
            hargaSatuan: smart.hargaSatuan,
            hargaManual: false,
            hargaSource: smart.hargaSource || 'estimasi',
            totalPorsi: smart.totalPorsi,
            ketTamu: smart.ketTamu,
            namaTamu: '',
            nominal,
            jalurPengadaan: d.jalurPengadaan === 'non_siplah' ? 'non_siplah' : 'siplah',
            jalurManualOverride: Boolean(d.jalurManualOverride),
            notulisId: defaultNotulis,
            cetakDaftarHadir: !isSnack,
            cetakResume: !isSnack,
            resume: ''
        };
        if (!isSnack) mtg.resume = buildOfflineSmartResume(mtg);
        created.push(mtg);
    });
    if (typeof reconcileKonsumsiPairAndResumeFlags === 'function') {
        reconcileKonsumsiPairAndResumeFlags(created);
    }
    return created;
}

function autoSendDraftsToKonsumsi(silent = false, targetMonths = null) {
    const sourceDrafts = Array.isArray(targetMonths)
        ? appState.drafts.filter(d => targetMonths.includes(getDraftMonthKey(d)))
        : getFilteredDrafts();
    const konsDrafts = sourceDrafts.filter(d => d.kategori === 'konsumsi');
    if (konsDrafts.length === 0) {
        if (!silent) toast('Tidak ada baris kategori Konsumsi di draf bulan aktif.', 'error');
        return 0;
    }

    const defaultNotulis = typeof getDefaultNotulisEmployeeId === 'function' ? getDefaultNotulisEmployeeId() : (appState.employees[1]?.id || appState.employees[0]?.id || '');
    const defaultQty = appState.employees.filter(e => e.hadir).length || appState.employees.length;

    const scopeMonths = new Set(konsDrafts.map(d => getDraftMonthKey(d)));
    const validKonsKeys = new Set(konsDrafts.map(d => `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}`));
    appState.meetings = (appState.meetings || []).filter(m => {
        const mKey = getMeetingMonthKey(m);
        if (!scopeMonths.has(mKey)) return true;
        const key = `${mKey}||${(m.nomorBnu || '').trim().toUpperCase()}`;
        return validKonsKeys.has(key);
    });

    const existingSigCounts = {};
    appState.meetings.forEach(m => {
        const sig = `${getMeetingMonthKey(m)}||${(m.nomorBnu || '').trim().toUpperCase()}||${(m.agenda || '').trim().toLowerCase()}`;
        existingSigCounts[sig] = (existingSigCounts[sig] || 0) + 1;
    });

    const draftSigSeen = {};
    const toImport = [];
    konsDrafts.forEach(d => {
        if (d.id && appState.meetings.some(m => m.sourceDraftId === d.id)) return;
        const sig = `${getDraftMonthKey(d)}||${(d.noBukti || '').trim().toUpperCase()}||${(d.uraian || '').trim().toLowerCase()}`;
        draftSigSeen[sig] = (draftSigSeen[sig] || 0) + 1;
        if (draftSigSeen[sig] <= (existingSigCounts[sig] || 0)) return;
        toImport.push(d);
    });

    if (toImport.length === 0) {
        if (!silent) {
            switchMainModule('konsumsi');
            toast('Semua baris konsumsi dari draf bulan aktif sudah ada di Modul Konsumsi & Rapat.', 'info');
        }
        return 0;
    }

    const created = createMeetingObjectsFromDraftList(toImport, defaultNotulis, defaultQty);
    appState.meetings = appState.meetings.concat(created);
    if (typeof autoAssignSmartKonsumsiDates === 'function') {
        autoAssignSmartKonsumsiDates(appState.meetings, { respectManual: true, drafts: appState.drafts });
    }
    appState.activeMeetingIndex = Math.max(0, appState.meetings.length - created.length);
    if (!silent) {
        saveState();
        renderAllMonthBars();
        switchMainModule('konsumsi');
        toast(`${created.length} baris Konsumsi Rapat (Makan & Snack) + Notulen Otomatis berhasil dimasukkan!`, 'success');
    }
    return created.length;
}

function syncDraftCategoryToPeriods(cfg, silent = false, targetMonths = null) {
    const sourceDrafts = Array.isArray(targetMonths)
        ? appState.drafts.filter(d => targetMonths.includes(getDraftMonthKey(d)))
        : getFilteredDrafts();
    const catDrafts = sourceDrafts.filter(d => d.kategori === cfg.kategori);
    if (catDrafts.length === 0) {
        if (!silent) toast(cfg.emptyMsg, 'error');
        return 0;
    }

    if (!Array.isArray(appState[cfg.periodKey])) appState[cfg.periodKey] = [];
    if (!Array.isArray(appState[cfg.recKey])) appState[cfg.recKey] = [];

    const byMonth = {};
    catDrafts.forEach(d => {
        const mk = getDraftMonthKey(d);
        if (!byMonth[mk]) byMonth[mk] = [];
        byMonth[mk].push(d);
    });

    const scopeMonths = new Set(sourceDrafts.map(d => getDraftMonthKey(d)));
    const seenPeriodMonths = new Set();
    appState[cfg.periodKey] = appState[cfg.periodKey].filter(p => {
        const mk = getHonorPeriodMonthKey(p);
        if (scopeMonths.has(mk) && !byMonth[mk]) return false;
        if (seenPeriodMonths.has(mk)) return false;
        seenPeriodMonths.add(mk);
        return true;
    });

    const monthKeys = Object.keys(byMonth).sort();
    let addedPeriods = 0;

    monthKeys.forEach((mk, idx) => {
        const rows = byMonth[mk];
        const first = rows[0];
        const blnTahun = formatMonthKeyLabel(mk);
        const bnuList = Array.from(new Set(rows.map(r => (r.noBukti || '').trim().toUpperCase()).filter(Boolean)));
        const bnuStr = bnuList.join(' / ') || cfg.defaultBnu;

        const recMap = {};
        rows.forEach(d => {
            let nm = (d.uraian || '').trim();
            let extraJabatan = '';
            if (cfg.kategori === 'tukang') {
                const pMatch = nm.match(/\(([^)]{2,40})\)\s*$/);
                const uLow = nm.toLowerCase();
                if (uLow.includes('cat')) extraJabatan = 'TUKANG CAT';
                else if (uLow.includes('batu') || uLow.includes('tembok')) extraJabatan = 'TUKANG BATU';
                else if (uLow.includes('kayu') || uLow.includes('atap') || uLow.includes('plafon')) extraJabatan = 'TUKANG KAYU';
                else if (uLow.includes('pekerja') || uLow.includes('kuli') || uLow.includes('laden')) extraJabatan = 'PEKERJA / LADEN';
                if (pMatch) nm = pMatch[1].trim();
            } else if (cfg.kategori === 'ekskul') {
                const isGenericAhli = /^5\.1\.02\.02\.01\.0029$/.test(String(d.rekening || '').trim()) ||
                    /\b(pemutakhiran\s+data\s+wilayah|beban\s+jasa\s+tenaga\s+ahli|pembina\s+ekstra|honor(arium)?\s+pembina)\b/i.test(nm);
                if (isGenericAhli) {
                    const pMatch = nm.match(/\(([^)]{2,45})\)\s*$/);
                    if (pMatch && !/\b(data\s+wilayah|tenaga\s+ahli|ekstra|ekskul|operasional)\b/i.test(pMatch[1])) {
                        nm = pMatch[1].trim();
                    } else {
                        nm = 'PEMBINA EKSTRAKURIKULER';
                    }
                    extraJabatan = 'PEMBINA EKSTRAKURIKULER';
                } else {
                    const pMatch = nm.match(/\(([^)]{2,45})\)\s*$/);
                    const dMatch = !pMatch ? nm.match(/-\s*([A-Za-z.,'\s]{3,45})\s*$/) : null;
                    const uLow = nm.toLowerCase();
                    if (uLow.includes('pramuka')) extraJabatan = 'PEMBINA PRAMUKA';
                    else if (uLow.includes('tari')) extraJabatan = 'PEMBINA SENI TARI';
                    else if (uLow.includes('silat') || uLow.includes('karate')) extraJabatan = 'PEMBINA BELA DIRI';
                    else if (uLow.includes('futsal') || uLow.includes('bola') || uLow.includes('volly') || uLow.includes('voli') || uLow.includes('olahraga')) extraJabatan = 'PEMBINA OLAHRAGA';
                    else if (uLow.includes('drumband') || uLow.includes('musik')) extraJabatan = 'PEMBINA SENI MUSIK / DRUMBAND';
                    else if (uLow.includes('paskibra')) extraJabatan = 'PEMBINA PASKIBRA';
                    else if (uLow.includes('hadroh') || uLow.includes('marawis') || uLow.includes('btq') || uLow.includes('tahfidz') || uLow.includes('mengaji')) extraJabatan = 'PEMBINA KEAGAMAAN';
                    if (pMatch) nm = pMatch[1].trim();
                    else if (dMatch) nm = dMatch[1].trim();
                }
            } else if (cfg.kategori === 'kuota') {
                const pMatch = nm.match(/\(([^)]{2,45})\)\s*$/);
                const dMatch = !pMatch ? nm.match(/-\s*([A-Za-z.,'\s]{3,45})\s*$/) : null;
                const uLow = nm.toLowerCase();
                if (uLow.includes('bendahara')) extraJabatan = 'BENDAHARA BOS';
                else if (uLow.includes('operator') || uLow.includes('ops')) extraJabatan = 'OPERATOR SEKOLAH';
                else extraJabatan = 'OPERATOR / BENDAHARA';
                if (pMatch) nm = pMatch[1].trim();
                else if (dMatch) nm = dMatch[1].trim();
            }
            const key = nm.toUpperCase();
            if (!recMap[key]) {
                recMap[key] = { nama: nm, jabatanHint: extraJabatan, vol: 1, tarif: d.jumlah };
            } else if (recMap[key].tarif === d.jumlah) {
                recMap[key].vol += 1;
            } else {
                recMap[key].tarif += d.jumlah;
            }
        });

        const existingPer = appState[cfg.periodKey].find(p => getHonorPeriodMonthKey(p) === mk);
        const oldRecs = existingPer?.recipients || appState[cfg.recKey] || [];
        const activeEkskulTrainers = cfg.kategori === 'ekskul'
            ? (Array.isArray(appState.ekskulTrainers) ? appState.ekskulTrainers : []).filter(t => t && t.aktif !== false && String(t.nama || '').trim())
            : [];

        let monthRecipients = Object.values(recMap).map((info, i) => {
            const cleanOldRecs = oldRecs.filter(r => !/\b(pemutakhiran\s+data\s+wilayah|beban\s+jasa\s+tenaga\s+ahli)\b/i.test(String(r?.nama || '')));
            const prev = cleanOldRecs.find(r => r.nama.toUpperCase() === info.nama.toUpperCase()) ||
                (cfg.kategori === 'ekskul' && info.nama === 'PEMBINA EKSTRAKURIKULER' && cleanOldRecs.length === 1 ? cleanOldRecs[0] : null);
            const matchedTrainer = cfg.kategori === 'ekskul' && activeEkskulTrainers.length > 0
                ? (activeEkskulTrainers.find(t => t.nama.trim().toUpperCase() === info.nama.toUpperCase())
                    || (info.nama === 'PEMBINA EKSTRAKURIKULER' && (!prev || /^PEMBINA\s+EKSTRAKURIKULER$/i.test(String(prev.nama || '').trim()))
                        ? activeEkskulTrainers[i % activeEkskulTrainers.length]
                        : null))
                : null;
            const finalNama = matchedTrainer
                ? matchedTrainer.nama.trim().toUpperCase()
                : ((prev && cfg.kategori === 'ekskul' && info.nama === 'PEMBINA EKSTRAKURIKULER')
                    ? prev.nama.toUpperCase()
                    : info.nama.toUpperCase());
            const trainerJab = matchedTrainer
                ? (/^PEMBINA\b/i.test(String(matchedTrainer.bidang || '').trim())
                    ? String(matchedTrainer.bidang).trim().toUpperCase()
                    : `PEMBINA ${String(matchedTrainer.bidang || 'EKSTRAKURIKULER').trim().toUpperCase()}`)
                : '';
            const emp = (cfg.kategori === 'honor' || cfg.kategori === 'ekskul' || cfg.kategori === 'kuota')
                ? appState.employees.find(e => e.nama.toUpperCase().includes(finalNama))
                : null;
            return {
                id: `${cfg.recPrefix}-${mk}-${Date.now()}-${i}`,
                ...(matchedTrainer ? { trainerId: matchedTrainer.id } : {}),
                aktif: true,
                nama: finalNama,
                nuptk: (matchedTrainer && matchedTrainer.nik && matchedTrainer.nik !== '-')
                    ? matchedTrainer.nik
                    : (prev?.nuptk || (cfg.kategori === 'kuota' ? '08xx-xxxx-xxxx' : (emp ? emp.nip : '-'))),
                jabatan: trainerJab || prev?.jabatan || info.jabatanHint || (emp && cfg.kategori === 'honor' ? emp.jabatan : cfg.defaultJabatan),
                volume: info.vol,
                satuan: prev?.satuan || cfg.defaultSatuan,
                tarif: info.tarif,
                pphPersen: typeof prev?.pphPersen === 'number' ? prev.pphPersen : 0
            };
        });

        // Jika BKU 0029 generik hanya 1 baris total namun di Profil ada >1 Pembina Luar aktif dan belum ada editan manual nama, bagi rata klop BKU
        if (cfg.kategori === 'ekskul' && Object.keys(recMap).length === 1 && recMap['PEMBINA EKSTRAKURIKULER'] && activeEkskulTrainers.length > 1) {
            const hasManualCustomOld = oldRecs.some(r => r && r.nama && !/^PEMBINA\s+EKSTRAKURIKULER$/i.test(String(r.nama).trim()) && !r.trainerId);
            if (!hasManualCustomOld) {
                const totalRow = Math.round((Number(monthRecipients[0]?.volume) || 1) * (Number(monthRecipients[0]?.tarif) || 0));
                const nT = activeEkskulTrainers.length;
                const baseShare = Math.floor(totalRow / nT);
                monthRecipients = activeEkskulTrainers.map((t, idx) => {
                    const share = (idx === nT - 1) ? (totalRow - baseShare * (nT - 1)) : baseShare;
                    const bid = String(t.bidang || 'EKSTRAKURIKULER').trim().toUpperCase();
                    return {
                        id: `${cfg.recPrefix}-${mk}-${Date.now()}-${idx}`,
                        trainerId: t.id,
                        aktif: true,
                        nama: t.nama.trim().toUpperCase(),
                        nuptk: t.nik || '-',
                        jabatan: /^PEMBINA\b/i.test(bid) ? bid : `PEMBINA ${bid}`,
                        volume: 1,
                        satuan: cfg.defaultSatuan,
                        tarif: share,
                        pphPersen: 0
                    };
                });
            }
        }

        if (existingPer) {
            existingPer.nomorBnu = bnuStr;
            existingPer.program = first.program || existingPer.program || cfg.defaultProgram;
            existingPer.kodeRekening = first.rekening || existingPer.kodeRekening || cfg.defaultRekening;
            existingPer.bulanTahun = blnTahun;
            existingPer.bulanKey = mk;
            existingPer.tanggal = first.tanggal || existingPer.tanggal || existingPer.tanggalLunas;
            existingPer.tanggalLunas = first.tanggal || existingPer.tanggalLunas || existingPer.tanggal;
            existingPer.uraian = `${cfg.uraianPrefix} Bulan ${blnTahun}`;
            existingPer.recipients = monthRecipients;
            if (cfg.kategori === 'ekskul') {
                if (!Array.isArray(existingPer.schedules)) existingPer.schedules = [];
                if (!existingPer.photoLayout) existingPer.photoLayout = '2';
                if (!Array.isArray(existingPer.photos)) existingPer.photos = [];
            }
        } else {
            const newPer = {
                id: `${cfg.perPrefix}-${mk}-${Date.now()}-${idx}`,
                bulanKey: mk,
                nomorBnu: bnuStr,
                program: first.program || cfg.defaultProgram,
                kodeRekening: first.rekening || cfg.defaultRekening,
                bulanTahun: blnTahun,
                tanggal: first.tanggal,
                tanggalLunas: first.tanggal,
                uraian: `${cfg.uraianPrefix} Bulan ${blnTahun}`,
                recipients: monthRecipients
            };
            if (cfg.kategori === 'ekskul') {
                newPer.schedules = [];
                newPer.photoLayout = '2';
                newPer.photos = [];
            }
            appState[cfg.periodKey].push(newPer);
            addedPeriods++;
        }
    });

    appState[cfg.periodKey].sort((a, b) => getHonorPeriodMonthKey(a).localeCompare(getHonorPeriodMonthKey(b)));
    const targetKey = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : monthKeys[monthKeys.length - 1];
    const tIdx = appState[cfg.periodKey].findIndex(p => getHonorPeriodMonthKey(p) === targetKey);
    if (tIdx >= 0) appState[cfg.activeIdxKey] = tIdx;
    cfg.syncActiveFn();

    if (!silent) {
        appState.activeHonorMode = cfg.mode;
        saveState();
        renderAllMonthBars();
        switchMainModule('honor');
        const lbls = monthKeys.map(formatMonthKeyLabel).join(', ');
        toast(`${cfg.toastLabel} bulan ${lbls} berhasil disinkronkan (${addedPeriods} periode baru)!`, 'success');
    }
    return addedPeriods;
}

function autoSendDraftsToHonor(silent = false, targetMonths = null) {
    return syncDraftCategoryToPeriods({
        kategori: 'honor',
        mode: 'guru',
        periodKey: 'honorPeriods',
        recKey: 'honorRecipients',
        activeIdxKey: 'activeHonorPeriodIndex',
        syncActiveFn: syncActivePeriodRecipientsToState,
        defaultBnu: 'BNU-HONOR',
        defaultProgram: '07.12.02.',
        defaultRekening: '5.1.02.02.01.0013',
        defaultJabatan: 'GURU / TENDIK HONORER',
        defaultSatuan: 'OB',
        recPrefix: 'rec-bku',
        perPrefix: 'per-bku',
        uraianPrefix: 'Pembayaran Honorarium Guru & Tendik Honorer',
        toastLabel: 'Data Honor Guru & Tendik',
        emptyMsg: 'Tidak ada baris kategori Honor Guru/Tendik di draf bulan aktif.'
    }, silent, targetMonths);
}

function autoSendDraftsToTukang(silent = false, targetMonths = null) {
    return syncDraftCategoryToPeriods({
        kategori: 'tukang',
        mode: 'tukang',
        periodKey: 'tukangPeriods',
        recKey: 'tukangRecipients',
        activeIdxKey: 'activeTukangPeriodIndex',
        syncActiveFn: syncActiveTukangPeriodRecipientsToState,
        defaultBnu: 'BNU-UPAH',
        defaultProgram: '05.08.01.',
        defaultRekening: '5.1.02.02.01.0016',
        defaultJabatan: 'TUKANG / PEKERJA',
        defaultSatuan: 'HOK',
        recPrefix: 'tkg-bku',
        perPrefix: 'tper-bku',
        uraianPrefix: 'Pembayaran Upah Tukang / Pekerja Pemeliharaan Sekolah',
        toastLabel: 'Data Pembayaran Upah Tukang',
        emptyMsg: 'Tidak ada baris kategori Honor Tukang / Upah di draf bulan aktif.'
    }, silent, targetMonths);
}

function autoSendDraftsToEkskul(silent = false, targetMonths = null) {
    return syncDraftCategoryToPeriods({
        kategori: 'ekskul',
        mode: 'ekskul',
        periodKey: 'ekskulPeriods',
        recKey: 'ekskulRecipients',
        activeIdxKey: 'activeEkskulPeriodIndex',
        syncActiveFn: syncActiveEkskulPeriodRecipientsToState,
        defaultBnu: 'BNU-EKSKUL',
        defaultProgram: '03.03.13.',
        defaultRekening: '5.1.02.02.01.0029',
        defaultJabatan: 'PEMBINA EKSTRAKURIKULER',
        defaultSatuan: 'OB',
        recPrefix: 'eks-bku',
        perPrefix: 'eper-bku',
        uraianPrefix: 'Pembayaran Honorarium Pembina Ekstrakurikuler Sekolah',
        toastLabel: 'Data Honor Pembina Ekstrakurikuler',
        emptyMsg: 'Tidak ada baris kategori Honor Pembina Ekskul di draf bulan aktif.'
    }, silent, targetMonths);
}

function autoSendDraftsToKuota(silent = false, targetMonths = null) {
    return syncDraftCategoryToPeriods({
        kategori: 'kuota',
        mode: 'kuota',
        periodKey: 'kuotaPeriods',
        recKey: 'kuotaRecipients',
        activeIdxKey: 'activeKuotaPeriodIndex',
        syncActiveFn: syncActiveKuotaPeriodRecipientsToState,
        defaultBnu: 'BNU-KUOTA',
        defaultProgram: '06.07.05.',
        defaultRekening: '5.1.02.02.01.0063',
        defaultJabatan: 'OPERATOR / BENDAHARA',
        defaultSatuan: 'Paket',
        recPrefix: 'kta-bku',
        perPrefix: 'kper-bku',
        uraianPrefix: 'Pengisian / Penerimaan Pulsa & Kuota Internet Operator dan Bendahara',
        toastLabel: 'Bukti Penerimaan Pulsa & Kuota Internet',
        emptyMsg: 'Tidak ada baris kategori Pulsa / Kuota Internet di draf bulan aktif.'
    }, silent, targetMonths);
}

function autoSendDraftsToListrik(silent = false, targetMonths = null) {
    const sourceDrafts = Array.isArray(targetMonths)
        ? appState.drafts.filter(d => targetMonths.includes(getDraftMonthKey(d)))
        : getFilteredDrafts();
    const listrikDrafts = sourceDrafts.filter(d => d.kategori === 'listrik');
    if (listrikDrafts.length === 0) {
        if (!silent) toast('Tidak ada baris Pembayaran Listrik (5.1.02.02.01.0061) di draf bulan aktif.', 'error');
        return 0;
    }

    if (!Array.isArray(appState.listrikPeriods)) appState.listrikPeriods = [];
    if (!Array.isArray(appState.listrikRecipients)) appState.listrikRecipients = [];
    const lCfg = appState.listrikConfig || {};

    // Kelompokkan per (bulanKey, noBukti) agar setiap BNU listrik menjadi 1 periode utuh (termasuk rapel 2 baris se-BNU seperti BNU102)
    const groups = new Map();
    const validKeys = new Set();
    const scopeMonths = new Set(sourceDrafts.map(d => getDraftMonthKey(d)));
    listrikDrafts.forEach(d => {
        const mk = getDraftMonthKey(d);
        const bnu = String(d.noBukti || d.id || 'BNU-PLN').trim().toUpperCase();
        const key = `${mk}||${bnu}`;
        validKeys.add(key);
        if (!groups.has(key)) groups.set(key, { mk, bnu, rows: [] });
        groups.get(key).rows.push(d);
    });

    const seenKeys = new Set();
    appState.listrikPeriods = appState.listrikPeriods.filter(p => {
        const mk = getHonorPeriodMonthKey(p);
        const bnu = String(p.nomorBnu || '').trim().toUpperCase();
        const key = `${mk}||${bnu}`;
        if (scopeMonths.has(mk) && !validKeys.has(key)) return false;
        if (seenKeys.has(key)) return false;
        seenKeys.add(key);
        return true;
    });

    let addedPeriods = 0;
    const touchedMonths = new Set();
    groups.forEach((g, key) => {
        const { mk, bnu, rows } = g;
        touchedMonths.add(mk);
        const first = rows[0];
        const blnTahun = formatMonthKeyLabel(mk);
        const existingPer = appState.listrikPeriods.find(p =>
            getHonorPeriodMonthKey(p) === mk && String(p.nomorBnu || '').trim().toUpperCase() === bnu
        );
        const oldRecs = existingPer?.recipients || [];
        const newRecs = rows.map((r, rIdx) => {
            const prev = oldRecs[rIdx];
            const cleanedUraian = String(r.uraian || '').replace(/^Beban\s+Tagihan\s+Listrik\s*-?\s*/i, '').trim();
            const labelRow = rows.length > 1
                ? `Tagihan Listrik PLN ${blnTahun} (${cleanedUraian || 'Rincian #' + (rIdx + 1)})`
                : `Tagihan Listrik PLN Bulan ${blnTahun}`;
            return {
                id: prev?.id || `lst-bku-${mk}-${bnu}-${rIdx + 1}`,
                aktif: true,
                nama: (prev?.nama && !/^Tagihan\s+Listrik\s+PLN/i.test(prev.nama)) ? prev.nama : labelRow,
                nuptk: (prev?.nuptk && prev.nuptk !== '-') ? prev.nuptk : (lCfg.idPelanggan || '-'),
                jabatan: prev?.jabatan || (lCfg.jenisLayanan || 'Pascabayar'),
                volume: 1,
                satuan: prev?.satuan || 'Bulan',
                tarif: Math.round(Number(r.jumlah) || 0),
                pphPersen: 0
            };
        });

        if (existingPer) {
            existingPer.program = first.program || existingPer.program || '06.07.01.';
            existingPer.kodeRekening = first.rekening || existingPer.kodeRekening || '5.1.02.02.01.0061';
            existingPer.bulanTahun = blnTahun;
            existingPer.bulanKey = mk;
            existingPer.tanggal = first.tanggal || existingPer.tanggal || existingPer.tanggalLunas;
            existingPer.tanggalLunas = first.tanggal || existingPer.tanggalLunas || existingPer.tanggal;
            if (!existingPer.uraian) existingPer.uraian = `Pembayaran Tagihan Listrik (PLN) Bulan ${blnTahun}`;
            existingPer.recipients = newRecs;
            if (!Array.isArray(existingPer.strukPhotos)) existingPer.strukPhotos = [];
            if (!existingPer.strukLayout) existingPer.strukLayout = '2';
        } else {
            appState.listrikPeriods.push({
                id: `lper-bku-${mk}-${bnu}-${Date.now()}-${addedPeriods}`,
                bulanKey: mk,
                nomorBnu: bnu,
                program: first.program || '06.07.01.',
                kodeRekening: first.rekening || '5.1.02.02.01.0061',
                bulanTahun: blnTahun,
                tanggal: first.tanggal,
                tanggalLunas: first.tanggal,
                uraian: `Pembayaran Tagihan Listrik (PLN) Bulan ${blnTahun}`,
                strukLayout: '2',
                strukPhotos: [],
                recipients: newRecs
            });
            addedPeriods++;
        }
    });

    appState.listrikPeriods.sort((a, b) => {
        const ma = getHonorPeriodMonthKey(a);
        const mb = getHonorPeriodMonthKey(b);
        if (ma !== mb) return ma.localeCompare(mb);
        return String(a.nomorBnu || '').localeCompare(String(b.nomorBnu || ''));
    });

    const targetKey = appState.activeMonth && appState.activeMonth !== 'all' ? appState.activeMonth : Array.from(touchedMonths).sort().pop();
    const tIdx = appState.listrikPeriods.findIndex(p => getHonorPeriodMonthKey(p) === targetKey);
    if (tIdx >= 0) appState.activeListrikPeriodIndex = tIdx;
    if (typeof syncActiveListrikPeriodRecipientsToState === 'function') syncActiveListrikPeriodRecipientsToState();

    if (!silent) {
        appState.activeHonorMode = 'listrik';
        saveState();
        renderAllMonthBars();
        if (typeof openHonorSubmenu === 'function') openHonorSubmenu('listrik');
        else switchMainModule('honor');
        const lbls = Array.from(touchedMonths).sort().map(formatMonthKeyLabel).join(', ');
        toast(`Data Pembayaran Listrik (PLN) bulan ${lbls} berhasil disinkronkan (${addedPeriods} periode baru)!`, 'success');
    }
    return addedPeriods;
}

// ==================== REGISTRY DISTRIBUTOR BKU & KIRIM SEMUA (1-KLIK) ====================
const BKU_DISTRIBUTORS = [
    {
        key: 'spj',
        label: 'SIPLah',
        filterLabel: 'Pengadaan SIPLah (Workplan)',
        shortLabel: 'SIPLah',
        shortBtnLabel: 'Kirim ke SIPLah (Workplan)',
        icon: 'fa-file-invoice-dollar',
        badgeCls: 'bg-blue-100 text-blue-800',
        selectCls: 'bg-blue-100 text-blue-800 border-blue-200',
        btnCls: 'bg-blue-600 hover:bg-blue-700 text-white',
        unit: 'transaksi',
        preSync: null,
        handler: (s, m) => autoGroupDraftsToSpj(s, m),
        openModule: () => { switchMainModule('spj'); switchSpjTab('transaksi'); }
    },
    {
        key: 'non_siplah',
        label: 'Non-SIPLah',
        filterLabel: 'Pengadaan Non-SIPLah (7 Sheet)',
        shortLabel: 'Non-SIPLah',
        shortBtnLabel: 'Kirim ke Non-SIPLah (7 Sheet)',
        icon: 'fa-folder-open',
        badgeCls: 'bg-violet-100 text-violet-800',
        selectCls: 'bg-violet-100 text-violet-800 border-violet-200',
        btnCls: 'bg-violet-600 hover:bg-violet-700 text-white',
        unit: 'transaksi',
        preSync: null,
        handler: (s, m) => autoGroupDraftsToSpj(s, m),
        openModule: () => { switchMainModule('spj'); switchSpjTab('transaksi'); }
    },
    {
        key: 'konsumsi',
        label: 'Konsumsi Rapat',
        filterLabel: 'Konsumsi Rapat',
        shortLabel: 'Konsumsi',
        shortBtnLabel: 'Kirim ke Konsumsi Rapat',
        icon: 'fa-utensils',
        badgeCls: 'bg-amber-100 text-amber-800',
        selectCls: 'bg-amber-100 text-amber-800 border-amber-200',
        btnCls: 'bg-amber-500 hover:bg-amber-600 text-slate-950',
        unit: 'rapat',
        preSync: null,
        handler: (s, m) => autoSendDraftsToKonsumsi(s, m),
        openModule: () => switchMainModule('konsumsi')
    },
    {
        key: 'honor',
        label: 'Honor Guru/Tendik',
        filterLabel: 'Honor Guru & Tendik',
        shortLabel: 'Honor Guru/Tendik',
        shortBtnLabel: 'Kirim ke Honor Guru/Tendik',
        icon: 'fa-money-check-dollar',
        badgeCls: 'bg-emerald-100 text-emerald-800',
        selectCls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        btnCls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
        unit: 'periode',
        preSync: () => syncStateRecipientsToActivePeriod(),
        handler: (s, m) => autoSendDraftsToHonor(s, m),
        openModule: () => {
            appState.activeHonorMode = 'guru';
            if (typeof applyHonorModeUI === 'function') applyHonorModeUI();
            switchMainModule('honor');
        }
    },
    {
        key: 'tukang',
        label: 'Honor Tukang',
        filterLabel: 'Honor Tukang / Upah',
        shortLabel: 'Upah Tukang',
        shortBtnLabel: 'Kirim ke Upah Tukang',
        icon: 'fa-hammer',
        badgeCls: 'bg-orange-100 text-orange-800',
        selectCls: 'bg-orange-100 text-orange-800 border-orange-200',
        btnCls: 'bg-orange-600 hover:bg-orange-700 text-white',
        unit: 'periode',
        preSync: () => syncStateTukangRecipientsToActivePeriod(),
        handler: (s, m) => autoSendDraftsToTukang(s, m),
        openModule: () => {
            appState.activeHonorMode = 'tukang';
            if (typeof applyHonorModeUI === 'function') applyHonorModeUI();
            switchMainModule('honor');
        }
    },
    {
        key: 'ekskul',
        label: 'Honor Ekskul',
        filterLabel: 'Honor Pembina Ekskul',
        shortLabel: 'Honor Ekskul',
        shortBtnLabel: 'Kirim ke Honor Ekskul',
        icon: 'fa-medal',
        badgeCls: 'bg-indigo-100 text-indigo-800',
        selectCls: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        btnCls: 'bg-indigo-600 hover:bg-indigo-700 text-white',
        unit: 'periode',
        preSync: () => syncStateEkskulRecipientsToActivePeriod(),
        handler: (s, m) => autoSendDraftsToEkskul(s, m),
        openModule: () => {
            appState.activeHonorMode = 'ekskul';
            if (typeof applyHonorModeUI === 'function') applyHonorModeUI();
            switchMainModule('honor');
        }
    },
    {
        key: 'kuota',
        label: 'Pulsa/Kuota',
        filterLabel: 'Pulsa / Kuota Internet',
        shortLabel: 'Pulsa / Kuota',
        shortBtnLabel: 'Kirim ke Pulsa / Kuota',
        icon: 'fa-wifi',
        badgeCls: 'bg-cyan-100 text-cyan-800',
        selectCls: 'bg-cyan-100 text-cyan-800 border-cyan-200',
        btnCls: 'bg-cyan-600 hover:bg-cyan-700 text-white',
        unit: 'periode',
        preSync: () => syncStateKuotaRecipientsToActivePeriod(),
        handler: (s, m) => autoSendDraftsToKuota(s, m),
        openModule: () => {
            appState.activeHonorMode = 'kuota';
            if (typeof applyHonorModeUI === 'function') applyHonorModeUI();
            switchMainModule('honor');
        }
    },
    {
        key: 'listrik',
        label: 'Listrik (PLN)',
        filterLabel: 'Pembayaran Listrik (PLN)',
        shortLabel: 'Listrik (PLN)',
        shortBtnLabel: 'Kirim ke Pembayaran Listrik',
        icon: 'fa-bolt',
        badgeCls: 'bg-amber-100 text-amber-900',
        selectCls: 'bg-amber-100 text-amber-900 border-amber-300',
        btnCls: 'bg-amber-600 hover:bg-amber-700 text-white',
        unit: 'periode',
        preSync: () => { if (typeof syncStateListrikRecipientsToActivePeriod === 'function') syncStateListrikRecipientsToActivePeriod(); },
        handler: (s, m) => autoSendDraftsToListrik(s, m),
        openModule: () => {
            if (typeof openHonorSubmenu === 'function') openHonorSubmenu('listrik');
            else {
                appState.activeHonorMode = 'listrik';
                if (typeof applyHonorModeUI === 'function') applyHonorModeUI();
                switchMainModule('honor');
            }
        }
    },
    {
        key: 'transpor',
        label: 'Transpor & SPPD',
        filterLabel: 'Transpor / SPPD',
        shortLabel: 'Transpor & SPPD',
        shortBtnLabel: 'Kirim ke Transpor & SPPD',
        icon: 'fa-route',
        badgeCls: 'bg-teal-100 text-teal-800',
        selectCls: 'bg-teal-100 text-teal-800 border-teal-200',
        btnCls: 'bg-teal-600 hover:bg-teal-700 text-white',
        unit: 'paket',
        preSync: null,
        handler: (s, m) => autoSendDraftsToTranspor(s, m),
        openModule: () => switchMainModule('transpor')
    }
];
window.BKU_DISTRIBUTORS = BKU_DISTRIBUTORS;

function getBkuDistributorByKey(key) {
    return BKU_DISTRIBUTORS.find(d => d.key === key) || null;
}

function registerBkuDistributor(entry) {
    if (!entry || !entry.key || typeof entry.handler !== 'function') return false;
    const key = String(entry.key).trim();
    if (!key) return false;
    const shortLabel = entry.shortLabel || entry.label || key;
    const normalized = {
        key,
        label: entry.label || key,
        filterLabel: entry.filterLabel || entry.label || key,
        shortLabel,
        shortBtnLabel: entry.shortBtnLabel || ('Kirim ke ' + shortLabel),
        icon: entry.icon || 'fa-layer-group',
        badgeCls: entry.badgeCls || 'bg-slate-100 text-slate-800',
        selectCls: entry.selectCls || 'bg-slate-100 text-slate-800 border-slate-200',
        btnCls: entry.btnCls || 'bg-slate-700 hover:bg-slate-800 text-white',
        unit: entry.unit || 'item',
        preSync: typeof entry.preSync === 'function' ? entry.preSync : null,
        handler: entry.handler,
        openModule: typeof entry.openModule === 'function' ? entry.openModule : null
    };
    const existingIdx = BKU_DISTRIBUTORS.findIndex(d => d.key === key);
    if (existingIdx >= 0) BKU_DISTRIBUTORS[existingIdx] = normalized;
    else BKU_DISTRIBUTORS.push(normalized);

    if (typeof document !== 'undefined') {
        syncDraftFilterCatOptions();
        renderBkuSingleDistributorButtons();
        if (typeof renderDraftsTable === 'function' && document.getElementById('draft-arkas-tbody')) {
            renderDraftsTable();
        }
    }
    return true;
}
window.registerBkuDistributor = registerBkuDistributor;

function runBkuDistributorPreSyncs() {
    BKU_DISTRIBUTORS.forEach(dist => {
        if (typeof dist.preSync === 'function') dist.preSync();
    });
}

function syncDraftFilterCatOptions() {
    const sel = document.getElementById('draft-filter-cat');
    if (!sel) return;
    const prevVal = sel.value || 'all';
    const optsHtml = ['<option value="all">Semua Kategori</option>']
        .concat(BKU_DISTRIBUTORS.map(d => `<option value="${esc(d.key)}">${esc(d.filterLabel)}</option>`))
        .join('');
    sel.innerHTML = optsHtml;
    sel.value = BKU_DISTRIBUTORS.some(d => d.key === prevVal) ? prevVal : 'all';
}

function renderBkuCategoryBadges(monthDrafts) {
    const wrap = document.getElementById('bku-cat-badges');
    if (!wrap) return;
    const list = Array.isArray(monthDrafts) ? monthDrafts : [];
    const knownKeys = new Set(BKU_DISTRIBUTORS.map(d => d.key));
    const unknownCounts = {};
    list.forEach(d => {
        const k = String(d?.kategori || '').trim();
        if (k && !knownKeys.has(k)) unknownCounts[k] = (unknownCounts[k] || 0) + 1;
    });

    let html = BKU_DISTRIBUTORS.map(d => {
        const count = list.filter(item => item.kategori === d.key).length;
        return `<span class="px-2.5 py-0.5 rounded-full ${esc(d.badgeCls)} font-bold">${esc(d.label)}: <span id="cat-count-${esc(d.key)}">${count}</span></span>`;
    }).join('');

    Object.entries(unknownCounts).forEach(([k, cnt]) => {
        html += `<span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-bold">Belum Terdaftar (${esc(k)}): ${cnt}</span>`;
    });
    wrap.innerHTML = html;
}

function renderBkuSingleDistributorButtons() {
    const wrap = document.getElementById('bku-single-dist-btns');
    if (!wrap) return;
    wrap.innerHTML = BKU_DISTRIBUTORS.map(d => `
        <button type="button" data-dist-key="${esc(d.key)}" onclick="runSingleBkuDistributor(this.dataset.distKey)" class="px-3 py-1.5 rounded-xl ${esc(d.btnCls)} text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-sm transition">
            <i class="fa-solid ${esc(d.icon)}"></i> <span>${esc(d.shortBtnLabel)}</span>
        </button>
    `).join('');
}

function runSingleBkuDistributor(key) {
    const entry = getBkuDistributorByKey(key);
    if (!entry) {
        toast(`Distributor modul "${key}" tidak ditemukan.`, 'error');
        return 0;
    }
    return entry.handler(false);
}

function openBkuDistributorModule(key) {
    const entry = getBkuDistributorByKey(key);
    if (entry && typeof entry.openModule === 'function') entry.openModule();
}

function hideBkuDistributeAllStatus() {
    const el = document.getElementById('bku-distribute-all-status');
    if (el) el.classList.add('hidden');
}

function renderBkuDistributeAllStatus(summary) {
    const el = document.getElementById('bku-distribute-all-status');
    if (!el) return;
    if (!summary || summary.totalDrafts === 0) {
        el.classList.add('hidden');
        return;
    }

    const chipsHtml = summary.results.length > 0
        ? summary.results.map(r => {
            const statusBadge = r.error
                ? `<span class="text-rose-700 font-bold">(gagal: ${esc(r.error)})</span>`
                : (r.added > 0
                    ? `<span class="text-emerald-700 font-extrabold">(+${r.added} ${esc(r.unit)} baru)</span>`
                    : `<span class="text-slate-600">(tersinkron / diperbarui)</span>`);
            return `
                <button type="button" data-dist-key="${esc(r.key)}" onclick="openBkuDistributorModule(this.dataset.distKey)" title="Buka modul ${esc(r.label)}" class="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100/70 border border-emerald-200 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-800 cursor-pointer transition shadow-sm">
                    <i class="fa-solid ${esc(r.icon)} text-slate-600"></i>
                    <span>${esc(r.label)}: <strong>${r.draftCount} baris</strong></span>
                    ${statusBadge}
                </button>`;
        }).join('')
        : '<span class="text-slate-600 italic">Tidak ada baris BKU yang cocok dengan modul terdaftar.</span>';

    const extraNotes = [];
    if (summary.unknownCats && summary.unknownCats.length > 0) {
        const unkText = summary.unknownCats.map(u => `${esc(u.key)} (${u.count} baris)`).join(', ');
        extraNotes.push(`<div class="mt-1.5 px-2.5 py-1.5 rounded-lg bg-amber-100/80 border border-amber-300 text-amber-900 text-[11px]"><strong>Perhatian:</strong> Kategori belum terdaftar pada registry distributor: ${unkText}.</div>`);
    }
    if (summary.errors && summary.errors.length > 0) {
        const errText = summary.errors.map(e => `${esc(e.label)}: ${esc(e.message)}`).join('; ');
        extraNotes.push(`<div class="mt-1.5 px-2.5 py-1.5 rounded-lg bg-rose-100 border border-rose-300 text-rose-900 text-[11px]"><strong>Sebagian gagal:</strong> ${errText}</div>`);
    }

    const headline = summary.totalAdded > 0
        ? `${summary.totalAdded} data/periode baru ditambahkan ke ${summary.results.length} modul`
        : `Seluruh ${summary.results.length} modul aktif sudah sinkron & diperbarui`;

    el.innerHTML = `
        <div class="flex items-start justify-between gap-2">
            <div class="space-y-1.5 min-w-0">
                <div class="font-bold text-emerald-900 flex flex-wrap items-center gap-1.5">
                    <i class="fa-solid fa-circle-check text-emerald-600"></i>
                    <span>Sinkronisasi 1-Klik Selesai (${esc(summary.scopeLabel)}): ${esc(headline)} dari ${summary.totalDrafts} baris BKU.</span>
                    <span class="text-[10px] font-normal text-emerald-700">(Klik modul di bawah untuk langsung membuka)</span>
                </div>
                <div class="flex flex-wrap gap-1.5">${chipsHtml}</div>
                ${extraNotes.join('')}
            </div>
            <button type="button" onclick="hideBkuDistributeAllStatus()" class="text-emerald-700 hover:text-emerald-950 p-1 cursor-pointer shrink-0" title="Tutup ringkasan">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>`;
    el.classList.remove('hidden');
}

function autoDistributeAllDrafts(silent = false, targetMonths = null) {
    const sourceDrafts = Array.isArray(targetMonths)
        ? (appState.drafts || []).filter(d => targetMonths.includes(getDraftMonthKey(d)))
        : getFilteredDrafts();
    const scopeLabel = Array.isArray(targetMonths)
        ? targetMonths.map(formatMonthKeyLabel).join(', ')
        : formatMonthKeyLabel(appState.activeMonth || 'all');

    if (sourceDrafts.length === 0) {
        if (!silent) toast('Belum ada data draf BKU pada bulan aktif untuk didistribusikan.', 'error');
        return { totalDrafts: 0, totalAdded: 0, results: [], unknownCats: [], errors: [], scopeLabel };
    }

    runBkuDistributorPreSyncs();

    const knownKeys = new Set(BKU_DISTRIBUTORS.map(d => d.key));
    const unknownMap = {};
    sourceDrafts.forEach(d => {
        const k = String(d?.kategori || '').trim();
        if (k && !knownKeys.has(k)) unknownMap[k] = (unknownMap[k] || 0) + 1;
    });
    const unknownCats = Object.entries(unknownMap).map(([key, count]) => ({ key, count }));

    const results = [];
    const errors = [];
    BKU_DISTRIBUTORS.forEach(dist => {
        const draftCount = sourceDrafts.filter(d => d.kategori === dist.key).length;
        if (draftCount === 0) return;
        let added = 0;
        let error = '';
        try {
            added = Number(dist.handler(true, targetMonths)) || 0;
        } catch (err) {
            error = err?.message || String(err || 'Error');
            errors.push({ key: dist.key, label: dist.label, message: error });
        }
        results.push({
            key: dist.key,
            label: dist.label,
            shortLabel: dist.shortLabel,
            icon: dist.icon,
            badgeCls: dist.badgeCls,
            unit: dist.unit,
            draftCount,
            added,
            error
        });
    });

    const totalAdded = results.reduce((s, r) => s + (r.error ? 0 : (r.added || 0)), 0);
    const summary = { totalDrafts: sourceDrafts.length, totalAdded, results, unknownCats, errors, scopeLabel };

    if (!silent) {
        saveState();
        initAllViews();
        renderBkuDistributeAllStatus(summary);
        if (results.length === 0) {
            toast('Tidak ada kategori modul terdaftar yang cocok pada draf bulan ini.', 'info');
        } else {
            const modNames = results.map(r => r.shortLabel).join(', ');
            const tail = totalAdded > 0 ? `${totalAdded} item/periode baru dibuat` : 'seluruh modul telah tersinkron/diperbarui';
            toast(`Distribusi 1-Klik selesai (${scopeLabel}): ${results.length} modul (${modNames}) — ${tail}!`, errors.length > 0 ? 'info' : 'success');
        }
    }
    return summary;
}
