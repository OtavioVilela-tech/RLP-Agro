import * as React from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  light = false,
  compact = false,
}: {
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-card border",
          light
            ? "bg-white/10 border-white/15 text-white"
            : "bg-brand-strong border-brand-strong text-white"
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 21c-4.5-2.5-7-6.6-7-11.2C5 5.8 8.1 3 12 3s7 2.8 7 6.8c0 4.6-2.5 8.7-7 11.2Z" />
          <path d="M12 3c-1.5 4-1.5 14 0 18" />
          <path d="M7.5 10.5c1.8.4 3.2 1.2 4.5 2.5" />
          <path d="M16.5 9c-1.6.5-3 1.4-4.5 2.8" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col">
          <span
            className={cn(
              "text-base font-bold leading-none tracking-tight",
              light ? "text-white" : "text-brand-strong"
            )}
          >
            RLP Agro
          </span>
          <span
            className={cn(
              "text-caption font-medium mt-0.5 tracking-wide uppercase",
              light ? "text-brand-soft/75" : "text-ink-muted"
            )}
          >
            Gestão Cafeeira
          </span>
        </div>
      )}
    </div>
  );
}
