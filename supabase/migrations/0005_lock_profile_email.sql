-- =============================================================================
-- RLP AGRO — Migration 0005: E-mail do perfil não pode ser editado pelo usuário
-- -----------------------------------------------------------------------------
-- Achado do /security-review (2026-12-21): a política profiles_update_self
-- permitia ao usuário trocar o próprio profiles.email pela API. Um atacante
-- podia colocar o e-mail de alguém que ainda seria convidado; quando o admin
-- adicionasse esse e-mail na equipe, o atacante entrava na fazenda.
--
-- Agora profiles.email só muda pelo trigger que espelha auth.users (e-mail
-- confirmado). O usuário edita apenas nome, telefone e avatar.
-- =============================================================================

REVOKE UPDATE ON public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, phone, avatar_url) ON public.profiles TO authenticated;
