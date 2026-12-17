import { PhaseModulePreview } from "@/components/phase-module-preview";

export default function EstoquePage() {
  return (
    <PhaseModulePreview
      phase="Fase 5"
      title="Estoque"
      subtitle="Controle de insumos agrícolas com baixa automática vinculada às atividades de campo."
      features={[
        "Cadastro de fertilizantes, defensivos, sementes/mudas, combustíveis e materiais com estoque mínimo.",
        "Custo unitário médio e histórico completo de entradas, saídas e ajustes.",
        "Baixa automática no estoque ao registrar consumo de insumo em atividade agrícola por talhão.",
        "Alertas automáticos de estoque baixo no painel principal.",
      ]}
      tablesReady={["inventory_items", "inventory_movements"]}
    />
  );
}
