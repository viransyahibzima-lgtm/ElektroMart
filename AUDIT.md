# Audit web, mobile, Supabase

## Status verifikasi

### Website Next.js

Lulus pada working tree ini:

- `npx tsc --noEmit`
- `npm run lint` (`.eslintrc.json` Next.js Core Web Vitals)
- `npm run build` — 19 route berhasil dibuat

Build menghasilkan peringatan `localStorage is not available` pada Node untuk beberapa halaman statis; tidak menggagalkan build. Dependency audit masih menampilkan advisory. Jangan menganggap build hijau sebagai pengujian runtime/auth.

### Mobile Expo

Lulus pada working tree ini:

- `npx tsc --noEmit`
- `npx expo export --platform android`
- `npx expo export --platform web` setelah menambahkan `react-native-web@~0.19.10` dan `react-dom@18.2.0`

Belum dijalankan pada ponsel/emulator fisik dalam audit ini. `npx expo-doctor` tetap **15/17**:

1. `mobile/android` berisi project native yang tidak lengkap di working tree. Project generated harus diabaikan dan diregenerasi dengan `npx expo prebuild` atau hanya commit source native custom; tidak memasukkan generated native ke commit ini.
2. `typescript@5.9.3` terpasang sedangkan Expo SDK 51 merekomendasikan `~5.3.3`. Type-check dan export berhasil, tetapi versi belum selaras.

Dependency audit Expo masih menampilkan advisory transitive. Jangan memakai `npm audit fix --force` tanpa menguji kompatibilitas Expo.

### Supabase

Audit migration `001`–`008` (live) dan migration `009` (draft, belum diterapkan) dan pemanggilan klien web/mobile. Pemeriksaan live **read-only** menggunakan public anon key berhasil untuk project:

- 5 categories
- 20 products
- 11 site settings
- bucket `products` dapat diakses untuk membaca
- `profiles`, `cart_items`, `orders`, `order_items`, `reviews`, `user_addresses`, `notifications` tidak menghasilkan API error; anonymous count mengikuti RLS dan tidak sama dengan jumlah baris aktual.
- `user_addresses`, `notifications`, `site_settings`, kolom migration berikutnya, dan tabel `orders.estimated_delivery` tidak menghasilkan error pada pemeriksaan tersebut.

Tidak ada Supabase CLI atau `supabase/config.toml` di repository. Tidak ada akses ke Supabase logs/API token, sehingga **log production, migration history live, `pg_policies`, storage policy live, dan auth events belum diverifikasi**. Tidak ada SQL yang dijalankan dan tidak ada data yang diubah.

`AuthSessionMissingError: Auth session missing!` untuk request anonymous adalah perilaku normal, bukan kegagalan database.

## Masalah dan risiko yang masih perlu diperbaiki sebelum hosting production

### Prioritas tinggi — Supabase

1. **Role escalation `profiles.role`.** `001_initial.sql` membuat `Users can update own profile` `FOR UPDATE USING (auth.uid() = id)` tanpa `WITH CHECK` dan tanpa melarang update kolom `role`. `003_fix_rls_recursion.sql` tidak menghapusnya. `role='admin'` memberi akses admin. `CREATE_LOGIN_ACCOUNTS.sql` memiliki perbaikan `WITH CHECK`, tetapi itu bukan migration dan tidak di-commit. `009_prevent_role_self_escalation.sql` menambahkan `WITH CHECK`, `current_user_role()`, `REVOKE UPDATE`, dan `GRANT UPDATE` kolom non-role; migration ini **belum diterapkan ke Supabase**. Test dengan akun customer + admin + service role pada staging.
2. **Admin menulis langsung dengan anon key.** Middleware hanya melindungi rendering halaman, bukan data API. Admin writes web/mobile bergantung sepenuhnya pada RLS `public.is_admin()`. Audit `pg_policies`, kolom `WITH CHECK`, `SELECT/INSERT/UPDATE/DELETE`, dan uji request langsung. Pertimbangkan server endpoint `requireAdmin` untuk mutasi sensitif.
3. **Checkout dapat dimanipulasi.** Harga, `total_amount`, `unit_price`, shipping, `status`, `payment_method`, `payment_proof`, dan `shipping_*` dikirim client. RLS order hanya memeriksa kepemilikan, bukan harga resmi atau status awal `pending`. Hitung ulang di server dari `products.price`, validasi stock, dan buat `orders` + `order_items` secara atomic.
4. **Checkout web tidak mengecek insert `order_items`.** `orders` sudah insert sebelum `order_items`; hasil insert `order_items` diabaikan dan UI melaporkan sukses. Bisa menghasilkan order kosong. Kembalikan error dan rollback/transaction.
5. **Migration production.** `001_initial.sql` `CREATE TABLE` tidak idempotent dan migration `003` harus diterapkan setelah `001`. Pastikan `005`–`008` ikut tercommit dan diterapkan sesuai urutan, lalu `009`. Jangan menjalankan seed berulang.
6. **Hardcoded credential.** `supabase/CREATE_LOGIN_ACCOUNTS.sql` (lokal, tidak di-commit) berisi password admin/pengunjung plaintext dan langsung mengubah `encrypted_password`. Hapus/putar credential yang pernah dipakai; gunakan mekanisme Supabase admin/server. File `website/.env.example` telah disanitasi.
7. **Known `is_admin()` logic.** Admin check bergantung pada `profiles.role`; security definer `is_admin` sendiri bagus untuk recursion, tetapi tidak menutup role escalation di atas.
8. **Storage.** Bucket `products` public read; admin write mengandalkan `is_admin()`. Policy update storage `002` tidak memeriksa `WITH CHECK`; `003` tidak memperbaikinya. Uji anonymous/authenticated upload/delete. Admin web juga menulis file lokal `public/uploads` pada runtime, yang tidak cocok serverless/read-only dan tidak di-commit.
9. **Env Supabase.** URL + public anon key wajib di web dan mobile. `SUPABASE_SERVICE_ROLE_KEY` wajib untuk API admin web, hanya server. `EXPO_PUBLIC_*` ikut bundle, tidak boleh memakai service-role key. Supabase project reference/URL harus sesuai project yang menjalankan migration.

### Prioritas tinggi — aplikasi

- `profiles` self-update juga memiliki `role`; lihat Supabase di atas.
- `orders`, `order_items`, `notifications`, admin reviews/content/products, dan admin routes perlu smoke test dengan user biasa vs admin.
- `next` 14.2.3 menghasilkan critical/high advisory pada `npm audit`, `postcss`, `sharp`, `zod`, `cookie`, dan `@supabase/ssr`. Upgrade harus dilakukan bertahap dan tested; jangan pakai `npm audit fix --force`. Pertimbangkan Next patch terbaru 14.x dan `@supabase/ssr` terbaru dengan migrasi cookie API.
- Expo SDK 51 beserta dependency transitive memiliki advisory; pertahankan lockfile, clean install, dan audit. Upgrade SDK terpisah, tidak dicampur dengan hotfix.

### Medium

- `src/lib/media.ts` web mengarahkan URL Supabase Storage ke `/uploads/...`, sehingga bisa 404 setelah redeploy; fallback placeholder menunjuk `/placeholder.png` padahal file yang ada `/placeholder.svg`. Pakai URL publik Supabase dan `/placeholder.svg`.
- `mediaSrc` + local `public/uploads` perlu dihapus atau diberi fallback URL asli.
- Admin product slug generation perlu normalisasi `trim`, slug kosong, karakter non-ASCII, dan uniqueness.
- `order_items` harus checked; cart item/price local persistence harus dianggap untrusted.
- Admin upload `file.type` + size dari client perlu dicocokkan content sniffing dan ukuran body; service-role client tidak boleh dipakai luas.
- `delete-media` harus memeriksa origin Supabase dan hasil `storage.remove`.
- `@supabase/ssr` cookie `set/remove` pada Server Component di-swallow; refresh cookie perlu dipindah ke middleware. Pada redirect di middleware, copy `response.cookies`.
- `/api/admin/users/[id]` menduplikasi `requireAdmin`, memeriksa role admin, dan menghapus auth user melalui service role. Pastikan order `ON DELETE RESTRICT`, owner checks, dan audit log.
- `next-env.d.ts`, `.next`, Android/iOS generated, `.env*`, APK/AAB, dan output export harus tidak di-commit.
- `expo-router` terpasang tetapi tidak digunakan; Babel Reanimated duplicate plugin perlu dibersihkan; `.env.example` mobile tidak memakai `EXPO_PUBLIC_API_URL` secara lengkap.
- Tidak ada test E2E, test RLS, test checkout, atau smoke test production di repository.

## Supabase checklist sebelum deploy

1. Fresh local Supabase project, jalankan seluruh migration berurutan pada database kosong; `npx supabase db lint` dan `npx supabase db reset`.
2. Apply migration baru ke staging, inspeksi `pg_policies`, `public.is_admin()`, `public.current_user_role()`, trigger, dan storage.
3. Uji customer normal: update `profiles.role='admin'` harus gagal; update nama sendiri harus berhasil; lihat hanya data sendiri.
4. Uji admin melalui UI + direct REST + service-role API; unauthorized request harus 401/403.
5. Uji checkout dengan tampered price/total/status dan simulasi `order_items` failure; tidak boleh ada order kosong/sukses palsu.
6. Uji storage upload/download/delete anonymous vs admin dan extension/content mismatch.
7. Periksa Supabase Logs, Auth logs, Postgres logs, API logs, dan migration history di dashboard.
8. Set `NEXT_PUBLIC_*` + `SUPABASE_SERVICE_ROLE_KEY` di hosting; `EXPO_PUBLIC_*` di EAS/mobile build; `EXPO_PUBLIC_API_URL` ke web production.
9. Jalankan `npm ci`, `npm run lint`, `npm run build`, `npx tsc --noEmit`, dan `npx expo export` pada clean clone.
10. Smoke test web dan Android/iOS setelah deploy; jangan hosting dari working tree yang masih memiliki generated native atau file secret.

## Verifikasi yang dijalankan

```powershell
cd website
npm run lint
npm run build
npx tsc --noEmit
npm audit --omit=dev

cd ..\mobile
npx tsc --noEmit
npx expo export --platform android
npx expo export --platform web
npx expo-doctor
npm audit --omit=dev
```

Read-only Supabase checks memakai `@supabase/supabase-js`, `count: exact`, `head: true`, `auth.getUser()`, dan `storage.list()`. Tidak mencetak key, tidak mengambil baris user/product, tidak menjalankan SQL mutation, dan tidak memeriksa production logs.
