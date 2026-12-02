@echo off
setlocal EnableExtensions
chcp 65001 >nul

set "PORT=5784"
set "APP_URL=http://localhost:%PORT%/"
set "HEALTH_URL=http://localhost:%PORT%/health"
set "PS_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "SCRIPT_FILE=%~dp0server_spj_bos.ps1"

if not exist "%SCRIPT_FILE%" (
    echo [ERROR] File server tidak ditemukan:
    echo "%SCRIPT_FILE%"
    pause
    exit /b 1
)

if not exist "%PS_EXE%" (
    echo [ERROR] PowerShell tidak ditemukan di:
    echo "%PS_EXE%"
    pause
    exit /b 1
)

echo Memeriksa server lokal SPJ BOS di %APP_URL% ...
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%HEALTH_URL%' -TimeoutSec 1; if ($r.StatusCode -eq 200 -and $r.Content -eq 'SPJ_BOS_OK') { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1

if %ERRORLEVEL% NEQ 0 (
    echo Menyalakan server lokal pada port %PORT%...
    start "Server SPJ BOS (Localhost:%PORT%)" /min "%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_FILE%" -Port %PORT%

    "%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "$ok = $false; for ($i = 0; $i -lt 15; $i++) { Start-Sleep -Milliseconds 400; try { $r = Invoke-WebRequest -UseBasicParsing -Uri '%HEALTH_URL%' -TimeoutSec 1; if ($r.StatusCode -eq 200 -and $r.Content -eq 'SPJ_BOS_OK') { $ok = $true; break } } catch {} }; if ($ok) { exit 0 } else { exit 1 }" >nul 2>&1
)

echo Membuka jendela aplikasi SPJ BOS Terpadu (%APP_URL%)...

set "BROWSER_EXE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER_EXE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "BROWSER_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if defined BROWSER_EXE (
    start "" "%BROWSER_EXE%" --app="%APP_URL%"
) else (
    start "" "%APP_URL%"
)

exit /b 0
