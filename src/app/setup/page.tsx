import Link from "next/link";
import { CheckCircle2, Database, FileCode2, KeyRound } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function SetupPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="min-h-screen bg-canvas py-10 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          {configured && (
            <Button asChild size="sm">
              <Link href="/login">Ir para Login</Link>
            </Button>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              Configuração do Ambiente (PostgreSQL / Supabase)
            </CardTitle>
            <CardDescription>
              {configured
                ? "As variáveis públicas do Supabase já estão configuradas neste ambiente."
                : "Para conectar autenticação e banco de dados reais, configure o arquivo .env.local e aplique as migrações SQL."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-card border border-line bg-canvas p-4 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-body text-brand-strong">
                <KeyRound className="h-4 w-4 text-brand" />
                1. Crie o arquivo <code>.env.local</code> na raiz do projeto
              </div>
              <p className="text-caption text-ink-muted">
                Use <code>.env.example</code> como modelo e insira as chaves do
                seu projeto Supabase (sem nunca expor a{" "}
                <code>SUPABASE_SERVICE_ROLE_KEY</code> no front-end):
              </p>
              <pre className="overflow-x-auto rounded-lg bg-brand-strong p-3 text-caption text-brand-soft font-mono">
{`NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000`}
              </pre>
            </div>

            <div className="rounded-card border border-line bg-canvas p-4 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-body text-brand-strong">
                <Database className="h-4 w-4 text-brand" />
                2. Execute as migrações no SQL Editor do Supabase
              </div>
              <p className="text-caption text-ink-muted">
                Execute em ordem os dois arquivos localizados na pasta{" "}
                <code>supabase/migrations/</code>:
              </p>
              <ul className="space-y-1.5 text-caption text-ink">
                <li className="flex items-center gap-2">
                  <FileCode2 className="h-3.5 w-3.5 text-brand" />
                  <code>supabase/migrations/0001_initial_schema.sql</code> —
                  18 tabelas relacionais (UUID, NUMERIC, farm_id e índices)
                </li>
                <li className="flex items-center gap-2">
                  <FileCode2 className="h-3.5 w-3.5 text-brand" />
                  <code>supabase/migrations/0002_rls_and_rpc.sql</code> —
                  Triggers, RPC <code>create_farm_with_owner</code> e RLS
                </li>
              </ul>
            </div>

            <div className="rounded-card border border-brand/25 bg-brand-soft p-4 flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-brand shrink-0 mt-0.5" />
              <div className="text-caption text-brand-strong space-y-1">
                <p className="font-semibold">
                  3. Reinicie o servidor Next.js após salvar o <code>.env.local</code>
                </p>
                <p className="text-brand-strong/80">
                  Depois de configurar, acesse <code>/cadastro</code> para criar
                  sua conta de produtor e cadastrar sua primeira fazenda.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
