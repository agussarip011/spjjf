#![cfg_attr(windows, windows_subsystem = "windows")]
//! Peluncur Desktop Instan Tanpa Jendela Terminal (< 15 ms) — SPJ BOS Terpadu
//! Mengecek server lewat raw TCP tanpa PowerShell, menyalakan server_spj_bos.exe
//! secara senyap di latar belakang bila belum jalan, lalu langsung membuka jendela aplikasi.

use std::env;
use std::io::{Read, Write};
use std::net::{IpAddr, Ipv4Addr, SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::thread;
use std::time::Duration;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const PORT: u16 = 5784;
const APP_URL: &str = "http://localhost:5784/";

fn is_server_healthy(port: u16) -> bool {
    let addr = SocketAddr::new(IpAddr::V4(Ipv4Addr::LOCALHOST), port);
    let mut stream = match TcpStream::connect_timeout(&addr, Duration::from_millis(35)) {
        Ok(s) => s,
        Err(_) => return false,
    };
    let _ = stream.set_nodelay(true);
    let _ = stream.set_read_timeout(Some(Duration::from_millis(80)));
    let _ = stream.set_write_timeout(Some(Duration::from_millis(80)));
    if stream
        .write_all(b"GET /health HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n")
        .is_err()
    {
        return false;
    }
    let mut buf = [0u8; 256];
    let n = stream.read(&mut buf).unwrap_or(0);
    if n == 0 {
        return false;
    }
    let resp = String::from_utf8_lossy(&buf[..n]);
    resp.contains("SPJ_BOS_OK")
}

fn detect_app_dir() -> PathBuf {
    if let Ok(exe) = env::current_exe() {
        if let Some(dir) = exe.parent() {
            return dir.to_path_buf();
        }
    }
    env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

fn spawn_silent_server(app_dir: &Path) {
    let rust_server = app_dir.join("server_spj_bos.exe");
    if rust_server.is_file() {
        let mut cmd = Command::new(&rust_server);
        cmd.current_dir(app_dir).args(["--port", "5784"]);
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);
        let _ = cmd.spawn();
        return;
    }

    let ps_script = app_dir.join("server_spj_bos.ps1");
    if ps_script.is_file() {
        let sys_root = env::var("SystemRoot").unwrap_or_else(|_| String::from(r"C:\Windows"));
        let ps_exe = Path::new(&sys_root).join(r"System32\WindowsPowerShell\v1.0\powershell.exe");
        let mut cmd = Command::new(ps_exe);
        cmd.current_dir(app_dir).args([
            "-NoProfile",
            "-WindowStyle",
            "Hidden",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
        ]);
        cmd.arg(&ps_script).args(["-Port", "5784"]);
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);
        let _ = cmd.spawn();
    }
}

fn find_browser_exe() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(pf86) = env::var("ProgramFiles(x86)") {
        candidates.push(Path::new(&pf86).join(r"Microsoft\Edge\Application\msedge.exe"));
        candidates.push(Path::new(&pf86).join(r"Google\Chrome\Application\chrome.exe"));
    }
    if let Ok(pf) = env::var("ProgramFiles") {
        candidates.push(Path::new(&pf).join(r"Microsoft\Edge\Application\msedge.exe"));
        candidates.push(Path::new(&pf).join(r"Google\Chrome\Application\chrome.exe"));
    }
    if let Ok(local) = env::var("LocalAppData") {
        candidates.push(Path::new(&local).join(r"Google\Chrome\Application\chrome.exe"));
        candidates.push(Path::new(&local).join(r"Microsoft\Edge\Application\msedge.exe"));
    }
    candidates.into_iter().find(|p| p.is_file())
}

fn open_app_window() {
    if let Some(browser) = find_browser_exe() {
        let mut cmd = Command::new(browser);
        cmd.arg(format!("--app={APP_URL}"));
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);
        if cmd.spawn().is_ok() {
            return;
        }
    }

    let mut fallback = Command::new("cmd");
    fallback.args(["/C", "start", "", APP_URL]);
    #[cfg(windows)]
    fallback.creation_flags(CREATE_NO_WINDOW);
    let _ = fallback.spawn();
}

fn main() {
    let app_dir = detect_app_dir();

    if !is_server_healthy(PORT) {
        spawn_silent_server(&app_dir);
        for _ in 0..80 {
            thread::sleep(Duration::from_millis(8));
            if is_server_healthy(PORT) {
                break;
            }
        }
    }

    open_app_window();
}
