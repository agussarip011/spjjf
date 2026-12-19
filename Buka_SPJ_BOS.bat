@echo off
if exist "%~dp0SPJ_BOS_Terpadu.exe" (
    start "" "%~dp0SPJ_BOS_Terpadu.exe"
    exit /b 0
)

setlocal EnableExtensions
set "PORT=5784"
set "APP_URL=http://localhost:%PORT%/"
set "PS_EXE=%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe"
set "SCRIPT_FILE=%~dp0server_spj_bos.ps1"

start "" /b "%PS_EXE%" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%SCRIPT_FILE%" -Port %PORT%
start "" "%APP_URL%"
exit /b 0
