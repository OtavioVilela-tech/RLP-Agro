import { AccessRestrictedCard } from "@/components/access-restricted";
import { PhaseModulePreview } from "@/components/phase-module-preview";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";

export default async function FinanceiroPage() {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "view_financial")) {
    return <AccessRestrictedCard moduleName="Financeiro" />;
  }

  return (
    <PhaseModulePreview
      phase="Fase 3"
      title="Financeiro"
      subtitle="Contas a pagar, contas a receber e fluxo de caixa real separado da competência."
      features={[
        "Contas a pagar com data de competência, vencimento, pagamento, fornecedor, comprovante e centro de custo ou talhão.",
        "Contas a receber com cliente, origem da receita (venda de café, subprodutos, animais, serviços) e quitação.",
        "Movimentações financeiras diferenciando valores previstos, vencidos, pagos, recebidos e pendentes.",
        "Categorias pré-configuradas para cafeicultura e proteção por permissão no banco de dados (RLS).",
      ]}
      tablesReady={[
        "financial_categories",
        "financial_transactions",
        "suppliers_customers",
      ]}
    />
  );
}
