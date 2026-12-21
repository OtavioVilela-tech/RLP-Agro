import { AccessRestrictedCard } from "@/components/access-restricted";
import { PhaseModulePreview } from "@/components/phase-module-preview";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";

export default async function RelatoriosPage() {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "view_reports")) {
    return <AccessRestrictedCard moduleName="Relatórios" />;
  }

  return (
    <PhaseModulePreview
      phase="Fase 5"
      title="Relatórios"
      subtitle="Relatórios gerenciais de produção, despesas, fluxo de caixa e lucratividade."
      features={[
        "Relatórios filtráveis por período, safra, categoria e talhão.",
        "Visão de produção por talhão, produção por safra, estoque e custo de produção.",
        "Comparação histórica entre safras encerradas e ativas.",
        "Estrutura preparada para exportação em PDF e Excel.",
      ]}
      tablesReady={[
        "plots",
        "harvests",
        "harvest_records",
        "financial_transactions",
        "inventory_items",
        "audit_logs",
      ]}
    />
  );
}
