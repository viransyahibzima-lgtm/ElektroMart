-- Estimasi tiba pesanan: default otomatis "2 - 3 hari", bisa diubah admin manual
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS estimated_delivery TEXT DEFAULT '2 - 3 hari';
