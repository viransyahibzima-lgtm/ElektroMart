$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$websiteDir  = Join-Path $projectRoot 'website'
$adbExe      = Join-Path $env:LOCALAPPDATA 'ElektroMart\platform-tools\adb.exe'
$port        = 3000

if (-not (Test-Path $adbExe)) {
    Write-Host "ADB belum ada. Jalankan SETUP-ANDROID-TOOLS.bat dulu." -ForegroundColor Red
    exit 1
}

Write-Host '==> Memeriksa HP via kabel data (pastikan USB debugging aktif)' -ForegroundColor Cyan
& $adbExe devices
$deviceLines = & $adbExe devices | Select-String 'device$'
if (-not $deviceLines) {
    Write-Host 'Tidak ada HP terdeteksi. Colokkan kabel data, izinkan USB debugging, lalu jalankan ulang.' -ForegroundColor Yellow
    Write-Host 'Menunggu HP... (Ctrl+C untuk batal)' -ForegroundColor Yellow
    & $adbExe wait-for-device
}

Write-Host "==> Membuat terowongan USB localhost:$port -> HP" -ForegroundColor Cyan
& $adbExe reverse "tcp:$port" "tcp:$port"

Write-Host '==> Menjalankan website (Next.js) di 0.0.0.0' -ForegroundColor Cyan
$server = Start-Process -FilePath 'cmd.exe' `
    -ArgumentList "/c npm run dev -- --hostname 0.0.0.0" `
    -WorkingDirectory $websiteDir -PassThru `
    -WindowStyle Normal

Write-Host "Menunggu server di http://localhost:$port ..." -ForegroundColor Yellow
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $client.Connect('127.0.0.1', $port)
        $client.Close()
        $ready = $true
        break
    } catch {
        Start-Sleep -Seconds 1
    }
}
if (-not $ready) {
    Write-Host 'Server tidak siap dalam 60 detik. Cek jendela terminal website.' -ForegroundColor Red
    exit 1
}

Write-Host '==> Membuka Chrome di HP lewat ADB' -ForegroundColor Cyan
& $adbExe shell am start -a android.intent.action.VIEW -d "http://localhost:$port" -p com.android.chrome 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    & $adbExe shell am start -a android.intent.action.VIEW -d "http://localhost:$port" | Out-Null
}

Write-Host "`nSELESAI. Buka http://localhost:$port di Chrome HP (lewat kabel USB)." -ForegroundColor Green
Write-Host "PID server website: $($server.Id). Tutup jendela terminal website untuk menghentikan server." -ForegroundColor Green
Write-Host "Tips: di Chrome HP pilih menu (titik tiga) > 'Install app' / 'Add to Home screen' agar tampil seperti APK." -ForegroundColor Green
