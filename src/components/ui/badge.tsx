import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Selo curto. As variantes de status (profit/warning/danger) são reservadas
 * para estado e devem vir com ícone ou palavra que diga o estado.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-semibold [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-brand-soft text-brand-strong",
        solid: "bg-brand text-on-brand",
        coffee: "bg-coffee-soft text-coffee border border-coffee/15",
        profit: "bg-profit-bg text-profit-ink",
        warning: "bg-warn-bg text-warn-ink",
        danger: "bg-loss-bg text-loss-ink",
        muted: "bg-surface-sunken text-ink-muted border border-line",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
