"use client";

import * as React from "react";
import { useActionState } from "react";
import {
  Archive,
  ArchiveRestore,
  Building2,
  Eye,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Sprout,
  Trees,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createPlotAction,
  togglePlotArchiveAction,
  updateFarmAction,
  updatePlotAction,
  type ActionResult,
} from "@/app/(app)/propriedade/actions";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { defaultAreaUnit, formatArea, formatNumber } from "@/lib/utils";
import type { Farm, Plot, PlotStatus } from "@/types/database";

const PLOT_STATUS_META: Record<
  PlotStatus,
  { label: string; variant: "default" | "coffee" | "warning" | "muted" }
> = {
  active: { label: "Em produção", variant: "default" },
  formation: { label: "Em formação", variant: "coffee" },
  renovation: { label: "Em reforma / recepa", variant: "warning" },
  archived: { label: "Arquivado", variant: "muted" },
};

const CULTIVATION_SYSTEMS = [
  "Sequeiro convencional",
  "Irrigado por gotejamento",
  "Adensado",
  "Mecanizado",
  "Manual / Montanha",
  "Orgânico",
];

const COFFEE_VARIETIES = [
  "Catuaí Vermelho IAC 144",
  "Catuaí Amarelo IAC 62",
  "Mundo Novo IAC 379-19",
  "Arara",
  "Paraíso MG H 419-1",
  "Catucaí Amarelo 2SL",
  "Bourbon Amarelo",
  "Acauã",
  "Topázio MG 1190",
  "Conilon / Robusta",
];

const UF_LIST = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

interface PropertyClientProps {
  farm: Farm;
  ownerName: string;
  plots: Plot[];
  canManageProperty: boolean;
  canManagePlots: boolean;
  showWelcome?: boolean;
}

export function PropertyClient({
  farm,
  ownerName,
  plots,
  canManageProperty,
  canManagePlots,
  showWelcome = false,
}: PropertyClientProps) {
  // Exibição na unidade da fazenda; o formulário continua em hectares (como o banco).
  const areaUnit = defaultAreaUnit(farm.state);
  const formatHectares = (value: number | null | undefined) =>
    formatArea(value, areaUnit);
  const [statusFilter, setStatusFilter] = React.useState<
    "non_archived" | "archived" | "all"
  >("non_archived");
  const [editFarmOpen, setEditFarmOpen] = React.useState(false);
  const [plotFormOpen, setPlotFormOpen] = React.useState(false);
  const [editingPlot, setEditingPlot] = React.useState<Plot | null>(null);
  const [viewingPlot, setViewingPlot] = React.useState<Plot | null>(null);
  const [archiveFeedback, setArchiveFeedback] = React.useState<ActionResult>({});
  const [archivingId, setArchivingId] = React.useState<string | null>(null);

  const [farmState, farmFormAction, isSavingFarm] = useActionState(
    async (prev: ActionResult, formData: FormData) => {
      const result = await updateFarmAction(prev, formData);
      if (result.success) {
        setEditFarmOpen(false);
      }
      return result;
    },
    {}
  );

  const [plotState, plotFormAction, isSavingPlot] = useActionState(
    async (prev: ActionResult, formData: FormData) => {
      const result = editingPlot
        ? await updatePlotAction(editingPlot.id, prev, formData)
        : await createPlotAction(prev, formData);
      if (result.success) {
        setPlotFormOpen(false);
        setEditingPlot(null);
      }
      return result;
    },
    {}
  );

  // Cálculos automáticos de área (Seção 5)
  const activePlots = plots.filter((p) => p.status !== "archived");
  const archivedPlots = plots.filter((p) => p.status === "archived");
  const registeredPlotArea = activePlots.reduce(
    (acc, p) => acc + Number(p.area_hectares || 0),
    0
  );
  const totalPlants = activePlots.reduce(
    (acc, p) => acc + Number(p.plant_quantity || 0),
    0
  );

  const productiveArea = Number(farm.productive_area || 0);
  const totalArea = Number(farm.total_area || 0);
  const otherAreas = Number(farm.other_areas || 0);

  const productiveDiff = productiveArea - registeredPlotArea;
  const occupationPercent =
    productiveArea > 0
      ? Math.min(100, Math.round((registeredPlotArea / productiveArea) * 100))
      : 0;

  const filteredPlots = plots.filter((p) => {
    if (statusFilter === "non_archived") return p.status !== "archived";
    if (statusFilter === "archived") return p.status === "archived";
    return true;
  });

  async function handleArchiveToggle(plot: Plot) {
    setArchivingId(plot.id);
    setArchiveFeedback({});
    const nextStatus: PlotStatus =
      plot.status === "archived" ? "active" : "archived";
    const result = await togglePlotArchiveAction(plot.id, nextStatus);
    setArchiveFeedback(result);
    setArchivingId(null);
  }

  return (
    <div className="space-y-6">
      {showWelcome && (
        <FeedbackBanner
          type="success"
          message="Propriedade cadastrada! Agora você pode adicionar os talhões da sua lavoura de café."
        />
      )}
      {farmState.success && (
        <FeedbackBanner type="success" message={farmState.success} />
      )}
      {plotState.success && (
        <FeedbackBanner type="success" message={plotState.success} />
      )}
      {archiveFeedback.success && (
        <FeedbackBanner type="success" message={archiveFeedback.success} />
      )}
      {archiveFeedback.error && (
        <FeedbackBanner type="error" message={archiveFeedback.error} />
      )}

      {/* Cabeçalho da página */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page font-bold text-ink">
            Minha propriedade
          </h1>
          <p className="text-body text-ink-muted">
            Cadastro da fazenda, comparação de áreas e gerenciamento de talhões.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManageProperty && (
            <Button
              variant="outline"
              onClick={() => setEditFarmOpen(true)}
            >
              <Pencil className="h-4 w-4" />
              Editar fazenda
            </Button>
          )}
          {canManagePlots && (
            <Button
              onClick={() => {
                setEditingPlot(null);
                setPlotFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Novo talhão
            </Button>
          )}
        </div>
      </div>

      {/* Resumo da propriedade + comparativo de áreas */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-brand" />
                <CardTitle className="text-lg">{farm.name}</CardTitle>
              </div>
              <CardDescription>
                Proprietário: <strong className="text-brand-strong">{ownerName}</strong>
                {farm.document ? ` • CPF/CNPJ: ${farm.document}` : ""}
              </CardDescription>
            </div>
            <Badge variant="coffee">Cafeicultura</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 text-body">
              <div className="rounded-lg bg-canvas px-3.5 py-2.5">
                <p className="text-caption text-ink-muted">Localização</p>
                <p className="font-medium text-ink mt-0.5">
                  {farm.city
                    ? `${farm.city}${farm.state ? ` / ${farm.state}` : ""}`
                    : "Não informada"}
                </p>
              </div>
              <div className="rounded-lg bg-canvas px-3.5 py-2.5">
                <p className="text-caption text-ink-muted">Endereço / Referência</p>
                <p className="font-medium text-ink mt-0.5">
                  {farm.address || "Não informado"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
              <div className="rounded-card border border-line p-3">
                <p className="text-caption text-ink-muted">Área total</p>
                <p className="mt-1 font-mono text-lg font-bold text-brand-strong tabular-nums">
                  {formatHectares(totalArea)}
                </p>
              </div>
              <div className="rounded-card border border-line p-3">
                <p className="text-caption text-ink-muted">Área produtiva</p>
                <p className="mt-1 font-mono text-lg font-bold text-brand tabular-nums">
                  {formatHectares(productiveArea)}
                </p>
              </div>
              <div className="rounded-card border border-line p-3">
                <p className="text-caption text-ink-muted">Outras áreas</p>
                <p className="mt-1 font-mono text-lg font-bold text-ink tabular-nums">
                  {formatHectares(otherAreas)}
                </p>
              </div>
              <div className="rounded-card border border-brand/30 bg-brand-soft/60 p-3">
                <p className="text-caption text-brand-strong">Soma dos talhões</p>
                <p className="mt-1 font-mono text-lg font-bold text-brand-strong tabular-nums">
                  {formatHectares(registeredPlotArea)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comparativo automático */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trees className="h-4 w-4 text-brand" />
              Comparativo de áreas
            </CardTitle>
            <CardDescription>
              Cálculo automático dos talhões em relação à propriedade.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-caption">
                <span className="text-ink-muted">
                  Talhões mapeados vs. área produtiva
                </span>
                <span className="font-mono font-semibold text-brand-strong">
                  {productiveArea > 0 ? `${occupationPercent}%` : "—"}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-soft">
                <div
                  className={`h-full rounded-full transition-all ${
                    registeredPlotArea > productiveArea && productiveArea > 0
                      ? "bg-amber-500"
                      : "bg-brand"
                  }`}
                  style={{ width: `${occupationPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-2 rounded-card bg-canvas p-3.5 text-caption">
              <div className="flex justify-between">
                <span className="text-ink-muted">Talhões ativos:</span>
                <span className="font-semibold text-brand-strong">
                  {activePlots.length} talhão(ões)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Plantas informadas:</span>
                <span className="font-mono font-semibold text-brand-strong">
                  {totalPlants > 0 ? `${formatNumber(totalPlants)} pés` : "—"}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-2">
                <span className="text-ink-muted">
                  {productiveDiff >= 0
                    ? "Área produtiva restante:"
                    : "Excedente sobre área produtiva:"}
                </span>
                <span
                  className={`font-mono font-semibold ${
                    productiveDiff < 0 ? "text-amber-700" : "text-brand"
                  }`}
                >
                  {productiveArea > 0
                    ? formatHectares(Math.abs(productiveDiff))
                    : "Defina a área produtiva"}
                </span>
              </div>
            </div>

            {productiveArea > 0 && registeredPlotArea > productiveArea && (
              <p className="text-caption text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                A soma dos talhões está{" "}
                <strong>{formatHectares(registeredPlotArea - productiveArea)}</strong>{" "}
                acima da área produtiva declarada. Revise as áreas se necessário.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lista de talhões */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sprout className="h-5 w-5 text-brand" />
              Talhões da propriedade
            </CardTitle>
            <CardDescription>
              Cadastre cada talhão com os dados técnicos disponíveis (campos
              técnicos são opcionais).
            </CardDescription>
          </div>

          <SegmentedControl
            label="Filtrar talhões"
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { value: "non_archived", label: `Ativos (${activePlots.length})` },
              { value: "archived", label: `Arquivados (${archivedPlots.length})` },
              { value: "all", label: `Todos (${plots.length})` },
            ]}
          />
        </CardHeader>

        <CardContent>
          {filteredPlots.length === 0 ? (
            <div className="rounded-card border border-dashed border-line bg-canvas/70 px-6 py-10 text-center">
              <MapPin className="mx-auto h-8 w-8 text-ink-muted" />
              <p className="mt-2 text-body font-semibold text-brand-strong">
                {statusFilter === "archived"
                  ? "Nenhum talhão arquivado."
                  : "Nenhum talhão cadastrado ainda."}
              </p>
              <p className="mt-1 text-caption text-ink-muted">
                {statusFilter === "archived"
                  ? "Talhões arquivados preservam o histórico de safras anteriores."
                  : "Comece cadastrando os talhões de café para acompanhar área, variedades e manejo."}
              </p>
              {canManagePlots && statusFilter !== "archived" && (
                <Button
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setEditingPlot(null);
                    setPlotFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  Cadastrar primeiro talhão
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-body">
                <thead>
                  <tr className="border-b border-line text-caption font-semibold uppercase tracking-wide text-ink-muted">
                    <th className="py-3 pr-4">Talhão</th>
                    <th className="py-3 pr-4">Área</th>
                    <th className="py-3 pr-4">Variedade</th>
                    <th className="py-3 pr-4 hidden md:table-cell">Plantas</th>
                    <th className="py-3 pr-4 hidden lg:table-cell">Sistema</th>
                    <th className="py-3 pr-4">Situação</th>
                    <th className="py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {filteredPlots.map((plot) => {
                    const meta = PLOT_STATUS_META[plot.status];
                    return (
                      <tr
                        key={plot.id}
                        className="hover:bg-canvas/80 transition-colors"
                      >
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-brand-strong">
                            {plot.name}
                          </p>
                          {plot.planting_year && (
                            <p className="text-caption text-ink-muted">
                              Plantio: {plot.planting_year}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 font-mono font-semibold text-brand-strong tabular-nums">
                          {formatHectares(plot.area_hectares)}
                        </td>
                        <td className="py-3.5 pr-4 text-ink">
                          {plot.coffee_variety || (
                            <span className="text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 hidden md:table-cell font-mono text-caption text-ink">
                          {plot.plant_quantity
                            ? `${formatNumber(plot.plant_quantity)} pés`
                            : "—"}
                        </td>
                        <td className="py-3.5 pr-4 hidden lg:table-cell text-caption text-ink-muted">
                          {plot.cultivation_system || "—"}
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Visualizar detalhes"
                              onClick={() => setViewingPlot(plot)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {canManagePlots && (
                              <>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  title="Editar talhão"
                                  onClick={() => {
                                    setEditingPlot(plot);
                                    setPlotFormOpen(true);
                                  }}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  title={
                                    plot.status === "archived"
                                      ? "Reativar talhão"
                                      : "Arquivar talhão"
                                  }
                                  disabled={archivingId === plot.id}
                                  onClick={() => handleArchiveToggle(plot)}
                                >
                                  {archivingId === plot.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : plot.status === "archived" ? (
                                    <ArchiveRestore className="h-4 w-4 text-brand" />
                                  ) : (
                                    <Archive className="h-4 w-4 text-ink-muted" />
                                  )}
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal: Editar fazenda */}
      <Dialog open={editFarmOpen} onOpenChange={setEditFarmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar dados da propriedade</DialogTitle>
            <DialogDescription>
              Atualize os dados cadastrais e as áreas da fazenda.
            </DialogDescription>
          </DialogHeader>
          <form action={farmFormAction} className="space-y-4">
            {farmState.error && (
              <FeedbackBanner type="error" message={farmState.error} />
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-farm-name">Nome da fazenda *</Label>
              <Input
                id="edit-farm-name"
                name="name"
                defaultValue={farm.name}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-farm-doc">CPF ou CNPJ</Label>
                <Input
                  id="edit-farm-doc"
                  name="document"
                  defaultValue={farm.document ?? ""}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="edit-farm-city">Município</Label>
                  <Input
                    id="edit-farm-city"
                    name="city"
                    defaultValue={farm.city ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-farm-state">UF</Label>
                  <Select
                    id="edit-farm-state"
                    name="state"
                    defaultValue={farm.state ?? ""}
                  >
                    <option value="">--</option>
                    {UF_LIST.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-farm-address">Endereço</Label>
              <Input
                id="edit-farm-address"
                name="address"
                defaultValue={farm.address ?? ""}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-farm-total">Área total (ha)</Label>
                <Input
                  id="edit-farm-total"
                  name="total_area"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={farm.total_area}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-farm-prod">Área produtiva (ha)</Label>
                <Input
                  id="edit-farm-prod"
                  name="productive_area"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={farm.productive_area}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-farm-other">Outras áreas (ha)</Label>
                <Input
                  id="edit-farm-other"
                  name="other_areas"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={farm.other_areas}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditFarmOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSavingFarm}>
                {isSavingFarm ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar alterações"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Criar / Editar talhão */}
      <Dialog
        open={plotFormOpen}
        onOpenChange={(open) => {
          setPlotFormOpen(open);
          if (!open) setEditingPlot(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingPlot ? `Editar talhão: ${editingPlot.name}` : "Novo talhão"}
            </DialogTitle>
            <DialogDescription>
              Apenas nome e área são obrigatórios; os demais campos técnicos
              podem ser preenchidos depois.
            </DialogDescription>
          </DialogHeader>
          <form
            key={editingPlot?.id ?? "new-plot"}
            action={plotFormAction}
            className="space-y-4"
          >
            {plotState.error && (
              <FeedbackBanner type="error" message={plotState.error} />
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="plot-name">Nome ou identificação *</Label>
                <Input
                  id="plot-name"
                  name="name"
                  placeholder="Ex.: Talhão 01 - Lavoura Alta"
                  defaultValue={editingPlot?.name ?? ""}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plot-area">Área (ha) *</Label>
                <Input
                  id="plot-area"
                  name="area_hectares"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Ex.: 12.50"
                  defaultValue={editingPlot?.area_hectares ?? ""}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="plot-variety">Variedade de café</Label>
                <Input
                  id="plot-variety"
                  name="coffee_variety"
                  list="coffee-varieties-list"
                  placeholder="Ex.: Catuaí Vermelho"
                  defaultValue={editingPlot?.coffee_variety ?? ""}
                />
                <datalist id="coffee-varieties-list">
                  {COFFEE_VARIETIES.map((v) => (
                    <option key={v} value={v} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plot-status">Situação da lavoura</Label>
                <Select
                  id="plot-status"
                  name="status"
                  defaultValue={editingPlot?.status ?? "active"}
                >
                  <option value="active">Em produção</option>
                  <option value="formation">Em formação</option>
                  <option value="renovation">Em reforma / recepa</option>
                  <option value="archived">Arquivado</option>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="plot-plants">Qtd. aprox. de plantas</Label>
                <Input
                  id="plot-plants"
                  name="plant_quantity"
                  type="number"
                  min="0"
                  placeholder="Ex.: 45000"
                  defaultValue={editingPlot?.plant_quantity ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plot-spacing">Espaçamento</Label>
                <Input
                  id="plot-spacing"
                  name="spacing"
                  placeholder="Ex.: 3,5m x 0,7m"
                  defaultValue={editingPlot?.spacing ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plot-year">Ano de plantio</Label>
                <Input
                  id="plot-year"
                  name="planting_year"
                  type="number"
                  min="1900"
                  max="2100"
                  placeholder="Ex.: 2019"
                  defaultValue={editingPlot?.planting_year ?? ""}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plot-system">Sistema de cultivo</Label>
              <Select
                id="plot-system"
                name="cultivation_system"
                defaultValue={editingPlot?.cultivation_system ?? ""}
              >
                <option value="">Não informado</option>
                {CULTIVATION_SYSTEMS.map((sys) => (
                  <option key={sys} value={sys}>
                    {sys}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plot-notes">Observações</Label>
              <Textarea
                id="plot-notes"
                name="notes"
                placeholder="Altitude, face de exposição, histórico de calagem ou observações de manejo..."
                defaultValue={editingPlot?.notes ?? ""}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPlotFormOpen(false);
                  setEditingPlot(null);
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSavingPlot}>
                {isSavingPlot ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : editingPlot ? (
                  "Salvar alterações"
                ) : (
                  "Cadastrar talhão"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Visualizar detalhes do talhão */}
      <Dialog
        open={Boolean(viewingPlot)}
        onOpenChange={(open) => {
          if (!open) setViewingPlot(null);
        }}
      >
        <DialogContent>
          {viewingPlot && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingPlot.name}</DialogTitle>
                <DialogDescription>
                  Ficha técnica do talhão na propriedade {farm.name}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-3 sm:grid-cols-2 text-body">
                <div className="rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Área</p>
                  <p className="font-mono font-bold text-brand-strong mt-0.5">
                    {formatHectares(viewingPlot.area_hectares)}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Situação</p>
                  <div className="mt-1">
                    <Badge variant={PLOT_STATUS_META[viewingPlot.status].variant}>
                      {PLOT_STATUS_META[viewingPlot.status].label}
                    </Badge>
                  </div>
                </div>
                <div className="rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Variedade de café</p>
                  <p className="font-medium text-ink mt-0.5">
                    {viewingPlot.coffee_variety || "Não informada"}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Quantidade de plantas</p>
                  <p className="font-mono font-medium text-ink mt-0.5">
                    {viewingPlot.plant_quantity
                      ? `${formatNumber(viewingPlot.plant_quantity)} pés`
                      : "Não informada"}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Espaçamento</p>
                  <p className="font-medium text-ink mt-0.5">
                    {viewingPlot.spacing || "Não informado"}
                  </p>
                </div>
                <div className="rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Ano de plantio</p>
                  <p className="font-mono font-medium text-ink mt-0.5">
                    {viewingPlot.planting_year || "Não informado"}
                  </p>
                </div>
                <div className="sm:col-span-2 rounded-lg bg-canvas p-3">
                  <p className="text-caption text-ink-muted">Sistema de cultivo</p>
                  <p className="font-medium text-ink mt-0.5">
                    {viewingPlot.cultivation_system || "Não informado"}
                  </p>
                </div>
                {viewingPlot.notes && (
                  <div className="sm:col-span-2 rounded-lg bg-canvas p-3">
                    <p className="text-caption text-ink-muted">Observações</p>
                    <p className="text-ink mt-0.5 whitespace-pre-wrap">
                      {viewingPlot.notes}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
