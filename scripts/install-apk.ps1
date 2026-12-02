$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$artifacts   = Join-Path $projectRoot 'artifacts'
$debugApk    = Join-Path $projectRoot 'mobile\android\app\build\outputs\apk\debug\app-debug.apk'
$adbExe      = Join-Path $env:LOCALAPPDATA 'ElektroMart\platform-tools\adb.exe'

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

Write-Host '==> Menunggu HP lewat kabel data' -ForegroundColor Cyan
& $adbExe devices
$deviceLines = & $adbExe devices | Select-String 'device$'
if (-not $deviceLines) {
    Write-Host 'Colokkan kabel data dan izinkan USB debugging di HP, lalu tunggu...' -ForegroundColor Yellow
    & $adbExe wait-for-device
}

Write-Host "==> Menginstall $apk" -ForegroundColor Cyan
& $adbExe install -r $apk

Write-Host '==> Membuka aplikasi' -ForegroundColor Cyan
& $adbExe shell monkey -p id.elektromart.app -c android.intent.category.LAUNCHER 1 | Out-Null

Write-Host "`nSELESAI. ElektroMart sudah terpasang di HP." -ForegroundColor Green
