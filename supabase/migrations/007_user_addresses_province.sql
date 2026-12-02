-- Provinsi pada alamat tersimpan (untuk estimasi pengiriman otomatis)
ALTER TABLE public.user_addresses
  ADD COLUMN IF NOT EXISTS province TEXT;
