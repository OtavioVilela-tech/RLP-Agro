import Link from "next/link";
import { MapPin, Sprout, Users } from "lucide-react";
import { PlotAreaChart } from "@/components/dashboard/plot-area-chart";
import { Button } from "@/components/ui/button";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ActionAlert } from "@/components/ui/action-alert";
import { ActionCard } from "@/components/ui/action-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PlotCard } from "@/components/ui/plot-card";
import { ResultValue } from "@/components/ui/result-value";
import { StatTile } from "@/components/ui/stat-tile";
import {
  AREA_UNIT_SHORT,
  convertArea,
  defaultAreaUnit,
  formatArea,
  formatNumber,
} from "@/lib/utils";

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
      .select("plot_id, standardized_kg")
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

  const areaUnit = defaultAreaUnit(ctx.activeFarm.state);
  const unitShort = AREA_UNIT_SHORT[areaUnit];

  const harvestedPlotIds = new Set((harvestData ?? []).map((h) => h.plot_id));
  const plotsWithoutHarvest = activePlots.filter(
    (p) => !harvestedPlotIds.has(p.id)
  );

  const chartData = activePlots.slice(0, 10).map((p) => ({
    name: p.name.length > 16 ? `${p.name.slice(0, 16)}…` : p.name,
    area: convertArea(Number(p.area_hectares || 0), areaUnit),
    variety: p.coffee_variety ?? "Não informada",
  }));
  const biggestPlot = [...activePlots].sort(
    (a, b) => Number(b.area_hectares || 0) - Number(a.area_hectares || 0)
  )[0];

  // Avisos: só o que tem ação, no máximo 3, o mais importante primeiro.
  const alerts: React.ComponentProps<typeof ActionAlert>[] = [];
  if (activePlots.length === 0) {
    alerts.push({
      tone: "info",
      title: "Cadastre seus talhões",
      description: "É com eles que o app mostra a margem de cada parte da lavoura.",
      action: { label: "Cadastrar talhões", href: "/propriedade" },
    });
  } else if (plotsWithoutHarvest.length > 0) {
    alerts.push({
      tone: "warn",
      title:
        plotsWithoutHarvest.length === 1
          ? `${plotsWithoutHarvest[0].name} está sem colheita lançada`
          : `${plotsWithoutHarvest.length} talhões estão sem colheita lançada`,
      description: "Sem a colheita, a margem do talhão não aparece.",
      action: { label: "Ver talhões", href: "/propriedade" },
    });
  }
  if (lowStockCount > 0) {
    alerts.push({
      tone: "warn",
      title:
        lowStockCount === 1
          ? "1 insumo está com estoque baixo"
          : `${lowStockCount} insumos estão com estoque baixo`,
      action: { label: "Ver estoque", href: "/estoque" },
    });
  }

  const nextSteps = [
    {
      done: Boolean(ctx.activeFarm.name && ctx.activeFarm.total_area > 0),
      icon: <MapPin />,
      title: "Completar dados da fazenda",
      description: "Área total e área de café",
      href: "/propriedade",
    },
    {
      done: activePlots.length > 0,
      icon: <Sprout />,
      title: "Cadastrar talhões",
      description: "Nome, área e variedade",
      href: "/propriedade",
    },
    {
      done: (activeMembersCount ?? 0) > 1,
      icon: <Users />,
      title: "Chamar a equipe",
      description: "Administrador ou funcionário",
      href: "/equipe",
    },
  ].filter((step) => !step.done);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-page font-bold text-ink">{ctx.activeFarm.name}</h1>
        <p className="text-body text-ink-muted">Resumo da fazenda</p>
      </header>

      {alerts.length > 0 && (
        <section aria-label="Avisos" className="flex flex-col gap-3">
          {alerts.slice(0, 3).map((a) => (
            <ActionAlert key={a.title} {...a} />
          ))}
        </section>
      )}

      <section
        aria-label="Números da fazenda"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {canViewFinancial && (
          <StatTile
            label="Resultado lançado"
            value={<ResultValue value={operatingResult} size="lg" />}
            hint="Receitas menos despesas lançadas"
          />
        )}
        <StatTile
          label="Sacas colhidas"
          value={formatNumber(Math.round(totalSacks))}
          unit="sc"
          hint="Sacas de 60 kg"
        />
        <StatTile
          label="Área em talhões"
          value={formatArea(mappedArea, areaUnit).replace(` ${unitShort}`, "")}
          unit={unitShort}
          hint={`Fazenda: ${formatArea(ctx.activeFarm.total_area, areaUnit)}`}
        />
        <StatTile
          label="Talhões ativos"
          value={formatNumber(activePlots.length)}
          hint={
            totalPlants > 0 ? `${formatNumber(totalPlants)} pés cadastrados` : undefined
          }
        />
      </section>

      {nextSteps.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-heading font-semibold text-ink">
            O que você quer fazer agora?
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {nextSteps.map((step) => (
              <ActionCard
                key={step.title}
                icon={step.icon}
                title={step.title}
                description={step.description}
                href={step.href}
              />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-heading font-semibold text-ink">Seus talhões</h2>
          {activePlots.length > 0 && (
            <Button asChild variant="outline" size="sm">
              <Link href="/propriedade">Ver todos</Link>
            </Button>
          )}
        </div>
        {activePlots.length === 0 ? (
          <EmptyState
            icon={<MapPin />}
            title="Nenhum talhão cadastrado"
            description="Cadastre seus talhões para ver a margem de cada um."
            action={
              <Button asChild>
                <Link href="/propriedade">Cadastrar talhão</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activePlots.slice(0, 6).map((p) => (
              <PlotCard
                key={p.id}
                name={p.name}
                areaHa={Number(p.area_hectares || 0)}
                areaUnit={areaUnit}
                variety={p.coffee_variety}
                margin={null}
                pending={
                  harvestedPlotIds.has(p.id)
                    ? { label: "Margem chega com os custos", tone: "muted" }
                    : undefined
                }
                href="/propriedade"
              />
            ))}
          </div>
        )}
      </section>

      {activePlots.length > 1 && biggestPlot && (
        <section className="rounded-card border border-line bg-surface p-5 shadow-card">
          <h2 className="mb-4 text-heading font-semibold text-ink">
            {biggestPlot.name} é o maior talhão, com{" "}
            {formatArea(Number(biggestPlot.area_hectares || 0), areaUnit)}
          </h2>
          <PlotAreaChart data={chartData} unitLabel={unitShort} />
        </section>
      )}
    </div>
  );
}
