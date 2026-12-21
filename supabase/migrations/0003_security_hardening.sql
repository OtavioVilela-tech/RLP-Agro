-- =============================================================================
-- RLP AGRO — Migration 0003: Endurecimento de segurança
-- -----------------------------------------------------------------------------
-- Corrige falhas encontradas na revisão de 2026-12-21:
--   1. Escalada de privilégio em farm_members (admin virando proprietário,
--      alterando a própria permissão ou removendo o dono).
--   2. Convites aceitos antes da confirmação do e-mail.
--   3. Registros de auditoria e de campo gravados em nome de outra pessoa.
--   4. Campos sensíveis de farms (owner_id, módulos) editáveis por quem só
--      tem permissão de "gerenciar propriedade".
--   5. Endurecimento geral: search_path fixo, EXECUTE revogado de anon,
--      fornecedores/clientes (CPF/CNPJ) visíveis só a quem precisa.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. search_path fixo na função utilitária (evita sequestro de funções)
-- -----------------------------------------------------------------------------
ALTER FUNCTION public.set_updated_at() SET search_path = '';

-- -----------------------------------------------------------------------------
-- 1. FARM_MEMBERS — sem escalada de privilégio
-- -----------------------------------------------------------------------------
-- Regras (para quem não é o sistema):
--   * ninguém cria, altera ou remove a linha do proprietário pela API;
--   * ninguém cria um segundo proprietário (transferência será via RPC própria);
--   * quem gerencia a equipe não altera a PRÓPRIA linha (sem autopromoção);
--   * farm_id e user_id de uma linha nunca mudam.
-- A criação do proprietário continua acontecendo em create_farm_with_owner
-- (SECURITY DEFINER, ignora RLS).

DROP POLICY IF EXISTS "farm_members_manage_authorized" ON public.farm_members;
DROP POLICY IF EXISTS "farm_members_insert_authorized" ON public.farm_members;
DROP POLICY IF EXISTS "farm_members_update_authorized" ON public.farm_members;
DROP POLICY IF EXISTS "farm_members_delete_authorized" ON public.farm_members;

CREATE POLICY "farm_members_insert_authorized" ON public.farm_members
  FOR INSERT WITH CHECK (
    public.has_farm_permission(farm_id, 'manage_team')
    AND role <> 'owner'
    AND user_id <> auth.uid()
  );

CREATE POLICY "farm_members_update_authorized" ON public.farm_members
  FOR UPDATE USING (
    public.has_farm_permission(farm_id, 'manage_team')
    AND role <> 'owner'
    AND user_id <> auth.uid()
  )
  WITH CHECK (
    public.has_farm_permission(farm_id, 'manage_team')
    AND role <> 'owner'
    AND user_id <> auth.uid()
  );

CREATE POLICY "farm_members_delete_authorized" ON public.farm_members
  FOR DELETE USING (
    public.has_farm_permission(farm_id, 'manage_team')
    AND role <> 'owner'
    AND user_id <> auth.uid()
  );

CREATE OR REPLACE FUNCTION public.prevent_member_identity_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.farm_id IS DISTINCT FROM OLD.farm_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Não é permitido alterar a fazenda ou o usuário de um vínculo existente.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_farm_members_identity ON public.farm_members;
CREATE TRIGGER trg_farm_members_identity
  BEFORE UPDATE ON public.farm_members
  FOR EACH ROW EXECUTE FUNCTION public.prevent_member_identity_change();

-- -----------------------------------------------------------------------------
-- 2. FARMS — criação só pela RPC; campos sensíveis protegidos
-- -----------------------------------------------------------------------------
-- Inserção direta criava fazendas "órfãs" (sem vínculo de proprietário).
DROP POLICY IF EXISTS "farms_insert_owner" ON public.farms;

CREATE OR REPLACE FUNCTION public.protect_farm_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Chamadas internas (RPCs SECURITY DEFINER / service role) não têm auth.uid()
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'A titularidade da fazenda não pode ser alterada por aqui.';
  END IF;

  IF (NEW.enabled_modules IS DISTINCT FROM OLD.enabled_modules
      OR NEW.primary_activity IS DISTINCT FROM OLD.primary_activity)
     AND NOT public.has_farm_permission(OLD.id, 'manage_settings') THEN
    RAISE EXCEPTION 'Sem permissão para alterar as configurações da fazenda.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_farms_protect_sensitive ON public.farms;
CREATE TRIGGER trg_farms_protect_sensitive
  BEFORE UPDATE ON public.farms
  FOR EACH ROW EXECUTE FUNCTION public.protect_farm_sensitive_fields();

-- -----------------------------------------------------------------------------
-- 3. CONVITES — aceitos somente após o e-mail ser confirmado
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_pending_invitations(
  p_user_id uuid,
  p_email text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv record;
BEGIN
  IF p_email IS NULL OR p_email = '' THEN
    RETURN;
  END IF;

  FOR v_inv IN
    SELECT * FROM public.farm_invitations
    WHERE lower(email) = lower(p_email)
      AND status = 'pending'
  LOOP
    INSERT INTO public.farm_members (farm_id, user_id, role, permissions, status)
    VALUES (v_inv.farm_id, p_user_id, v_inv.role, v_inv.permissions, 'active')
    ON CONFLICT (farm_id, user_id) DO NOTHING;

    UPDATE public.farm_invitations
    SET status = 'accepted'
    WHERE id = v_inv.id;

    INSERT INTO public.audit_logs (farm_id, user_id, action, table_name, record_id, new_data)
    VALUES (v_inv.farm_id, p_user_id, 'ACCEPT_INVITATION', 'farm_invitations', v_inv.id,
            jsonb_build_object('email', lower(p_email), 'role', v_inv.role));
  END LOOP;
END;
$$;

-- Função interna: não pode ser chamada pela API
REVOKE ALL ON FUNCTION public.accept_pending_invitations(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'produtor'), '@', 1)
  );

  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, left(v_full_name, 120), COALESCE(NEW.email, ''))
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = EXCLUDED.email;

  -- Só aceita convites se o e-mail já nasce confirmado (ex.: login social).
  -- Caso contrário, o aceite acontece em handle_user_email_confirmed.
  IF NEW.email_confirmed_at IS NOT NULL THEN
    PERFORM public.accept_pending_invitations(NEW.id, NEW.email);
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_user_email_confirmed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Mantém o e-mail do perfil sincronizado após troca de e-mail confirmada
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
    SET email = COALESCE(NEW.email, '')
    WHERE id = NEW.id;
  END IF;

  IF NEW.email_confirmed_at IS NOT NULL
     AND (OLD.email_confirmed_at IS NULL OR NEW.email IS DISTINCT FROM OLD.email) THEN
    PERFORM public.accept_pending_invitations(NEW.id, NEW.email);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_email_confirmed
  AFTER UPDATE OF email_confirmed_at, email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_user_email_confirmed();

-- -----------------------------------------------------------------------------
-- 4. AUDITORIA — cada um só registra em seu próprio nome
-- -----------------------------------------------------------------------------
-- (UPDATE e DELETE continuam sem política: ninguém altera ou apaga o histórico)
DROP POLICY IF EXISTS "audit_logs_insert_member" ON public.audit_logs;
CREATE POLICY "audit_logs_insert_member" ON public.audit_logs
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND public.is_farm_member(farm_id)
  );

-- -----------------------------------------------------------------------------
-- 5. REGISTROS DE CAMPO — exigem permissão e autoria verdadeira
-- -----------------------------------------------------------------------------
ALTER TABLE public.agricultural_activities ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.inventory_movements ALTER COLUMN created_by SET DEFAULT auth.uid();

DROP POLICY IF EXISTS "activities_write_member" ON public.agricultural_activities;
CREATE POLICY "activities_write_member" ON public.agricultural_activities
  FOR INSERT WITH CHECK (
    public.has_farm_permission(farm_id, 'manage_production')
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "activity_inputs_insert_member" ON public.activity_inputs;
CREATE POLICY "activity_inputs_insert_member" ON public.activity_inputs
  FOR INSERT WITH CHECK (
    public.has_farm_permission(farm_id, 'manage_production')
  );

DROP POLICY IF EXISTS "harvest_records_insert_member" ON public.harvest_records;
CREATE POLICY "harvest_records_insert_member" ON public.harvest_records
  FOR INSERT WITH CHECK (
    public.has_farm_permission(farm_id, 'manage_production')
  );

DROP POLICY IF EXISTS "inventory_movements_insert" ON public.inventory_movements;
CREATE POLICY "inventory_movements_insert" ON public.inventory_movements
  FOR INSERT WITH CHECK (
    (
      public.has_farm_permission(farm_id, 'manage_inventory')
      OR public.has_farm_permission(farm_id, 'manage_production')
    )
    AND created_by = auth.uid()
  );

-- -----------------------------------------------------------------------------
-- 6. FORNECEDORES / CLIENTES — CPF/CNPJ só para quem precisa
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "suppliers_customers_select" ON public.suppliers_customers;
CREATE POLICY "suppliers_customers_select" ON public.suppliers_customers
  FOR SELECT USING (
    public.has_farm_permission(farm_id, 'view_financial')
    OR public.has_farm_permission(farm_id, 'manage_financial')
    OR public.has_farm_permission(farm_id, 'manage_inventory')
  );

-- -----------------------------------------------------------------------------
-- 7. RPC de criação de fazenda: só usuários logados, com validação de entrada
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.create_farm_with_owner(text, text, text, text, text, numeric, numeric, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_farm_with_owner(text, text, text, text, text, numeric, numeric, numeric) TO authenticated;

ALTER TABLE public.farms
  ADD CONSTRAINT farms_name_length CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  ADD CONSTRAINT farms_state_length CHECK (state IS NULL OR char_length(state) <= 2);

ALTER TABLE public.farm_invitations
  ADD CONSTRAINT farm_invitations_email_format CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
