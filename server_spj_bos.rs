#![cfg_attr(windows, windows_subsystem = "windows")]
//! Server Lokal Ultra-Ringan Tanpa Jendela Terminal (Silent Background Daemon)
//! Mendukung Dual-Stack Loopback (IPv4 127.0.0.1 + IPv6 [::1]), TCP_NODELAY,
//! Penyimpanan Media Foto Eksternal (/api/media -> data_lokal/media/) &
//! 10 Titik Pulih Otomatis Bergulir (/api/snapshots -> data_lokal/snapshots/).

use std::env;
use std::fs::{self, File, OpenOptions};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Component, Path, PathBuf};
use std::process;
use std::sync::Arc;
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const MAIN_HTML_FILE: &str = "aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html";
const MAX_POST_BYTES: usize = 157_286_400; // 150 MB
const MAX_MEDIA_BYTES: usize = 20_971_520; // 20 MB per foto
const MAX_ROLLING_SNAPSHOTS: usize = 10;

struct AppPaths {
    app_dir: PathBuf,
    root_real: PathBuf,
    data_dir: PathBuf,
    media_dir: PathBuf,
    snapshots_dir: PathBuf,
    db_file: PathBuf,
    db_bak_file: PathBuf,
    sec_meta_file: PathBuf,
}

fn mime_type(path: &Path) -> &'static str {
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();
    match ext.as_str() {
        "html" | "htm" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "txt" => "text/plain; charset=utf-8",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "webp" => "image/webp",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "pdf" => "application/pdf",
        _ => "application/octet-stream",
    }
}

fn url_decode(input: &str) -> Result<String, ()> {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            if i + 2 >= bytes.len() {
                return Err(());
            }
            let h1 = (bytes[i + 1] as char).to_digit(16).ok_or(())?;
            let h2 = (bytes[i + 2] as char).to_digit(16).ok_or(())?;
            out.push(((h1 << 4) | h2) as u8);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).map_err(|_| ())
}

fn resolve_safe_file(paths: &AppPaths, raw_url: &str) -> (u16, Option<PathBuf>) {
    let path_only = raw_url.split('?').next().unwrap_or("/").split('#').next().unwrap_or("/");
    let decoded = match url_decode(path_only) {
        Ok(s) => s,
        Err(_) => return (400, None),
    };
    if decoded.contains('\0') {
        return (403, None);
    }

    let cleaned = decoded.replace('\\', "/");
    let trimmed = cleaned.trim_start_matches('/');
    let rel = if trimmed.is_empty() || trimmed.eq_ignore_ascii_case("index.html") {
        MAIN_HTML_FILE
    } else {
        trimmed
    };

    let mut candidate = paths.app_dir.clone();
    for comp in Path::new(rel).components() {
        match comp {
            Component::Normal(seg) => candidate.push(seg),
            Component::CurDir => {}
            Component::ParentDir | Component::RootDir | Component::Prefix(_) => return (403, None),
        }
    }

    if !candidate.is_file() {
        return (404, None);
    }
    match fs::canonicalize(&candidate) {
        Ok(real) if real == paths.root_real || real.starts_with(&paths.root_real) => (200, Some(real)),
        Ok(_) => (403, None),
        Err(_) => (404, None),
    }
}

fn save_atomic_bytes(parent_dir: &Path, target: &Path, backup: Option<&Path>, data: &[u8]) -> Result<usize, String> {
    fs::create_dir_all(parent_dir).map_err(|e| format!("Gagal membuat folder tujuan: {e}"))?;
    let tmp_name = format!(
        "{}.{}.tmp",
        target.file_name().and_then(|s| s.to_str()).unwrap_or("file.bin"),
        epoch_millis()
    );
    let tmp_path = target.with_file_name(tmp_name);

    {
        let mut f = File::create(&tmp_path).map_err(|e| format!("Gagal menulis file tmp: {e}"))?;
        f.write_all(data).map_err(|e| format!("Gagal menulis payload: {e}"))?;
        let _ = f.sync_all();
    }

    if let Some(bak) = backup {
        if target.is_file() {
            let _ = fs::copy(target, bak);
        }
    }

    if target.exists() {
        let _ = fs::remove_file(target);
    }
    fs::rename(&tmp_path, target).map_err(|e| format!("Gagal memindahkan file atomik: {e}"))?;
    Ok(data.len())
}

fn save_atomic_json(paths: &AppPaths, target: &Path, backup: Option<&Path>, data: &[u8]) -> Result<usize, String> {
    if data.len() < 2 {
        return Err("Payload JSON kosong.".to_string());
    }
    if data.len() > MAX_POST_BYTES {
        return Err("Ukuran database melebihi batas 150 MB.".to_string());
    }
    let text = std::str::from_utf8(data).map_err(|_| "Encoding bukan UTF-8 yang sah.".to_string())?.trim();
    if !(text.starts_with('{') && text.ends_with('}')) {
        return Err("Format bukan objek JSON yang sah.".to_string());
    }
    save_atomic_bytes(&paths.data_dir, target, backup, data)
}

fn decode_base64_clean(b64: &str) -> Result<Vec<u8>, String> {
    let mut out = Vec::with_capacity((b64.len() * 3) / 4 + 4);
    let mut buf: u32 = 0;
    let mut bits: u8 = 0;
    for b in b64.bytes() {
        if b == b'=' {
            break;
        }
        if b == b' ' || b == b'\n' || b == b'\r' || b == b'\t' {
            continue;
        }
        let val: u32 = match b {
            b'A'..=b'Z' => (b - b'A') as u32,
            b'a'..=b'z' => (b - b'a' + 26) as u32,
            b'0'..=b'9' => (b - b'0' + 52) as u32,
            b'+' | b'-' => 62,
            b'/' | b'_' => 63,
            _ => return Err("Karakter Base64 tidak valid.".to_string()),
        };
        buf = (buf << 6) | val;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xFF) as u8);
        }
    }
    if out.is_empty() {
        return Err("Data gambar kosong.".to_string());
    }
    Ok(out)
}

fn fnv1a_128_hex(bytes: &[u8]) -> String {
    let mut h1: u64 = 0xcbf29ce484222325;
    let mut h2: u64 = 0x84222325cbf29ce4;
    for (idx, &b) in bytes.iter().enumerate() {
        h1 ^= b as u64;
        h1 = h1.wrapping_mul(0x100000001b3);
        h2 ^= (b as u64).wrapping_add((idx as u64) & 0xFF);
        h2 = h2.wrapping_mul(0x100000001b3);
    }
    format!("{h1:016x}{h2:016x}")
}

fn extract_json_str_field<'a>(text: &'a str, key: &str) -> Option<&'a str> {
    let needle = format!("\"{key}\"");
    let pos = text.find(&needle)?;
    let after_key = &text[pos + needle.len()..];
    let colon = after_key.find(':')?;
    let after_colon = after_key[colon + 1..].trim_start();
    if !after_colon.starts_with('"') {
        return None;
    }
    let rest = &after_colon[1..];
    let end_q = rest.find('"')?;
    Some(&rest[..end_q])
}

fn save_media_from_payload(paths: &AppPaths, body: &[u8]) -> Result<(String, usize), String> {
    if body.is_empty() || body.len() > MAX_MEDIA_BYTES {
        return Err("Ukuran media melebihi batas 20 MB.".to_string());
    }
    let raw_str = std::str::from_utf8(body).map_err(|_| "Payload media harus teks UTF-8 DataURL.")?.trim();
    let data_url = if raw_str.starts_with("data:image/") {
        raw_str
    } else if raw_str.starts_with('{') {
        extract_json_str_field(raw_str, "dataUrl").ok_or_else(|| "Field dataUrl tidak ditemukan.".to_string())?
    } else {
        return Err("Format DataURL gambar tidak dikenali.".to_string());
    };

    let (header, b64_part) = data_url
        .split_once(',')
        .ok_or_else(|| "DataURL tidak memiliki pemisah koma.".to_string())?;
    let h_low = header.to_ascii_lowercase();
    let ext = if h_low.starts_with("data:image/jpeg;base64") || h_low.starts_with("data:image/jpg;base64") {
        "jpg"
    } else if h_low.starts_with("data:image/png;base64") {
        "png"
    } else if h_low.starts_with("data:image/webp;base64") {
        "webp"
    } else {
        return Err("Hanya mendukung format gambar JPEG, PNG, atau WebP.".to_string());
    };

    let decoded = decode_base64_clean(b64_part)?;
    let hash = fnv1a_128_hex(&decoded);
    let fname = format!("img_{hash}.{ext}");
    let target = paths.media_dir.join(&fname);
    if !target.is_file() {
        save_atomic_bytes(&paths.media_dir, &target, None, &decoded)?;
    }
    Ok((format!("data_lokal/media/{fname}"), decoded.len()))
}

fn sanitize_slug(label: &str) -> String {
    let mut out = String::new();
    let mut last_us = false;
    for ch in label.chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch.to_ascii_lowercase());
            last_us = false;
        } else if !last_us && !out.is_empty() {
            out.push('_');
            last_us = true;
        }
        if out.len() >= 36 {
            break;
        }
    }
    let trimmed = out.trim_matches('_');
    if trimmed.is_empty() {
        "otomatis".to_string()
    } else {
        trimmed.to_string()
    }
}

fn humanize_snapshot_label(fname: &str) -> String {
    let stem = fname.strip_suffix(".json").unwrap_or(fname);
    let parts: Vec<&str> = stem.splitn(3, '_').collect();
    if parts.len() == 3 {
        parts[2].replace('_', " ")
    } else {
        stem.to_string()
    }
}

fn prune_old_snapshots(snapshots_dir: &Path) {
    let mut entries: Vec<(u128, PathBuf)> = fs::read_dir(snapshots_dir)
        .ok()
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| {
            let p = e.path();
            if p.extension().and_then(|s| s.to_str()) != Some("json") {
                return None;
            }
            let ts = e
                .metadata()
                .ok()
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                .map(|d| d.as_millis())
                .unwrap_or(0);
            Some((ts, p))
        })
        .collect();
    entries.sort_by(|a, b| b.0.cmp(&a.0));
    for (_, old_path) in entries.into_iter().skip(MAX_ROLLING_SNAPSHOTS) {
        let _ = fs::remove_file(old_path);
    }
}

fn maybe_auto_guard_snapshot_before_overwrite(paths: &AppPaths, incoming: &[u8]) {
    if !paths.db_file.is_file() {
        return;
    }
    let old_bytes = match fs::read(&paths.db_file) {
        Ok(b) => b,
        Err(_) => return,
    };
    if old_bytes.len() < 50_000 {
        return;
    }
    let is_shrink = incoming.len().saturating_mul(100) < old_bytes.len().saturating_mul(75);
    let old_text = String::from_utf8_lossy(&old_bytes);
    let new_text = String::from_utf8_lossy(incoming);
    let lost_logo_kiri = (old_text.contains(r#""logoKiri":"data:"#) || old_text.contains(r#""logoKiri":"data_lokal/"#))
        && new_text.contains(r#""logoKiri":"""#);
    let lost_logo_kanan = (old_text.contains(r#""logoKanan":"data:"#) || old_text.contains(r#""logoKanan":"data_lokal/"#))
        && new_text.contains(r#""logoKanan":"""#);
    if is_shrink || lost_logo_kiri || lost_logo_kanan {
        let _ = create_db_snapshot(paths, "auto_guard_sebelum_timpa");
    }
}

fn create_db_snapshot(paths: &AppPaths, label: &str) -> Result<(String, usize), String> {
    if !paths.db_file.is_file() {
        return Err("Belum ada database_spj_bos.json untuk dicadangkan.".to_string());
    }
    let bytes = fs::read(&paths.db_file).map_err(|e| format!("Gagal membaca database: {e}"))?;
    if bytes.len() < 2 {
        return Err("Database kosong.".to_string());
    }
    fs::create_dir_all(&paths.snapshots_dir).map_err(|e| format!("Gagal membuat folder snapshots: {e}"))?;

    // Hindari duplikasi snapshot identik dalam selang < 10 detik
    let now_ms = epoch_millis();
    if let Ok(rd) = fs::read_dir(&paths.snapshots_dir) {
        for e in rd.flatten() {
            if let Ok(meta) = e.metadata() {
                if meta.len() as usize == bytes.len() {
                    if let Ok(mod_t) = meta.modified() {
                        if let Ok(d) = mod_t.duration_since(UNIX_EPOCH) {
                            if now_ms.saturating_sub(d.as_millis()) < 10_000 {
                                let existing_name = e.file_name().to_string_lossy().to_string();
                                return Ok((existing_name, bytes.len()));
                            }
                        }
                    }
                }
            }
        }
    }

    let slug = sanitize_slug(label);
    let fname = format!("snap_{now_ms}_{slug}.json");
    let target = paths.snapshots_dir.join(&fname);
    save_atomic_bytes(&paths.snapshots_dir, &target, None, &bytes)?;
    prune_old_snapshots(&paths.snapshots_dir);
    Ok((fname, bytes.len()))
}

fn list_snapshots_json(paths: &AppPaths) -> String {
    let db_bytes = fs::metadata(&paths.db_file).map(|m| m.len()).unwrap_or(0);
    let mut media_count: usize = 0;
    let mut media_bytes: u64 = 0;
    if let Ok(rd) = fs::read_dir(&paths.media_dir) {
        for e in rd.flatten() {
            if let Ok(m) = e.metadata() {
                if m.is_file() {
                    media_count += 1;
                    media_bytes += m.len();
                }
            }
        }
    }

    let mut snaps: Vec<(u64, String, String, u64)> = Vec::new();
    if let Ok(rd) = fs::read_dir(&paths.snapshots_dir) {
        for e in rd.flatten() {
            let p = e.path();
            if p.extension().and_then(|s| s.to_str()) != Some("json") {
                continue;
            }
            if let Ok(m) = e.metadata() {
                if !m.is_file() {
                    continue;
                }
                let fname = e.file_name().to_string_lossy().to_string();
                let secs = m
                    .modified()
                    .ok()
                    .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                    .map(|d| d.as_secs())
                    .unwrap_or(0);
                let lbl = humanize_snapshot_label(&fname);
                snaps.push((secs, fname, lbl, m.len()));
            }
        }
    }
    snaps.sort_by(|a, b| b.0.cmp(&a.0));

    let items_json: Vec<String> = snaps
        .into_iter()
        .take(MAX_ROLLING_SNAPSHOTS)
        .map(|(secs, id, lbl, sz)| {
            let safe_id = id.replace('"', "");
            let safe_lbl = lbl.replace('"', "'");
            format!(r#"{{"id":"{safe_id}","label":"{safe_lbl}","bytes":{sz},"createdEpoch":{secs}}}"#)
        })
        .collect();

    format!(
        r#"{{"ok":true,"dbBytes":{db_bytes},"mediaCount":{media_count},"mediaBytes":{media_bytes},"snapshots":[{}]}}"#,
        items_json.join(",")
    )
}

fn restore_snapshot_by_id(paths: &AppPaths, snap_id: &str) -> Result<usize, String> {
    let clean = snap_id.trim();
    if clean.is_empty()
        || clean.contains('/')
        || clean.contains('\\')
        || clean.contains("..")
        || !clean.ends_with(".json")
    {
        return Err("ID snapshot tidak sah.".to_string());
    }
    let src = paths.snapshots_dir.join(clean);
    if !src.is_file() {
        return Err("File snapshot tidak ditemukan.".to_string());
    }
    let data = fs::read(&src).map_err(|e| format!("Gagal membaca snapshot: {e}"))?;
    let _ = create_db_snapshot(paths, "sebelum_pulihkan_snapshot");
    save_atomic_json(paths, &paths.db_file, Some(&paths.db_bak_file), &data)
}

fn epoch_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn epoch_millis() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

fn write_http_response_with_cache(
    stream: &mut TcpStream,
    status: u16,
    reason: &str,
    content_type: &str,
    cache_control: &str,
    body: &[u8],
    head_only: bool,
) {
    let header = format!(
        "HTTP/1.1 {} {}\r\nContent-Type: {}\r\nContent-Length: {}\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: SAMEORIGIN\r\nReferrer-Policy: no-referrer\r\nCache-Control: {}\r\nConnection: close\r\n\r\n",
        status,
        reason,
        content_type,
        body.len(),
        cache_control
    );
    if !head_only && body.len() <= 65_536 {
        let mut combined = Vec::with_capacity(header.len() + body.len());
        combined.extend_from_slice(header.as_bytes());
        combined.extend_from_slice(body);
        let _ = stream.write_all(&combined);
        let _ = stream.flush();
        return;
    }
    if stream.write_all(header.as_bytes()).is_err() {
        return;
    }
    if !head_only && !body.is_empty() {
        let _ = stream.write_all(body);
    }
    let _ = stream.flush();
}

fn write_http_response(
    stream: &mut TcpStream,
    status: u16,
    reason: &str,
    content_type: &str,
    body: &[u8],
    head_only: bool,
) {
    write_http_response_with_cache(
        stream,
        status,
        reason,
        content_type,
        "no-store, no-cache, must-revalidate",
        body,
        head_only,
    );
}

fn handle_client(mut stream: TcpStream, paths: Arc<AppPaths>) {
    let _ = stream.set_nodelay(true);
    let _ = stream.set_read_timeout(Some(Duration::from_secs(30)));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(30)));

    let mut reader = match stream.try_clone() {
        Ok(s) => BufReader::new(s),
        Err(_) => return,
    };

    let mut request_line = String::new();
    if reader.read_line(&mut request_line).unwrap_or(0) == 0 {
        return;
    }
    let mut parts = request_line.trim_end().split_whitespace();
    let method = parts.next().unwrap_or("GET").to_ascii_uppercase();
    let raw_url = parts.next().unwrap_or("/").to_string();

    let mut content_length: usize = 0;
    loop {
        let mut line = String::new();
        let n = reader.read_line(&mut line).unwrap_or(0);
        if n == 0 || line == "\r\n" || line == "\n" {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("Content-Length") {
                content_length = v.trim().parse::<usize>().unwrap_or(0);
            }
        }
    }

    let clean_path = raw_url.split('?').next().unwrap_or("/");
    let head_only = method == "HEAD";

    if method == "GET" || head_only {
        if clean_path.eq_ignore_ascii_case("/health") || clean_path.eq_ignore_ascii_case("/api/health") {
            write_http_response(&mut stream, 200, "OK", "text/plain; charset=utf-8", b"SPJ_BOS_OK", head_only);
            return;
        }
        if clean_path.eq_ignore_ascii_case("/api/db") {
            if paths.db_file.is_file() {
                if let Ok(bytes) = fs::read(&paths.db_file) {
                    write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", &bytes, head_only);
                    return;
                }
            }
            write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", br#"{"exists":false}"#, head_only);
            return;
        }
        if clean_path.eq_ignore_ascii_case("/api/sec-meta") {
            if paths.sec_meta_file.is_file() {
                if let Ok(bytes) = fs::read(&paths.sec_meta_file) {
                    write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", &bytes, head_only);
                    return;
                }
            }
            write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", br#"{"exists":false}"#, head_only);
            return;
        }
        if clean_path.eq_ignore_ascii_case("/api/snapshots") {
            let payload = list_snapshots_json(&paths);
            write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", payload.as_bytes(), head_only);
            return;
        }
        if clean_path.eq_ignore_ascii_case("/vendor-status.js") {
            let vendor_dir = paths.app_dir.join("vendor");
            let ready = ["tailwindcss.js", "xlsx.full.min.js", "exceljs.min.js", "pdf.min.js"]
                .iter()
                .all(|f| vendor_dir.join(f).is_file());
            let body = format!("window.__OFFLINE_VENDOR_READY = {};", if ready { "true" } else { "false" });
            write_http_response(&mut stream, 200, "OK", "application/javascript; charset=utf-8", body.as_bytes(), head_only);
            return;
        }

        let (status, file_opt) = resolve_safe_file(&paths, &raw_url);
        if status == 200 {
            if let Some(fpath) = file_opt {
                if let Ok(bytes) = fs::read(&fpath) {
                    let is_immutable_asset = clean_path.starts_with("/data_lokal/media/") || clean_path.starts_with("/vendor/");
                    let cache_hdr = if is_immutable_asset {
                        "public, max-age=86400"
                    } else {
                        "no-store, no-cache, must-revalidate"
                    };
                    write_http_response_with_cache(&mut stream, 200, "OK", mime_type(&fpath), cache_hdr, &bytes, head_only);
                    return;
                }
            }
        }
        if clean_path.eq_ignore_ascii_case("/favicon.ico") {
            write_http_response(&mut stream, 204, "No Content", "image/x-icon", &[], true);
            return;
        }
        let (reason, msg): (&str, &[u8]) = match status {
            400 => ("Bad Request", b"400 Bad Request"),
            403 => ("Forbidden", b"403 Forbidden"),
            _ => ("Not Found", b"404 Not Found"),
        };
        write_http_response(&mut stream, status, reason, "text/plain; charset=utf-8", msg, head_only);
        return;
    }

    if method == "POST" {
        if content_length > MAX_POST_BYTES {
            write_http_response(
                &mut stream,
                400,
                "Bad Request",
                "application/json; charset=utf-8",
                br#"{"ok":false,"error":"Ukuran payload melebihi 150 MB."}"#,
                false,
            );
            return;
        }

        let mut body = vec![0u8; content_length];
        if content_length > 0 && reader.read_exact(&mut body).is_err() {
            write_http_response(
                &mut stream,
                400,
                "Bad Request",
                "application/json; charset=utf-8",
                br#"{"ok":false,"error":"Gagal membaca body permintaan."}"#,
                false,
            );
            return;
        }

        if clean_path.eq_ignore_ascii_case("/api/db") || clean_path.eq_ignore_ascii_case("/api/sec-meta") {
            if body.is_empty() {
                write_http_response(&mut stream, 400, "Bad Request", "application/json; charset=utf-8", br#"{"ok":false,"error":"Payload kosong."}"#, false);
                return;
            }
            let is_db = clean_path.eq_ignore_ascii_case("/api/db");
            let res = if is_db {
                maybe_auto_guard_snapshot_before_overwrite(&paths, &body);
                save_atomic_json(&paths, &paths.db_file, Some(&paths.db_bak_file), &body)
            } else {
                save_atomic_json(&paths, &paths.sec_meta_file, None, &body)
            };
            match res {
                Ok(saved) => {
                    let ok_json = format!(r#"{{"ok":true,"bytes":{},"savedEpoch":{}}}"#, saved, epoch_secs());
                    write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", ok_json.as_bytes(), false);
                }
                Err(err_msg) => {
                    let safe_err = err_msg.replace('"', "'");
                    let err_json = format!(r#"{{"ok":false,"error":"{}"}}"#, safe_err);
                    write_http_response(&mut stream, 400, "Bad Request", "application/json; charset=utf-8", err_json.as_bytes(), false);
                }
            }
            return;
        }

        if clean_path.eq_ignore_ascii_case("/api/media") {
            match save_media_from_payload(&paths, &body) {
                Ok((rel_url, bytes_len)) => {
                    let ok_json = format!(r#"{{"ok":true,"url":"{}","bytes":{}}}"#, rel_url, bytes_len);
                    write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", ok_json.as_bytes(), false);
                }
                Err(err_msg) => {
                    let safe_err = err_msg.replace('"', "'");
                    let err_json = format!(r#"{{"ok":false,"error":"{}"}}"#, safe_err);
                    write_http_response(&mut stream, 400, "Bad Request", "application/json; charset=utf-8", err_json.as_bytes(), false);
                }
            }
            return;
        }

        if clean_path.eq_ignore_ascii_case("/api/snapshots") {
            let body_txt = std::str::from_utf8(&body).unwrap_or("").trim();
            let label = if body_txt.starts_with('{') {
                extract_json_str_field(body_txt, "label").unwrap_or("titik_pulih")
            } else if !body_txt.is_empty() {
                body_txt
            } else {
                "titik_pulih"
            };
            match create_db_snapshot(&paths, label) {
                Ok((snap_id, sz)) => {
                    let ok_json = format!(r#"{{"ok":true,"id":"{}","bytes":{}}}"#, snap_id, sz);
                    write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", ok_json.as_bytes(), false);
                }
                Err(err_msg) => {
                    let safe_err = err_msg.replace('"', "'");
                    let err_json = format!(r#"{{"ok":false,"error":"{}"}}"#, safe_err);
                    write_http_response(&mut stream, 400, "Bad Request", "application/json; charset=utf-8", err_json.as_bytes(), false);
                }
            }
            return;
        }

        if clean_path.eq_ignore_ascii_case("/api/snapshots/restore") {
            let body_txt = std::str::from_utf8(&body).unwrap_or("").trim();
            let snap_id = if body_txt.starts_with('{') {
                extract_json_str_field(body_txt, "id").unwrap_or("")
            } else {
                body_txt
            };
            match restore_snapshot_by_id(&paths, snap_id) {
                Ok(sz) => {
                    let ok_json = format!(r#"{{"ok":true,"bytes":{}}}"#, sz);
                    write_http_response(&mut stream, 200, "OK", "application/json; charset=utf-8", ok_json.as_bytes(), false);
                }
                Err(err_msg) => {
                    let safe_err = err_msg.replace('"', "'");
                    let err_json = format!(r#"{{"ok":false,"error":"{}"}}"#, safe_err);
                    write_http_response(&mut stream, 400, "Bad Request", "application/json; charset=utf-8", err_json.as_bytes(), false);
                }
            }
            return;
        }
    }

    write_http_response(&mut stream, 405, "Method Not Allowed", "text/plain; charset=utf-8", b"Method Not Allowed", false);
}

fn detect_app_dir() -> PathBuf {
    if let Ok(exe) = env::current_exe() {
        if let Some(dir) = exe.parent() {
            if dir.join(MAIN_HTML_FILE).is_file() {
                return dir.to_path_buf();
            }
        }
    }
    env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

fn serve_listener(listener: TcpListener, paths: Arc<AppPaths>) {
    for stream in listener.incoming().flatten() {
        let p = Arc::clone(&paths);
        thread::spawn(move || handle_client(stream, p));
    }
}

fn main() {
    let args: Vec<String> = env::args().collect();
    let mut port: u16 = 5784;
    let mut custom_host: Option<String> = None;

    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--port" | "-p" if i + 1 < args.len() => {
                if let Ok(p) = args[i + 1].parse::<u16>() {
                    port = p;
                }
                i += 2;
            }
            "--host" if i + 1 < args.len() => {
                custom_host = Some(args[i + 1].clone());
                i += 2;
            }
            _ => i += 1,
        }
    }

    let app_dir = detect_app_dir();
    if !app_dir.join(MAIN_HTML_FILE).is_file() {
        process::exit(1);
    }
    let root_real = fs::canonicalize(&app_dir).unwrap_or_else(|_| app_dir.clone());
    let data_dir = app_dir.join("data_lokal");
    let media_dir = data_dir.join("media");
    let snapshots_dir = data_dir.join("snapshots");
    let _ = fs::create_dir_all(&media_dir);
    let _ = fs::create_dir_all(&snapshots_dir);

    let paths = Arc::new(AppPaths {
        app_dir: app_dir.clone(),
        root_real,
        db_file: data_dir.join("database_spj_bos.json"),
        db_bak_file: data_dir.join("database_spj_bos.bak.json"),
        sec_meta_file: data_dir.join("vault_meta_spj_bos.json"),
        media_dir,
        snapshots_dir,
        data_dir: data_dir.clone(),
    });

    if let Some(h) = custom_host {
        let listener = match TcpListener::bind(format!("{h}:{port}")) {
            Ok(l) => l,
            Err(_) => process::exit(0),
        };
        serve_listener(listener, paths);
        return;
    }

    // Bind Dual-Stack Loopback (IPv4 127.0.0.1 + IPv6 [::1]) agar localhost di Windows/Linux merespons < 1 ms
    let v4 = TcpListener::bind(format!("127.0.0.1:{port}")).ok();
    let v6 = TcpListener::bind(format!("[::1]:{port}")).ok();

    if v4.is_none() && v6.is_none() {
        process::exit(0);
    }

    if let Ok(mut lf) = OpenOptions::new().create(true).write(true).truncate(true).open(data_dir.join("server_spj_bos.log")) {
        let _ = writeln!(lf, "SPJ BOS Rust Server v2.1 aktif di http://localhost:{port}/ (PID {})", process::id());
    }

    match (v4, v6) {
        (Some(l4), Some(l6)) => {
            let p6 = Arc::clone(&paths);
            thread::spawn(move || serve_listener(l6, p6));
            serve_listener(l4, paths);
        }
        (Some(l4), None) => serve_listener(l4, paths),
        (None, Some(l6)) => serve_listener(l6, paths),
        (None, None) => {}
    }
}
