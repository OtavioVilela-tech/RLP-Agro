-- =============================================================================
-- RLP AGRO — Migration 0006: Limite de concessão de permissões + convites expiram
-- -----------------------------------------------------------------------------
-- Achados do differential-review (Trail of Bits), 2026-12-21:
--
-- F1: quem tinha "manage_team" podia gravar QUALQUER permissão em outra conta
--     (ex.: uma segunda conta dele mesmo) e assim chegar ao financeiro, às
--     configurações e até se autopromover via essa segunda conta.
--     Regra nova, para quem NÃO é proprietário:
--       * só gerencia vínculos e convites de FUNCIONÁRIOS (role 'employee');
--       * só concede permissões que ele próprio tem;
--       * nunca concede "manage_team".
--     Administradores e "manage_team" passam a ser concedidos só pelo dono.
--     Desativar (inactive) / revogar continua possível sem essa checagem,
--     pois vínculo inativo e convite revogado não dão acesso a nada.
--
-- F2: convites pendentes não expiravam. Agora expiram em 14 dias.
--
-- F3: comentário incorreto em protect_farm_sensitive_fields — auth.uid() NÃO
--     é nulo dentro de RPC SECURITY DEFINER (vem do JWT da requisição).
--     A futura RPC de transferência de titularidade deve ligar a flag de
--     transação  set_config('rlp.allow_owner_change', 'on', true).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Funções de checagem (schema private, fora da API)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.can_manage_member(p_farm_id uuid, p_target_role text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF private.get_farm_role(p_farm_id) = 'owner' THEN
    RETURN true;
  END IF;

  RETURN private.has_farm_permission(p_farm_id, 'manage_team')
     AND p_target_role = 'employee';
END;
$$;

CREATE OR REPLACE FUNCTION private.can_grant(p_farm_id uuid, p_role text, p_perms jsonb)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_key text;
  v_value text;
BEGIN
  IF private.get_farm_role(p_farm_id) = 'owner' THEN
    RETURN true;
  END IF;

  IF NOT private.can_manage_member(p_farm_id, p_role) THEN
    RETURN false;
  END IF;

  IF p_perms IS NULL OR jsonb_typeof(p_perms) <> 'object' THEN
    RETURN p_perms IS NULL;
  END IF;

  FOR v_key, v_value IN SELECT key, value FROM jsonb_each_text(p_perms)
  LOOP
    -- Mesmos valores que has_farm_permission() trata como verdadeiro (::boolean)
    IF lower(trim(COALESCE(v_value, ''))) IN ('t', 'true', 'y', 'yes', 'on', '1') THEN
      IF v_key = 'manage_team' THEN
        RETURN false;
      END IF;
      IF NOT private.has_farm_permission(p_farm_id, v_key) THEN
        RETURN false;
      END IF;
    END IF;
  END LOOP;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION private.can_manage_member(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.can_grant(uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_manage_member(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_grant(uuid, text, jsonb) TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. FARM_MEMBERS
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "farm_members_insert_authorized" ON public.farm_members;
CREATE POLICY "farm_members_insert_authorized" ON public.farm_members
  FOR INSERT TO authenticated
  WITH CHECK (
    role <> 'owner'
    AND user_id <> (SELECT auth.uid())
    AND private.can_grant(farm_id, role, permissions)
  );

DROP POLICY IF EXISTS "farm_members_update_authorized" ON public.farm_members;
CREATE POLICY "farm_members_update_authorized" ON public.farm_members
  FOR UPDATE TO authenticated
  USING (
    role <> 'owner'
    AND user_id <> (SELECT auth.uid())
    AND private.can_manage_member(farm_id, role)
  )
  WITH CHECK (
    role <> 'owner'
    AND user_id <> (SELECT auth.uid())
    AND private.can_manage_member(farm_id, role)
    AND (status = 'inactive' OR private.can_grant(farm_id, role, permissions))
  );

DROP POLICY IF EXISTS "farm_members_delete_authorized" ON public.farm_members;
CREATE POLICY "farm_members_delete_authorized" ON public.farm_members
  FOR DELETE TO authenticated
  USING (
    role <> 'owner'
    AND user_id <> (SELECT auth.uid())
    AND private.can_manage_member(farm_id, role)
  );

-- -----------------------------------------------------------------------------
-- 3. FARM_INVITATIONS — política FOR ALL separada por operação + expiração
-- -----------------------------------------------------------------------------
ALTER TABLE public.farm_invitations
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days');

-- Reenvio de convite (volta para 'pending') renova o prazo automaticamente
CREATE OR REPLACE FUNCTION private.refresh_invitation_expiry()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'pending' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'pending') THEN
    NEW.expires_at := now() + interval '14 days';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.refresh_invitation_expiry() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_farm_invitations_expiry ON public.farm_invitations;
CREATE TRIGGER trg_farm_invitations_expiry
  BEFORE INSERT OR UPDATE ON public.farm_invitations
  FOR EACH ROW EXECUTE FUNCTION private.refresh_invitation_expiry();

DROP POLICY IF EXISTS "farm_invitations_manage_authorized" ON public.farm_invitations;
DROP POLICY IF EXISTS "farm_invitations_insert_authorized" ON public.farm_invitations;
DROP POLICY IF EXISTS "farm_invitations_update_authorized" ON public.farm_invitations;
DROP POLICY IF EXISTS "farm_invitations_delete_authorized" ON public.farm_invitations;

CREATE POLICY "farm_invitations_insert_authorized" ON public.farm_invitations
  FOR INSERT TO authenticated
  WITH CHECK (private.can_grant(farm_id, role, permissions));

CREATE POLICY "farm_invitations_update_authorized" ON public.farm_invitations
  FOR UPDATE TO authenticated
  USING (private.can_manage_member(farm_id, role))
  WITH CHECK (
    private.can_manage_member(farm_id, role)
    AND (status = 'revoked' OR private.can_grant(farm_id, role, permissions))
  );

CREATE POLICY "farm_invitations_delete_authorized" ON public.farm_invitations
  FOR DELETE TO authenticated
  USING (private.can_manage_member(farm_id, role));

-- Aceite ignora convites vencidos
CREATE OR REPLACE FUNCTION private.accept_pending_invitations(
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
      AND expires_at > now()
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

-- -----------------------------------------------------------------------------
-- 4. Titularidade: liberação explícita por flag de transação (F3)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.protect_farm_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Sem JWT na requisição = service role ou conexão direta ao banco (confiáveis).
  -- Atenção: dentro de RPC SECURITY DEFINER chamada pelo app, auth.uid() NÃO é nulo.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Futura RPC de transferência deve executar:
  --   PERFORM set_config('rlp.allow_owner_change', 'on', true);
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
     AND COALESCE(current_setting('rlp.allow_owner_change', true), '') <> 'on' THEN
    RAISE EXCEPTION 'A titularidade da fazenda não pode ser alterada por aqui.';
  END IF;

  IF (NEW.enabled_modules IS DISTINCT FROM OLD.enabled_modules
      OR NEW.primary_activity IS DISTINCT FROM OLD.primary_activity)
     AND NOT private.has_farm_permission(OLD.id, 'manage_settings') THEN
    RAISE EXCEPTION 'Sem permissão para alterar as configurações da fazenda.';
  END IF;

  RETURN NEW;
END;
$$;
