-- ============================================================
-- ElektroMart — JALANKAN SEKALI DI SUPABASE SQL EDITOR
-- Berisi: tabel user_addresses + RLS + trigger, dan aktivasi admin.
-- ============================================================

-- 1) Tabel alamat pengguna
CREATE TABLE IF NOT EXISTS user_addresses (
  id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label          TEXT,
  recipient_name TEXT NOT NULL,
  phone          TEXT NOT NULL,
  address        TEXT NOT NULL,
  city           TEXT NOT NULL,
  postal_code    TEXT,
  is_default     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS user_addresses_user_idx ON user_addresses(user_id);

ALTER TABLE user_addresses ENABLE ROW LEVEL SECURITY;

-- Helper admin (aman jika sudah ada dari migration 003)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

DROP POLICY IF EXISTS "Users manage own addresses" ON user_addresses;
CREATE POLICY "Users manage own addresses" ON user_addresses FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin can manage all addresses" ON user_addresses;
CREATE POLICY "Admin can manage all addresses" ON user_addresses FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Hanya boleh satu alamat default per user
CREATE OR REPLACE FUNCTION public.ensure_one_default_address()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE public.user_addresses
    SET is_default = FALSE
    WHERE user_id = NEW.user_id AND id <> NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_addresses_default ON user_addresses;
CREATE TRIGGER trg_user_addresses_default
  BEFORE INSERT OR UPDATE ON user_addresses
  FOR EACH ROW EXECUTE PROCEDURE public.ensure_one_default_address();

DROP TRIGGER IF EXISTS trg_user_addresses_updated ON user_addresses;
CREATE TRIGGER trg_user_addresses_updated
  BEFORE UPDATE ON user_addresses
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

-- 2) Aktifkan akun admin
UPDATE auth.users
SET email_confirmed_at = COALESCE(email_confirmed_at, now())
WHERE email = 'admin@elektromart.com';

INSERT INTO public.profiles (id, full_name, role, created_at, updated_at)
SELECT id, 'Admin ElektroMart', 'admin', now(), now()
FROM auth.users
WHERE email = 'admin@elektromart.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin',
    full_name = EXCLUDED.full_name,
    updated_at = now();

-- 3) Refresh schema cache Supabase
NOTIFY pgrst, 'reload schema';
