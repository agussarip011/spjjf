param(
    [int]$Port = 5784
)

$ErrorActionPreference = 'Stop'

$AppDir = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($AppDir)) {
    $AppDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
}
$RootFull = [System.IO.Path]::GetFullPath($AppDir).TrimEnd('\') + '\'
$MainHtmlFile = 'aplikasi_pembantu_keuangan_bos_spj_arkas_terpadu.html'
$Prefix = "http://localhost:$Port/"
$DataDir = Join-Path $AppDir 'data_lokal'
$SnapshotsDir = Join-Path $DataDir 'snapshots'
$DbFilePath = Join-Path $DataDir 'database_spj_bos.json'
$DbBakFilePath = Join-Path $DataDir 'database_spj_bos.bak.json'
$SecMetaFilePath = Join-Path $DataDir 'vault_meta_spj_bos.json'
$MaxPostBytes = 157286400 # 150 MB batas aman untuk foto SPJ & multi-tahun

try {
    $Host.UI.RawUI.WindowTitle = "Server SPJ BOS (Localhost:$Port)"
} catch {}

function Get-MimeType {
    param([string]$Ext)
    if (-not $Ext) { return 'application/octet-stream' }
    switch ($Ext.ToLowerInvariant()) {
        '.html'  { return 'text/html; charset=utf-8' }
        '.htm'   { return 'text/html; charset=utf-8' }
        '.js'    { return 'application/javascript; charset=utf-8' }
        '.mjs'   { return 'application/javascript; charset=utf-8' }
        '.css'   { return 'text/css; charset=utf-8' }
        '.json'  { return 'application/json; charset=utf-8' }
        '.txt'   { return 'text/plain; charset=utf-8' }
        '.png'   { return 'image/png' }
        '.jpg'   { return 'image/jpeg' }
        '.jpeg'  { return 'image/jpeg' }
        '.gif'   { return 'image/gif' }
        '.svg'   { return 'image/svg+xml' }
        '.ico'   { return 'image/x-icon' }
        '.webp'  { return 'image/webp' }
        '.woff'  { return 'font/woff' }
        '.woff2' { return 'font/woff2' }
        '.pdf'   { return 'application/pdf' }
        default  { return 'application/octet-stream' }
    }
}

function Resolve-SafeFilePath {
    param([string]$RawPath)
    if ([string]::IsNullOrWhiteSpace($RawPath)) { $RawPath = '/' }
    $pathOnly = $RawPath
    $qIdx = $pathOnly.IndexOf('?')
    if ($qIdx -ge 0) { $pathOnly = $pathOnly.Substring(0, $qIdx) }
    $hIdx = $pathOnly.IndexOf('#')
    if ($hIdx -ge 0) { $pathOnly = $pathOnly.Substring(0, $hIdx) }

    try {
        $decoded = [System.Uri]::UnescapeDataString($pathOnly)
    } catch {
        return @{ Status = 400; Path = $null }
    }

    if ($decoded.IndexOf([char]0) -ge 0) {
        return @{ Status = 403; Path = $null }
    }

    $normalized = $decoded.Replace('/', '\').TrimStart('\')
    if ([string]::IsNullOrWhiteSpace($normalized) -or $normalized -ieq 'index.html') {
        $normalized = $MainHtmlFile
    }

    try {
        $combined = Join-Path $AppDir $normalized
        $fullPath = [System.IO.Path]::GetFullPath($combined)
    } catch {
        return @{ Status = 403; Path = $null }
    }

    if (-not $fullPath.StartsWith($RootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        return @{ Status = 403; Path = $null }
    }

    if (Test-Path -LiteralPath $fullPath -PathType Leaf) {
        return @{ Status = 200; Path = $fullPath }
    }
    return @{ Status = 404; Path = $null }
}

function Save-AutoGuardSnapshotIfNeeded {
    param(
        [string]$TargetPath,
        [byte[]]$IncomingBytes
    )
    if ($null -eq $IncomingBytes -or -not (Test-Path -LiteralPath $TargetPath -PathType Leaf)) { return }
    try {
        $oldBytes = [System.IO.File]::ReadAllBytes($TargetPath)
        if ($oldBytes.Length -lt 50000) { return }
        $isShrink = ($IncomingBytes.Length * 100) -lt ($oldBytes.Length * 75)
        $oldText = [System.Text.Encoding]::UTF8.GetString($oldBytes)
        $newText = [System.Text.Encoding]::UTF8.GetString($IncomingBytes)
        $lostLogoKiri = ($oldText.Contains('"logoKiri":"data:') -or $oldText.Contains('"logoKiri":"data_lokal/')) -and $newText.Contains('"logoKiri":""')
        $lostLogoKanan = ($oldText.Contains('"logoKanan":"data:') -or $oldText.Contains('"logoKanan":"data_lokal/')) -and $newText.Contains('"logoKanan":""')
        if (-not ($isShrink -or $lostLogoKiri -or $lostLogoKanan)) { return }

        if (-not (Test-Path -LiteralPath $SnapshotsDir -PathType Container)) {
            New-Item -ItemType Directory -Path $SnapshotsDir -Force | Out-Null
        }
        $nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
        $snapName = "snap_${nowMs}_auto_guard_sebelum_timpa.json"
        $snapPath = Join-Path $SnapshotsDir $snapName
        [System.IO.File]::WriteAllBytes($snapPath, $oldBytes)

        # Jaga maksimal 30 snapshot terbaru
        $oldSnaps = Get-ChildItem -LiteralPath $SnapshotsDir -Filter '*.json' -File | Sort-Object LastWriteTimeUtc -Descending | Select-Object -Skip 30
        foreach ($f in $oldSnaps) {
            try { Remove-Item -LiteralPath $f.FullName -Force } catch {}
        }
    } catch {}
}

function Save-AtomicJsonBytes {
    param(
        [string]$TargetPath,
        [string]$BackupPath,
        [byte[]]$Bytes
    )
    if ($null -eq $Bytes -or $Bytes.Length -lt 2) {
        return @{ Ok = $false; Error = 'Payload JSON kosong.' }
    }
    if ($Bytes.Length -gt $MaxPostBytes) {
        return @{ Ok = $false; Error = 'Ukuran database melebihi batas 150 MB.' }
    }
    $text = [System.Text.Encoding]::UTF8.GetString($Bytes).Trim()
    if (-not ($text.StartsWith('{') -and $text.EndsWith('}'))) {
        return @{ Ok = $false; Error = 'Format bukan objek JSON yang sah.' }
    }
    if (-not (Test-Path -LiteralPath $DataDir -PathType Container)) {
        New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
    }
    $tmpPath = "$TargetPath.tmp"
    [System.IO.File]::WriteAllBytes($tmpPath, $Bytes)
    if ($BackupPath -and (Test-Path -LiteralPath $TargetPath -PathType Leaf)) {
        try { Copy-Item -LiteralPath $TargetPath -Destination $BackupPath -Force } catch {}
    }
    Move-Item -LiteralPath $tmpPath -Destination $TargetPath -Force
    return @{ Ok = $true; Bytes = $Bytes.Length }
}

function Read-StreamExactBytes {
    param(
        [System.IO.Stream]$Stream,
        [int]$Count
    )
    if ($Count -le 0) { return ([byte[]]@()) }
    $buf = New-Object byte[] $Count
    $offset = 0
    while ($offset -lt $Count) {
        $read = $Stream.Read($buf, $offset, ($Count - $offset))
        if ($read -le 0) { break }
        $offset += $read
    }
    if ($offset -eq $Count) { return $buf }
    $trimmed = New-Object byte[] $offset
    [System.Array]::Copy($buf, 0, $trimmed, 0, $offset)
    return $trimmed
}

function Build-RoutePayload {
    param(
        [string]$Method,
        [string]$RawUrl,
        [byte[]]$BodyBytes = $null
    )
    $cleanPath = if ($RawUrl) { $RawUrl } else { '/' }
    $qIdx = $cleanPath.IndexOf('?')
    if ($qIdx -ge 0) { $cleanPath = $cleanPath.Substring(0, $qIdx) }

    if ($cleanPath -ieq '/api/db') {
        if ($Method -eq 'GET' -or $Method -eq 'HEAD') {
            if (Test-Path -LiteralPath $DbFilePath -PathType Leaf) {
                $dbBytes = [System.IO.File]::ReadAllBytes($DbFilePath)
                return @{ Status = 200; Reason = 'OK'; ContentType = 'application/json; charset=utf-8'; Body = $dbBytes }
            }
            $emptyJson = [System.Text.Encoding]::UTF8.GetBytes('{"exists":false}')
            return @{ Status = 200; Reason = 'OK'; ContentType = 'application/json; charset=utf-8'; Body = $emptyJson }
        }
        if ($Method -eq 'POST') {
            try {
                Save-AutoGuardSnapshotIfNeeded -TargetPath $DbFilePath -IncomingBytes $BodyBytes
                $resSave = Save-AtomicJsonBytes -TargetPath $DbFilePath -BackupPath $DbBakFilePath -Bytes $BodyBytes
                if (-not $resSave.Ok) {
                    $errJson = [System.Text.Encoding]::UTF8.GetBytes("{`"ok`":false,`"error`":`"$($resSave.Error)`"}")
                    return @{ Status = 400; Reason = 'Bad Request'; ContentType = 'application/json; charset=utf-8'; Body = $errJson }
                }
                $isoNow = (Get-Date).ToString('o')
                $okJson = [System.Text.Encoding]::UTF8.GetBytes("{`"ok`":true,`"bytes`":$($resSave.Bytes),`"savedAt`":`"$isoNow`"}")
                return @{ Status = 200; Reason = 'OK'; ContentType = 'application/json; charset=utf-8'; Body = $okJson }
            } catch {
                $msg = ($_.Exception.Message -replace '["\\\r\n]', ' ')
                $errBytes = [System.Text.Encoding]::UTF8.GetBytes("{`"ok`":false,`"error`":`"$msg`"}")
                return @{ Status = 500; Reason = 'Internal Server Error'; ContentType = 'application/json; charset=utf-8'; Body = $errBytes }
            }
        }
    }

    if ($cleanPath -ieq '/api/sec-meta') {
        if ($Method -eq 'GET' -or $Method -eq 'HEAD') {
            if (Test-Path -LiteralPath $SecMetaFilePath -PathType Leaf) {
                $metaBytes = [System.IO.File]::ReadAllBytes($SecMetaFilePath)
                return @{ Status = 200; Reason = 'OK'; ContentType = 'application/json; charset=utf-8'; Body = $metaBytes }
            }
            $emptyMeta = [System.Text.Encoding]::UTF8.GetBytes('{"exists":false}')
            return @{ Status = 200; Reason = 'OK'; ContentType = 'application/json; charset=utf-8'; Body = $emptyMeta }
        }
        if ($Method -eq 'POST') {
            $resMeta = Save-AtomicJsonBytes -TargetPath $SecMetaFilePath -BackupPath $null -Bytes $BodyBytes
            if (-not $resMeta.Ok) {
                $errJson = [System.Text.Encoding]::UTF8.GetBytes("{`"ok`":false,`"error`":`"$($resMeta.Error)`"}")
                return @{ Status = 400; Reason = 'Bad Request'; ContentType = 'application/json; charset=utf-8'; Body = $errJson }
            }
            $okJson = [System.Text.Encoding]::UTF8.GetBytes("{`"ok`":true,`"bytes`":$($resMeta.Bytes)}")
            return @{ Status = 200; Reason = 'OK'; ContentType = 'application/json; charset=utf-8'; Body = $okJson }
        }
    }

    if ($Method -ne 'GET' -and $Method -ne 'HEAD') {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('Method Not Allowed')
        return @{ Status = 405; Reason = 'Method Not Allowed'; ContentType = 'text/plain; charset=utf-8'; Body = $bytes }
    }

    if ($cleanPath -ieq '/health') {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('SPJ_BOS_OK')
        return @{ Status = 200; Reason = 'OK'; ContentType = 'text/plain; charset=utf-8'; Body = $bytes }
    }

    if ($cleanPath -ieq '/vendor-status.js') {
        $twPath = Join-Path $AppDir 'vendor\tailwindcss.js'
        $xlsxPath = Join-Path $AppDir 'vendor\xlsx.full.min.js'
        $ejsPath = Join-Path $AppDir 'vendor\exceljs.min.js'
        $pdfPath = Join-Path $AppDir 'vendor\pdf.min.js'
        $isOfflineReady = (Test-Path -LiteralPath $twPath -PathType Leaf) -and (Test-Path -LiteralPath $xlsxPath -PathType Leaf) -and (Test-Path -LiteralPath $ejsPath -PathType Leaf) -and (Test-Path -LiteralPath $pdfPath -PathType Leaf)
        $flagStr = if ($isOfflineReady) { 'true' } else { 'false' }
        $jsBytes = [System.Text.Encoding]::UTF8.GetBytes("window.__OFFLINE_VENDOR_READY = $flagStr;")
        return @{ Status = 200; Reason = 'OK'; ContentType = 'application/javascript; charset=utf-8'; Body = $jsBytes }
    }

    $resolved = Resolve-SafeFilePath -RawPath $RawUrl
    if ($resolved.Status -eq 200 -and $resolved.Path) {
        $ext = [System.IO.Path]::GetExtension($resolved.Path)
        $mime = Get-MimeType -Ext $ext
        $bytes = [System.IO.File]::ReadAllBytes($resolved.Path)
        return @{ Status = 200; Reason = 'OK'; ContentType = $mime; Body = $bytes }
    }

    if ($cleanPath -ieq '/favicon.ico') {
        return @{ Status = 204; Reason = 'No Content'; ContentType = 'image/x-icon'; Body = ([byte[]]@()) }
    }

    if ($resolved.Status -eq 403) {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('403 Forbidden')
        return @{ Status = 403; Reason = 'Forbidden'; ContentType = 'text/plain; charset=utf-8'; Body = $bytes }
    }
    if ($resolved.Status -eq 400) {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('400 Bad Request')
        return @{ Status = 400; Reason = 'Bad Request'; ContentType = 'text/plain; charset=utf-8'; Body = $bytes }
    }

    $notFoundBytes = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
    return @{ Status = 404; Reason = 'Not Found'; ContentType = 'text/plain; charset=utf-8'; Body = $notFoundBytes }
}

function Test-StopKeyPressed {
    try {
        while ([Console]::KeyAvailable) {
            $keyInfo = [Console]::ReadKey($true)
            if ($keyInfo.Key -eq [System.ConsoleKey]::Q -or $keyInfo.Key -eq [System.ConsoleKey]::Escape) {
                return $true
            }
            if (($keyInfo.Modifiers -band [System.ConsoleModifiers]::Control) -and $keyInfo.Key -eq [System.ConsoleKey]::C) {
                return $true
            }
        }
    } catch {}
    return $false
}

function Show-ServerBanner {
    param([string]$EngineLabel)
    Write-Host ''
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host '  SERVER LOKAL APLIKASI KEUANGAN BOS & SPJ ARKAS TERPADU   ' -ForegroundColor White
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host "  Alamat Lokal : $Prefix" -ForegroundColor Green
    Write-Host "  Folder Kerja : $AppDir" -ForegroundColor Gray
    Write-Host "  Mode Mesin   : $EngineLabel (Hanya Loopback PC Ini)" -ForegroundColor Gray
    Write-Host '  Catatan      : Server berjalan lokal khusus di port 5784.' -ForegroundColor Yellow
    Write-Host '                 Jangan tutup jendela ini selama memakai app.' -ForegroundColor Yellow
    Write-Host '                 Tekan Ctrl+C, tombol Q, atau klik (X) untuk berhenti.' -ForegroundColor Gray
    Write-Host '============================================================' -ForegroundColor Cyan
    Write-Host ''
}

function Handle-TcpClient {
    param([System.Net.Sockets.TcpClient]$Client)
    try {
        $Client.ReceiveTimeout = 30000
        $Client.SendTimeout = 30000
        $stream = $Client.GetStream()
        $hdrMem = New-Object System.IO.MemoryStream
        $prev3 = -1; $prev2 = -1; $prev1 = -1
        while ($hdrMem.Length -lt 65536) {
            $b = $stream.ReadByte()
            if ($b -lt 0) { break }
            $hdrMem.WriteByte([byte]$b)
            if ($prev3 -eq 13 -and $prev2 -eq 10 -and $prev1 -eq 13 -and $b -eq 10) { break }
            $prev3 = $prev2; $prev2 = $prev1; $prev1 = $b
        }
        if ($hdrMem.Length -eq 0) { return }
        $hdrRaw = [System.Text.Encoding]::ASCII.GetString($hdrMem.ToArray())
        $hdrLines = $hdrRaw -split "`r`n"
        $requestLine = $hdrLines[0]
        if ([string]::IsNullOrWhiteSpace($requestLine)) { return }

        $contentLen = 0
        for ($i = 1; $i -lt $hdrLines.Length; $i++) {
            $line = $hdrLines[$i]
            if ([string]::IsNullOrEmpty($line)) { break }
            if ($line -imatch '^Content-Length:\s*(\d+)') {
                $contentLen = [int64]$Matches[1]
            }
        }

        $parts = $requestLine.Split(' ')
        $method = if ($parts.Length -ge 1) { $parts[0].ToUpperInvariant() } else { 'GET' }
        $rawUrl = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
        $reqBody = $null
        if ($method -eq 'POST' -and $contentLen -gt 0 -and $contentLen -le $MaxPostBytes) {
            $reqBody = Read-StreamExactBytes -Stream $stream -Count ([int]$contentLen)
        }
        $payload = Build-RoutePayload -Method $method -RawUrl $rawUrl -BodyBytes $reqBody

        $bodyLen = if ($payload.Body) { $payload.Body.Length } else { 0 }
        $headersText = @(
            "HTTP/1.1 $($payload.Status) $($payload.Reason)",
            "Content-Type: $($payload.ContentType)",
            "Content-Length: $bodyLen",
            'X-Content-Type-Options: nosniff',
            'X-Frame-Options: SAMEORIGIN',
            'Referrer-Policy: no-referrer',
            'Cache-Control: no-store, no-cache, must-revalidate',
            'Connection: close',
            '',
            ''
        ) -join "`r`n"

        $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($headersText)
        $stream.Write($hdrBytes, 0, $hdrBytes.Length)
        if ($method -ne 'HEAD' -and $bodyLen -gt 0) {
            $stream.Write($payload.Body, 0, $bodyLen)
        }
        $stream.Flush()
    } catch {
        # Abaikan jika klien menutup koneksi lebih awal
    } finally {
        try { $Client.Close() } catch {}
    }
}

function Start-TcpFallbackServer {
    param([int]$ListenPort)
    $tcp4 = $null
    $tcp6 = $null
    try {
        $tcp4 = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $ListenPort)
        $tcp4.Start()
    } catch {
        Write-Host "[INFO] Port $ListenPort sudah aktif atau sedang dipakai oleh proses lain." -ForegroundColor Yellow
        return
    }
    try {
        $tcp6 = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::IPv6Loopback, $ListenPort)
        $tcp6.Start()
    } catch {
        $tcp6 = $null
    }

    Show-ServerBanner -EngineLabel 'TcpListener Loopback (Tanpa Hak Admin)'
    try {
        while ($true) {
            if (Test-StopKeyPressed) { break }
            $handled = $false
            if ($tcp4.Pending()) {
                $c4 = $tcp4.AcceptTcpClient()
                Handle-TcpClient -Client $c4
                $handled = $true
            }
            if ($null -ne $tcp6 -and $tcp6.Pending()) {
                $c6 = $tcp6.AcceptTcpClient()
                Handle-TcpClient -Client $c6
                $handled = $true
            }
            if (-not $handled) {
                Start-Sleep -Milliseconds 12
            }
        }
    } finally {
        if ($null -ne $tcp4) { try { $tcp4.Stop() } catch {} }
        if ($null -ne $tcp6) { try { $tcp6.Stop() } catch {} }
        Write-Host '[INFO] Server lokal dihentikan.' -ForegroundColor Yellow
    }
}

$mainFullPath = Join-Path $AppDir $MainHtmlFile
if (-not (Test-Path -LiteralPath $mainFullPath -PathType Leaf)) {
    Write-Host "[ERROR] File utama tidak ditemukan: $mainFullPath" -ForegroundColor Red
    exit 1
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($Prefix)
$useFallback = $false

try {
    $listener.Start()
} catch [System.Net.HttpListenerException] {
    $errCode = $_.Exception.ErrorCode
    if ($errCode -eq 5) {
        Write-Host '[INFO] HttpListener butuh hak khusus; beralih otomatis ke mode Loopback Aman...' -ForegroundColor Yellow
        $useFallback = $true
    } elseif ($errCode -eq 183 -or $errCode -eq 10048) {
        Write-Host "[INFO] Server di port $Port sudah berjalan. Tidak perlu menyalakan ganda." -ForegroundColor Yellow
        exit 0
    } else {
        Write-Host "[INFO] Gagal memakai HttpListener (Kode $errCode); beralih ke mode Loopback Aman..." -ForegroundColor Yellow
        $useFallback = $true
    }
} catch {
    $useFallback = $true
}

if ($useFallback) {
    try { $listener.Close() } catch {}
    Start-TcpFallbackServer -ListenPort $Port
    exit 0
}

Show-ServerBanner -EngineLabel 'HttpListener Loopback'
$stopRequested = $false
try {
    while ($listener.IsListening -and -not $stopRequested) {
        $async = $null
        try {
            $async = $listener.BeginGetContext($null, $null)
        } catch {
            break
        }

        while (-not $async.AsyncWaitHandle.WaitOne(150)) {
            if (-not $listener.IsListening -or (Test-StopKeyPressed)) {
                $stopRequested = $true
                break
            }
        }

        if ($stopRequested -or -not $listener.IsListening) {
            try { $async.AsyncWaitHandle.Close() } catch {}
            break
        }

        $ctx = $null
        try {
            $ctx = $listener.EndGetContext($async)
        } catch {
            continue
        } finally {
            try { $async.AsyncWaitHandle.Close() } catch {}
        }

        try {
            $req = $ctx.Request
            $res = $ctx.Response
            $methodUp = $req.HttpMethod.ToUpperInvariant()
            $reqBodyBytes = $null
            if ($methodUp -eq 'POST' -and $req.HasEntityBody) {
                $ms = New-Object System.IO.MemoryStream
                $buf = New-Object byte[] 65536
                while ($ms.Length -le $MaxPostBytes) {
                    $rCount = $req.InputStream.Read($buf, 0, $buf.Length)
                    if ($rCount -le 0) { break }
                    $ms.Write($buf, 0, $rCount)
                }
                $reqBodyBytes = $ms.ToArray()
                $ms.Dispose()
            }
            $payload = Build-RoutePayload -Method $methodUp -RawUrl $req.RawUrl -BodyBytes $reqBodyBytes

            $res.StatusCode = $payload.Status
            $res.ContentType = $payload.ContentType
            $res.Headers['X-Content-Type-Options'] = 'nosniff'
            $res.Headers['X-Frame-Options'] = 'SAMEORIGIN'
            $res.Headers['Referrer-Policy'] = 'no-referrer'
            $res.Headers['Cache-Control'] = 'no-store, no-cache, must-revalidate'

            $bodyLen = if ($payload.Body) { $payload.Body.Length } else { 0 }
            $res.ContentLength64 = $bodyLen
            if ($req.HttpMethod -ne 'HEAD' -and $bodyLen -gt 0) {
                $res.OutputStream.Write($payload.Body, 0, $bodyLen)
            }
            $res.OutputStream.Close()
        } catch {
            try { $ctx.Response.Abort() } catch {}
        }
    }
} finally {
    if ($listener.IsListening) { $listener.Stop() }
    $listener.Close()
    Write-Host '[INFO] Server lokal dihentikan.' -ForegroundColor Yellow
}
