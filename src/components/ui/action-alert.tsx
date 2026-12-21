import Link from "next/link";
import { AlertTriangle, CircleAlert, Info, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Aviso que já traz a ação: "Talhão 3 sem colheita → Lançar colheita".
 * Um aviso sem ação vira ruído; se não houver o que fazer, não avise.
 */
export function ActionAlert({
  tone = "warn",
  title,
  description,
  action,
  className,
}: {
  tone?: "warn" | "loss" | "info";
  title: string;
  description?: string;
  action: { label: string; href: string };
  className?: string;
}) {
  const Icon = tone === "loss" ? CircleAlert : tone === "warn" ? AlertTriangle : Info;
  const word = tone === "loss" ? "Urgente" : tone === "warn" ? "Atenção" : "Dica";

  return (
    <div
      role={tone === "loss" ? "alert" : "status"}
      className={cn(
        "flex flex-col gap-3 rounded-card border p-4 sm:flex-row sm:items-center",
        tone === "warn" && "border-warn/40 bg-warn-bg",
        tone === "loss" && "border-loss/40 bg-loss-bg",
        tone === "info" && "border-brand/30 bg-brand-soft",
        className
      )}
    >
      <div className="flex flex-1 items-start gap-3">
        <Icon
          aria-hidden
          className={cn(
            "mt-0.5 size-6 shrink-0",
            tone === "warn" && "text-warn-ink",
            tone === "loss" && "text-loss-ink",
            tone === "info" && "text-brand-strong"
          )}
        />
        <div className="min-w-0">
          <p className="text-body font-semibold text-ink">
            <span className="sr-only">{word}: </span>
            {title}
          </p>
          {description ? (
            <p className="text-body text-ink-muted">{description}</p>
          ) : null}
        </div>
      </div>
      <Link
        href={action.href}
        className="inline-flex h-touch shrink-0 items-center justify-center gap-1 rounded-control bg-surface px-4 text-body font-semibold text-brand-strong border border-line-strong hover:bg-brand-soft"
      >
        {action.label}
        <ChevronRight aria-hidden className="size-5" />
      </Link>
    </div>
  );
}
