# Peta Arsitektur Modular — SPJ BOS Terpadu (`http://localhost:5784/`)

> **Aturan Hemat Token AI:** Baca berkas ini dulu (~100 baris), lalu buka **hanya berkas target** (masing-masing <960 baris). Titik masuk utama: [aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html](aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html) (193 baris). Cadangan utuh pra-refactor: `backup_arsip/aplikasi_monolit_backup.html`.

## 1. Peta Cepat: Fitur → View HTML → Logika JS → Cetak → State

| Modul / Fitur | View HTML (`views/`) | Logika Bisnis (`js/`) | Cetak & PDF (`js/print/`) | Kunci `appState` |
| :--- | :--- | :--- | :--- | :--- |
| **Shell, Sidebar, Header, CSS Tokens & Preview Zoom** | [Entry HTML](aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html) + [app.css](css/app.css) + `vendor/fonts/inter.css` | `js/core/navigation.js` (`initDocumentPreviewStages`, `setSpjDocPreviewZoom`), `js/core/view-loader.js`, `js/boot.js` | `print-engine.js` (`buildKopHtml`, `executePrintDirect`) | `paperSize`, `activeMonth`, `SPJ_DOC_ZOOM_KEY` |
| **State, Sanitasi, Kalender, Media & Snapshots** | `views/modals-system.html` | `js/core/constants.js`, `js/core/helpers.js`, `js/core/calendar-intelligence.js`, `js/core/state.js`, `js/core/media-excel-utils.js`, `js/core/snapshot-media-manager.js` | — | `STORAGE_KEY` (`spj_bos_terpadu_v3`), `spj_kaldik_libur_api_cache_v1`, `data_lokal/media/`, `data_lokal/snapshots/` |
| **Data Referensi & Sampel BKU** | — | `js/data/arkas-rekening-dict.js`, `bosp-12-master.js`, `sample-rkas-kertas-kerja.js`, `sample-bku.js` | — | — |
| **Dashboard Analitik (5 Blok KPI)** | `views/dashboard.html` | `js/modules/dashboard.js` | — | Membaca seluruh modul |
| **Dual-Upload (BKU vs RKAS), Anti-Tubrukan & Smart Merge** | `views/spj.html` (`#spj-pane-import`) | `js/modules/bku-parser.js`, `js/modules/bku-distributors.js`, `js/modules/bku-smart-merge.js` | — | `drafts`, `bkuLedger`, `rkasRincian`, `rkas12` |
| **12 Komponen BOSP (Daya Serap)** | `views/spj.html` (`#spj-pane-komponen`) | `js/modules/rkas12.js` | `buildRkas12DocHtml` di `js/modules/rkas12.js` | `rkas12` |
| **Cek Sisa RKAS & Dana Mengendap** | `views/spj.html` (`#spj-pane-rekonsiliasi`) | `js/modules/rkas-reconcile.js` | `js/print/rkas-reconcile-docs.js` | `rkasRincian`, `drafts`, `bkuLedger` |
| **Data Pendukung SIPLah (7 Sheet), Penyedia & Pre-Audit** | `views/spj.html`, `views/modals.html`, `views/modals-system.html` | `js/modules/spj.js`, `js/modules/spj-modals-vendor.js`, `js/modules/spj-audit-validator.js` | `js/print/siplah-docs.js` (7 sheet SIPLah + ExcelJS), `js/print/spj-docs.js` | `transactions`, `vendors`, `activeTxIndex`, `activeSpjSheet` |
| **Konsumsi, Rapat, Surat & Smart Resume AI** | `views/konsumsi.html`, `views/modals.html` | `js/modules/konsumsi.js`, `js/modules/smart-resume-ai.js`, `js/modules/konsumsi-ai-excel.js` | `js/print/konsumsi-docs.js`, `js/print/konsumsi-surat-docs.js` | `meetings`, `layout.konsumsi`, `activeMeetingIndex`, `AI_CONFIG_KEY` |
| **Honor, Tukang, Ekskul & Kuota** | `views/honor.html`, `views/modals.html` | `js/modules/honor.js`, `js/modules/honor-ekskul-excel.js` | `js/print/honor-docs.js`, `js/print/ekskul-sk-sertifikat-docs.js` | `honorPeriods`, `tukangPeriods`, `ekskulPeriods`, `kuotaPeriods`, `layout.honor` |
| **Transpor & SPPD Otomatis** | `views/transpor.html` (`#mod-transpor`) | `js/modules/transpor.js` | `js/print/transpor-docs.js` | `transporItems`, `transporConfig` |
| **Paket Pemeliharaan Terpadu (2027+) & SSH ARKAS 2027** | `views/pemeliharaan.html` (`#mod-pemeliharaan`) | `js/modules/pemeliharaan.js`, `js/modules/ssh-catalog-2027.js`, `js/modules/maint-auto-rab.js`, `js/data/ssh-arkas-2027-{barjas,modal}.js` | `js/print/pemeliharaan-docs.js` | `maintenancePackages`, `activeMaintPkgIndex`, `activeMaintSheet` |
| **Data Pendukung (Pajak, Realisasi, Buku Pembantu & Audit BNU)** | `views/transpor.html` (`#mod-pendukung`) | `js/core/helpers.js`, `js/core/media-excel-utils.js`, `js/modules/backup-ai.js` | `js/print/transpor-docs.js`, `js/print/print-engine.js`, `js/print/honor-docs.js` | `pajakItems`, `pajakConfig` |
| **Auto-Save Disk Lokal, Web IndexedDB & Deploy Cloudflare** | `aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html`, `views/modals-system.html` | `js/core/web-storage-adapter.js`, `worker/index.js`, `scripts/build-cloudflare.mjs`, `wrangler.jsonc`, `_headers`, `server_spj_bos.rs` / `.exe`, `server_spj_bos.py` / `.ps1` / `.mjs` | — | `data_lokal/database_spj_bos.json`, `spj_bos_terpadu_web_v1` (IndexedDB) |
| **Profil Sekolah, Logo & Pegawai** | `views/profil.html`, `views/modals.html` | `js/modules/profil.js` | — | `school`, `employees` |
| **Backup/Restore & AI Offline** | `views/dashboard.html`, `views/modals.html` | `js/modules/backup-ai.js` | — | Seluruh `appState` & `AI_CONFIG_KEY` |
| **Brankas Enkripsi AES-256-GCM** | `views/profil.html`, `views/modals.html` | `js/modules/security-vault.js` + guard sinkron di Entry HTML | — | `SEC_META_KEY` (`spj_bos_terpadu_sec_v1`) |

## 2. Arsitektur & Urutan Muat (Zero-Build ES6+ Modular)

- **Server Lokal:** `Buka_SPJ_BOS.bat` → `server_spj_bos.ps1` (`http://localhost:5784/`, port terpisah dari Dapodik `5774`). Mode `file:///` diblokir ramah oleh `js/core/view-loader.js` agar `fetch('views/*.html')` & Web Crypto AES-256 berjalan konsisten.
- **Urutan `<script src>` Klasik:** `constants` → `js/data/*` → `helpers` → `state` → `media-excel-utils` → `navigation` → `view-loader` → `js/modules/*` → `js/print/*` → `js/boot.js`.
- **Ketergantungan Penting yang Harus Dijaga:**
  - *Inline handler* di `views/*.html` memanggil fungsi global secara langsung (termasuk `syncKonsumsiLayoutSliders()` & `syncHonorLayoutSliders()` yang mencari `input[oninput*="'prop'"]`).
  - Setiap properti baru pada `getDefaultState()` wajib punya fallback di `sanitizeState()` (`js/core/state.js`).
  - Lapisan bersama: penandatangan cetak (`getKepalaSekolahForPrint`, `getBendaharaForPrint`, `getNotulisForPrint`) berada di `js/core/helpers.js`; kompresi foto/logo/visum & utilitas ExcelJS (`getExcelPaperCode`, `parseDataUrlImageInfo`, `setRangeBorder`) berada di `js/core/media-excel-utils.js`.
