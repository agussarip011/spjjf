# ==============================================================================
# PENGUNDUH LIBRARY OFFLINE 100% — APLIKASI KEUNGAN BOS & SPJ ARKAS TERPADU
# Jalankan 1 kali saat laptop terhubung ke internet. Setelah selesai, aplikasi
# dapat dibuka 100% tanpa sinyal Wi-Fi/internet (termasuk Ekspor Excel & PDF BKU).
# ==============================================================================
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$AppDir = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($AppDir)) {
    $AppDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
}
$VendorDir = Join-Path $AppDir 'vendor'
$FaCssDir = Join-Path $VendorDir 'fontawesome\css'
$FaFontDir = Join-Path $VendorDir 'fontawesome\webfonts'

New-Item -ItemType Directory -Path $VendorDir -Force | Out-Null
New-Item -ItemType Directory -Path $FaCssDir -Force | Out-Null
New-Item -ItemType Directory -Path $FaFontDir -Force | Out-Null

$Downloads = @(
    @{ Name = 'Tailwind CSS (UI)'; Url = 'https://cdn.tailwindcss.com'; Out = (Join-Path $VendorDir 'tailwindcss.js') },
    @{ Name = 'SheetJS XLSX (Impor/Ekspor Excel)'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; Out = (Join-Path $VendorDir 'xlsx.full.min.js') },
    @{ Name = 'ExcelJS 4.4 (Ekspor Excel Resmi)'; Url = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'; Out = (Join-Path $VendorDir 'exceljs.min.js') },
    @{ Name = 'PDF.js Core (Pembaca PDF BKU ARKAS)'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; Out = (Join-Path $VendorDir 'pdf.min.js') },
    @{ Name = 'PDF.js Worker'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; Out = (Join-Path $VendorDir 'pdf.worker.min.js') },
    @{ Name = 'Font Awesome 6.5 CSS'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css'; Out = (Join-Path $FaCssDir 'all.min.css') },
    @{ Name = 'Font Awesome Solid Webfont'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/webfonts/fa-solid-900.woff2'; Out = (Join-Path $FaFontDir 'fa-solid-900.woff2') },
    @{ Name = 'Font Awesome Regular Webfont'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/webfonts/fa-regular-400.woff2'; Out = (Join-Path $FaFontDir 'fa-regular-400.woff2') },
    @{ Name = 'Font Awesome Brands Webfont'; Url = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/webfonts/fa-brands-400.woff2'; Out = (Join-Path $FaFontDir 'fa-brands-400.woff2') }
)

Write-Host '============================================================' -ForegroundColor Cyan
Write-Host '  MENGUNDUH LIBRARY MODE OFFLINE 100% — SPJ BOS TERPADU     ' -ForegroundColor White
Write-Host '============================================================' -ForegroundColor Cyan

$idx = 0
foreach ($item in $Downloads) {
    $idx++
    Write-Host "[$idx/$($Downloads.Count)] Mengunduh $($item.Name)..." -ForegroundColor Yellow
    Invoke-WebRequest -UseBasicParsing -Uri $item.Url -OutFile $item.Out -TimeoutSec 60
}

Write-Host ''
Write-Host '[SUKSES] Semua library offline berhasil disimpan di folder vendor\ !' -ForegroundColor Green
Write-Host 'Sekarang aplikasi SPJ BOS Terpadu siap berjalan 100% tanpa koneksi internet.' -ForegroundColor Green
