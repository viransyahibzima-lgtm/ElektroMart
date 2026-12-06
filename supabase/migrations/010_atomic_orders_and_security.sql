-- ============================================================
-- 010 — Atomic order creation, stock reservation & security hardening
-- Apply after 001–009.
--
-- Tujuan:
-- 1. Pesanan dibuat di server (RPC), harga & total dihitung ulang dari
--    tabel products sehingga tidak bisa dimanipulasi dari client.
-- 2. orders + order_items dibuat dalam satu transaksi (atomic), stok
--    divalidasi dan langsung dikurangi.
-- 3. Client tidak lagi boleh INSERT langsung ke orders/order_items.
-- 4. Menutup role self-escalation (idempotent, melengkapi 009).
-- 5. Memperbaiki policy site_settings & storage agar memakai is_admin().
-- ============================================================

-- ─── 1. Hardening profile: cegah user menaikkan role sendiri ──
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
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

-- Kolom role tidak boleh di-update dari client. Hanya kolom profil yang aman.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, avatar_url, phone, address, updated_at)
ON public.profiles TO authenticated;

-- Pastikan trigger pembuatan profil tidak bisa dibajak lewat search_path.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- ─── 2. site_settings: gunakan is_admin() agar tidak query profiles berulang ──
DROP POLICY IF EXISTS "site_settings admin write" ON public.site_settings;
CREATE POLICY "site_settings admin write"
  ON public.site_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── 3. Storage: update juga harus punya WITH CHECK ──────────
DROP POLICY IF EXISTS "Admin upload products" ON storage.objects;
CREATE POLICY "Admin upload products" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'products' AND public.is_admin());

DROP POLICY IF EXISTS "Admin update products" ON storage.objects;
CREATE POLICY "Admin update products" ON storage.objects
  FOR UPDATE USING (bucket_id = 'products' AND public.is_admin())
  WITH CHECK (bucket_id = 'products' AND public.is_admin());

DROP POLICY IF EXISTS "Admin delete products" ON storage.objects;
CREATE POLICY "Admin delete products" ON storage.objects
  FOR DELETE USING (bucket_id = 'products' AND public.is_admin());

-- ─── 4. RPC: buat pesanan secara atomic & tervalidasi ───────
CREATE OR REPLACE FUNCTION public.create_order(
  p_items              JSONB,
  p_shipping_name      TEXT,
  p_shipping_phone     TEXT,
  p_shipping_address   TEXT,
  p_shipping_city      TEXT,
  p_shipping_postal    TEXT DEFAULT NULL,
  p_payment_method     TEXT DEFAULT 'manual',
  p_notes              TEXT DEFAULT NULL,
  p_estimated_delivery TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user       UUID := auth.uid();
  v_lines      JSONB;
  v_line       JSONB;
  v_product    public.products%ROWTYPE;
  v_qty        INTEGER;
  v_subtotal   NUMERIC(14,2) := 0;
  v_shipping   NUMERIC(14,2) := 0;
  v_total      NUMERIC(14,2) := 0;
  v_order_id   UUID;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Harus masuk untuk membuat pesanan' USING ERRCODE = '28000';
  END IF;

  IF p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Pesanan tidak boleh kosong' USING ERRCODE = '22023';
  END IF;

  IF coalesce(trim(p_shipping_name), '') = ''
     OR coalesce(trim(p_shipping_phone), '') = ''
     OR coalesce(trim(p_shipping_address), '') = ''
     OR coalesce(trim(p_shipping_city), '') = '' THEN
    RAISE EXCEPTION 'Data pengiriman tidak lengkap' USING ERRCODE = '22023';
  END IF;

  -- Gabungkan baris duplikat & validasi quantity.
  SELECT jsonb_agg(jsonb_build_object('product_id', pid, 'quantity', qty))
  INTO v_lines
  FROM (
    SELECT (value->>'product_id')::UUID AS pid,
           SUM((value->>'quantity')::INTEGER) AS qty
    FROM jsonb_array_elements(p_items)
    GROUP BY 1
  ) s;

  IF v_lines IS NULL OR jsonb_array_length(v_lines) = 0 THEN
    RAISE EXCEPTION 'Pesanan tidak boleh kosong' USING ERRCODE = '22023';
  END IF;

  -- Pass 1: lock produk, validasi stok, hitung subtotal dari harga DB.
  FOR v_line IN SELECT value FROM jsonb_array_elements(v_lines)
  LOOP
    v_qty := (v_line->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah produk tidak valid' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_line->>'product_id')::UUID
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan' USING ERRCODE = 'P0002';
    END IF;
    IF NOT v_product.is_active THEN
      RAISE EXCEPTION 'Produk % sudah tidak tersedia', v_product.name USING ERRCODE = 'P0002';
    END IF;
    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Stok % tidak cukup (tersisa %)', v_product.name, v_product.stock USING ERRCODE = 'P0001';
    END IF;

    v_subtotal := v_subtotal + (v_product.price * v_qty);
  END LOOP;

  -- Ongkir dihitung di server, bukan dari client.
  v_shipping := CASE WHEN v_subtotal <= 0 OR v_subtotal >= 500000 THEN 0 ELSE 25000 END;
  v_total := v_subtotal + v_shipping;

  INSERT INTO public.orders (
    user_id, status, total_amount,
    shipping_name, shipping_phone, shipping_address, shipping_city, shipping_postal,
    payment_method, notes, estimated_delivery
  ) VALUES (
    v_user, 'pending', v_total,
    trim(p_shipping_name), trim(p_shipping_phone), trim(p_shipping_address), trim(p_shipping_city),
    nullif(trim(p_shipping_postal), ''),
    coalesce(nullif(trim(p_payment_method), ''), 'manual'),
    nullif(trim(p_notes), ''),
    coalesce(nullif(trim(p_estimated_delivery), ''), '2 - 3 hari')
  ) RETURNING id INTO v_order_id;

  -- Pass 2: simpan item dengan harga DB & kurangi stok.
  FOR v_line IN SELECT value FROM jsonb_array_elements(v_lines)
  LOOP
    v_qty := (v_line->>'quantity')::INTEGER;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_line->>'product_id')::UUID;

    INSERT INTO public.order_items (order_id, product_id, quantity, unit_price)
    VALUES (v_order_id, v_product.id, v_qty, v_product.price);

    UPDATE public.products
    SET stock = stock - v_qty
    WHERE id = v_product.id;
  END LOOP;

  INSERT INTO public.notifications (user_id, order_id, title, message)
  VALUES (
    v_user,
    v_order_id,
    'Pesanan diterima',
    'Pesanan #' || upper(left(v_order_id::TEXT, 8)) || ' sedang diproses.'
  );

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'subtotal', v_subtotal,
    'shipping_cost', v_shipping,
    'total_amount', v_total
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_order(JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(JSONB, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ─── 5. Client tidak boleh INSERT orders/order_items langsung ─
-- Pembuatan pesanan wajib melalui create_order() di atas.
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users can insert order items" ON public.order_items;

-- ─── 6. Kembalikan stok saat pesanan dibatalkan / dihapus ────
CREATE OR REPLACE FUNCTION public.sync_stock_on_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.status <> 'cancelled' AND NEW.status = 'cancelled' THEN
    UPDATE public.products p
    SET stock = p.stock + oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND p.id = oi.product_id;

  ELSIF OLD.status = 'cancelled' AND NEW.status <> 'cancelled' THEN
    IF EXISTS (
      SELECT 1
      FROM public.order_items oi
      JOIN public.products p ON p.id = oi.product_id
      WHERE oi.order_id = NEW.id AND p.stock < oi.quantity
    ) THEN
      RAISE EXCEPTION 'Stok tidak cukup untuk mengaktifkan kembali pesanan ini';
    END IF;

    UPDATE public.products p
    SET stock = p.stock - oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = NEW.id AND p.id = oi.product_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_sync_stock ON public.orders;
CREATE TRIGGER trg_orders_sync_stock
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE PROCEDURE public.sync_stock_on_status_change();

CREATE OR REPLACE FUNCTION public.restore_stock_before_order_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Jika sudah cancelled, stok sudah dikembalikan oleh trigger status.
  IF OLD.status <> 'cancelled' THEN
    UPDATE public.products p
    SET stock = p.stock + oi.quantity
    FROM public.order_items oi
    WHERE oi.order_id = OLD.id AND p.id = oi.product_id;
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_restore_stock_delete ON public.orders;
CREATE TRIGGER trg_orders_restore_stock_delete
  BEFORE DELETE ON public.orders
  FOR EACH ROW
  EXECUTE PROCEDURE public.restore_stock_before_order_delete();

-- ─── 7. Rating & review_count produk selalu sinkron dengan reviews ──
CREATE OR REPLACE FUNCTION public.sync_product_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pid UUID := COALESCE(NEW.product_id, OLD.product_id);
BEGIN
  UPDATE public.products p
  SET review_count = (SELECT count(*) FROM public.reviews r WHERE r.product_id = v_pid),
      rating = COALESCE((SELECT round(avg(r.rating)::numeric, 2) FROM public.reviews r WHERE r.product_id = v_pid), 0)
  WHERE p.id = v_pid;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_sync_rating ON public.reviews;
CREATE TRIGGER trg_reviews_sync_rating
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE PROCEDURE public.sync_product_rating();

NOTIFY pgrst, 'reload schema';
