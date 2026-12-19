@echo off
title Deploy SPJ BOS Terpadu ke Cloudflare Workers
cd /d "%~dp0"
echo ========================================================
echo   DEPLOY LANGSUNG KE CLOUDFLARE WORKERS
echo ========================================================
echo.
echo [1/3] Memeriksa login Cloudflare...
call npx wrangler whoami
if errorlevel 1 (
    echo.
    echo Belum login ke Cloudflare. Membuka halaman login browser...
    call npx wrangler login
    if errorlevel 1 (
        echo Login dibatalkan atau gagal.
        pause
        exit /b 1
    )
)
echo.
echo [2/3] Membangun ./dist bersih (allowlist & audit privasi)...
call npm run build
if errorlevel 1 (
    echo Build gagal! Deploy dibatalkan demi keamanan.
    pause
    exit /b 1
)
echo.
echo [3/3] Mengunggah ke Cloudflare Workers...
call npx wrangler deploy
echo.
pause
