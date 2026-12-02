# Panduan Menjalankan ElektroMart di HP (Windows)

Proyek ini berisi dua aplikasi:

| Folder | Fungsi |
| --- | --- |
| `website/` | Toko online Next.js yang responsif (desktop + HP) |
| `mobile/` | Aplikasi Android React Native / Expo (dibuild jadi APK) |
| `supabase/` | Database & backend |

Toolchain Android (ADB, JDK 17, Android SDK) dipasang **per-user** di:

- ADB: `%LOCALAPPDATA%\ElektroMart\platform-tools\adb.exe`
- JDK: `%LOCALAPPDATA%\ElektroMart\jdk17`
- SDK: `%LOCALAPPDATA%\Android\Sdk`

Tidak perlu hak administrator.

---

## 1. Siapkan HP (sekali saja)

1. Di HP Android: **Settings → About phone → tap "Build number" 7 kali** sampai muncul "You are a developer".
2. **Settings → Developer options → aktifkan "USB debugging"**.
3. Saat disambungkan ke PC, pilih **"Allow" / "Trust this computer"** pada notifikasi HP.
4. Pakai kabel data yang benar-benar bisa transfer data (jangan kabel charge-only).

Cek koneksi:

```powershell
adb devices
```

Status harus `device` (bukan `unauthorized` atau `offline`).

---

## 2. Jalankan website responsif lewat kabel data (ADB)

Klik **dua kali** file:

```text
JALANKAN-WEB-DI-HP.bat
```

Script ini akan:

1. Menunggu HP terdeteksi via ADB.
2. Membuat reverse tunnel `localhost:3000` PC → `localhost:3000` HP.
3. Menjalankan Next.js di `0.0.0.0`.
4. Membuka Chrome di HP ke `http://localhost:3000`.

Kalau Chrome tidak otomatis terbuka, buka manual di HP: `http://localhost:3000`.

Supaya tampil seperti aplikasi: di Chrome HP → menu **⋮** → **Install app / Add to Home screen**.

### Alternatif tanpa kabel (Wi-Fi yang sama)

```powershell
cd website
npm run dev -- --hostname 0.0.0.0
```

Lalu buka `http://192.168.1.43:3000` di HP (IP Wi-Fi PC dapat berubah, cek dengan `ipconfig`).

---

## 3. Build APK asli

Klik **dua kali**:

```text
SETUP-ANDROID-TOOLS.bat   (hanya jika toolchain belum terpasang)
BUILD-APK.bat
```

Hasil APK:

```text
artifacts\ElektroMart-debug.apk
```

Proses build pertama bisa memakan waktu 5–15 menit karena Gradle mengunduh dependency.

---

## 4. Pasang APK ke HP lewat kabel data

Klik **dua kali**:

```text
INSTALL-APK.bat
```

Script akan menginstall APK (`adb install -r`) dan langsung membuka aplikasinya.

---

## 5. Perintah manual yang sering dipakai

```powershell
adb devices                         # cek HP
adb reverse tcp:3000 tcp:3000        # akses web PC dari HP via USB
adb install -r artifacts\ElektroMart-debug.apk
adb uninstall id.elektromart.app
adb shell monkey -p id.elektromart.app -c android.intent.category.LAUNCHER 1
```

---

## 6. Masalah umum

| Gejala | Solusi |
| --- | --- |
| `adb devices` kosong | Ganti kabel data, aktifkan USB debugging, izinkan prompt di HP |
| `unauthorized` | Cabut–colok kabel, lalu tekan **Allow** di layar HP |
| Web di HP blank / tidak tersambung | Pastikan server Next.js hidup dan `adb reverse` dijalankan ulang |
| Port 3000 dipakai aplikasi lain | Tutup aplikasi tersebut atau ubah port di `scripts\start-web-mobile.ps1` |
| Gradle gagal "SDK location not found" | Jalankan ulang `SETUP-ANDROID-TOOLS.bat`, lalu `BUILD-APK.bat` dari terminal baru |
| Build gagal karena Java | Pastikan `%JAVA_HOME%` mengarah ke folder `jdk17` |
| Aplikasi Android error koneksi Supabase | Cek `mobile\.env` (key `EXPO_PUBLIC_SUPABASE_*`) dan koneksi internet HP |

---

## 7. Akun demo / admin

Gunakan akun yang sudah ada di Supabase. Halaman admin: `http://localhost:3000/admin`.
Kredensial Supabase berada di file `.env` / `.env.local` dan **jangan dibagikan**.
