# Panduan Menjalankan SPJ BOS Terpadu di Multi-OS (Linux, macOS & Windows)

Folder **SPJ_BOS_Terpadu** ini dirancang **100% Portabel Lintas Sistem Operasi**. Anda dapat menyalin satu folder utuh ini (termasuk lewat Flashdisk / Harddisk Eksternal) dan menjalankannya langsung di **Linux**, **macOS**, maupun **Windows** tanpa perlu konversi data.

---

## 1. Cara Menjalankan di OS Linux (Ubuntu, Linux Mint, Debian, Zorin, Fedora, Arch)

Hampir semua distro Linux sudah menyertakan `python3` secara bawaan, sehingga **tidak perlu menginstal tambahan apa pun**.

### Langkah Pertama Kali (Cukup 1 Kali):
Buka **Terminal** di dalam folder `SPJ_BOS_Terpadu` (klik kanan di folder lalu pilih **Open in Terminal**), kemudian jalankan:

```bash
chmod +x buka_spj_bos.sh buat_shortcut_linux.sh siapkan_mode_offline.sh server_spj_bos.py
./buat_shortcut_linux.sh
```

Perintah di atas otomatis membuat ikon aplikasi **SPJ BOS Terpadu** di **Menu Aplikasi (Start Menu)** dan di **Desktop** Linux Anda!

### Membuka Aplikasi Sehari-hari di Linux:
- Klik ikon **SPJ BOS Terpadu** di Menu Aplikasi / Desktop, **ATAU**
- Jalankan di terminal:
  ```bash
  ./buka_spj_bos.sh
  ```

### Menyiapkan Mode Offline 100% Tanpa Internet (Opsional, Cukup 1 Kali):
```bash
./siapkan_mode_offline.sh
```
*(Jika folder `vendor/` sudah pernah diunduh sebelumnya di Windows, Anda tidak perlu mengunduh ulang di Linux!)*

---

## 2. Cara Menjalankan di macOS (MacBook / iMac)

Buka **Terminal** pada folder `SPJ_BOS_Terpadu`, lalu jalankan:
```bash
chmod +x buka_spj_bos.sh siapkan_mode_offline.sh server_spj_bos.py
./buka_spj_bos.sh
```

---

## 3. Cara Menjalankan di Windows (10 / 11)

- Klik dua kali **`Buka_SPJ_BOS.bat`** (atau jalankan `Buat_Shortcut_Desktop.bat` untuk membuat ikon di Desktop Windows).
- Untuk mengunduh library offline di Windows, klik dua kali **`Siapkan_Mode_Offline.bat`**.

---

## 4. Berpindah Komputer Windows ↔ Linux dengan Aman

Seluruh data transaksi BKU, 5 dokumen SPJ, Konsumsi, Honorarium, SPPD, Pajak NTPN, dan Foto Dokumentasi tersimpan otomatis di dalam berkas:
- `data_lokal/database_spj_bos.json` (kapasitas hingga **150 MB**)
- `data_lokal/vault_meta_spj_bos.json` (metadata keamanan Brankas AES-256)

Baik `server_spj_bos.ps1` (Windows), `server_spj_bos.py` (Python 3 Linux/macOS), maupun `server_spj_bos.mjs` (Node.js) membaca dan menulis ke berkas JSON yang **persis sama**, sehingga Anda bebas berpindah perangkat kapan saja.
