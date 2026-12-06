$ErrorActionPreference = 'Stop'

# Lokasi toolchain (tidak butuh admin karena dipasang per-user)
$toolsRoot  = Join-Path $env:LOCALAPPDATA 'ElektroMart'
$sdkRoot    = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$jdkZip     = Join-Path $toolsRoot 'jdk17.zip'
$jdkDir     = Join-Path $toolsRoot 'jdk17'
$adbDir     = Join-Path $toolsRoot 'platform-tools'
$adbExe     = Join-Path $adbDir 'adb.exe'
$cmdlineZip = Join-Path $sdkRoot 'commandlinetools.zip'
$sdkManager = Join-Path $sdkRoot 'cmdline-tools\latest\bin\sdkmanager.bat'

function Write-Step($message) { Write-Host "`n==> $message" -ForegroundColor Cyan }
function Download-File($url, $destination) {
    Write-Host "Mengunduh $url"
    # curl mendukung resume (-C -) sehingga unduhan besar tidak perlu ulang dari awal
    & curl.exe -L -C - --retry 20 --retry-all-errors --retry-delay 2 -o $destination $url
    if ($LASTEXITCODE -ne 0) { throw "Gagal mengunduh $url" }
}

New-Item -ItemType Directory -Force -Path $toolsRoot, $sdkRoot | Out-Null

# 1. ADB
Write-Step 'Memeriksa ADB'
if (-not (Test-Path $adbExe)) {
    Download-File 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip' (Join-Path $toolsRoot 'platform-tools.zip')
    Expand-Archive -Path (Join-Path $toolsRoot 'platform-tools.zip') -DestinationPath $toolsRoot -Force
}
$prevEAP = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
& $adbExe version 2>&1 | Select-Object -First 2
$ErrorActionPreference = $prevEAP

# 2. JDK 17 (portable, tidak perlu hak admin)
Write-Step 'Memeriksa JDK 17'
if (-not (Test-Path (Join-Path $jdkDir 'bin\java.exe'))) {
    Download-File 'https://aka.ms/download-jdk/microsoft-jdk-17-windows-x64.zip' $jdkZip
    Expand-Archive -Path $jdkZip -DestinationPath $toolsRoot -Force
    $extracted = Get-ChildItem -Directory -Path $toolsRoot -Filter 'jdk-17*' | Sort-Object Name | Select-Object -Last 1
    Move-Item -Path $extracted.FullName -Destination $jdkDir -Force
}
$prevEAP = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
& (Join-Path $jdkDir 'bin\java.exe') -version 2>&1 | Select-Object -First 1
$ErrorActionPreference = $prevEAP

# 3. Android command-line tools
Write-Step 'Memeriksa Android SDK command-line tools'
if (-not (Test-Path $sdkManager)) {
    Download-File 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' $cmdlineZip
    $tmp = Join-Path $sdkRoot 'cmdline-tools-tmp'
    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
    Expand-Archive -Path $cmdlineZip -DestinationPath $tmp -Force
    $latest = Join-Path $sdkRoot 'cmdline-tools\latest'
    if (Test-Path $latest) { Remove-Item -Recurse -Force $latest }
    New-Item -ItemType Directory -Force -Path (Split-Path $latest) | Out-Null
    Move-Item -Path (Join-Path $tmp 'cmdline-tools') -Destination $latest -Force
    Remove-Item -Recurse -Force $tmp
}

# 4. Simpan environment variableuntuk sesi baru
Write-Step 'Menetapkan JAVA_HOME / ANDROID_HOME / PATH'
[Environment]::SetEnvironmentVariable('JAVA_HOME', $jdkDir, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_HOME', $sdkRoot, 'User')
[Environment]::SetEnvironmentVariable('ANDROID_SDK_ROOT', $sdkRoot, 'User')
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (-not $userPath) { $userPath = '' }
$entries = @($adbDir, (Join-Path $jdkDir 'bin'), (Join-Path $sdkRoot 'cmdline-tools\latest\bin'))
foreach ($entry in $entries) {
    if ($userPath -notlike "*$entry*") { $userPath = "$userPath;$entry" }
}
[Environment]::SetEnvironmentVariable('Path', $userPath, 'User')
$env:JAVA_HOME = $jdkDir
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:PATH = "$adbDir;$jdkDir\bin;$sdkRoot\cmdline-tools\latest\bin;$env:PATH"

# 5. Lisensi + paket SDK yang dibutuhkan Expo SDK 51 / React Native 0.74
Write-Step 'Menerima lisensi Android SDK'
$licenses = Join-Path $sdkRoot 'licenses'
New-Item -ItemType Directory -Force -Path $licenses | Out-Null
Set-Content -Path (Join-Path $licenses 'android-sdk-license') -Value "8933bad161af4178b1185d1a37fbf41ea5269c55`nd56f5187479451eabf01fb78af6dfcb131a6481e`n24333f8a63b6825ea9c5514f83c2829b004d1fee" -Encoding ascii
Set-Content -Path (Join-Path $licenses 'android-sdk-preview-license') -Value "84831b9409646a918e30573bab4c9c91346d8abd" -Encoding ascii
Set-Content -Path (Join-Path $licenses 'android-sdk-arm-dbt-license') -Value "859f317696f67ef3d7f30a50a5560e45723d3a5a" -Encoding ascii

Write-Step 'Memasang paket SDK (platform 34/35, build-tools, platform-tools)'
& $sdkManager --install 'platform-tools' 'platforms;android-34' 'platforms;android-35' 'build-tools;34.0.0'

Write-Step 'Selesai'
Write-Host "ADB     : $adbExe"
Write-Host "JDK     : $jdkDir"
Write-Host "SDK     : $sdkRoot"
Write-Host "Jendela PowerShell baru akan otomatis memakai PATH ini." -ForegroundColor Yellow
