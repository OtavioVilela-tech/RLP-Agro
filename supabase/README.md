# Banco de Dados — RLP Agro (PostgreSQL / Supabase)

As migrações SQL desta pasta preparam toda a estrutura multi-tenant (Fases 1 a 5):

1. `migrations/0001_initial_schema.sql`: Tabelas relacionais com UUID, `farm_id` em todas as entidades de propriedade, tipos `NUMERIC` para valores financeiros e quantidades precisas, índices e constraints.
2. `migrations/0002_rls_and_rpc.sql`: Trigger automático de perfil e convite, funções de verificação de permissão (`SECURITY DEFINER`), RPC transacional `create_farm_with_owner`, e políticas de Row Level Security (RLS) isolando cada propriedade.
3. `migrations/0003_security_hardening.sql`: Correções de segurança — sem escalada de privilégio em `farm_members` (ninguém altera/remove o proprietário nem a própria permissão pela API), convites aceitos só após e-mail confirmado, auditoria e registros de campo sempre no nome de quem gravou, campos sensíveis de `farms` protegidos.
4. `migrations/0004_private_helpers.sql`: Funções internas movidas para o schema `private` (fora da API REST).
5. `migrations/0005_lock_profile_email.sql`: Usuário só edita nome, telefone e avatar do próprio perfil; o e-mail espelha o Auth (confirmado).
6. `migrations/0006_grant_limits_and_invite_expiry.sql`: Quem não é proprietário só gerencia funcionários, só concede permissões que tem e nunca concede `manage_team` (`private.can_grant` / `private.can_manage_member`); convites expiram em 14 dias; titularidade só muda com a flag `rlp.allow_owner_change`.

## Convenções de segurança (obrigatórias em novas migrações)

- Toda tabela nova com dados da fazenda: coluna `farm_id`, `ENABLE ROW LEVEL SECURITY` e políticas separadas por operação (SELECT / INSERT / UPDATE / DELETE).
- Nas políticas use `private.is_farm_member(farm_id)`, `private.get_farm_role(farm_id)` e `private.has_farm_permission(farm_id, '<permissao>')` — **não** `public.*`.
- Funções `SECURITY DEFINER` sempre com `SET search_path` e, se forem internas, no schema `private` com `REVOKE ALL ... FROM PUBLIC, anon, authenticated`.
- Colunas de autoria (`created_by`) com `DEFAULT auth.uid()` e checagem `created_by = auth.uid()` no INSERT.
- Views (ex.: indicadores do dashboard) **sempre** `WITH (security_invoker = true)` — sem isso a view ignora o RLS e vaza dados entre fazendas.
- Nunca usar `raw_user_meta_data` / `user_metadata` para decidir permissão (o próprio usuário consegue editar).
- Depois de aplicar, rodar o Security Advisor do Supabase e testar os ataques (admin tentando escalar, funcionário vendo financeiro, anônimo lendo dados).

## Como aplicar no Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. No **SQL Editor** do painel do Supabase (ou via Supabase CLI `supabase db push`), execute as migrações em ordem numérica (`0001` → `0006`).
3. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.
