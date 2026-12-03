#!/usr/bin/env bash
# ==============================================================================
# PENGUNDUH LIBRARY OFFLINE 100% (LINUX & MACOS) — SPJ BOS TERPADU
# Jalankan 1 kali saat terhubung ke internet agar siap dipakai 100% offline.
# ==============================================================================
set -e

APP_DIR="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENDOR_DIR="$APP_DIR/vendor"
FA_CSS_DIR="$VENDOR_DIR/fontawesome/css"
FA_FONT_DIR="$VENDOR_DIR/fontawesome/webfonts"

mkdir -p "$VENDOR_DIR" "$FA_CSS_DIR" "$FA_FONT_DIR"

download_item() {
    local label="$1"
    local url="$2"
    local out="$3"
    echo "-> Mengunduh ${label}..."
    if command -v curl >/dev/null 2>&1; then
        curl -fsSL --connect-timeout 20 --max-time 90 "$url" -o "$out"
    elif command -v wget >/dev/null 2>&1; then
        wget -q --timeout=60 "$url" -O "$out"
    elif command -v python3 >/dev/null 2>&1; then
        python3 -c "import urllib.request; urllib.request.urlretrieve('$url', '$out')"
    else
        echo "[ERROR] Tidak ditemukan curl, wget, maupun python3 untuk mengunduh file."
        exit 1
    fi
}

echo "============================================================"
echo "  MENGUNDUH LIBRARY MODE OFFLINE 100% — SPJ BOS TERPADU     "
echo "============================================================"

download_item "1/9 Tailwind CSS (UI)" "https://cdn.tailwindcss.com" "$VENDOR_DIR/tailwindcss.js"
download_item "2/9 SheetJS XLSX" "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" "$VENDOR_DIR/xlsx.full.min.js"
download_item "3/9 ExcelJS 4.4" "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js" "$VENDOR_DIR/exceljs.min.js"
download_item "4/9 PDF.js Core" "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" "$VENDOR_DIR/pdf.min.js"
download_item "5/9 PDF.js Worker" "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js" "$VENDOR_DIR/pdf.worker.min.js"
download_item "6/9 Font Awesome 6.5 CSS" "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" "$FA_CSS_DIR/all.min.css"
download_item "7/9 Font Awesome Solid" "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/webfonts/fa-solid-900.woff2" "$FA_FONT_DIR/fa-solid-900.woff2"
download_item "8/9 Font Awesome Regular" "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/webfonts/fa-regular-400.woff2" "$FA_FONT_DIR/fa-regular-400.woff2"
download_item "9/9 Font Awesome Brands" "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/webfonts/fa-brands-400.woff2" "$FA_FONT_DIR/fa-brands-400.woff2"

echo ""
echo "[SUKSES] Semua library offline berhasil disimpan di folder vendor/ !"
echo "Sekarang SPJ BOS Terpadu siap berjalan 100% tanpa internet di Linux, macOS & Windows."
