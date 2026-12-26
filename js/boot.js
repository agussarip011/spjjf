// ==================== INISIALISASI APLIKASI TERPADU ====================
function initAllViews() {
    ensureScreenDocCss();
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
    renderAllMonthBars();
    renderSchoolProfileFields();
    renderEmployeesTable();
    renderVendorsTable();
    syncDraftFilterCatOptions();
    renderBkuSingleDistributorButtons();
    renderDraftsTable();
    renderTransactionsTable();
    renderActiveTxToMainSheet();
    switchSpjSheet(appState.activeSpjSheet || 'utama');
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
}

document.addEventListener('DOMContentLoaded', async () => {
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
        saveState();
    }
    if (!document.body.classList.contains('vault-locked') && typeof syncPajakRekapToTransactions === 'function') {
        syncPajakRekapToTransactions();
    }
    initAllViews();
    if (typeof syncAriaTabsState === 'function') syncAriaTabsState();
    if (typeof refreshSpjDocFitZoom === 'function') refreshSpjDocFitZoom();
    initSecurityVaultOnBoot();

    document.addEventListener('keydown', (e) => {
        if (document.body.classList.contains('vault-locked')) return;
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
