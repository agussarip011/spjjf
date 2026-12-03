# Peta Arsitektur Modular — SPJ BOS Terpadu (`http://localhost:5784/`)

> **Aturan Hemat Token AI:** Baca berkas ini dulu (~100 baris), lalu buka **hanya berkas target** (masing-masing <960 baris). Titik masuk utama: [aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html](aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html) (193 baris). Cadangan utuh pra-refactor: `backup_arsip/aplikasi_monolit_backup.html`.

## 1. Peta Cepat: Fitur → View HTML → Logika JS → Cetak → State

| Modul / Fitur | View HTML (`views/`) | Logika Bisnis (`js/`) | Cetak & PDF (`js/print/`) | Kunci `appState` |
| :--- | :--- | :--- | :--- | :--- |
| **Shell, Sidebar, Header, CSS** | [Entry HTML](aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html) + [app.css](css/app.css) | `js/core/navigation.js`, `js/core/view-loader.js`, `js/boot.js` | `print-engine.js` (`buildKopHtml`, `executePrintDirect`) | `paperSize`, `activeMonth` |
| **State, Sanitasi, Constants & Signers** | — | `js/core/constants.js`, `js/core/helpers.js`, `js/core/state.js`, `js/core/media-excel-utils.js` | — | `STORAGE_KEY` (`spj_bos_terpadu_v3`) |
| **Data Referensi & Sampel BKU** | — | `js/data/arkas-rekening-dict.js`, `bosp-12-master.js`, `sample-bku.js` | — | — |
| **Dashboard Analitik (5 Blok KPI)** | `views/dashboard.html` | `js/modules/dashboard.js` | — | Membaca seluruh modul |
| **Impor BKU & Distribusi 1-Klik** | `views/spj.html` (`#spj-pane-import`) | `js/modules/bku-parser.js`, `js/modules/bku-distributors.js` | — | `drafts`, `bkuLedger` |
| **12 Komponen BOSP (Daya Serap)** | `views/spj.html` (`#spj-pane-komponen`) | `js/modules/rkas12.js` | `buildRkas12DocHtml` di `js/modules/rkas12.js` | `rkas12` |
| **SPJ Barang/Jasa & Penyedia** | `views/spj.html`, `views/modals.html` | `js/modules/spj.js`, `js/modules/spj-modals-vendor.js` | `js/print/spj-docs.js` | `transactions`, `vendors`, `activeTxIndex`, `activeSpjSheet` |
| **Konsumsi, Rapat & AI Notulen** | `views/konsumsi.html`, `views/modals.html` | `js/modules/konsumsi.js`, `js/modules/konsumsi-ai-excel.js` | `js/print/konsumsi-docs.js` | `meetings`, `layout.konsumsi`, `activeMeetingIndex` |
| **Honor, Tukang, Ekskul & Kuota** | `views/honor.html`, `views/modals.html` | `js/modules/honor.js`, `js/modules/honor-ekskul-excel.js` | `js/print/honor-docs.js` | `honorPeriods`, `tukangPeriods`, `ekskulPeriods`, `kuotaPeriods`, `layout.honor` |
| **Transpor & SPPD Otomatis** | `views/transpor.html` (`#mod-transpor`) | `js/modules/transpor.js` | `js/print/transpor-docs.js` | `transporItems`, `transporConfig` |
| **Data Pendukung (Pajak, Realisasi, Buku Pembantu & Audit BNU)** | `views/transpor.html` (`#mod-pendukung`) | `js/core/helpers.js`, `js/core/media-excel-utils.js`, `js/modules/backup-ai.js` | `js/print/transpor-docs.js`, `js/print/print-engine.js`, `js/print/honor-docs.js` | `pajakItems`, `pajakConfig` |
| **Auto-Save Disk Lokal & Multi-OS (Win/Linux/Mac)** | `aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html` | `server_spj_bos.ps1` (Win), `server_spj_bos.py` & `server_spj_bos.mjs` (Linux/Mac), `buka_spj_bos.sh`, `buat_shortcut_linux.sh`, `siapkan_mode_offline.sh` | — | `data_lokal/database_spj_bos.json` |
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
