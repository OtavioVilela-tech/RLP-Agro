import { PhaseModulePreview } from "@/components/phase-module-preview";

export default function ProducaoPage() {
  return (
    <PhaseModulePreview
      phase="Fase 2"
      title="Produção e safras"
      subtitle="Acompanhamento completo de safras cafeeiras, manejos de lavoura, colheitas e beneficiamento."
      features={[
        "Cadastro de safras (ex.: Safra 2026/2027) com vínculo aos talhões participantes.",
        "Registro de atividades agrícolas (adubação, pulverização, capina, roçada, poda, irrigação e colheita) com lançamento automático de custos sem duplicidade.",
        "Registro de colheitas em litros, medidas, quilogramas e sacas com conversões configuráveis.",
        "Beneficiamento, controle de perdas, rendimento, lotes de café e armazenamento com referência comercial de saca de 60 kg.",
      ]}
      tablesReady={[
        "harvests",
        "harvest_plots",
        "agricultural_activities",
        "activity_inputs",
        "harvest_records",
        "coffee_lots",
        "processing_records",
      ]}
    />
  );
}
