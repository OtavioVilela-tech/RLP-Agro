import * as React from "react";
import { cn } from "@/lib/utils";
import { ResultValue } from "./result-value";

/**
 * Indicador (KPI). Um número grande, o que ele é, e a comparação
 * com a safra anterior — número sozinho não ajuda a decidir.
 */
export function StatTile({
  label,
  value,
  unit,
  comparison,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  comparison?: { delta: number; label: string; format?: (n: number) => string };
  hint?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-card border border-line bg-surface p-5 shadow-card",
        className
      )}
    >
      <p className="text-body font-medium text-ink-muted">{label}</p>
      <p className="flex items-baseline gap-1.5 text-hero font-bold tabular-nums text-ink">
        {value}
        {unit ? (
          <span className="text-title font-semibold text-ink-muted">{unit}</span>
        ) : null}
      </p>
      {comparison ? (
        <p className="flex flex-wrap items-center gap-x-2 text-caption text-ink-muted">
          <ResultValue
            value={comparison.delta}
            size="sm"
            format={comparison.format}
          />
          <span>{comparison.label}</span>
        </p>
      ) : null}
      {hint ? <p className="text-caption text-ink-muted">{hint}</p> : null}
    </div>
  );
}
