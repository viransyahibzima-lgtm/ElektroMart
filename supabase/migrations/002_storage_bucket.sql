-- ============================================================
-- ElektroMart — Storage Bucket for Product Images
-- ============================================================

-- Buat bucket products (public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'products',
  'products',
  true,
  5242880,
  ARRAY['image/jpeg','image/jpg','image/png','image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Hapus policy lama kalau ada (supaya bisa re-run)
DROP POLICY IF EXISTS "Public read products"   ON storage.objects;
DROP POLICY IF EXISTS "Admin upload products"  ON storage.objects;
DROP POLICY IF EXISTS "Admin delete products"  ON storage.objects;
DROP POLICY IF EXISTS "Admin update products"  ON storage.objects;

-- Siapa saja bisa lihat/download gambar
CREATE POLICY "Public read products" ON storage.objects
  FOR SELECT USING (bucket_id = 'products');

-- Hanya admin yang bisa upload
CREATE POLICY "Admin upload products" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'products' AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Hanya admin yang bisa update
CREATE POLICY "Admin update products" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'products' AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Hanya admin yang bisa hapus
CREATE POLICY "Admin delete products" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'products' AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );
