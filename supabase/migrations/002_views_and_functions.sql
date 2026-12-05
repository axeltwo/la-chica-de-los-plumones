-- La Chica de los Plumones - Vistas y Funciones RPC
-- Migración 002: Vistas materializadas, funciones para transacciones y reportes

-- ============================================
-- VISTA: products_with_details
-- ============================================
CREATE OR REPLACE VIEW products_with_details AS
SELECT
  p.id,
  p.sku,
  p.barcode,
  p.name,
  p.description,
  p.category_id,
  p.brand_id,
  p.cost_price,
  p.sale_price,
  p.wholesale_price,
  p.stock,
  p.min_stock,
  p.max_stock,
  p.unit,
  p.image_url,
  p.is_active,
  p.track_stock,
  p.created_at,
  p.updated_at,
  c.name AS category_name,
  c.color AS category_color,
  b.name AS brand_name,
  CASE
    WHEN p.track_stock = FALSE THEN 'ok'
    WHEN p.stock <= 0 THEN 'out'
    WHEN p.stock <= p.min_stock THEN 'low'
    ELSE 'ok'
  END AS stock_status
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN brands b ON p.brand_id = b.id;

-- ============================================
-- VISTA: sales_summary
-- ============================================
CREATE OR REPLACE VIEW sales_summary AS
SELECT
  s.id,
  s.sale_number,
  s.user_id,
  pr.full_name AS user_name,
  s.customer_name,
  s.subtotal,
  s.discount,
  s.tax,
  s.total,
  pm.name AS payment_method_name,
  s.status,
  s.created_at,
  COUNT(si.id) AS items_count
FROM sales s
LEFT JOIN profiles pr ON s.user_id = pr.id
LEFT JOIN payment_methods pm ON s.payment_method_id = pm.id
LEFT JOIN sale_items si ON s.id = si.sale_id
GROUP BY s.id, s.sale_number, s.user_id, pr.full_name, s.customer_name, s.subtotal, s.discount, s.tax, s.total, pm.name, s.status, s.created_at;

-- ============================================
-- VISTA: purchases_summary
-- ============================================
CREATE OR REPLACE VIEW purchases_summary AS
SELECT
  p.id,
  p.purchase_number,
  p.supplier_id,
  sup.name AS supplier_name,
  p.user_id,
  pr.full_name AS user_name,
  p.subtotal,
  p.discount,
  p.tax,
  p.total,
  p.status,
  p.created_at,
  COUNT(pi.id) AS items_count
FROM purchases p
LEFT JOIN suppliers sup ON p.supplier_id = sup.id
LEFT JOIN profiles pr ON p.user_id = pr.id
LEFT JOIN purchase_items pi ON p.id = pi.purchase_id
GROUP BY p.id, p.purchase_number, p.supplier_id, sup.name, p.user_id, pr.full_name, p.subtotal, p.discount, p.tax, p.total, p.status, p.created_at;

-- ============================================
-- VISTA: daily_sales
-- ============================================
CREATE OR REPLACE VIEW daily_sales AS
SELECT
  DATE(s.created_at) AS date,
  COUNT(s.id) AS sales_count,
  COALESCE(SUM(s.total), 0) AS total_sales,
  COALESCE(SUM(si.quantity * (si.unit_price - si.cost_price)), 0) AS total_profit,
  COALESCE(SUM(si.quantity), 0) AS items_sold
FROM sales s
LEFT JOIN sale_items si ON s.id = si.sale_id
WHERE s.status = 'completed'
GROUP BY DATE(s.created_at)
ORDER BY DATE(s.created_at) DESC;

-- ============================================
-- VISTA: top_products
-- ============================================
CREATE OR REPLACE VIEW top_products AS
SELECT
  si.product_id,
  p.name AS product_name,
  p.sku AS product_sku,
  SUM(si.quantity) AS total_quantity,
  SUM(si.total) AS total_revenue,
  SUM(si.quantity * (si.unit_price - si.cost_price)) AS total_profit
FROM sale_items si
JOIN products p ON si.product_id = p.id
JOIN sales s ON si.sale_id = s.id
WHERE s.status = 'completed'
GROUP BY si.product_id, p.name, p.sku
ORDER BY total_quantity DESC;

-- ============================================
-- FUNCIÓN: get_next_sale_number
-- ============================================
CREATE OR REPLACE FUNCTION get_next_sale_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_year TEXT := TO_CHAR(NOW(), 'YYYY');
  v_month TEXT := TO_CHAR(NOW(), 'MM');
  v_prefix TEXT;
  v_last_number TEXT;
  v_next_num INTEGER;
BEGIN
  v_prefix := 'VTA-' || v_year || v_month || '-';

  SELECT COALESCE(MAX(sale_number), v_prefix || '0000')
  INTO v_last_number
  FROM sales
  WHERE sale_number LIKE v_prefix || '%';

  v_next_num := COALESCE(NULLIF(SUBSTRING(v_last_number FROM v_prefix || '(\d+)$'), '')::INTEGER, 0) + 1;

  RETURN v_prefix || LPAD(v_next_num::TEXT, 4, '0');
END;
$$;

-- ============================================
-- FUNCIÓN: get_next_purchase_number
-- ============================================
CREATE OR REPLACE FUNCTION get_next_purchase_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_year TEXT := TO_CHAR(NOW(), 'YYYY');
  v_month TEXT := TO_CHAR(NOW(), 'MM');
  v_prefix TEXT;
  v_last_number TEXT;
  v_next_num INTEGER;
BEGIN
  v_prefix := 'COM-' || v_year || v_month || '-';

  SELECT COALESCE(MAX(purchase_number), v_prefix || '0000')
  INTO v_last_number
  FROM purchases
  WHERE purchase_number LIKE v_prefix || '%';

  v_next_num := COALESCE(NULLIF(SUBSTRING(v_last_number FROM v_prefix || '(\d+)$'), '')::INTEGER, 0) + 1;

  RETURN v_prefix || LPAD(v_next_num::TEXT, 4, '0');
END;
$$;

-- ============================================
-- FUNCIÓN RPC: create_sale (Transacción atómica)
-- ============================================
CREATE OR REPLACE FUNCTION create_sale(
  p_sale_number TEXT,
  p_user_id UUID,
  p_customer_name TEXT,
  p_customer_document TEXT,
  p_items JSONB,
  p_payment_method_id UUID,
  p_payment_reference TEXT,
  p_discount NUMERIC DEFAULT 0,
  p_tax NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sale_id UUID;
  v_subtotal NUMERIC := 0;
  v_total NUMERIC := 0;
  v_item JSONB;
  v_product_id UUID;
  v_quantity INTEGER;
  v_unit_price NUMERIC;
  v_discount NUMERIC;
  v_cost_price NUMERIC;
  v_item_total NUMERIC;
  v_current_stock INTEGER;
  v_tracks_stock BOOLEAN;
BEGIN
  -- Validar items
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La venta debe tener al menos un producto';
  END IF;

  -- Calcular subtotal y validar stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_unit_price := (v_item->>'unit_price')::NUMERIC;
    v_discount := COALESCE((v_item->>'discount')::NUMERIC, 0);

    -- Obtener precio de costo actual del producto
    SELECT cost_price, stock INTO v_cost_price, v_current_stock
    FROM products WHERE id = v_product_id AND is_active = TRUE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Producto no encontrado o inactivo: %', v_product_id;
    END IF;

    -- Validar stock si el producto lo trackea
    SELECT track_stock, stock INTO v_tracks_stock, v_current_stock
    FROM products WHERE id = v_product_id;
    IF v_tracks_stock AND v_current_stock < v_quantity THEN
      RAISE EXCEPTION 'Stock insuficiente para el producto %', v_product_id;
    END IF;

    v_item_total := (v_unit_price * v_quantity) - v_discount;
    v_subtotal := v_subtotal + v_item_total;
  END LOOP;

  v_total := v_subtotal - p_discount + p_tax;

  -- Crear la venta
  INSERT INTO sales (sale_number, user_id, customer_name, customer_document, subtotal, discount, tax, total, payment_method_id, payment_reference, status, notes)
  VALUES (p_sale_number, p_user_id, p_customer_name, p_customer_document, v_subtotal, p_discount, p_tax, v_total, p_payment_method_id, p_payment_reference, 'completed', p_notes)
  RETURNING id INTO v_sale_id;

  -- Crear items de venta y actualizar stock
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_unit_price := (v_item->>'unit_price')::NUMERIC;
    v_discount := COALESCE((v_item->>'discount')::NUMERIC, 0);

    SELECT cost_price, stock INTO v_cost_price, v_current_stock
    FROM products WHERE id = v_product_id;

    v_item_total := (v_unit_price * v_quantity) - v_discount;

    INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, cost_price, discount, total)
    VALUES (v_sale_id, v_product_id, v_quantity, v_unit_price, v_cost_price, v_discount, v_item_total);

    -- Actualizar stock
    UPDATE products SET stock = stock - v_quantity WHERE id = v_product_id AND track_stock = TRUE;

    -- Registrar movimiento de stock
    INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, unit_cost, reference_type, reference_id, user_id, notes)
    VALUES (
      v_product_id, 'sale', -v_quantity,
      v_current_stock, v_current_stock - v_quantity,
      v_cost_price, 'sale', v_sale_id, p_user_id,
      'Venta #' || p_sale_number
    );
  END LOOP;

  RETURN v_sale_id;
END;
$$;

-- ============================================
-- FUNCIÓN RPC: create_purchase (Transacción atómica)
-- ============================================
CREATE OR REPLACE FUNCTION create_purchase(
  p_purchase_number TEXT,
  p_supplier_id UUID,
  p_user_id UUID,
  p_items JSONB,
  p_payment_method_id UUID,
  p_payment_reference TEXT,
  p_discount NUMERIC DEFAULT 0,
  p_tax NUMERIC DEFAULT 0,
  p_notes TEXT DEFAULT NULL,
  p_expected_date DATE DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_purchase_id UUID;
  v_subtotal NUMERIC := 0;
  v_total NUMERIC := 0;
  v_item JSONB;
  v_product_id UUID;
  v_quantity INTEGER;
  v_unit_cost NUMERIC;
  v_discount NUMERIC;
  v_item_total NUMERIC;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'La compra debe tener al menos un producto';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_unit_cost := (v_item->>'unit_cost')::NUMERIC;
    v_discount := COALESCE((v_item->>'discount')::NUMERIC, 0);

    -- Verificar que el producto existe
    IF NOT EXISTS (SELECT 1 FROM products WHERE id = v_product_id AND is_active = TRUE) THEN
      RAISE EXCEPTION 'Producto no encontrado o inactivo: %', v_product_id;
    END IF;

    v_item_total := (v_unit_cost * v_quantity) - v_discount;
    v_subtotal := v_subtotal + v_item_total;
  END LOOP;

  v_total := v_subtotal - p_discount + p_tax;

  INSERT INTO purchases (purchase_number, supplier_id, user_id, subtotal, discount, tax, total, payment_method_id, payment_reference, status, expected_date, notes)
  VALUES (p_purchase_number, p_supplier_id, p_user_id, v_subtotal, p_discount, p_tax, v_total, p_payment_method_id, p_payment_reference, 'pending', p_expected_date, p_notes)
  RETURNING id INTO v_purchase_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_quantity := (v_item->>'quantity')::INTEGER;
    v_unit_cost := (v_item->>'unit_cost')::NUMERIC;
    v_discount := COALESCE((v_item->>'discount')::NUMERIC, 0);

    v_item_total := (v_unit_cost * v_quantity) - v_discount;

    INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, discount, total)
    VALUES (v_purchase_id, v_product_id, v_quantity, v_unit_cost, v_discount, v_item_total);
  END LOOP;

  RETURN v_purchase_id;
END;
$$;

-- ============================================
-- FUNCIÓN RPC: receive_purchase (Actualiza stock al recibir)
-- ============================================
CREATE OR REPLACE FUNCTION receive_purchase(
  p_purchase_id UUID,
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_item RECORD;
  v_current_stock INTEGER;
  v_new_cost_price NUMERIC;
BEGIN
  -- Verificar que la compra existe y está pendiente
  IF NOT EXISTS (SELECT 1 FROM purchases WHERE id = p_purchase_id AND status = 'pending') THEN
    RAISE EXCEPTION 'Compra no encontrada o no está pendiente de recepción';
  END IF;

  -- Actualizar estado de la compra
  UPDATE purchases SET status = 'received', received_date = NOW() WHERE id = p_purchase_id;

  -- Procesar cada item
  FOR v_item IN SELECT * FROM purchase_items WHERE purchase_id = p_purchase_id
  LOOP
    SELECT stock, cost_price INTO v_current_stock, v_new_cost_price
    FROM products WHERE id = v_item.product_id;

    -- Actualizar stock
    UPDATE products SET stock = stock + v_item.quantity WHERE id = v_item.product_id AND track_stock = TRUE;

    -- Registrar movimiento de stock
    INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, unit_cost, reference_type, reference_id, user_id, notes)
    VALUES (
      v_item.product_id, 'purchase', v_item.quantity,
      v_current_stock, v_current_stock + v_item.quantity,
      v_item.unit_cost, 'purchase', p_purchase_id, p_user_id,
      'Recepción compra'
    );

    -- Actualizar costo del producto (promedio ponderado simple o último costo)
    UPDATE products SET cost_price = v_item.unit_cost WHERE id = v_item.product_id;

    -- Guardar en historial de costos
    INSERT INTO product_cost_history (product_id, cost_price, changed_by, reason)
    VALUES (v_item.product_id, v_item.unit_cost, p_user_id, 'Actualización por compra #' || (SELECT purchase_number FROM purchases WHERE id = p_purchase_id));
  END LOOP;

  RETURN TRUE;
END;
$$;

-- ============================================
-- FUNCIÓN RPC: adjust_stock (Ajuste manual de stock)
-- ============================================
CREATE OR REPLACE FUNCTION adjust_stock(
  p_product_id UUID,
  p_quantity INTEGER,
  p_type stock_movement_type,
  p_user_id UUID,
  p_notes TEXT,
  p_unit_cost NUMERIC,
  p_reference_type TEXT,
  p_reference_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_product_track_stock BOOLEAN;
BEGIN
  SELECT stock, track_stock INTO v_current_stock, v_product_track_stock
  FROM products WHERE id = p_product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no encontrado';
  END IF;

  IF NOT v_product_track_stock AND p_type IN ('entry', 'exit', 'adjustment') THEN
    RAISE EXCEPTION 'El producto no tiene control de stock habilitado';
  END IF;

  v_new_stock := v_current_stock + p_quantity;

  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'El stock no puede ser negativo';
  END IF;

  UPDATE products SET stock = v_new_stock WHERE id = p_product_id AND track_stock = TRUE;

  INSERT INTO stock_movements (product_id, type, quantity, previous_stock, new_stock, unit_cost, reference_type, reference_id, user_id, notes)
  VALUES (p_product_id, p_type, p_quantity, v_current_stock, v_new_stock, p_unit_cost, p_reference_type, p_reference_id, p_user_id, p_notes);

  RETURN TRUE;
END;
$$;

-- ============================================
-- FUNCIÓN RPC: get_dashboard_stats
-- ============================================
CREATE OR REPLACE FUNCTION get_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_today_sales NUMERIC;
  v_month_sales NUMERIC;
  v_today_profit NUMERIC;
  v_month_profit NUMERIC;
  v_products_count INTEGER;
  v_low_stock_count INTEGER;
  v_total_stock INTEGER;
  v_recent_sales JSONB;
BEGIN
  -- Ventas de hoy
  SELECT COALESCE(SUM(total), 0) INTO v_today_sales
  FROM sales WHERE DATE(created_at) = CURRENT_DATE AND status = 'completed';

  -- Ventas del mes
  SELECT COALESCE(SUM(total), 0) INTO v_month_sales
  FROM sales WHERE DATE_TRUNC('month', created_at) = DATE_TRUNC('month', CURRENT_DATE) AND status = 'completed';

  -- Ganancia estimada hoy
  SELECT COALESCE(SUM(si.quantity * (si.unit_price - si.cost_price)), 0) INTO v_today_profit
  FROM sale_items si
  JOIN sales s ON si.sale_id = s.id
  WHERE DATE(s.created_at) = CURRENT_DATE AND s.status = 'completed';

  -- Ganancia estimada mes
  SELECT COALESCE(SUM(si.quantity * (si.unit_price - si.cost_price)), 0) INTO v_month_profit
  FROM sale_items si
  JOIN sales s ON si.sale_id = s.id
  WHERE DATE_TRUNC('month', s.created_at) = DATE_TRUNC('month', CURRENT_DATE) AND s.status = 'completed';

  -- Productos registrados
  SELECT COUNT(*) INTO v_products_count FROM products WHERE is_active = TRUE;

  -- Stock bajo
  SELECT COUNT(*) INTO v_low_stock_count
  FROM products WHERE is_active = TRUE AND track_stock = TRUE AND stock <= min_stock AND stock > 0;

  -- Stock total (unidades)
  SELECT COALESCE(SUM(stock), 0) INTO v_total_stock FROM products WHERE is_active = TRUE AND track_stock = TRUE;

  -- Últimas 5 ventas
  SELECT jsonb_agg(jsonb_build_object(
    'id', s.id,
    'sale_number', s.sale_number,
    'customer_name', s.customer_name,
    'total', s.total,
    'created_at', s.created_at,
    'payment_method', pm.name
  ) ORDER BY s.created_at DESC) INTO v_recent_sales
  FROM sales s
  LEFT JOIN payment_methods pm ON s.payment_method_id = pm.id
  WHERE s.status = 'completed'
  LIMIT 5;

  v_result := jsonb_build_object(
    'today_sales', v_today_sales,
    'month_sales', v_month_sales,
    'today_profit', v_today_profit,
    'month_profit', v_month_profit,
    'products_count', v_products_count,
    'low_stock_count', v_low_stock_count,
    'total_stock', v_total_stock,
    'recent_sales', COALESCE(v_recent_sales, '[]'::jsonb)
  );

  RETURN v_result;
END;
$$;

-- ============================================
-- FUNCIÓN RPC: get_sales_report
-- ============================================
CREATE OR REPLACE FUNCTION get_sales_report(
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_daily JSONB;
  v_by_payment JSONB;
  v_by_user JSONB;
BEGIN
  -- Ventas diarias
  SELECT jsonb_agg(jsonb_build_object(
    'date', ds.date,
    'sales_count', ds.sales_count,
    'total_sales', ds.total_sales,
    'total_profit', ds.total_profit,
    'items_sold', ds.items_sold
  ) ORDER BY ds.date) INTO v_daily
  FROM daily_sales ds
  WHERE ds.date BETWEEN p_start_date AND p_end_date;

  -- Por método de pago
  SELECT jsonb_agg(jsonb_build_object(
    'payment_method', pm.name,
    'count', COUNT(s.id),
    'total', COALESCE(SUM(s.total), 0)
  ) ORDER BY COUNT(s.id) DESC) INTO v_by_payment
  FROM sales s
  JOIN payment_methods pm ON s.payment_method_id = pm.id
  WHERE DATE(s.created_at) BETWEEN p_start_date AND p_end_date
  AND s.status = 'completed'
  GROUP BY pm.name;

  -- Por vendedor
  SELECT jsonb_agg(jsonb_build_object(
    'user_name', pr.full_name,
    'count', COUNT(s.id),
    'total', COALESCE(SUM(s.total), 0)
  ) ORDER BY COUNT(s.id) DESC) INTO v_by_user
  FROM sales s
  JOIN profiles pr ON s.user_id = pr.id
  WHERE DATE(s.created_at) BETWEEN p_start_date AND p_end_date
  AND s.status = 'completed'
  GROUP BY pr.full_name;

  v_result := jsonb_build_object(
    'daily', COALESCE(v_daily, '[]'::jsonb),
    'by_payment_method', COALESCE(v_by_payment, '[]'::jsonb),
    'by_user', COALESCE(v_by_user, '[]'::jsonb)
  );

  RETURN v_result;
END;
$$;

-- ============================================
-- FUNCIÓN RPC: get_top_products
-- ============================================
CREATE OR REPLACE FUNCTION get_top_products(
  p_start_date DATE,
  p_end_date DATE,
  p_limit INTEGER DEFAULT 10
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT jsonb_agg(jsonb_build_object(
    'product_id', tp.product_id,
    'product_name', tp.product_name,
    'product_sku', tp.product_sku,
    'total_quantity', tp.total_quantity,
    'total_revenue', tp.total_revenue,
    'total_profit', tp.total_profit
  ) ORDER BY tp.total_quantity DESC) INTO v_result
  FROM (
    SELECT
      si.product_id,
      p.name AS product_name,
      p.sku AS product_sku,
      SUM(si.quantity) AS total_quantity,
      SUM(si.total) AS total_revenue,
      SUM(si.quantity * (si.unit_price - si.cost_price)) AS total_profit
    FROM sale_items si
    JOIN products p ON si.product_id = p.id
    JOIN sales s ON si.sale_id = s.id
    WHERE DATE(s.created_at) BETWEEN p_start_date AND p_end_date
    AND s.status = 'completed'
    GROUP BY si.product_id, p.name, p.sku
    ORDER BY total_quantity DESC
    LIMIT p_limit
  ) tp;

  RETURN COALESCE(v_result, '[]'::jsonb);
END;
$$;