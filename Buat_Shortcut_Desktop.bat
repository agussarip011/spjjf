@echo off
setlocal EnableExtensions
chcp 65001 >nul

set "APP_DIR=%~dp0"
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
set "SPJ_APP_DIR=%APP_DIR%"
set "PS_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"

if exist "%APP_DIR%\SPJ_BOS_Terpadu.exe" (
    set "SPJ_TARGET_EXE=%APP_DIR%\SPJ_BOS_Terpadu.exe"
) else (
    set "SPJ_TARGET_EXE=%APP_DIR%\Buka_SPJ_BOS.bat"
)

echo Memperbarui shortcut Desktop "SPJ BOS Terpadu" (Tanpa Terminal & Instan)...
"%PS_EXE%" -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $lnkPath = Join-Path ([Environment]::GetFolderPath('Desktop')) 'SPJ BOS Terpadu.lnk'; $sc = $ws.CreateShortcut($lnkPath); $sc.TargetPath = $env:SPJ_TARGET_EXE; $sc.WorkingDirectory = $env:SPJ_APP_DIR; $sc.WindowStyle = 7; $sc.Description = 'Aplikasi Pembantu Keuangan BOS & SPJ ARKAS Terpadu (Localhost:5784)'; $ico = Join-Path $env:SystemRoot 'System32\imageres.dll'; if (Test-Path $ico) { $sc.IconLocation = $ico + ',109' } else { $sc.IconLocation = (Join-Path $env:SystemRoot 'System32\shell32.dll') + ',43' }; $sc.Save(); Write-Host ('Berhasil! Shortcut mengarah langsung ke: ' + $env:SPJ_TARGET_EXE) -ForegroundColor Green"

echo.
echo Shortcut Desktop "SPJ BOS Terpadu" siap dibuka instan tanpa jendela terminal!
pause
exit /b 0
