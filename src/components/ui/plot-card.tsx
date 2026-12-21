import Link from "next/link";
import { AlertTriangle, ChevronRight, Clock } from "lucide-react";
import { AREA_UNIT_SHORT, cn, formatArea, formatSigned, type AreaUnit } from "@/lib/utils";
import { ResultValue } from "./result-value";
import { Badge } from "./badge";

/**
 * Cartão de talhão: nome, área na unidade da fazenda, variedade e a
 * margem do talhão na safra. Sem colheita lançada, mostra o aviso no lugar
 * do número (nunca um "R$ 0,00" enganoso).
 */
export function PlotCard({
  name,
  areaHa,
  areaUnit = "ha",
  variety,
  margin,
  marginPerArea,
  href,
  pending = { label: "Sem colheita lançada", tone: "warning" },
  className,
}: {
  name: string;
  areaHa: number;
  areaUnit?: AreaUnit;
  variety?: string | null;
  /** Margem da safra em R$. null = ainda sem colheita/venda lançada. */
  margin: number | null;
  /** Margem por unidade de área (R$/Alq ou R$/ha), opcional. */
  marginPerArea?: number | null;
  href: string;
  /**
   * O que mostrar quando ainda não há margem (margin = null).
   * Padrão: aviso de atenção "Sem colheita lançada".
   */
  pending?: { label: string; tone: "warning" | "muted" };
  className?: string;
}) {
  const unitShort = AREA_UNIT_SHORT[areaUnit];
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-card transition-colors hover:border-brand",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-title font-semibold text-ink">{name}</p>
          <p className="text-body text-ink-muted">
            {formatArea(areaHa, areaUnit)}
            {variety ? ` · ${variety}` : ""}
          </p>
        </div>
        <ChevronRight aria-hidden className="mt-0.5 size-6 shrink-0 text-ink-muted group-hover:text-brand-strong" />
      </div>

      {margin === null ? (
        <Badge variant={pending.tone} className="self-start">
          {pending.tone === "warning" ? <AlertTriangle aria-hidden /> : <Clock aria-hidden />}
          {pending.label}
        </Badge>
      ) : (
        <div className="flex flex-col gap-0.5">
          <span className="text-caption font-medium text-ink-muted">Margem da safra</span>
          <ResultValue value={margin} size="md" />
          {marginPerArea != null ? (
            <span className="text-caption text-ink-muted tabular-nums">
              {formatSigned(marginPerArea)} por {unitShort}
            </span>
          ) : null}
        </div>
      )}
    </Link>
  );
}
