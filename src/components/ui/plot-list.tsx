import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  AREA_UNIT_SHORT,
  cn,
  convertArea,
  formatNumber,
  type AreaUnit,
} from "@/lib/utils";

export type PlotListItem = {
  id: string;
  name: string;
  variety?: string | null;
  areaHa: number;
  plants?: number | null;
  href: string;
};

const decimal = (n: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(n);

/** Talhões em linhas: nome, variedade, área e pés. A linha inteira é o link. */
export function PlotList({
  plots,
  areaUnit,
  className,
}: {
  plots: PlotListItem[];
  areaUnit: AreaUnit;
  className?: string;
}) {
  const unit = AREA_UNIT_SHORT[areaUnit];
  const area = (ha: number) => `${decimal(convertArea(ha, areaUnit))} ${unit}`;

  return (
    <ul
      className={cn(
        "divide-y divide-line overflow-hidden rounded-card border border-line bg-surface",
        className
      )}
    >
      {plots.map((p) => (
        <li key={p.id}>
          <Link
            href={p.href}
            className="flex min-h-touch-lg items-center gap-4 px-5 py-3 transition-colors hover:bg-surface-sunken"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-semibold text-ink">{p.name}</span>
              <span className="block truncate text-body text-ink-muted sm:hidden">
                {[p.variety, area(p.areaHa)].filter(Boolean).join(", ")}
              </span>
            </span>
            <span className="hidden w-40 truncate text-body text-ink-muted sm:block">
              {p.variety ?? "—"}
            </span>
            <span className="hidden w-28 text-right text-body tabular-nums text-ink sm:block">
              {area(p.areaHa)}
            </span>
            <span className="hidden w-32 text-right text-body tabular-nums text-ink-muted md:block">
              {p.plants ? `${formatNumber(p.plants)} pés` : "—"}
            </span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
