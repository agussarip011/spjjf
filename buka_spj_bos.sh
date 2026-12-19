#!/usr/bin/env bash
# ==============================================================================
# PELUNCUR 1-KLIK LINUX & MACOS — APLIKASI KEUANGAN BOS & SPJ ARKAS TERPADU
# Berjalan di Ubuntu, Linux Mint, Debian, Zorin, Fedora, Arch, dan macOS.
# ==============================================================================
set -u

PORT="${SPJ_BOS_PORT:-5784}"
APP_URL="http://localhost:${PORT}/"
HEALTH_URL="http://127.0.0.1:${PORT}/health"

SCRIPT_SOURCE="${BASH_SOURCE[0]}"
while [ -h "$SCRIPT_SOURCE" ]; do
    SCRIPT_DIR="$(cd -P "$(dirname "$SCRIPT_SOURCE")" && pwd)"
    SCRIPT_SOURCE="$(readlink "$SCRIPT_SOURCE")"
    [[ "$SCRIPT_SOURCE" != /* ]] && SCRIPT_SOURCE="$SCRIPT_DIR/$SCRIPT_SOURCE"
done
APP_DIR="$(cd -P "$(dirname "$SCRIPT_SOURCE")" && pwd)"

check_health() {
    if command -v curl >/dev/null 2>&1; then
        [ "$(curl -fsS --max-time 1 "$HEALTH_URL" 2>/dev/null || true)" = "SPJ_BOS_OK" ]
        return $?
    elif command -v wget >/dev/null 2>&1; then
        [ "$(wget -qO- --timeout=1 "$HEALTH_URL" 2>/dev/null || true)" = "SPJ_BOS_OK" ]
        return $?
    elif command -v python3 >/dev/null 2>&1; then
        python3 -c "import urllib.request,sys; r=urllib.request.urlopen('$HEALTH_URL',timeout=1).read().decode(); sys.exit(0 if r=='SPJ_BOS_OK' else 1)" >/dev/null 2>&1
        return $?
    fi
    return 1
}

start_local_server() {
    mkdir -p "$APP_DIR/data_lokal"
    LOG_FILE="$APP_DIR/data_lokal/server_spj_bos.log"

    if [ -x "$APP_DIR/server_spj_bos" ]; then
        nohup "$APP_DIR/server_spj_bos" --port "$PORT" >"$LOG_FILE" 2>&1 &
        return 0
    elif command -v rustc >/dev/null 2>&1 && [ -f "$APP_DIR/server_spj_bos.rs" ]; then
        rustc -C opt-level=3 "$APP_DIR/server_spj_bos.rs" -o "$APP_DIR/server_spj_bos" 2>/dev/null || true
        if [ -x "$APP_DIR/server_spj_bos" ]; then
            nohup "$APP_DIR/server_spj_bos" --port "$PORT" >"$LOG_FILE" 2>&1 &
            return 0
        fi
    fi

    if command -v python3 >/dev/null 2>&1; then
        nohup python3 "$APP_DIR/server_spj_bos.py" --port "$PORT" >"$LOG_FILE" 2>&1 &
        return 0
    elif command -v python >/dev/null 2>&1; then
        nohup python "$APP_DIR/server_spj_bos.py" --port "$PORT" >"$LOG_FILE" 2>&1 &
        return 0
    elif command -v node >/dev/null 2>&1; then
        nohup node "$APP_DIR/server_spj_bos.mjs" --port "$PORT" >"$LOG_FILE" 2>&1 &
        return 0
    elif command -v pwsh >/dev/null 2>&1; then
        nohup pwsh -NoProfile -File "$APP_DIR/server_spj_bos.ps1" -Port "$PORT" >"$LOG_FILE" 2>&1 &
        return 0
    fi

    echo "[ERROR] Tidak ditemukan Python 3 maupun Node.js di sistem ini."
    echo "Silakan pasang Python 3 terlebih dahulu (contoh Ubuntu/Debian: sudo apt install python3)."
    return 1
}

echo "Memeriksa server lokal SPJ BOS di ${APP_URL} ..."
if ! check_health; then
    echo "Menyalakan server lokal pada port ${PORT}..."
    if ! start_local_server; then
        exit 1
    fi
    for _ in $(seq 1 20); do
        sleep 0.3
        if check_health; then
            break
        fi
    done
fi

echo "Membuka jendela aplikasi SPJ BOS Terpadu (${APP_URL})..."
OS_NAME="$(uname -s 2>/dev/null || echo Linux)"

if [ "$OS_NAME" = "Darwin" ]; then
    for MAC_APP in "Google Chrome" "Brave Browser" "Microsoft Edge" "Chromium"; do
        if [ -d "/Applications/${MAC_APP}.app" ]; then
            open -na "${MAC_APP}" --args --app="${APP_URL}" >/dev/null 2>&1 &
            exit 0
        fi
    done
    open "${APP_URL}" >/dev/null 2>&1 &
    exit 0
fi

for BIN in google-chrome google-chrome-stable chromium chromium-browser brave-browser microsoft-edge microsoft-edge-stable vivaldi; do
    if command -v "$BIN" >/dev/null 2>&1; then
        nohup "$BIN" --app="${APP_URL}" >/dev/null 2>&1 &
        exit 0
    fi
done

if command -v flatpak >/dev/null 2>&1; then
    for FP_ID in com.google.Chrome org.chromium.Chromium com.brave.Browser com.microsoft.Edge; do
        if flatpak info "$FP_ID" >/dev/null 2>&1; then
            nohup flatpak run "$FP_ID" --app="${APP_URL}" >/dev/null 2>&1 &
            exit 0
        fi
    done
fi

if command -v xdg-open >/dev/null 2>&1; then
    nohup xdg-open "${APP_URL}" >/dev/null 2>&1 &
elif command -v firefox >/dev/null 2>&1; then
    nohup firefox "${APP_URL}" >/dev/null 2>&1 &
else
    echo "Server sudah aktif! Silakan buka alamat ini di browser Anda: ${APP_URL}"
fi

exit 0
