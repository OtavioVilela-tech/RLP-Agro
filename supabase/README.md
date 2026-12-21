# Banco de Dados — RLP Agro (PostgreSQL / Supabase)

As migrações SQL desta pasta preparam toda a estrutura multi-tenant (Fases 1 a 5):

1. `migrations/0001_initial_schema.sql`: Tabelas relacionais com UUID, `farm_id` em todas as entidades de propriedade, tipos `NUMERIC` para valores financeiros e quantidades precisas, índices e constraints.
2. `migrations/0002_rls_and_rpc.sql`: Trigger automático de perfil e convite, funções de verificação de permissão (`SECURITY DEFINER`), RPC transacional `create_farm_with_owner`, e políticas de Row Level Security (RLS) isolando cada propriedade.

## Como aplicar no Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. No **SQL Editor** do painel do Supabase (ou via Supabase CLI `supabase db push`), execute primeiro `0001_initial_schema.sql` e em seguida `0002_rls_and_rpc.sql`.
3. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.
