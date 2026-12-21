"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Escolha entre 2–4 opções curtas (ex.: alqueire / hectare, safra atual / anterior).
 * Segue o padrão de grupo de rádio: setas mudam a opção.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  label,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onValueChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const name = React.useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex rounded-control border border-line-strong bg-surface-sunken p-1",
        className
      )}
    >
      {options.map((opt) => {
        const checked = opt.value === value;
        return (
          <label
            key={opt.value}
            className={cn(
              "relative inline-flex h-10 min-w-16 cursor-pointer items-center justify-center rounded-[7px] px-4 text-body font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus-ring",
              checked
                ? "bg-surface text-brand-strong shadow-card"
                : "text-ink-muted hover:text-ink"
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={checked}
              onChange={() => onValueChange(opt.value)}
              className="sr-only"
            />
            {opt.label}
          </label>
        );
      })}
    </div>
  );
}
