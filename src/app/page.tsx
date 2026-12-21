import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sprout,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/dashboard");
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-3">
            {!configured ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/setup">Configurar ambiente</Link>
              </Button>
            ) : null}
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Entrar</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/cadastro">Criar conta</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-brand-strong text-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-caption font-semibold text-brand-soft">
                <Sprout className="h-3.5 w-3.5" />
                Gestão Rural Especializada em Cafeicultura
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-tight">
                Controle total da sua fazenda de café, do talhão à saca
                beneficiada.
              </h1>
              <p className="text-base sm:text-lg text-brand-soft/85 leading-relaxed">
                Acompanhe áreas produtivas, talhões, safras, custos
                operacionais, estoque de insumos e permissões da sua equipe em
                um painel simples e preparado para o campo.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  asChild
                  size="lg"
                  className="bg-brand hover:bg-brand-strong text-on-brand"
                >
                  <Link href={configured ? "/cadastro" : "/setup"}>
                    {configured
                      ? "Começar na minha propriedade"
                      : "Configurar Supabase para iniciar"}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  <Link href="/login">Já tenho conta</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: MapPin,
                title: "Propriedade e Talhões",
                desc: "Cadastre áreas, variedades, espaçamento, ano de plantio e compare área produtiva vs. área total.",
              },
              {
                icon: Users,
                title: "Equipe e Permissões",
                desc: "Perfis de Proprietário, Administrador e Funcionário com controle granular e histórico de ações.",
              },
              {
                icon: BarChart3,
                title: "Custos e Lucratividade",
                desc: "Indicadores reais por talhão, saca de 60 kg e safra, separando caixa e competência.",
              },
              {
                icon: ShieldCheck,
                title: "Isolamento Multi-fazenda",
                desc: "Cada propriedade conta com isolamento completo no banco PostgreSQL via Row Level Security.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-card border border-line bg-surface p-5 shadow-xs"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <item.icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-brand-strong">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-body text-ink-muted leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-card border border-line bg-surface p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-brand shrink-0 mt-0.5" />
              <div>
                <p className="text-body font-semibold text-brand-strong">
                  Fase 1 ativa: Autenticação, Propriedade, Talhões e Equipe
                </p>
                <p className="text-caption text-ink-muted">
                  Arquitetura modular e banco de dados PostgreSQL já preparados
                  para Safras, Financeiro, Custos, Estoque e Relatórios.
                </p>
              </div>
            </div>
            <Link
              href="/setup"
              className="text-caption font-semibold text-brand hover:underline shrink-0"
            >
              Ver guia de configuração →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
