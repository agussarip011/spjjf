#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Server Lokal Lintas-OS (Linux, macOS, Windows) — SPJ BOS Terpadu
Kompatibel penuh dengan server_spj_bos.rs (Port 5784, Auto-Save Disk 150 MB,
Penyimpanan Media Foto /api/media & 10 Titik Pulih Otomatis /api/snapshots).
"""

import argparse
import base64
import datetime
import hashlib
import json
import os
import re
import shutil
import sys
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

APP_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_REAL = os.path.realpath(APP_DIR)
MAIN_HTML_FILE = "aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html"
DATA_DIR = os.path.join(APP_DIR, "data_lokal")
MEDIA_DIR = os.path.join(DATA_DIR, "media")
SNAPSHOTS_DIR = os.path.join(DATA_DIR, "snapshots")
DB_FILE_PATH = os.path.join(DATA_DIR, "database_spj_bos.json")
DB_BAK_FILE_PATH = os.path.join(DATA_DIR, "database_spj_bos.bak.json")
SEC_META_FILE_PATH = os.path.join(DATA_DIR, "vault_meta_spj_bos.json")
MAX_POST_BYTES = 157_286_400  # 150 MB
MAX_MEDIA_BYTES = 20_971_520  # 20 MB
MAX_ROLLING_SNAPSHOTS = 10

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


def save_atomic_bytes(parent_dir: str, target_path: str, backup_path: str | None, data: bytes):
    os.makedirs(parent_dir, exist_ok=True)
    tmp_path = f"{target_path}.{int(time.time() * 1000)}.tmp"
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
    return len(data)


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
    saved = save_atomic_bytes(DATA_DIR, target_path, backup_path, data)
    return True, saved


def save_media_payload(body: bytes):
    if not body or len(body) > MAX_MEDIA_BYTES:
        return False, "Ukuran media melebihi batas 20 MB."
    raw = body.decode("utf-8", errors="strict").strip()
    if raw.startswith("{"):
        data_url = json.loads(raw).get("dataUrl", "")
    else:
        data_url = raw
    if not data_url.startswith("data:image/") or "," not in data_url:
        return False, "Format DataURL gambar tidak dikenali."
    header, b64_part = data_url.split(",", 1)
    h_low = header.lower()
    if h_low.startswith("data:image/jpeg;base64") or h_low.startswith("data:image/jpg;base64"):
        ext = "jpg"
    elif h_low.startswith("data:image/png;base64"):
        ext = "png"
    elif h_low.startswith("data:image/webp;base64"):
        ext = "webp"
    else:
        return False, "Hanya mendukung JPEG, PNG, atau WebP."
    decoded = base64.b64decode(b64_part)
    digest = hashlib.sha256(decoded).hexdigest()[:32]
    fname = f"img_{digest}.{ext}"
    target = os.path.join(MEDIA_DIR, fname)
    if not os.path.isfile(target):
        save_atomic_bytes(MEDIA_DIR, target, None, decoded)
    return True, {"ok": True, "url": f"data_lokal/media/{fname}", "bytes": len(decoded)}


def create_db_snapshot(label: str):
    if not os.path.isfile(DB_FILE_PATH):
        return False, "Belum ada database_spj_bos.json untuk dicadangkan."
    with open(DB_FILE_PATH, "rb") as fh:
        data = fh.read()
    os.makedirs(SNAPSHOTS_DIR, exist_ok=True)
    slug = re.sub(r"[^a-z0-9]+", "_", (label or "titik_pulih").lower()).strip("_")[:36] or "otomatis"
    now_ms = int(time.time() * 1000)
    fname = f"snap_{now_ms}_{slug}.json"
    save_atomic_bytes(SNAPSHOTS_DIR, os.path.join(SNAPSHOTS_DIR, fname), None, data)
    files = sorted(
        [os.path.join(SNAPSHOTS_DIR, f) for f in os.listdir(SNAPSHOTS_DIR) if f.endswith(".json")],
        key=lambda p: os.path.getmtime(p),
        reverse=True,
    )
    for old_p in files[MAX_ROLLING_SNAPSHOTS:]:
        try:
            os.remove(old_p)
        except Exception:
            pass
    return True, {"ok": True, "id": fname, "bytes": len(data)}


def list_snapshots_dict():
    db_bytes = os.path.getsize(DB_FILE_PATH) if os.path.isfile(DB_FILE_PATH) else 0
    media_count = 0
    media_bytes = 0
    if os.path.isdir(MEDIA_DIR):
        for f in os.listdir(MEDIA_DIR):
            fp = os.path.join(MEDIA_DIR, f)
            if os.path.isfile(fp):
                media_count += 1
                media_bytes += os.path.getsize(fp)
    snaps = []
    if os.path.isdir(SNAPSHOTS_DIR):
        for f in os.listdir(SNAPSHOTS_DIR):
            if not f.endswith(".json"):
                continue
            fp = os.path.join(SNAPSHOTS_DIR, f)
            if not os.path.isfile(fp):
                continue
            parts = f[:-5].split("_", 2)
            lbl = parts[2].replace("_", " ") if len(parts) == 3 else f[:-5]
            snaps.append({
                "id": f,
                "label": lbl,
                "bytes": os.path.getsize(fp),
                "createdEpoch": int(os.path.getmtime(fp)),
            })
    snaps.sort(key=lambda x: x["createdEpoch"], reverse=True)
    return {
        "ok": True,
        "dbBytes": db_bytes,
        "mediaCount": media_count,
        "mediaBytes": media_bytes,
        "snapshots": snaps[:MAX_ROLLING_SNAPSHOTS],
    }


class SpjBosRequestHandler(BaseHTTPRequestHandler):
    server_version = "SpjBosLocalServer/2.1"

    def log_message(self, fmt, *args):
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
        low = clean_path.lower()

        if low in ("/health", "/api/health"):
            self._send_payload(200, "text/plain; charset=utf-8", b"SPJ_BOS_OK", head_only=head_only)
            return

        if low == "/api/db":
            if os.path.isfile(DB_FILE_PATH):
                with open(DB_FILE_PATH, "rb") as fh:
                    self._send_payload(200, "application/json; charset=utf-8", fh.read(), head_only=head_only)
            else:
                self._send_json(200, {"exists": False}, head_only=head_only)
            return

        if low == "/api/sec-meta":
            if os.path.isfile(SEC_META_FILE_PATH):
                with open(SEC_META_FILE_PATH, "rb") as fh:
                    self._send_payload(200, "application/json; charset=utf-8", fh.read(), head_only=head_only)
            else:
                self._send_json(200, {"exists": False}, head_only=head_only)
            return

        if low == "/api/snapshots":
            self._send_json(200, list_snapshots_dict(), head_only=head_only)
            return

        if low == "/vendor-status.js":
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

        if low == "/favicon.ico":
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
        if clean_path not in ("/api/db", "/api/sec-meta", "/api/media", "/api/snapshots", "/api/snapshots/restore"):
            self._send_payload(405, "text/plain; charset=utf-8", b"Method Not Allowed")
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0

        if length < 0 or length > MAX_POST_BYTES:
            self._send_json(400, {"ok": False, "error": "Ukuran payload melebihi 150 MB."})
            return

        body = self.rfile.read(length) if length > 0 else b""
        if clean_path == "/api/db":
            ok, info = save_atomic_json_bytes(DB_FILE_PATH, DB_BAK_FILE_PATH, body)
            if not ok:
                self._send_json(400, {"ok": False, "error": info})
                return
            now_iso = datetime.datetime.now(datetime.timezone.utc).astimezone().isoformat()
            self._send_json(200, {"ok": True, "bytes": info, "savedAt": now_iso})
        elif clean_path == "/api/sec-meta":
            ok, info = save_atomic_json_bytes(SEC_META_FILE_PATH, None, body)
            if not ok:
                self._send_json(400, {"ok": False, "error": info})
                return
            self._send_json(200, {"ok": True, "bytes": info})
        elif clean_path == "/api/media":
            try:
                ok, res = save_media_payload(body)
            except Exception as exc:
                ok, res = False, str(exc)
            self._send_json(200 if ok else 400, res if ok else {"ok": False, "error": res})
        elif clean_path == "/api/snapshots":
            txt = body.decode("utf-8", errors="ignore").strip()
            lbl = json.loads(txt).get("label", "titik_pulih") if txt.startswith("{") else (txt or "titik_pulih")
            ok, res = create_db_snapshot(lbl)
            self._send_json(200 if ok else 400, res if ok else {"ok": False, "error": res})
        elif clean_path == "/api/snapshots/restore":
            txt = body.decode("utf-8", errors="ignore").strip()
            sid = json.loads(txt).get("id", "") if txt.startswith("{") else txt
            if not sid or "/" in sid or "\\" in sid or ".." in sid or not sid.endswith(".json"):
                self._send_json(400, {"ok": False, "error": "ID snapshot tidak sah."})
                return
            src = os.path.join(SNAPSHOTS_DIR, sid)
            if not os.path.isfile(src):
                self._send_json(404, {"ok": False, "error": "File snapshot tidak ditemukan."})
                return
            create_db_snapshot("sebelum_pulihkan_snapshot")
            with open(src, "rb") as fh:
                data = fh.read()
            ok, info = save_atomic_json_bytes(DB_FILE_PATH, DB_BAK_FILE_PATH, data)
            self._send_json(200 if ok else 400, {"ok": ok, "bytes": info} if ok else {"ok": False, "error": info})


def main():
    parser = argparse.ArgumentParser(description="Server Lokal SPJ BOS Terpadu (Multi-OS)")
    parser.add_argument("--port", "-p", type=int, default=5784, help="Port lokal (default: 5784)")
    parser.add_argument("--host", default="127.0.0.1", help="Alamat bind loopback (default: 127.0.0.1)")
    args = parser.parse_args()

    main_html = os.path.join(APP_DIR, MAIN_HTML_FILE)
    if not os.path.isfile(main_html):
        print(f"[ERROR] File utama tidak ditemukan: {main_html}", file=sys.stderr)
        sys.exit(1)

    os.makedirs(MEDIA_DIR, exist_ok=True)
    os.makedirs(SNAPSHOTS_DIR, exist_ok=True)

    try:
        httpd = ThreadingHTTPServer((args.host, args.port), SpjBosRequestHandler)
    except OSError as exc:
        print(f"[INFO] Port {args.port} sudah aktif atau sedang dipakai ({exc}).")
        sys.exit(0)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
