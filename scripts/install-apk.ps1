$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$artifacts   = Join-Path $projectRoot 'artifacts'
$debugApk    = Join-Path $projectRoot 'mobile\android\app\build\outputs\apk\debug\app-debug.apk'
$adbExe      = Join-Path $env:LOCALAPPDATA 'ElektroMart\platform-tools\adb.exe'

if (-not (Test-Path $adbExe)) {
    $fallback = 'D:\platform-tools\adb.exe'
    if (Test-Path $fallback) { $adbExe = $fallback }
}
if (-not (Test-Path $adbExe)) {
    $cmd = Get-Command adb -ErrorAction SilentlyContinue
    if ($cmd) { $adbExe = $cmd.Source }
}
if (-not (Test-Path $adbExe)) {
    Write-Host "ADB belum ada. Jalankan SETUP-ANDROID-TOOLS.bat dulu." -ForegroundColor Red
    exit 1
}

$apk = Join-Path $artifacts 'ElektroMart-debug.apk'
if (-not (Test-Path $apk) -and (Test-Path $debugApk)) { $apk = $debugApk }
if (-not (Test-Path $apk)) {
    Write-Host "APK belum ada. Jalankan BUILD-APK.bat dulu." -ForegroundColor Red
    exit 1
}

Write-Host "==> Memakai ADB: $adbExe" -ForegroundColor Cyan
Write-Host '==> Status perangkat (jika "unauthorized", izinkan USB debugging di HP)' -ForegroundColor Cyan
& $adbExe devices -l

$maxWait = 60
$waited = 0
while ($true) {
    $lines = & $adbExe devices | Select-String "`tdevice$"
    if ($lines) { break }
    $unauth = & $adbExe devices | Select-String "unauthorized"
    if ($unauth) {
        Write-Host "HP terdeteksi tapi UNAUTHORIZED. Izinkan popup USB debugging di HP (centang Always allow)..." -ForegroundColor Yellow
    } else {
        Write-Host "Menunggu HP terdeteksi..." -ForegroundColor Yellow
    }
    Start-Sleep -Seconds 3
    $waited += 3
    if ($waited -ge $maxWait) { throw "HP belum terotorisasi/terdeteksi setelah $maxWait detik. Cek kabel dan izin USB debugging." }
}

Write-Host "==> Menginstall $apk" -ForegroundColor Cyan
& $adbExe install -r $apk
if ($LASTEXITCODE -ne 0) { throw "Gagal install APK." }

Write-Host '==> Membuka aplikasi' -ForegroundColor Cyan
& $adbExe shell monkey -p id.elektromart.app -c android.intent.category.LAUNCHER 1 | Out-Null

Write-Host "`nSELESAI. ElektroMart sudah terpasang di HP." -ForegroundColor Green