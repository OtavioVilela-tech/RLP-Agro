import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  MapPin,
  Package,
  Sprout,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { PlotAreaChart } from "@/components/dashboard/plot-area-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatCurrency, formatHectares, formatNumber } from "@/lib/utils";

export default async function DashboardPage() {
  const ctx = await getActiveFarmContext();
  const supabase = await createServerSupabaseClient();
  const canViewFinancial = hasPermission(
    ctx.role,
    ctx.permissions,
    "view_financial"
  );

  const [
    { data: plotsData },
    { count: activeMembersCount },
    { data: txData },
    { data: harvestData },
    { data: inventoryData },
  ] = await Promise.all([
    supabase
      .from("plots")
      .select("id, name, area_hectares, coffee_variety, plant_quantity, status")
      .eq("farm_id", ctx.activeFarm.id)
      .order("name", { ascending: true }),
    supabase
      .from("farm_members")
      .select("id", { count: "exact", head: true })
      .eq("farm_id", ctx.activeFarm.id)
      .eq("status", "active"),
    canViewFinancial
      ? supabase
          .from("financial_transactions")
          .select("transaction_type, amount, status")
          .eq("farm_id", ctx.activeFarm.id)
          .neq("status", "cancelled")
      : Promise.resolve({ data: null }),
    supabase
      .from("harvest_records")
      .select("standardized_kg")
      .eq("farm_id", ctx.activeFarm.id),
    supabase
      .from("inventory_items")
      .select("id, current_quantity, minimum_quantity")
      .eq("farm_id", ctx.activeFarm.id),
  ]);

  const plots = plotsData ?? [];
  const activePlots = plots.filter((p) => p.status !== "archived");
  const mappedArea = activePlots.reduce(
    (sum, p) => sum + Number(p.area_hectares || 0),
    0
  );
  const totalPlants = activePlots.reduce(
    (sum, p) => sum + Number(p.plant_quantity || 0),
    0
  );

  const transactions = txData ?? [];
  const totalIncome = transactions
    .filter((t) => t.transaction_type === "receivable")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalExpenses = transactions
    .filter((t) => t.transaction_type === "payable")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const operatingResult = totalIncome - totalExpenses;

  const totalHarvestedKg = (harvestData ?? []).reduce(
    (sum, h) => sum + Number(h.standardized_kg || 0),
    0
  );
  const totalSacks = totalHarvestedKg / 60;

  const lowStockCount = (inventoryData ?? []).filter(
    (item) => Number(item.current_quantity) <= Number(item.minimum_quantity)
  ).length;

  const chartData = activePlots.slice(0, 10).map((p) => ({
    name: p.name.length > 16 ? `${p.name.slice(0, 16)}…` : p.name,
    area: Number(p.area_hectares || 0),
    variety: p.coffee_variety ?? "Não informada",
  }));

  const checklist = [
    {
      done: Boolean(ctx.activeFarm.name && ctx.activeFarm.total_area > 0),
      label: "Completar dados e áreas da propriedade",
      href: "/propriedade",
    },
    {
      done: activePlots.length > 0,
      label: "Cadastrar os talhões da lavoura de café",
      href: "/propriedade",
    },
    {
      done: (activeMembersCount ?? 0) > 1,
      label: "Convidar administradores ou funcionários da equipe",
      href: "/equipe",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="default">Visão geral • Dados reais</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#183D2B]">
            {ctx.activeFarm.name}
          </h1>
          <p className="text-sm text-[#747D76]">
            Painel consolidado da propriedade cafeeira.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/propriedade">
              <MapPin className="h-4 w-4" />
              Gerenciar talhões
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/equipe">
              <Users className="h-4 w-4" />
              Equipe
            </Link>
          </Button>
        </div>
      </div>

      {/* KPIs da propriedade e produção */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#747D76]">
                Talhões ativos
              </span>
              <Sprout className="h-4 w-4 text-[#287A4B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#183D2B] tabular-nums">
              {activePlots.length}
            </p>
            <p className="mt-1 text-xs text-[#747D76]">
              Área mapeada: {formatHectares(mappedArea)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#747D76]">
                Área produtiva / Total
              </span>
              <MapPin className="h-4 w-4 text-[#287A4B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#183D2B] tabular-nums">
              {formatHectares(ctx.activeFarm.productive_area)}
            </p>
            <p className="mt-1 text-xs text-[#747D76]">
              Total da fazenda: {formatHectares(ctx.activeFarm.total_area)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#747D76]">
                Produção colhida (60 kg)
              </span>
              <TrendingUp className="h-4 w-4 text-[#287A4B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#183D2B] tabular-nums">
              {formatNumber(Math.round(totalSacks))} sc
            </p>
            <p className="mt-1 text-xs text-[#747D76]">
              {totalPlants > 0
                ? `${formatNumber(totalPlants)} pés cadastrados`
                : "Módulo de colheitas na Fase 2"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#747D76]">
                Equipe e estoque
              </span>
              <Package className="h-4 w-4 text-[#287A4B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#183D2B] tabular-nums">
              {activeMembersCount ?? 1} membro(s)
            </p>
            <p className="mt-1 text-xs text-[#747D76]">
              {lowStockCount > 0
                ? `${lowStockCount} insumo(s) em estoque baixo`
                : "Sem alertas de estoque no momento"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cards financeiros — apenas para quem tem permissão view_financial */}
      {canViewFinancial && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#747D76]">
                  Receita total registrada
                </span>
                <Wallet className="h-4 w-4 text-[#287A4B]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#287A4B] tabular-nums">
                {formatCurrency(totalIncome)}
              </p>
              <p className="mt-1 text-xs text-[#747D76]">
                Lançamentos financeiros a partir da Fase 3
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#747D76]">
                  Despesas totais registradas
                </span>
                <Wallet className="h-4 w-4 text-[#747D76]" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-[#183D2B] tabular-nums">
                {formatCurrency(totalExpenses)}
              </p>
              <p className="mt-1 text-xs text-[#747D76]">
                Contas a pagar e custos operacionais
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#747D76]">
                  Resultado operacional
                </span>
                <TrendingUp className="h-4 w-4 text-[#287A4B]" />
              </div>
              <p
                className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                  operatingResult >= 0 ? "text-[#287A4B]" : "text-red-600"
                }`}
              >
                {formatCurrency(operatingResult)}
              </p>
              <p className="mt-1 text-xs text-[#747D76]">
                Receitas menos despesas registradas
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Gráfico real de área por talhão + checklist Fase 1 */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Distribuição de área por talhão (ha)</CardTitle>
            <CardDescription>
              Gráfico conectado diretamente aos talhões cadastrados no banco de
              dados.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PlotAreaChart data={chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Primeiros passos (Fase 1)</CardTitle>
            <CardDescription>
              Prepare a base da propriedade para safras, financeiro e custos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {checklist.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#DCE4DE] bg-[#F5F7F5]/70 px-3.5 py-3 text-sm hover:bg-[#E8F2EA]/60 transition-colors"
              >
                <span className="flex items-start gap-2.5">
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 text-[#287A4B] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#747D76] shrink-0 mt-0.5" />
                  )}
                  <span
                    className={
                      item.done
                        ? "font-medium text-[#183D2B]"
                        : "font-medium text-[#14241B]"
                    }
                  >
                    {item.label}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-[#747D76] shrink-0 mt-0.5" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
