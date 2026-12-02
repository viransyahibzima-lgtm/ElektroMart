-- Prevent customers from promoting themselves to admin.
-- Apply after 001_initial.sql and 003_fix_rls_recursion.sql.
-- Review on staging before applying to production.

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
$$;

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND role = public.current_user_role()
);

-- Do not allow table-level UPDATE privileges to bypass the role restriction.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, avatar_url, phone, address)
ON public.profiles
TO authenticated;

NOTIFY pgrst, 'reload schema';
