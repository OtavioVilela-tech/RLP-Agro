# RLP Agro — Sistema de Gestão Rural (Cafeicultura)

Plataforma web modular para gestão financeira, produtiva e administrativa de propriedades cafeeiras, construída com **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Lucide React** e **PostgreSQL / Supabase**.

## Arquitetura e Fases

- **Fase 1 (Implementada nesta ramificação):**
  - Identidade visual e navegação responsiva completa com os 9 módulos no menu lateral.
  - Autenticação via Supabase Auth (`/login`, `/cadastro`, `/auth/callback`) e onboarding de propriedade (`/onboarding`).
  - Módulo **Minha propriedade** (`/propriedade`): cadastro e edição da fazenda, cálculo automático da soma dos talhões vs. área produtiva vs. área total, e CRUD completo de talhões (criar, editar, visualizar e arquivar/reativar).
  - Módulo **Funcionários e equipe** (`/equipe`): perfis de Proprietário, Administrador e Funcionário, personalização granular de permissões, convites por e-mail e histórico de ações (`audit_logs`).
  - **Visão geral** (`/dashboard`) e **Configurações** (`/configuracoes`) conectados ao banco de dados.
- **Fases 2 a 5 (Banco e rotas preparados):**
  - Schema completo em [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) e políticas RLS + RPCs em [`supabase/migrations/0002_rls_and_rpc.sql`](supabase/migrations/0002_rls_and_rpc.sql).

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha as variáveis do seu projeto Supabase:
   ```bash
   cp .env.example .env.local
   ```
3. Aplique as migrações SQL da pasta `supabase/migrations/` no SQL Editor do Supabase.
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
