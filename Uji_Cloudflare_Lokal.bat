@echo off
title Uji Coba Cloudflare Workers Lokal (Port 8787)
cd /d "%~dp0"
echo ========================================================
echo   UJI COBA LOKAL CLOUDFLARE WORKERS - SPJ BOS TERPADU
echo   Alamat : http://localhost:8787/
echo   Data   : IndexedDB Browser Privat (bebas batas 5 MB)
echo   Catatan: Server uji coba berjalan lokal khusus di port 8787
echo ========================================================
echo.
start "" "http://localhost:8787/"
call npm run dev
pause
