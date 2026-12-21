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
  variant = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  comparison?: { delta: number; label: string; format?: (n: number) => string };
  hint?: string;
  /** "hero": bloco escuro para o número principal da tela (um por tela). */
  variant?: "default" | "hero";
  className?: string;
}) {
  const hero = variant === "hero";
  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-card p-5",
        hero ? "bg-nav text-white" : "border border-line bg-surface shadow-card",
        className
      )}
    >
      <p className={cn("text-body font-medium", hero ? "text-nav-muted" : "text-ink-muted")}>{label}</p>
      <p className={cn("flex items-baseline gap-1.5 text-hero font-bold tabular-nums", hero ? "text-white" : "text-ink")}>
        {value}
        {unit ? (
          <span className={cn("text-title font-semibold", hero ? "text-nav-muted" : "text-ink-muted")}>{unit}</span>
        ) : null}
      </p>
      {comparison ? (
        <p className={cn("flex flex-wrap items-center gap-x-2 text-caption", hero ? "text-nav-muted" : "text-ink-muted")}>
          <ResultValue
            value={comparison.delta}
            size="sm"
            format={comparison.format}
            inverse={hero}
          />
          <span>{comparison.label}</span>
        </p>
      ) : null}
      {hint ? <p className={cn("text-caption", hero ? "text-nav-muted" : "text-ink-muted")}>{hint}</p> : null}
    </div>
  );
}
