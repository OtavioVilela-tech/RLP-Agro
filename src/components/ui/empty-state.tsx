import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Estado vazio: diz o que falta e oferece o próximo passo.
 * Nunca deixe uma tela em branco sem uma ação.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-card border border-line bg-surface px-6 py-12 text-center",
        className
      )}
    >
      {icon ? (
        <span className="text-ink-muted [&_svg]:size-8" aria-hidden>
          {icon}
        </span>
      ) : null}
      <p className="text-title font-semibold text-ink">{title}</p>
      {description ? (
        <p className="max-w-md text-body text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
