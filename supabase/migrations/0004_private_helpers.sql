-- =============================================================================
-- RLP AGRO — Migration 0004: Funções internas fora da API pública
-- -----------------------------------------------------------------------------
-- O Supabase expõe o schema "public" via REST (/rest/v1/rpc/...). Funções de
-- checagem de permissão e funções de trigger não devem ser chamáveis por lá.
-- Elas vão para o schema "private" (não exposto). As políticas RLS e os
-- triggers referenciam funções pelo OID, então continuam funcionando.
--
-- A partir daqui, novas políticas devem usar:
--   private.is_farm_member(...), private.get_farm_role(...),
--   private.has_farm_permission(...)
--
-- Única função pública intencional: public.create_farm_with_owner
-- (usada pelo onboarding; exige usuário autenticado).
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;

-- Helpers usados nas políticas RLS (precisam de EXECUTE para quem consulta)
ALTER FUNCTION public.is_farm_member(uuid) SET SCHEMA private;
ALTER FUNCTION public.get_farm_role(uuid) SET SCHEMA private;
ALTER FUNCTION public.has_farm_permission(uuid, text) SET SCHEMA private;

-- Funções de trigger / internas
ALTER FUNCTION public.handle_new_user() SET SCHEMA private;
ALTER FUNCTION public.handle_user_email_confirmed() SET SCHEMA private;
ALTER FUNCTION public.accept_pending_invitations(uuid, text) SET SCHEMA private;
ALTER FUNCTION public.prevent_member_identity_change() SET SCHEMA private;
ALTER FUNCTION public.protect_farm_sensitive_fields() SET SCHEMA private;

REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.handle_user_email_confirmed() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.accept_pending_invitations(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.prevent_member_identity_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.protect_farm_sensitive_fields() FROM PUBLIC, anon, authenticated;

-- Corpos que chamavam funções pelo nome antigo (public.*) precisam ser atualizados
CREATE OR REPLACE FUNCTION private.handle_new_user()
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

  IF NEW.email_confirmed_at IS NOT NULL THEN
    PERFORM private.accept_pending_invitations(NEW.id, NEW.email);
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.handle_user_email_confirmed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
    SET email = COALESCE(NEW.email, '')
    WHERE id = NEW.id;
  END IF;

  IF NEW.email_confirmed_at IS NOT NULL
     AND (OLD.email_confirmed_at IS NULL OR NEW.email IS DISTINCT FROM OLD.email) THEN
    PERFORM private.accept_pending_invitations(NEW.id, NEW.email);
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.protect_farm_sensitive_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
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
