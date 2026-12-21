@echo off
title Auto-Push SPJ BOS Terpadu ke GitHub
cd /d "%~dp0"
echo ========================================================
echo   AUTO-PUSH AMAN KE GITHUB (agussarip011/spjjf)
echo   - Cek sintaks JS otomatis
echo   - Blokir data_lokal/, backup_arsip/, .env & API key
echo   - Commit & Push ke branch main
echo ========================================================
echo.
call npm run push
echo.
pause
