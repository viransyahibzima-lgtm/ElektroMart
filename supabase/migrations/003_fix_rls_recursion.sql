-- ============================================================
-- Fix Infinite Recursion in Profiles Policy & Admin Checks
-- ============================================================

-- 1. Helper function is_admin() dengan SECURITY DEFINER agar bypass RLS pada profiles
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

-- 2. Perbaiki policy pada profiles
DROP POLICY IF EXISTS "Admin can view all profiles" ON profiles;
CREATE POLICY "Admin can view all profiles" ON profiles FOR SELECT
  USING (public.is_admin());

-- 3. Perbaiki policy pada categories
DROP POLICY IF EXISTS "Admin can manage categories" ON categories;
CREATE POLICY "Admin can manage categories" ON categories FOR ALL
  USING (public.is_admin());

-- 4. Perbaiki policy pada products
DROP POLICY IF EXISTS "Admin can manage products" ON products;
CREATE POLICY "Admin can manage products" ON products FOR ALL
  USING (public.is_admin());

-- 5. Perbaiki policy pada orders
DROP POLICY IF EXISTS "Admin can manage all orders" ON orders;
CREATE POLICY "Admin can manage all orders" ON orders FOR ALL
  USING (public.is_admin());

-- 6. Perbaiki policy pada order_items
DROP POLICY IF EXISTS "Admin can manage order items" ON order_items;
CREATE POLICY "Admin can manage order items" ON order_items FOR ALL
  USING (public.is_admin());

-- 7. Perbaiki policy pada reviews
DROP POLICY IF EXISTS "Admin can delete reviews" ON reviews;
CREATE POLICY "Admin can delete reviews" ON reviews FOR DELETE
  USING (public.is_admin());
