-- La Chica de los Plumones - Políticas RLS (Row Level Security)
-- Migración 003: Habilitar RLS y crear políticas de acceso

-- ============================================
-- HABILITAR RLS EN TODAS LAS TABLAS
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_cost_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;

-- ============================================
-- FUNCIÓN AUXILIAR PARA VERIFICAR ROL ADMIN
-- ============================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin');
END;
$$;

-- ============================================
-- POLÍTICAS: profiles
-- ============================================
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE USING (public.is_admin());

-- ============================================
-- POLÍTICAS: business_settings
-- ============================================
CREATE POLICY "Authenticated users can view business settings" ON business_settings
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage business settings" ON business_settings
  FOR ALL USING (public.is_admin());

-- ============================================
-- POLÍTICAS: categories
-- ============================================
CREATE POLICY "Anyone can view active categories" ON categories
  FOR SELECT USING (is_active = TRUE OR auth.role() = 'authenticated');

CREATE POLICY "Admins can manage categories" ON categories
  FOR ALL USING (public.is_admin());

-- ============================================
-- POLÍTICAS: brands
-- ============================================
CREATE POLICY "Anyone can view active brands" ON brands
  FOR SELECT USING (is_active = TRUE OR auth.role() = 'authenticated');

CREATE POLICY "Admins can manage brands" ON brands
  FOR ALL USING (public.is_admin());

-- ============================================
-- POLÍTICAS: suppliers
-- ============================================
CREATE POLICY "Authenticated users can view suppliers" ON suppliers
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage suppliers" ON suppliers
  FOR ALL USING (public.is_admin());

-- ============================================
-- POLÍTICAS: products
-- ============================================
CREATE POLICY "Authenticated users can view active products" ON products
  FOR SELECT USING (is_active = TRUE AND auth.role() = 'authenticated');

CREATE POLICY "Admins can view all products" ON products
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Authenticated users can create products" ON products
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update products" ON products
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can delete products" ON products
  FOR DELETE USING (public.is_admin());

-- ============================================
-- POLÍTICAS: product_cost_history
-- ============================================
CREATE POLICY "Authenticated users can view cost history" ON product_cost_history
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert cost history" ON product_cost_history
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- POLÍTICAS: payment_methods
-- ============================================
CREATE POLICY "Anyone can view active payment methods" ON payment_methods
  FOR SELECT USING (is_active = TRUE OR auth.role() = 'authenticated');

CREATE POLICY "Admins can manage payment methods" ON payment_methods
  FOR ALL USING (public.is_admin());

-- ============================================
-- POLÍTICAS: sales
-- ============================================
CREATE POLICY "Users can view own sales" ON sales
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all sales" ON sales
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Authenticated users can create sales" ON sales
  FOR INSERT WITH CHECK (user_id = auth.uid() AND auth.role() = 'authenticated');

CREATE POLICY "Admins can update sales" ON sales
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "Admins can delete sales" ON sales
  FOR DELETE USING (public.is_admin());

-- ============================================
-- POLÍTICAS: sale_items
-- ============================================
CREATE POLICY "Users can view own sale items" ON sale_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM sales WHERE id = sale_id AND user_id = auth.uid())
  );

CREATE POLICY "Admins can view all sale items" ON sale_items
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Authenticated users can insert sale items" ON sale_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM sales WHERE id = sale_id AND user_id = auth.uid())
  );

-- ============================================
-- POLÍTICAS: purchases
-- ============================================
CREATE POLICY "Users can view own purchases" ON purchases
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all purchases" ON purchases
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Authenticated users can create purchases" ON purchases
  FOR INSERT WITH CHECK (user_id = auth.uid() AND auth.role() = 'authenticated');

CREATE POLICY "Users can update own purchases" ON purchases
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Admins can update all purchases" ON purchases
  FOR UPDATE USING (public.is_admin());

-- ============================================
-- POLÍTICAS: purchase_items
-- ============================================
CREATE POLICY "Users can view own purchase items" ON purchase_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM purchases WHERE id = purchase_id AND user_id = auth.uid())
  );

CREATE POLICY "Admins can view all purchase items" ON purchase_items
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Authenticated users can insert purchase items" ON purchase_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM purchases WHERE id = purchase_id AND user_id = auth.uid())
  );

-- ============================================
-- POLÍTICAS: stock_movements
-- ============================================
CREATE POLICY "Users can view own stock movements" ON stock_movements
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all stock movements" ON stock_movements
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Authenticated users can insert stock movements" ON stock_movements
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ============================================
-- TRIGGER PARA CREAR PERFIL AUTOMÁTICAMENTE AL REGISTRARSE
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'vendedor'::public.user_role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- CONCEDER PERMISOS A ROLES
-- ============================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;