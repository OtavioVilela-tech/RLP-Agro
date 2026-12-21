import Link from "next/link";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/ui/empty-state";
import { ResultValue } from "@/components/ui/result-value";
import { StatTile } from "@/components/ui/stat-tile";
import { PlotList } from "@/components/ui/plot-list";
import {
  AREA_UNIT_SHORT,
  convertArea,
  defaultAreaUnit,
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
    { data: txData },
    { data: harvestData },
  ] = await Promise.all([
    supabase
      .from("plots")
      .select("id, name, area_hectares, coffee_variety, plant_quantity, status")
      .eq("farm_id", ctx.activeFarm.id)
      .order("name", { ascending: true }),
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


  const areaUnit = defaultAreaUnit(ctx.activeFarm.state);
  const unitShort = AREA_UNIT_SHORT[areaUnit];
  const decimal = (n: number) =>
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(n);
  const place = [ctx.activeFarm.city, ctx.activeFarm.state].filter(Boolean).join("/");

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-page font-bold text-ink">{ctx.activeFarm.name}</h1>
        {place && <p className="text-body text-ink-muted">{place}</p>}
      </header>

      <section
        aria-label="Números da fazenda"
        className={`grid gap-4 sm:grid-cols-2 ${canViewFinancial ? "lg:grid-cols-5" : "lg:grid-cols-3"}`}
      >
        {canViewFinancial && (
          <StatTile
            variant="hero"
            className="sm:col-span-2"
            label="Resultado"
            value={<ResultValue value={operatingResult} size="lg" inverse />}
          />
        )}
        <StatTile label="Sacas colhidas" value={formatNumber(Math.round(totalSacks))} unit="sc" />
        <StatTile
          label="Área em talhões"
          value={decimal(convertArea(mappedArea, areaUnit))}
          unit={unitShort}
        />
        <StatTile label="Pés de café" value={formatNumber(totalPlants)} />
      </section>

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
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-heading font-semibold text-ink">
              Talhões <span className="font-normal text-ink-muted">{activePlots.length}</span>
            </h2>
            <Link href="/propriedade" className="text-body font-semibold text-brand-strong hover:underline">
              Ver todos
            </Link>
          </div>
          <PlotList
            areaUnit={areaUnit}
            plots={activePlots.slice(0, 8).map((p) => ({
              id: p.id,
              name: p.name,
              variety: p.coffee_variety,
              areaHa: Number(p.area_hectares || 0),
              plants: p.plant_quantity ? Number(p.plant_quantity) : null,
              href: "/propriedade",
            }))}
          />
        </section>
      )}
    </div>
  );
}
