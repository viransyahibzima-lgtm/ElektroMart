$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$mobileDir   = Join-Path $projectRoot 'mobile'
$artifacts   = Join-Path $projectRoot 'artifacts'
$toolsRoot   = Join-Path $env:LOCALAPPDATA 'ElektroMart'
$sdkRoot     = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$jdkDir      = Join-Path $toolsRoot 'jdk17'

if (-not (Test-Path (Join-Path $jdkDir 'bin\java.exe'))) {
    Write-Host "JDK belum ada. Jalankan SETUP-ANDROID-TOOLS.bat dulu." -ForegroundColor Red
    exit 1
}
if (-not (Test-Path (Join-Path $sdkRoot 'platforms\android-34'))) {
    Write-Host "Android SDK belum lengkap. Jalankan SETUP-ANDROID-TOOLS.bat dulu." -ForegroundColor Red
    exit 1
}

$env:JAVA_HOME = $jdkDir
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:PATH = "$jdkDir\bin;$sdkRoot\platform-tools;$env:PATH"
# Simpan cache Gradle di drive proyek agar tidak memenuhi drive C
$env:GRADLE_USER_HOME = Join-Path $projectRoot '.gradle-cache'
New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME | Out-Null

Write-Host '==> Menyiapkan proyek Android dari Expo (prebuild)' -ForegroundColor Cyan
Push-Location $mobileDir
try {
    & npx expo prebuild --platform android --clean
    if ($LASTEXITCODE -ne 0) { throw 'Expo prebuild gagal.' }

    # Unduh Gradle sekali lalu pakai file lokal agar wrapper tidak timeout
    $gradleZip = Join-Path $env:GRADLE_USER_HOME 'gradle-8.8-bin.zip'
    if (-not (Test-Path $gradleZip)) {
        Write-Host '==> Mengunduh Gradle 8.8 (bin)' -ForegroundColor Cyan
        & curl.exe -L -C - --retry 30 --retry-all-errors --retry-delay 2 -o $gradleZip 'https://mirrors.cloud.tencent.com/gradle/gradle-8.8-bin.zip'
        if ($LASTEXITCODE -ne 0) { throw 'Gagal mengunduh Gradle.' }
    }
    $wrapperProps = Join-Path $mobileDir 'android\gradle\wrapper\gradle-wrapper.properties'
    $lines = Get-Content $wrapperProps
    $localUrl = 'file\:///' + $gradleZip.Replace('\', '/')
    $lines = $lines | ForEach-Object {
        if ($_ -like 'distributionUrl=*') { "distributionUrl=$localUrl" } else { $_ }
    }
    Set-Content -Path $wrapperProps -Value $lines

    Write-Host '==> Membangun APK debug dengan Gradle' -ForegroundColor Cyan
    Push-Location (Join-Path $mobileDir 'android')
    try {
        & .\gradlew.bat assembleDebug --no-daemon
        if ($LASTEXITCODE -ne 0) { throw 'Gradle build gagal.' }
    } finally {
        Pop-Location
    }
} finally {
    Pop-Location
}

$apkSource = Join-Path $mobileDir 'android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path $apkSource)) { throw "APK tidak ditemukan di $apkSource" }

New-Item -ItemType Directory -Force -Path $artifacts | Out-Null
$apkTarget = Join-Path $artifacts 'ElektroMart-debug.apk'
Copy-Item -Path $apkSource -Destination $apkTarget -Force

Write-Host "`nAPK SIAP: $apkTarget" -ForegroundColor Green
Write-Host "Selanjutnya: colokkan HP via USB lalu jalankan INSTALL-APK.bat" -ForegroundColor Green
