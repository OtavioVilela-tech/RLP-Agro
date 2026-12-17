import { AccessRestrictedCard } from "@/components/access-restricted";
import { PhaseModulePreview } from "@/components/phase-module-preview";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";

export default async function CustosPage() {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "view_costs")) {
    return <AccessRestrictedCard moduleName="Custos e lucratividade" />;
  }

  return (
    <PhaseModulePreview
      phase="Fase 4"
      title="Custos e lucratividade"
      subtitle="Análise financeira automatizada por propriedade, talhão, hectare e saca de 60 kg."
      features={[
        "Cálculo automático de custo total, custo por hectare, custo por saca, produtividade e ponto de equilíbrio.",
        "Comparativos de eficiência entre talhões e entre safras.",
        "Mecanismo de rateio de despesas gerais compartilhadas por hectare ou critério configurável.",
        "Separação clara entre resultado operacional, lucro e fluxo de caixa.",
      ]}
      tablesReady={[
        "plots",
        "harvests",
        "agricultural_activities",
        "harvest_records",
        "financial_transactions",
      ]}
    />
  );
}
