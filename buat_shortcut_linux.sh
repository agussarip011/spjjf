#!/usr/bin/env bash
# ==============================================================================
# PEMBUAT SHORTCUT MENU & DESKTOP LINUX — SPJ BOS TERPADU
# Membuat ikon aplikasi resmi di Menu Aplikasi Linux & Desktop pengguna.
# ==============================================================================
set -e

APP_DIR="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LAUNCHER_SH="$APP_DIR/buka_spj_bos.sh"
OFFLINE_SH="$APP_DIR/siapkan_mode_offline.sh"
SERVER_PY="$APP_DIR/server_spj_bos.py"
ICON_DIR="$APP_DIR/vendor"
ICON_SVG="$ICON_DIR/spj_bos_icon.svg"

chmod +x "$LAUNCHER_SH" "$SERVER_PY" 2>/dev/null || true
[ -f "$OFFLINE_SH" ] && chmod +x "$OFFLINE_SH" 2>/dev/null || true

mkdir -p "$ICON_DIR"
cat > "$ICON_SVG" << 'EOF'
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0d5da6"/>
      <stop offset="55%" stop-color="#0b4f90"/>
      <stop offset="100%" stop-color="#073463"/>
    </linearGradient>
    <linearGradient id="shield" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#dbeafe"/>
    </linearGradient>
  </defs>
  <rect x="12" y="12" width="232" height="232" rx="54" fill="url(#bg)"/>
  <path d="M128 46L64 72v50c0 43.5 27.3 83.2 64 94 36.7-10.8 64-50.5 64-94V72l-64-26z" fill="none" stroke="url(#shield)" stroke-width="14" stroke-linejoin="round"/>
  <path d="M101 128l19 19 37-39" fill="none" stroke="#34d399" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
EOF

MENU_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$MENU_DIR"
DESKTOP_ENTRY="$MENU_DIR/spj-bos-terpadu.desktop"

cat > "$DESKTOP_ENTRY" << EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=SPJ BOS Terpadu
GenericName=Aplikasi Keuangan BOS & SPJ ARKAS
Comment=Aplikasi Pembantu Keuangan BOS & SPJ ARKAS Terpadu (Localhost:5784)
Exec="$LAUNCHER_SH"
Path=$APP_DIR
Icon=$ICON_SVG
Terminal=false
Categories=Office;Finance;Education;
StartupNotify=true
EOF

chmod +x "$DESKTOP_ENTRY"

USER_DESKTOP_DIR="$HOME/Desktop"
if command -v xdg-user-dir >/dev/null 2>&1; then
    DETECTED_DESK="$(xdg-user-dir DESKTOP 2>/dev/null || true)"
    [ -n "$DETECTED_DESK" ] && USER_DESKTOP_DIR="$DETECTED_DESK"
fi

if [ -d "$USER_DESKTOP_DIR" ]; then
    DESK_FILE="$USER_DESKTOP_DIR/SPJ-BOS-Terpadu.desktop"
    cp "$DESKTOP_ENTRY" "$DESK_FILE"
    chmod +x "$DESK_FILE"
    if command -v gio >/dev/null 2>&1; then
        gio set "$DESK_FILE" metadata::trusted true 2>/dev/null || true
    fi
    echo "[SUKSES] Shortcut Desktop Linux dibuat di: $DESK_FILE"
fi

if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$MENU_DIR" 2>/dev/null || true
fi

echo "[SUKSES] Aplikasi 'SPJ BOS Terpadu' telah terdaftar di Menu Aplikasi Linux Anda!"
