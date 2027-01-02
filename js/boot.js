// ==================== INISIALISASI APLIKASI TERPADU ====================
function initAllViews() {
    const prevBootGuard = typeof window !== 'undefined' ? Boolean(window._isBootInitializing) : false;
    if (typeof window !== 'undefined') window._isBootInitializing = true;
    try {
    ensureScreenDocCss();
    if (typeof initSpjUiTheme === 'function') initSpjUiTheme();
    populateArkasRekeningDatalist();
    updatePaperSelectControls();
    syncLogoOffsetControls();
    syncKonsumsiLayoutSliders();
    syncHonorLayoutSliders();
    updateAiModeBadge();
    syncActivePeriodRecipientsToState();
    syncActiveTukangPeriodRecipientsToState();
    syncActiveEkskulPeriodRecipientsToState();
    syncActiveKuotaPeriodRecipientsToState();
    if (typeof syncActiveListrikPeriodRecipientsToState === 'function') syncActiveListrikPeriodRecipientsToState();
    renderAllMonthBars();
    renderSchoolProfileFields();
    renderEmployeesTable();
    if (typeof renderEkskulTrainersTable === 'function') renderEkskulTrainersTable();
    renderVendorsTable();
    syncDraftFilterCatOptions();
    renderBkuSingleDistributorButtons();
    renderDraftsTable();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    switchSpjSheet(appState.activeSpjSheet || 'utama');
    if (typeof sanitizeMeetingNotulisIds === 'function') sanitizeMeetingNotulisIds();
    renderKonsumsiTable();
    switchKonsumsiSheet(appState.activeKonsumsiSheet || 'master');
    applyHonorModeUI();
    renderHonorPeriodsTable();
    renderHonorRecipientsTable();
    renderTukangPeriodsTable();
    renderTukangRecipientsTable();
    renderEkskulEmpPickDropdown();
    renderEkskulPeriodsTable();
    renderEkskulRecipientsTable();
    renderEkskulScheduleTable();
    renderEkskulPhotosList();
    renderKuotaEmpPickDropdown();
    renderKuotaPeriodsTable();
    renderKuotaRecipientsTable();
    if (typeof renderListrikConfigFields === 'function') renderListrikConfigFields();
    if (typeof renderListrikPeriodsTable === 'function') renderListrikPeriodsTable();
    if (typeof renderListrikRecipientsTable === 'function') renderListrikRecipientsTable();
    if (typeof renderListrikStrukPhotosList === 'function') renderListrikStrukPhotosList();
    switchHonorSheet(appState.activeHonorSheet || 'master');
    renderTransporTable();
    renderActiveTransporToMaster();
    switchTransporSheet(appState.activeTransporSheet || 'master');
    if (typeof renderMaintenanceModule === 'function') renderMaintenanceModule();
    if (typeof switchMaintSheet === 'function') switchMaintSheet(appState.activeMaintSheet || 'master');
    if (typeof renderPendukungPajakView === 'function') renderPendukungPajakView();
    refreshDashboardStats();
    if (typeof renderRkas12View === 'function') renderRkas12View();
    if (typeof renderRkasReconcileSummaryBanner === 'function') renderRkasReconcileSummaryBanner();
    if (typeof renderRkasReconcileView === 'function') renderRkasReconcileView();
    if (typeof renderArkasFiscalYearCards === 'function') renderArkasFiscalYearCards();
    if (typeof renderDualUploadStatusPills === 'function') renderDualUploadStatusPills();
    if (typeof refreshSpjAuditBadgeSilent === 'function') refreshSpjAuditBadgeSilent();
    if (typeof renderSecurityStatusUI === 'function') renderSecurityStatusUI();
    const isDesk = window.innerWidth >= 1024;
    const navBtn = document.getElementById('nav-hamburger-btn');
    if (navBtn) {
        const isOpenNow = isDesk ? !document.body.classList.contains('sidebar-collapsed') : Boolean(document.getElementById('app-sidebar')?.classList.contains('mobile-open'));
        navBtn.classList.toggle('open', isOpenNow);
        navBtn.setAttribute('aria-expanded', isOpenNow ? 'true' : 'false');
    }
    } finally {
        if (typeof window !== 'undefined') window._isBootInitializing = prevBootGuard;
    }
}

// ==================== PINTASAN CETAK PINTAR (CTRL + P) ====================
function handleSmartCtrlPShortcut(e) {
    const isVisible = (id) => {
        const el = document.getElementById(id);
        return Boolean(el && !el.classList.contains('hidden'));
    };
    const isShift = Boolean(e && e.shiftKey);

    // 1. Jika modal pratinjau / cetak banyak sedang terbuka → langsung cetak isinya
    if (isVisible('modal-doc-preview') && typeof executeUniversalPrint === 'function') {
        executeUniversalPrint();
        return 'modal-doc-preview';
    }
    if (isVisible('modal-konsumsi-batch') && typeof executeKonsumsiBatchPrint === 'function') {
        executeKonsumsiBatchPrint('all');
        return 'modal-konsumsi-batch';
    }
    if (isVisible('modal-honor-batch') && typeof executeHonorBatchPrint === 'function') {
        executeHonorBatchPrint('all');
        return 'modal-honor-batch';
    }
    if (isVisible('modal-print-select') && typeof openSpjPreviewFromSelected === 'function') {
        openSpjPreviewFromSelected();
        return 'modal-print-select';
    }

    // 2. Modul yang memiliki tombol "Cetak Banyak" (Konsumsi & Honor) → arahkan ke Cetak Banyak
    //    (Tekan Ctrl + Shift + P bila ingin langsung Cetak Lembar Ini)
    if (isVisible('mod-konsumsi')) {
        if (isShift && typeof printCurrentKonsumsiSheet === 'function') {
            printCurrentKonsumsiSheet();
            return 'konsumsi-single';
        }
        if (typeof openKonsumsiBatchModal === 'function') {
            openKonsumsiBatchModal();
            return 'konsumsi-batch';
        }
        if (typeof printCurrentKonsumsiSheet === 'function') {
            printCurrentKonsumsiSheet();
            return 'konsumsi-single';
        }
    }
    if (isVisible('mod-honor')) {
        if (isShift && typeof printCurrentHonorSheet === 'function') {
            printCurrentHonorSheet();
            return 'honor-single';
        }
        if (typeof openHonorBatchModal === 'function') {
            openHonorBatchModal();
            return 'honor-batch';
        }
        if (typeof printCurrentHonorSheet === 'function') {
            printCurrentHonorSheet();
            return 'honor-single';
        }
    }

    // 3. Modul dokumen lainnya → langsung ke "Cetak Lembar Ini"
    if (isVisible('mod-spj')) {
        if (isVisible('spj-pane-transaksi')) {
            if (isShift && typeof printActiveTxPaket5 === 'function') {
                printActiveTxPaket5();
                return 'spj-paket';
            }
            if (typeof printCurrentSpjSheet === 'function') {
                printCurrentSpjSheet();
                return 'spj-single';
            }
        }
        if (isVisible('spj-pane-rekonsiliasi') && typeof printRkasReconcileReport === 'function') {
            printRkasReconcileReport();
            return 'spj-rekonsiliasi';
        }
        if (typeof toast === 'function') {
            toast('Buka lembar dokumen (Data Pendukung SIPLah / Cek Sisa RKAS) terlebih dahulu untuk mencetak via Ctrl+P.', 'info');
        }
        return 'spj-non-printable';
    }
    if (isVisible('mod-transpor')) {
        if (isShift && typeof printActiveTransporPaket === 'function') {
            printActiveTransporPaket();
            return 'transpor-paket';
        }
        if (typeof printCurrentTransporSheet === 'function') {
            printCurrentTransporSheet();
            return 'transpor-single';
        }
    }
    if (isVisible('mod-pemeliharaan')) {
        if (isShift && typeof printFullMaintPackage === 'function') {
            printFullMaintPackage();
            return 'maint-paket';
        }
        if (typeof printCurrentMaintSheet === 'function') {
            printCurrentMaintSheet();
            return 'maint-single';
        }
    }
    if (isVisible('mod-pendukung') && typeof printCurrentPendukungSheet === 'function') {
        printCurrentPendukungSheet();
        return 'pendukung-single';
    }

    if (typeof toast === 'function') {
        toast('Buka modul dokumen (SPJ, Konsumsi, Honor, Transpor, Pemeliharaan, atau Data Pendukung) untuk mencetak via Ctrl+P.', 'info');
    }
    return 'none';
}

document.addEventListener('DOMContentLoaded', async () => {
    window._isBootInitializing = true;
    try {
        const viewsLoaded = typeof loadAppViews === 'function' ? await loadAppViews() : true;
        if (!viewsLoaded) return;
        if (typeof initDocumentPreviewStages === 'function') {
            initDocumentPreviewStages();
        }
        if (typeof initSidebarHoverPeek === 'function') {
            initSidebarHoverPeek();
        }
        if (typeof tryRestoreFromLocalDiskOnBoot === 'function') {
            await tryRestoreFromLocalDiskOnBoot();
        }
        setupBkuDropzone();
        if (typeof setupRkasMainDropzone === 'function') setupRkasMainDropzone();
        if (typeof ensureDailyBootSnapshot === 'function') ensureDailyBootSnapshot();
        if (!document.body.classList.contains('vault-locked') && (appState.drafts || []).length >= 300 && ((appState.transactions || []).length <= 1 || (appState.meetings || []).length <= 2) && typeof autoDistributeAllDrafts === 'function') {
            autoDistributeAllDrafts(true);
            if (typeof recalculateAllMeetingsSmartKonsumsi === 'function') recalculateAllMeetingsSmartKonsumsi(true);
            if (!appState._isDefaultSeed) {
                saveState({ forceDuringBoot: true });
            }
        }
        if (!document.body.classList.contains('vault-locked') && typeof autoAssignSmartKonsumsiDates === 'function' && Array.isArray(appState?.meetings) && appState.meetings.length > 0) {
            const needSpmbJulyHealMonths = new Set();
            appState.meetings.forEach(m => {
                if (!m || m.tanggalManual === true) return;
                const payMk = m.bulanKey || (typeof getMonthKeyFromIso === 'function' ? getMonthKeyFromIso(m.tanggalLunas || m.tanggal) : '');
                if (!/^\d{4}-08$/.test(payMk)) return;
                const yr = payMk.slice(0, 4);
                const ag = String(m.agenda || '');
                const pr = String(m.program || '').trim();
                const isJulySchoolEvent = /\b(spmb|ppdb|pmb|mpls|masa\s+pengenalan\s+lingkungan)\b/i.test(ag) || pr.startsWith('03.01.01') || pr.startsWith('03.01.03');
                if (isJulySchoolEvent && String(m.tanggal || '').startsWith(`${yr}-08-`)) {
                    const hasJulyDraft = (appState.drafts || []).some(d => (typeof getDraftMonthKey === 'function' ? getDraftMonthKey(d) : d?.bulanKey) === `${yr}-07`);
                    if (!hasJulyDraft) needSpmbJulyHealMonths.add(payMk);
                }
            });
            if (needSpmbJulyHealMonths.size > 0) {
                let healed = 0;
                needSpmbJulyHealMonths.forEach(mk => {
                    const res = autoAssignSmartKonsumsiDates(appState.meetings, { respectManual: true, monthKey: mk, drafts: appState.drafts });
                    healed += (res?.updatedUnits || 0);
                });
                if (healed > 0 && !appState._isDefaultSeed) {
                    saveState({ forceDuringBoot: true, immediate: true });
                }
            }
        }
        if (!document.body.classList.contains('vault-locked') && typeof reconcileBkuLedgerAndDraftsIntegrity === 'function') {
            const bkuHealRes = reconcileBkuLedgerAndDraftsIntegrity();
            if (bkuHealRes && bkuHealRes.healed && !appState._isDefaultSeed) {
                saveState({ forceDuringBoot: true, immediate: true });
            }
        }
        if (!document.body.classList.contains('vault-locked') && typeof syncPajakRekapToTransactions === 'function') {
            syncPajakRekapToTransactions();
        }
        if (!document.body.classList.contains('vault-locked') && typeof syncAllModulesWithMasterEmployees === 'function') {
            const empSyncRes = syncAllModulesWithMasterEmployees({ source: 'boot_heal' });
            if (empSyncRes && empSyncRes.totalChanged > 0 && !appState._isDefaultSeed) {
                saveState({ forceDuringBoot: true, immediate: true });
            }
        }
        initAllViews();
        if (typeof renderCalendarApiStatusBadge === 'function') renderCalendarApiStatusBadge();
        if (typeof ensureCalendarYearsSynced === 'function') {
            const relYears = typeof collectRelevantCalendarYears === 'function'
                ? collectRelevantCalendarYears()
                : [parseInt(String(appState?.school?.tahun || new Date().getFullYear()), 10) || 2026];
            ensureCalendarYearsSynced(relYears, { background: true }).catch(() => {});
        }
        if (typeof syncAriaTabsState === 'function') syncAriaTabsState();
        if (typeof refreshSpjDocFitZoom === 'function') refreshSpjDocFitZoom();
        initSecurityVaultOnBoot();
    } finally {
        window._isBootInitializing = false;
    }

    document.addEventListener('keydown', (e) => {
        if (document.body.classList.contains('vault-locked')) return;
        if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || '').toLowerCase() === 'p') {
            e.preventDefault();
            e.stopPropagation();
            handleSmartCtrlPShortcut(e);
            return;
        }
        if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
            e.preventDefault();
            if (typeof openSmartCommandPalette === 'function') openSmartCommandPalette();
            return;
        }
        if (document.getElementById('smart-cmd-palette')?.open) return;
        if (e.key === 'Escape') {
            closeSecPassphraseModal();
            [
                'modal-doc-preview', 'modal-vendor', 'modal-tx-form', 'modal-pick-draft',
                'modal-print-select', 'modal-resume-editor', 'modal-ai-settings',
                'modal-konsumsi-arkas', 'modal-import-manual-meetings', 'modal-konsumsi-batch',
                'modal-honor-batch', 'modal-import-honor-rec', 'modal-import-employees', 'modal-reset-confirm',
                'modal-fiscal-year', 'modal-arkas-rules', 'modal-disk-snapshots', 'modal-spj-preaudit',
                'modal-maint-source-picker', 'modal-maint-excel-import', 'modal-ssh-catalog-2027', 'modal-maint-auto-rab'
            ].forEach(id => closeModal(id));
            closeHonorModeDropdown();
            document.querySelectorAll('.month-dropdown-menu').forEach(m => m.classList.add('hidden'));
            toggleAiAgentDrawer(false);
            if (window.innerWidth < 1024) toggleMainNavMenu(null, false);
            return;
        }
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;

        if (!document.getElementById('mod-spj')?.classList.contains('hidden') && !document.getElementById('spj-pane-transaksi')?.classList.contains('hidden')) {
            if (e.key === 'ArrowLeft') prevTransaction();
            else nextTransaction();
        } else if (!document.getElementById('mod-konsumsi')?.classList.contains('hidden')) {
            if (e.key === 'ArrowLeft') prevMeeting();
            else nextMeeting();
        } else if (!document.getElementById('mod-honor')?.classList.contains('hidden')) {
            if (e.key === 'ArrowLeft') prevHonorPeriod();
            else nextHonorPeriod();
        } else if (!document.getElementById('mod-transpor')?.classList.contains('hidden')) {
            if (e.key === 'ArrowLeft') prevTranspor();
            else nextTranspor();
        }
    });

    document.getElementById('ai-agent-overlay')?.addEventListener('click', (e) => {
        if (e.target.id === 'ai-agent-overlay') toggleAiAgentDrawer(false);
    });
});
