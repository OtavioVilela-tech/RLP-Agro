import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Cartão de ação grande ("O que você quer fazer agora?").
 * Usado no primeiro acesso e em estados vazios: um toque leva à tarefa.
 */
export function ActionCard({
  icon,
  title,
  description,
  href,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  href: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-h-touch-lg items-center gap-4 rounded-card border border-line bg-surface p-4 shadow-card transition-colors hover:border-brand hover:bg-brand-soft",
        className
      )}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-brand-soft text-brand-strong group-hover:bg-surface [&_svg]:size-6">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-title font-semibold text-ink">{title}</span>
        {description ? (
          <span className="block text-body text-ink-muted">{description}</span>
        ) : null}
      </span>
      <ChevronRight aria-hidden className="size-6 shrink-0 text-ink-muted" />
    </Link>
  );
}
