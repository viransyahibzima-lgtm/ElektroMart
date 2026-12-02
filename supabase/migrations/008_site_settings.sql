-- 008_site_settings.sql
-- Konten beranda yang bisa diatur admin (teks & gambar).

CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_settings public read" ON public.site_settings;
CREATE POLICY "site_settings public read"
  ON public.site_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "site_settings admin write" ON public.site_settings;
CREATE POLICY "site_settings admin write"
  ON public.site_settings FOR ALL
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO public.site_settings (key, value) VALUES
  ('hero_tag', 'BARU'),
  ('hero_title', 'iPhone 15 Pro Max'),
  ('hero_subtitle', 'Titanium. So strong. So light. So Pro.'),
  ('hero_cta', 'Beli Sekarang'),
  ('hero_href', '/products'),
  ('hero_image', 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600'),
  ('flash_title', 'Diskon Hingga 30% Off!'),
  ('flash_subtitle', 'Elektronik pilihan dengan harga terbaik, buruan sebelum kehabisan.'),
  ('bottom_title', 'Daftar Sekarang & Dapatkan Voucher'),
  ('bottom_subtitle', 'Diskon Rp 50.000 untuk pembelian pertamamu'),
  ('bottom_cta', 'Daftar Gratis')
ON CONFLICT (key) DO NOTHING;
