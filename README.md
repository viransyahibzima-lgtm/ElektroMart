# ElektroMart

Toko elektronik full-stack dengan tampilan Shopee-style:

- **Web:** Next.js 14, React, Tailwind CSS
- **Mobile:** React Native + Expo SDK 51, React Navigation
- **Backend:** Supabase PostgreSQL, Auth, Storage, Row Level Security (RLS)

## Struktur

```text
website/                 Aplikasi web Next.js
mobile/                  Aplikasi mobile Expo
supabase/migrations/     Migrasi database, jalankan berurutan
supabase/seed.sql        Data kategori dan produk contoh (opsional)
```

Jangan commit file `.env`, `.env.local`, key Supabase, password, atau service-role key. Gunakan file contoh `.env.example` dan atur secret di lokal atau platform hosting.

## Prasyarat

- Node.js 18 atau lebih baru (disarankan Node.js 20 LTS)
- npm
- Project Supabase
- Untuk Android: Android Studio/Android SDK; untuk iOS: macOS dan Xcode

## 1. Siapkan Supabase

1. Buat project di Supabase.
2. Jalankan migrasi dalam `supabase/migrations/` secara berurutan (`001_initial.sql`, `002_...`, dan seterusnya hingga `009_prevent_role_self_escalation.sql`). Gunakan Supabase CLI atau SQL Editor dengan akun admin database.
3. Jika diinginkan, jalankan `supabase/seed.sql` sekali untuk data contoh. Jangan menjalankan seed dua kali pada database produksi.
4. Buat admin secara eksplisit sebagai admin database/Supabase; jangan memberi user biasa permission untuk mengubah kolom `profiles.role`.
5. Ambil **Project URL** dan **publishable/anon key** dari Project Settings → API.
6. Untuk admin API Next.js, set **service-role key** hanya sebagai environment variable server, bukan `NEXT_PUBLIC_*`.
7. Atur Site URL dan Redirect URLs Supabase, termasuk URL production dan `/auth/callback`.

Contoh pengelolaan migration dengan Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Jangan jalankan script SQL bootstrap dengan password hardcoded. Jangan menggunakan service-role key di browser atau mobile.

## 2. Website (Next.js)

```bash
cd website
npm ci
cp .env.example .env.local
# Edit .env.local
npm run dev
```

Buka `http://localhost:3000`.

`.env.local` web:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_ONLY_SERVICE_ROLE_KEY
```

Variabel `NEXT_PUBLIC_*` terbaca saat build dan dikirim ke browser. Set semua `NEXT_PUBLIC_*` sebelum `npm run build`. `SUPABASE_SERVICE_ROLE_KEY` hanya untuk server.

Verifikasi web:

```bash
npm run lint
npm run build
```

### Hosting web

Build production:

```bash
npm ci
npm run build
npm start
```

- Root directory: `website`
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Set environment variable production, bukan hanya `.env.local` lokal.
- Node.js versi yang didukung Next.js harus tersedia di platform hosting.
- Baca daftar blocker keamanan pada `AUDIT.md` sebelum deploy ke client.

## 3. Mobile (Expo)

```bash
cd mobile
npm ci
cp .env.example .env
# Edit .env
npx expo start
```

`.env` mobile:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
EXPO_PUBLIC_API_URL=https://YOUR_WEB_HOST
```

`EXPO_PUBLIC_API_URL` harus URL web production untuk admin API `/api/admin/*`; `localhost` tidak bisa diakses dari ponsel fisik. Untuk Android emulator, host lokal biasanya `http://10.0.2.2:3000`. Keamanan admin API bergantung pada RLS dan pemeriksaan role di server.

Verifikasi mobile:

```bash
npx tsc --noEmit
npx expo export --platform android
npx expo export --platform web
npx expo export --platform ios   # dibutuhkan untuk build iOS; macOS/Xcode untuk build native
```

Menjalankan app di perangkat/emulator:

```bash
npm run android
npm run ios
npx expo start --web
```

Project native `mobile/android` dan `mobile/ios` dihasilkan oleh Expo prebuild dan tidak di-commit. Jangan melakukan hosting native langsung dari sumber ini; gunakan EAS Build/Expo atau pipeline Android/iOS terpisah.

## Keamanan dan status audit

Build, TypeScript, dan ESLint yang berhasil **bukan pengganti pengujian auth/RLS, checkout, Supabase migration, atau smoke test production**. Lihat `AUDIT.md` untuk temuan. Temuan paling penting sebelum hosting meliputi kemungkinan role escalation `profiles.role`, total harga checkout yang dihitung client, `order_items` yang perlu atomic, RLS/admin verification, dependency advisory, dan konfigurasi env.

## Catatan

- File `supabase/CREATE_LOGIN_ACCOUNTS.sql`, bila masih ada secara lokal, mengandung password plaintext dan tidak boleh di-commit atau dijalankan di production. Buat akun secara aman dan rotasi credential.
- APK/AAB, `.next`, export Expo, `artifacts`, `node_modules`, dan `bundle-test.js` tidak di-commit.
