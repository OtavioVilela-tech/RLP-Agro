-- =============================================================================
-- RLP AGRO — Migration 0002: Triggers, Funções Transacionais e Políticas RLS
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Trigger de criação automática de perfil e aceite de convites no cadastro
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_inv record;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'produtor'), '@', 1)
  );

  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, v_full_name, COALESCE(NEW.email, ''))
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;

  -- Aceita convites pendentes para este e-mail automaticamente
  FOR v_inv IN
    SELECT * FROM public.farm_invitations
    WHERE lower(email) = lower(COALESCE(NEW.email, ''))
      AND status = 'pending'
  LOOP
    INSERT INTO public.farm_members (farm_id, user_id, role, permissions, status)
    VALUES (v_inv.farm_id, NEW.id, v_inv.role, v_inv.permissions, 'active')
    ON CONFLICT (farm_id, user_id) DO NOTHING;

    UPDATE public.farm_invitations
    SET status = 'accepted'
    WHERE id = v_inv.id;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. Funções auxiliares de autorização e isolamento multi-tenant (SECURITY DEFINER)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_farm_member(p_farm_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.farm_members fm
    WHERE fm.farm_id = p_farm_id
      AND fm.user_id = auth.uid()
      AND fm.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_farm_role(p_farm_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT fm.role
  FROM public.farm_members fm
  WHERE fm.farm_id = p_farm_id
    AND fm.user_id = auth.uid()
    AND fm.status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_farm_permission(p_farm_id uuid, p_perm text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_member record;
BEGIN
  SELECT role, permissions, status
  INTO v_member
  FROM public.farm_members
  WHERE farm_id = p_farm_id
    AND user_id = auth.uid()
    AND status = 'active'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_member.role = 'owner' THEN
    RETURN true;
  END IF;

  RETURN COALESCE((v_member.permissions ->> p_perm)::boolean, false);
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. RPC Transacional: Criar Propriedade + Membro Proprietário + Categorias Padrão
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_farm_with_owner(
  p_name text,
  p_document text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_state text DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_total_area numeric DEFAULT 0,
  p_productive_area numeric DEFAULT 0,
  p_other_areas numeric DEFAULT 0
)
RETURNS public.farms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_farm public.farms;
  v_owner_perms jsonb;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  -- Garante que o perfil existe caso o trigger ainda não tenha rodado
  INSERT INTO public.profiles (id, full_name, email)
  SELECT
    u.id,
    COALESCE(NULLIF(trim(u.raw_user_meta_data ->> 'full_name'), ''), split_part(COALESCE(u.email, 'produtor'), '@', 1)),
    COALESCE(u.email, '')
  FROM auth.users u
  WHERE u.id = v_user_id
  ON CONFLICT (id) DO NOTHING;

  v_owner_perms := '{
    "view_dashboard": true,
    "manage_property": true,
    "manage_plots": true,
    "manage_production": true,
    "view_financial": true,
    "manage_financial": true,
    "view_costs": true,
    "manage_inventory": true,
    "manage_team": true,
    "view_reports": true,
    "manage_settings": true
  }'::jsonb;

  INSERT INTO public.farms (
    owner_id, name, document, city, state, address,
    total_area, productive_area, other_areas
  )
  VALUES (
    v_user_id,
    trim(p_name),
    NULLIF(trim(COALESCE(p_document, '')), ''),
    NULLIF(trim(COALESCE(p_city, '')), ''),
    NULLIF(trim(COALESCE(p_state, '')), ''),
    NULLIF(trim(COALESCE(p_address, '')), ''),
    COALESCE(p_total_area, 0),
    COALESCE(p_productive_area, 0),
    COALESCE(p_other_areas, 0)
  )
  RETURNING * INTO v_farm;

  INSERT INTO public.farm_members (farm_id, user_id, role, permissions, status)
  VALUES (v_farm.id, v_user_id, 'owner', v_owner_perms, 'active');

  -- Categorias financeiras padrão para cafeicultura
  INSERT INTO public.financial_categories (farm_id, name, type, is_system)
  VALUES
    (v_farm.id, 'Adubação', 'expense', true),
    (v_farm.id, 'Defensivos', 'expense', true),
    (v_farm.id, 'Combustível', 'expense', true),
    (v_farm.id, 'Energia elétrica', 'expense', true),
    (v_farm.id, 'Mão de obra', 'expense', true),
    (v_farm.id, 'Manutenção de máquinas', 'expense', true),
    (v_farm.id, 'Colheita', 'expense', true),
    (v_farm.id, 'Transporte', 'expense', true),
    (v_farm.id, 'Beneficiamento', 'expense', true),
    (v_farm.id, 'Impostos', 'expense', true),
    (v_farm.id, 'Despesas administrativas', 'expense', true),
    (v_farm.id, 'Outras despesas', 'expense', true),
    (v_farm.id, 'Venda de café', 'income', true),
    (v_farm.id, 'Venda de subprodutos', 'income', true),
    (v_farm.id, 'Venda de animais', 'income', true),
    (v_farm.id, 'Prestação de serviços', 'income', true),
    (v_farm.id, 'Outras receitas', 'income', true)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.audit_logs (farm_id, user_id, action, table_name, record_id, new_data)
  VALUES (v_farm.id, v_user_id, 'CREATE_FARM', 'farms', v_farm.id, to_jsonb(v_farm));

  RETURN v_farm;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. Habilitar RLS em todas as tabelas
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farm_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farm_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvest_plots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agricultural_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_inputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvest_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coffee_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processing_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 5. Políticas RLS
-- -----------------------------------------------------------------------------

-- PROFILES: usuário vê o próprio perfil e perfis de colegas da mesma fazenda
DROP POLICY IF EXISTS "profiles_select_self_or_teammate" ON public.profiles;
CREATE POLICY "profiles_select_self_or_teammate" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.farm_members fm_self
      JOIN public.farm_members fm_other ON fm_self.farm_id = fm_other.farm_id
      WHERE fm_self.user_id = auth.uid()
        AND fm_self.status = 'active'
        AND fm_other.user_id = profiles.id
    )
  );

DROP POLICY IF EXISTS "profiles_update_self" ON public.profiles;
CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- FARMS
DROP POLICY IF EXISTS "farms_select_member" ON public.farms;
CREATE POLICY "farms_select_member" ON public.farms
  FOR SELECT USING (public.is_farm_member(id));

DROP POLICY IF EXISTS "farms_insert_owner" ON public.farms;
CREATE POLICY "farms_insert_owner" ON public.farms
  FOR INSERT WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "farms_update_authorized" ON public.farms;
CREATE POLICY "farms_update_authorized" ON public.farms
  FOR UPDATE USING (
    public.get_farm_role(id) = 'owner'
    OR public.has_farm_permission(id, 'manage_property')
  )
  WITH CHECK (
    public.get_farm_role(id) = 'owner'
    OR public.has_farm_permission(id, 'manage_property')
  );

-- FARM_MEMBERS
DROP POLICY IF EXISTS "farm_members_select_member" ON public.farm_members;
CREATE POLICY "farm_members_select_member" ON public.farm_members
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "farm_members_manage_authorized" ON public.farm_members;
CREATE POLICY "farm_members_manage_authorized" ON public.farm_members
  FOR ALL USING (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_team')
  )
  WITH CHECK (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_team')
  );

-- FARM_INVITATIONS
DROP POLICY IF EXISTS "farm_invitations_select_member" ON public.farm_invitations;
CREATE POLICY "farm_invitations_select_member" ON public.farm_invitations
  FOR SELECT USING (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_team')
  );

DROP POLICY IF EXISTS "farm_invitations_manage_authorized" ON public.farm_invitations;
CREATE POLICY "farm_invitations_manage_authorized" ON public.farm_invitations
  FOR ALL USING (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_team')
  )
  WITH CHECK (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_team')
  );

-- PLOTS (Talhões)
DROP POLICY IF EXISTS "plots_select_member" ON public.plots;
CREATE POLICY "plots_select_member" ON public.plots
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "plots_write_authorized" ON public.plots;
CREATE POLICY "plots_write_authorized" ON public.plots
  FOR ALL USING (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_plots')
  )
  WITH CHECK (
    public.get_farm_role(farm_id) = 'owner'
    OR public.has_farm_permission(farm_id, 'manage_plots')
  );

-- HARVESTS & HARVEST_PLOTS
DROP POLICY IF EXISTS "harvests_select_member" ON public.harvests;
CREATE POLICY "harvests_select_member" ON public.harvests
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "harvests_write_authorized" ON public.harvests;
CREATE POLICY "harvests_write_authorized" ON public.harvests
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_production'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_production'));

DROP POLICY IF EXISTS "harvest_plots_select_member" ON public.harvest_plots;
CREATE POLICY "harvest_plots_select_member" ON public.harvest_plots
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "harvest_plots_write_authorized" ON public.harvest_plots;
CREATE POLICY "harvest_plots_write_authorized" ON public.harvest_plots
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_production'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_production'));

-- PRODUCTION RECORDS (Funcionários autorizados e gestão podem registrar atividades e colheitas)
DROP POLICY IF EXISTS "activities_select_member" ON public.agricultural_activities;
CREATE POLICY "activities_select_member" ON public.agricultural_activities
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "activities_write_member" ON public.agricultural_activities;
CREATE POLICY "activities_write_member" ON public.agricultural_activities
  FOR INSERT WITH CHECK (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "activities_update_authorized" ON public.agricultural_activities;
CREATE POLICY "activities_update_authorized" ON public.agricultural_activities
  FOR UPDATE USING (public.has_farm_permission(farm_id, 'manage_production'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_production'));

DROP POLICY IF EXISTS "activity_inputs_select_member" ON public.activity_inputs;
CREATE POLICY "activity_inputs_select_member" ON public.activity_inputs
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "activity_inputs_insert_member" ON public.activity_inputs;
CREATE POLICY "activity_inputs_insert_member" ON public.activity_inputs
  FOR INSERT WITH CHECK (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "harvest_records_select_member" ON public.harvest_records;
CREATE POLICY "harvest_records_select_member" ON public.harvest_records
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "harvest_records_insert_member" ON public.harvest_records;
CREATE POLICY "harvest_records_insert_member" ON public.harvest_records
  FOR INSERT WITH CHECK (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "coffee_lots_select_member" ON public.coffee_lots;
CREATE POLICY "coffee_lots_select_member" ON public.coffee_lots
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "coffee_lots_write_authorized" ON public.coffee_lots;
CREATE POLICY "coffee_lots_write_authorized" ON public.coffee_lots
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_production'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_production'));

DROP POLICY IF EXISTS "processing_records_select_member" ON public.processing_records;
CREATE POLICY "processing_records_select_member" ON public.processing_records
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "processing_records_write_authorized" ON public.processing_records;
CREATE POLICY "processing_records_write_authorized" ON public.processing_records
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_production'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_production'));

-- FINANCEIRO (Protegido por permissão explícita: funcionários não veem sem autorização)
DROP POLICY IF EXISTS "financial_categories_select" ON public.financial_categories;
CREATE POLICY "financial_categories_select" ON public.financial_categories
  FOR SELECT USING (
    public.has_farm_permission(farm_id, 'view_financial')
    OR public.has_farm_permission(farm_id, 'manage_financial')
  );

DROP POLICY IF EXISTS "financial_categories_write" ON public.financial_categories;
CREATE POLICY "financial_categories_write" ON public.financial_categories
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_financial'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_financial'));

DROP POLICY IF EXISTS "suppliers_customers_select" ON public.suppliers_customers;
CREATE POLICY "suppliers_customers_select" ON public.suppliers_customers
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "suppliers_customers_write" ON public.suppliers_customers;
CREATE POLICY "suppliers_customers_write" ON public.suppliers_customers
  FOR ALL USING (
    public.has_farm_permission(farm_id, 'manage_financial')
    OR public.has_farm_permission(farm_id, 'manage_inventory')
  )
  WITH CHECK (
    public.has_farm_permission(farm_id, 'manage_financial')
    OR public.has_farm_permission(farm_id, 'manage_inventory')
  );

DROP POLICY IF EXISTS "financial_transactions_select" ON public.financial_transactions;
CREATE POLICY "financial_transactions_select" ON public.financial_transactions
  FOR SELECT USING (
    public.has_farm_permission(farm_id, 'view_financial')
    OR public.has_farm_permission(farm_id, 'manage_financial')
  );

DROP POLICY IF EXISTS "financial_transactions_write" ON public.financial_transactions;
CREATE POLICY "financial_transactions_write" ON public.financial_transactions
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_financial'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_financial'));

-- ESTOQUE
DROP POLICY IF EXISTS "inventory_items_select" ON public.inventory_items;
CREATE POLICY "inventory_items_select" ON public.inventory_items
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "inventory_items_write" ON public.inventory_items;
CREATE POLICY "inventory_items_write" ON public.inventory_items
  FOR ALL USING (public.has_farm_permission(farm_id, 'manage_inventory'))
  WITH CHECK (public.has_farm_permission(farm_id, 'manage_inventory'));

DROP POLICY IF EXISTS "inventory_movements_select" ON public.inventory_movements;
CREATE POLICY "inventory_movements_select" ON public.inventory_movements
  FOR SELECT USING (public.is_farm_member(farm_id));

DROP POLICY IF EXISTS "inventory_movements_insert" ON public.inventory_movements;
CREATE POLICY "inventory_movements_insert" ON public.inventory_movements
  FOR INSERT WITH CHECK (public.is_farm_member(farm_id));

-- AUDIT LOGS
DROP POLICY IF EXISTS "audit_logs_select_authorized" ON public.audit_logs;
CREATE POLICY "audit_logs_select_authorized" ON public.audit_logs
  FOR SELECT USING (
    public.get_farm_role(farm_id) IN ('owner', 'admin')
    OR public.has_farm_permission(farm_id, 'manage_team')
  );

DROP POLICY IF EXISTS "audit_logs_insert_member" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_member" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_farm_member(farm_id));
