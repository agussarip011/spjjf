# Panduan Uji Coba Lokal & Deploy ke Cloudflare Workers

Aplikasi **SPJ BOS Terpadu** kini mendukung **2 mode berjalan sekaligus** tanpa saling mengganggu:

| Mode | Alamat | Penyimpanan Data | Status |
| :--- | :--- | :--- | :--- |
| **Desktop Lokal (Rust)** | `http://localhost:5784/` | `data_lokal/database_spj_bos.json` + `/api/media` + `/api/snapshots` | Tetap aktif 100% seperti semula |
| **Cloudflare Workers (Web)** | `https://*.workers.dev` / Domain Kustom | **IndexedDB Browser Privat** (bebas batas 5 MB, hingga ratusan MB) + **10 Titik Pulih IndexedDB** | Baru & siap deploy |

---

## 1. Keamanan & Privasi Data Sekolah (Penting!)
Skrip build `scripts/build-cloudflare.mjs` memakai **allowlist ketat** saat membuat folder `dist/`:
- Hanya menyalin `index.html`, `_headers`, `vendor-status.js`, `css/`, `js/`, `views/`, dan `vendor/` (**60 berkas • 5,62 MB**).
- **TIDAK PERNAH** mengunggah `data_lokal/`, `backup_arsip/`, `*.json`, `*.exe`, `*.rs`, `*.ps1`, `*.bat`, `*.sh`, `*.py`, atau `.env*`.
- Seluruh data BKU, NIP, NPWP, honorarium, dan foto dokumentasi di versi Web disimpan **100% privat di IndexedDB browser pengguna masing-masing** (tidak dikirim ke server publik) dan dapat dikunci dengan **Brankas Enkripsi AES-256-GCM** melalui HTTPS.

> **Catatan Penting GitHub:** Sebelum menghubungkan repository GitHub publik ke Cloudflare, pastikan folder `data_lokal/` dan `backup_arsip/` **tidak ikut dipublikasikan** di repositori publik. Jika repositori `spjjf` bersifat *Private*, tetap disarankan memindahkan `data_lokal/` keluar dari Git agar hanya kode aplikasi yang tersimpan.

---

## 2. Uji Coba Lokal Cloudflare (`http://localhost:8787/`)

Cara paling mudah di Windows: klik dua kali **[Uji_Cloudflare_Lokal.bat](Uji_Cloudflare_Lokal.bat)**, atau buka PowerShell/Terminal di folder `D:\AGUS\daftar nilai pjok well\SPJ_BOS_Terpadu`, lalu jalankan:

```bash
npm run dev
```

Perintah tersebut akan:
1. Membangun ulang folder bersih `./dist` dan menjalankan audit privasi otomatis.
2. Menjalankan **Cloudflare Workers runtime (`workerd`) lokal** lewat `wrangler dev` pada port `8787` (terpisah dari server Rust `5784` dan Dapodik `5774`).
3. Buka `http://localhost:8787/` — perhatikan indikator header otomatis berubah menjadi **`Tersimpan Web (...)`** (IndexedDB aktif).

Untuk memverifikasi hasil build & dry-run deploy tanpa mengunggah ke Cloudflare:
```bash
npm run verify
npm run dry-run
```

---

## 3. Deploy Langsung ke Cloudflare Workers

### Cara A — 1 Klik / 1 Perintah (Paling Cepat)
Klik dua kali **[Deploy_Cloudflare.bat](Deploy_Cloudflare.bat)**, atau jalankan dari Terminal:
```bash
npx wrangler login
npm run deploy
```
Setelah selesai, Cloudflare memberikan alamat HTTPS aktif seperti `https://spj-bos-terpadu.<subdomain>.workers.dev`.

### Cara B — Auto-Deploy dari GitHub (Workers Builds)
1. Buka [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Import a repository**.
2. Pilih repository GitHub aplikasi ini.
3. Isi pengaturan build:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/` (sesuai lokasi `wrangler.jsonc`)
4. Klik **Save and Deploy**.

---

## 4. Pindah Data Antara Laptop Lokal ↔ Versi Web Cloudflare
1. Di laptop lokal (`localhost:5784`), klik **Backup JSON** (atau **Backup JSON Terenkripsi** jika Brankas aktif).
2. Buka versi Web Cloudflare (`https://...workers.dev`), lalu klik **Restore JSON** dan pilih file backup tersebut.
3. Data otomatis tersimpan aman di IndexedDB browser lengkap beserta foto dokumentasi & seluruh tahun anggaran.

---

## 5. Daftar Berkas Infrastruktur Cloudflare
- [Uji_Cloudflare_Lokal.bat](Uji_Cloudflare_Lokal.bat) — Peluncur 1-klik uji coba lokal di `http://localhost:8787/`.
- [Deploy_Cloudflare.bat](Deploy_Cloudflare.bat) — Peluncur 1-klik cek login, build aman `./dist`, dan deploy ke Cloudflare Workers.
- [wrangler.jsonc](wrangler.jsonc) — Konfigurasi Workers Static Assets (`compatibility_date: 2026-12-19`, `observability` + `traces` aktif, `run_worker_first: ["/api/*", "/health"]`).
- [worker/index.js](worker/index.js) — Handler `/api/health`, blokir JSON `404` untuk `/api/*` desktop-only, dan delegasi aset ke `env.ASSETS`.
- [scripts/build-cloudflare.mjs](scripts/build-cloudflare.mjs) — Generator `./dist` berbasis allowlist + audit privasi otomatis.
- [_headers](_headers) — Security headers (`nosniff`, `SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`) dan strategi cache optimal.
- [js/core/web-storage-adapter.js](js/core/web-storage-adapter.js) — Adaptor IndexedDB + 10 titik pulih otomatis di browser.
- [package.json](package.json) — Skrip `build`, `dev`, `deploy`, dan `verify`.
