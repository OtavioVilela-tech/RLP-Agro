import { notFound } from "next/navigation";
import {
  AlertTriangle,
  MapPin,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResultValue } from "@/components/ui/result-value";
import { StatTile } from "@/components/ui/stat-tile";
import { PlotCard } from "@/components/ui/plot-card";
import { ActionAlert } from "@/components/ui/action-alert";
import { ActionCard } from "@/components/ui/action-card";
import { PlotList } from "@/components/ui/plot-list";
import { EmptyState } from "@/components/ui/empty-state";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { MarginChartDemo, QuickEntryDemo, UnitToggleDemo } from "./demo-client";

export const metadata = { title: "Design system" };

/** Vitrine dos componentes reais. Só em desenvolvimento. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const saca = (n: number) => `${new Intl.NumberFormat("pt-BR").format(n)} sc`;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 p-4 pb-32 sm:p-8">
      <header>
        <h1 className="text-page font-bold text-ink">RLP Agro, design system</h1>
        <p className="text-body text-ink-muted">Componentes reais do app, com dados de exemplo.</p>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">Indicadores</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatTile
            variant="hero"
            className="sm:col-span-2"
            label="Resultado"
            value={<ResultValue value={66200} size="lg" inverse />}
            comparison={{ delta: 12400, label: "vs safra 24/25" }}
          />
          <StatTile
            label="Sacas colhidas"
            value="1.240"
            unit="sc"
            comparison={{ delta: 160, label: "vs safra 24/25", format: saca }}
          />
          <StatTile label="Área em talhões" value="5,25" unit="Alq" />
          <StatTile label="Pés de café" value="81.000" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">
          Talhões <span className="font-normal text-ink-muted">3</span>
        </h2>
        <PlotList
          areaUnit="alq_mineiro"
          plots={[
            { id: "1", name: "Talhão 1, lavoura alta", variety: "Catuaí 144", areaHa: 10.02, plants: 50000, href: "#t1" },
            { id: "2", name: "Talhão 2", variety: "Mundo Novo", areaHa: 7.26, plants: 31000, href: "#t2" },
            { id: "3", name: "Talhão 3, baixada", variety: null, areaHa: 8.13, plants: null, href: "#t3" },
          ]}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">Avisos com ação</h2>
        <ActionAlert
          title="Talhão 3 está sem colheita lançada"
          description="Sem a colheita, a margem do talhão não aparece."
          action={{ label: "Lançar colheita", href: "#colheita" }}
        />
        <ActionAlert
          tone="loss"
          title="Talhão 3 deu prejuízo nesta safra"
          description="Custou R$ 9.800 a mais do que rendeu."
          action={{ label: "Ver custos", href: "#custos" }}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">Talhões</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <PlotCard name="Talhão 1" areaHa={12.1} areaUnit="alq_mineiro" variety="Catuaí 144" margin={48200} marginPerArea={19280} href="#t1" />
          <PlotCard name="Talhão 3" areaHa={7.26} areaUnit="alq_mineiro" variety="Mundo Novo" margin={-9800} marginPerArea={-6533} href="#t3" />
          <PlotCard name="Talhão 5" areaHa={4.84} areaUnit="alq_mineiro" variety="Arara" margin={null} href="#t5" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">Talhão 3 deu prejuízo; o Talhão 1 sustenta a safra</h2>
        <div className="rounded-card border border-line bg-surface p-5 shadow-card">
          <MarginChartDemo />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">O que você quer fazer agora?</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <ActionCard title="Cadastrar talhões" description="Nome, área e variedade" href="#talhoes" />
          <ActionCard title="Lançar um gasto" description="Adubo, diária, diesel…" href="#gasto" />
          <ActionCard title="Lançar colheita" description="Sacas por talhão" href="#colheita" />
          <ActionCard title="Resumo da safra passada" description="Para ter com o que comparar" href="#safra" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">Botões, selos e campos</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Salvar lançamento</Button>
          <Button variant="outline">Cancelar</Button>
          <Button variant="secondary">Ver detalhes</Button>
          <Button variant="ghost">Voltar</Button>
          <Button variant="destructive">Excluir</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>Safra 25/26</Badge>
          <Badge variant="coffee">Catuaí</Badge>
          <Badge variant="profit"><TrendingUp aria-hidden />Lucro</Badge>
          <Badge variant="warning"><AlertTriangle aria-hidden />Sem colheita lançada</Badge>
          <Badge variant="danger"><TrendingDown aria-hidden />Prejuízo</Badge>
          <Badge variant="muted">Rascunho</Badge>
        </div>
        <div className="grid max-w-md gap-2">
          <Label htmlFor="sacas">Sacas colhidas</Label>
          <Input id="sacas" inputMode="decimal" placeholder="Ex.: 120" />
        </div>
        <UnitToggleDemo />
        <FeedbackBanner type="success" message="Colheita lançada no Talhão 1." />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-heading font-semibold">Estado vazio</h2>
        <EmptyState
          icon={<MapPin />}
          title="Nenhum talhão cadastrado"
          description="Cadastre seus talhões para ver a margem de cada um."
          action={<Button>Cadastrar talhão</Button>}
        />
      </section>

      <QuickEntryDemo />
    </main>
  );
}
