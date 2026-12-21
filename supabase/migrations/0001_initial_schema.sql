-- =============================================================================
-- RLP AGRO — Sistema de Gestão Rural (Cafeicultura e Arquitetura Modular)
-- Migration 0001: Schema Relacional Completo (Fases 1 a 5)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- Função utilitária de updated_at automático
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. Perfis de Usuários (espelhado de auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (lower(email));

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Propriedades Rurais (Farms) — Multi-tenant root
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  name text NOT NULL,
  document text, -- CPF ou CNPJ (opcional)
  city text,
  state text,
  address text,
  total_area numeric(12,4) NOT NULL DEFAULT 0 CHECK (total_area >= 0),
  productive_area numeric(12,4) NOT NULL DEFAULT 0 CHECK (productive_area >= 0),
  other_areas numeric(12,4) NOT NULL DEFAULT 0 CHECK (other_areas >= 0),
  primary_activity text NOT NULL DEFAULT 'cafeicultura',
  enabled_modules jsonb NOT NULL DEFAULT '["cafeicultura"]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_farms_owner_id ON public.farms (owner_id);

CREATE TRIGGER trg_farms_updated_at
  BEFORE UPDATE ON public.farms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Membros da Propriedade e Permissões
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farm_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'employee')),
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (farm_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_farm_members_farm_id ON public.farm_members (farm_id);
CREATE INDEX IF NOT EXISTS idx_farm_members_user_id ON public.farm_members (user_id);

CREATE TRIGGER trg_farm_members_updated_at
  BEFORE UPDATE ON public.farm_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.farm_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text NOT NULL CHECK (role IN ('admin', 'employee')),
  permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
  invited_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (farm_id, email)
);

CREATE INDEX IF NOT EXISTS idx_farm_invitations_email ON public.farm_invitations (lower(email));

-- -----------------------------------------------------------------------------
-- 4. Talhões (Plots)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  name text NOT NULL,
  area_hectares numeric(12,4) NOT NULL CHECK (area_hectares > 0),
  coffee_variety text,
  plant_quantity integer CHECK (plant_quantity IS NULL OR plant_quantity >= 0),
  spacing text,
  planting_year integer CHECK (planting_year IS NULL OR (planting_year >= 1900 AND planting_year <= 2100)),
  cultivation_system text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'formation', 'renovation', 'archived')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_plots_farm_id ON public.plots (farm_id);
CREATE INDEX IF NOT EXISTS idx_plots_farm_status ON public.plots (farm_id, status);

CREATE TRIGGER trg_plots_updated_at
  BEFORE UPDATE ON public.plots
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Safras e Vínculo com Talhões (Fase 2)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.harvests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('planned', 'active', 'closed')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_harvests_farm_id ON public.harvests (farm_id);

CREATE TRIGGER trg_harvests_updated_at
  BEFORE UPDATE ON public.harvests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.harvest_plots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  harvest_id uuid NOT NULL REFERENCES public.harvests(id) ON DELETE CASCADE,
  plot_id uuid NOT NULL REFERENCES public.plots(id) ON DELETE CASCADE,
  UNIQUE (harvest_id, plot_id)
);

CREATE INDEX IF NOT EXISTS idx_harvest_plots_farm_id ON public.harvest_plots (farm_id);

-- -----------------------------------------------------------------------------
-- 6. Estoque de Insumos (Fase 5 — referenciado por atividades)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('fertilizantes', 'defensivos', 'sementes_mudas', 'combustiveis', 'materiais', 'outros')),
  unit text NOT NULL,
  current_quantity numeric(14,4) NOT NULL DEFAULT 0,
  minimum_quantity numeric(14,4) NOT NULL DEFAULT 0,
  average_unit_cost numeric(14,4) NOT NULL DEFAULT 0,
  supplier_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_items_farm_id ON public.inventory_items (farm_id);

CREATE TRIGGER trg_inventory_items_updated_at
  BEFORE UPDATE ON public.inventory_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. Atividades Agrícolas e Insumos Utilizados (Fase 2)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.agricultural_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  plot_id uuid NOT NULL REFERENCES public.plots(id) ON DELETE RESTRICT,
  harvest_id uuid REFERENCES public.harvests(id) ON DELETE SET NULL,
  activity_type text NOT NULL,
  description text,
  activity_date date NOT NULL,
  labor_cost numeric(14,2) NOT NULL DEFAULT 0 CHECK (labor_cost >= 0),
  other_costs numeric(14,2) NOT NULL DEFAULT 0 CHECK (other_costs >= 0),
  responsible_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activities_farm_id ON public.agricultural_activities (farm_id);
CREATE INDEX IF NOT EXISTS idx_activities_plot_id ON public.agricultural_activities (plot_id);
CREATE INDEX IF NOT EXISTS idx_activities_harvest_id ON public.agricultural_activities (harvest_id);

CREATE TABLE IF NOT EXISTS public.activity_inputs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES public.agricultural_activities(id) ON DELETE CASCADE,
  inventory_item_id uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  quantity numeric(14,4) NOT NULL CHECK (quantity > 0),
  unit_cost numeric(14,4) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0)
);

CREATE INDEX IF NOT EXISTS idx_activity_inputs_activity_id ON public.activity_inputs (activity_id);

-- -----------------------------------------------------------------------------
-- 8. Colheitas, Lotes de Café e Beneficiamento (Fase 2)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.harvest_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  plot_id uuid NOT NULL REFERENCES public.plots(id) ON DELETE RESTRICT,
  harvest_id uuid NOT NULL REFERENCES public.harvests(id) ON DELETE RESTRICT,
  harvest_date date NOT NULL,
  quantity numeric(14,4) NOT NULL CHECK (quantity > 0),
  unit text NOT NULL CHECK (unit IN ('litros', 'medidas', 'kg', 'sacas')),
  standardized_kg numeric(14,4),
  coffee_type text NOT NULL,
  responsible_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_harvest_records_farm_id ON public.harvest_records (farm_id);
CREATE INDEX IF NOT EXISTS idx_harvest_records_harvest_plot ON public.harvest_records (harvest_id, plot_id);

CREATE TABLE IF NOT EXISTS public.coffee_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  harvest_id uuid NOT NULL REFERENCES public.harvests(id) ON DELETE RESTRICT,
  origin_plot_id uuid REFERENCES public.plots(id) ON DELETE SET NULL,
  lot_code text NOT NULL,
  coffee_type text NOT NULL,
  quantity_kg numeric(14,4) NOT NULL DEFAULT 0 CHECK (quantity_kg >= 0),
  available_quantity_kg numeric(14,4) NOT NULL DEFAULT 0 CHECK (available_quantity_kg >= 0),
  quality text,
  storage_location text,
  status text NOT NULL DEFAULT 'stored' CHECK (status IN ('stored', 'processing', 'partially_sold', 'sold')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (farm_id, lot_code)
);

CREATE INDEX IF NOT EXISTS idx_coffee_lots_farm_id ON public.coffee_lots (farm_id);

CREATE TABLE IF NOT EXISTS public.processing_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  source_lot_id uuid REFERENCES public.coffee_lots(id) ON DELETE SET NULL,
  output_lot_id uuid REFERENCES public.coffee_lots(id) ON DELETE SET NULL,
  processing_date date NOT NULL,
  input_quantity numeric(14,4) NOT NULL CHECK (input_quantity > 0),
  input_unit text NOT NULL,
  output_quantity_kg numeric(14,4) NOT NULL DEFAULT 0 CHECK (output_quantity_kg >= 0),
  losses_kg numeric(14,4) NOT NULL DEFAULT 0 CHECK (losses_kg >= 0),
  conversion_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_processing_records_farm_id ON public.processing_records (farm_id);

-- -----------------------------------------------------------------------------
-- 9. Financeiro, Categorias e Fornecedores/Clientes (Fase 3)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.financial_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('expense', 'income')),
  description text,
  is_system boolean NOT NULL DEFAULT false,
  UNIQUE (farm_id, name, type)
);

CREATE INDEX IF NOT EXISTS idx_financial_categories_farm_id ON public.financial_categories (farm_id);

CREATE TABLE IF NOT EXISTS public.suppliers_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  name text NOT NULL,
  document text,
  contact text,
  type text NOT NULL CHECK (type IN ('supplier', 'customer', 'both')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_suppliers_customers_farm_id ON public.suppliers_customers (farm_id);

CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.financial_categories(id) ON DELETE SET NULL,
  plot_id uuid REFERENCES public.plots(id) ON DELETE SET NULL,
  harvest_id uuid REFERENCES public.harvests(id) ON DELETE SET NULL,
  activity_id uuid REFERENCES public.agricultural_activities(id) ON DELETE SET NULL,
  supplier_customer_id uuid REFERENCES public.suppliers_customers(id) ON DELETE SET NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('payable', 'receivable')),
  description text NOT NULL,
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  competence_date date NOT NULL,
  due_date date NOT NULL,
  settlement_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'received', 'overdue', 'cancelled')),
  payment_method text,
  supplier_or_customer text,
  receipt_url text,
  cost_center text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_transactions_farm_id ON public.financial_transactions (farm_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_dates ON public.financial_transactions (farm_id, competence_date, due_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_financial_transactions_unique_activity
  ON public.financial_transactions (activity_id)
  WHERE activity_id IS NOT NULL;

-- -----------------------------------------------------------------------------
-- 10. Movimentações de Estoque (Fase 5)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  movement_type text NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment', 'activity_consumption')),
  quantity numeric(14,4) NOT NULL,
  unit_cost numeric(14,4) NOT NULL DEFAULT 0,
  movement_date timestamptz NOT NULL DEFAULT now(),
  plot_id uuid REFERENCES public.plots(id) ON DELETE SET NULL,
  activity_id uuid REFERENCES public.agricultural_activities(id) ON DELETE SET NULL,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_farm_id ON public.inventory_movements (farm_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_item_id ON public.inventory_movements (item_id);

-- -----------------------------------------------------------------------------
-- 11. Log de Auditoria
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  table_name text NOT NULL,
  record_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_farm_created ON public.audit_logs (farm_id, created_at DESC);
