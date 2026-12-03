#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Server Lokal Lintas-OS (Linux, macOS, Windows) — SPJ BOS Terpadu
Kompatibel 100% dengan server_spj_bos.ps1 (Port 5784, Auto-Save Disk 150 MB).
"""

import argparse
import datetime
import json
import os
import shutil
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_REAL = os.path.realpath(APP_DIR)
MAIN_HTML_FILE = "aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html"
DATA_DIR = os.path.join(APP_DIR, "data_lokal")
DB_FILE_PATH = os.path.join(DATA_DIR, "database_spj_bos.json")
DB_BAK_FILE_PATH = os.path.join(DATA_DIR, "database_spj_bos.bak.json")
SEC_META_FILE_PATH = os.path.join(DATA_DIR, "vault_meta_spj_bos.json")
MAX_POST_BYTES = 157_286_400  # 150 MB

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".pdf": "application/pdf",
}


def resolve_safe_file_path(raw_path: str):
    path_only = (raw_path or "/").split("?", 1)[0].split("#", 1)[0]
    try:
        decoded = urllib.parse.unquote(path_only)
    except Exception:
        return 400, None

    if "\x00" in decoded:
        return 403, None

    rel = decoded.replace("\\", "/").lstrip("/")
    if not rel or rel.lower() == "index.html":
        rel = MAIN_HTML_FILE

    candidate = os.path.realpath(os.path.join(APP_DIR, *rel.split("/")))
    if candidate != ROOT_REAL and not candidate.startswith(ROOT_REAL + os.sep):
        return 403, None

    if os.path.isfile(candidate):
        return 200, candidate
    return 404, None


def save_atomic_json_bytes(target_path: str, backup_path: str | None, data: bytes):
    if not data or len(data) < 2:
        return False, "Payload JSON kosong."
    if len(data) > MAX_POST_BYTES:
        return False, "Ukuran database melebihi batas 150 MB."
    try:
        text = data.decode("utf-8").strip()
    except UnicodeDecodeError:
        return False, "Encoding bukan UTF-8 yang sah."
    if not (text.startswith("{") and text.endswith("}")):
        return False, "Format bukan objek JSON yang sah."

    os.makedirs(DATA_DIR, exist_ok=True)
    tmp_path = target_path + ".tmp"
    with open(tmp_path, "wb") as fh:
        fh.write(data)
        fh.flush()
        os.fsync(fh.fileno())
    if backup_path and os.path.isfile(target_path):
        try:
            shutil.copy2(target_path, backup_path)
        except Exception:
            pass
    os.replace(tmp_path, target_path)
    return True, len(data)


class SpjBosRequestHandler(BaseHTTPRequestHandler):
    server_version = "SpjBosLocalServer/2.0"

    def log_message(self, fmt, *args):
        # Senyapkan log akses rutin agar terminal bersih
        return

    def _send_payload(self, status: int, content_type: str, body: bytes, head_only: bool = False):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        self.send_header("Connection", "close")
        self.end_headers()
        if not head_only and body:
            self.wfile.write(body)

    def _send_json(self, status: int, obj: dict, head_only: bool = False):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self._send_payload(status, "application/json; charset=utf-8", raw, head_only=head_only)

    def _handle_read(self, head_only: bool = False):
        clean_path = (self.path or "/").split("?", 1)[0]

        if clean_path.lower() == "/health":
            self._send_payload(200, "text/plain; charset=utf-8", b"SPJ_BOS_OK", head_only=head_only)
            return

        if clean_path.lower() == "/api/db":
            if os.path.isfile(DB_FILE_PATH):
                with open(DB_FILE_PATH, "rb") as fh:
                    self._send_payload(200, "application/json; charset=utf-8", fh.read(), head_only=head_only)
            else:
                self._send_json(200, {"exists": False}, head_only=head_only)
            return

        if clean_path.lower() == "/api/sec-meta":
            if os.path.isfile(SEC_META_FILE_PATH):
                with open(SEC_META_FILE_PATH, "rb") as fh:
                    self._send_payload(200, "application/json; charset=utf-8", fh.read(), head_only=head_only)
            else:
                self._send_json(200, {"exists": False}, head_only=head_only)
            return

        if clean_path.lower() == "/vendor-status.js":
            req_files = [
                os.path.join(APP_DIR, "vendor", "tailwindcss.js"),
                os.path.join(APP_DIR, "vendor", "xlsx.full.min.js"),
                os.path.join(APP_DIR, "vendor", "exceljs.min.js"),
                os.path.join(APP_DIR, "vendor", "pdf.min.js"),
            ]
            ready = all(os.path.isfile(p) for p in req_files)
            js_body = f"window.__OFFLINE_VENDOR_READY = {'true' if ready else 'false'};".encode("utf-8")
            self._send_payload(200, "application/javascript; charset=utf-8", js_body, head_only=head_only)
            return

        status, full_path = resolve_safe_file_path(self.path)
        if status == 200 and full_path:
            ext = os.path.splitext(full_path)[1].lower()
            mime = MIME_TYPES.get(ext, "application/octet-stream")
            with open(full_path, "rb") as fh:
                self._send_payload(200, mime, fh.read(), head_only=head_only)
            return

        if clean_path.lower() == "/favicon.ico":
            self._send_payload(204, "image/x-icon", b"", head_only=True)
            return

        msg = {400: b"400 Bad Request", 403: b"403 Forbidden"}.get(status, b"404 Not Found")
        self._send_payload(status, "text/plain; charset=utf-8", msg, head_only=head_only)

    def do_GET(self):
        self._handle_read(head_only=False)

    def do_HEAD(self):
        self._handle_read(head_only=True)

    def do_POST(self):
        clean_path = (self.path or "/").split("?", 1)[0].lower()
        if clean_path not in ("/api/db", "/api/sec-meta"):
            self._send_payload(405, "text/plain; charset=utf-8", b"Method Not Allowed")
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0

        if length <= 0 or length > MAX_POST_BYTES:
            self._send_json(400, {"ok": False, "error": "Ukuran payload tidak sah atau melebihi 150 MB."})
            return

        body = self.rfile.read(length)
        if clean_path == "/api/db":
            ok, info = save_atomic_json_bytes(DB_FILE_PATH, DB_BAK_FILE_PATH, body)
            if not ok:
                self._send_json(400, {"ok": False, "error": info})
                return
            now_iso = datetime.datetime.now(datetime.timezone.utc).astimezone().isoformat()
            self._send_json(200, {"ok": True, "bytes": info, "savedAt": now_iso})
        else:
            ok, info = save_atomic_json_bytes(SEC_META_FILE_PATH, None, body)
            if not ok:
                self._send_json(400, {"ok": False, "error": info})
                return
            self._send_json(200, {"ok": True, "bytes": info})


def main():
    parser = argparse.ArgumentParser(description="Server Lokal SPJ BOS Terpadu (Multi-OS)")
    parser.add_argument("--port", "-p", type=int, default=5784, help="Port lokal (default: 5784)")
    parser.add_argument("--host", default="127.0.0.1", help="Alamat bind loopback (default: 127.0.0.1)")
    args = parser.parse_args()

    main_html = os.path.join(APP_DIR, MAIN_HTML_FILE)
    if not os.path.isfile(main_html):
        print(f"[ERROR] File utama tidak ditemukan: {main_html}", file=sys.stderr)
        sys.exit(1)

    try:
        httpd = ThreadingHTTPServer((args.host, args.port), SpjBosRequestHandler)
    except OSError as exc:
        print(f"[INFO] Port {args.port} sudah aktif atau sedang dipakai ({exc}).")
        sys.exit(0)

    print("")
    print("============================================================")
    print("  SERVER LOKAL APLIKASI KEUANGAN BOS & SPJ ARKAS TERPADU   ")
    print("============================================================")
    print(f"  Alamat Lokal : http://localhost:{args.port}/")
    print(f"  Folder Kerja : {APP_DIR}")
    print(f"  Mode Mesin   : Python {sys.version.split()[0]} ThreadingHTTPServer ({sys.platform})")
    print("  Catatan      : Port 5784 terpisah dari Dapodik (5774).")
    print("                 Tekan Ctrl+C untuk menghentikan server.")
    print("============================================================")
    print("", flush=True)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[INFO] Server lokal dihentikan.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
