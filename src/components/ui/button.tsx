import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Botão. Altura padrão de 48px (alvo de toque para uso no campo).
 * Uma ação principal (variant "default") por tela.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-brand text-on-brand shadow-card hover:bg-brand-strong",
        dark: "bg-nav text-white shadow-card hover:bg-nav-raised",
        outline:
          "border border-line-strong bg-surface text-brand-strong hover:bg-brand-soft",
        secondary: "bg-brand-soft text-brand-strong hover:bg-brand-soft/70",
        ghost: "text-brand-strong hover:bg-brand-soft",
        destructive: "bg-loss text-on-loss hover:bg-loss-ink",
      },
      size: {
        default: "h-touch px-5 text-body",
        sm: "h-10 px-3.5 text-caption [&_svg]:size-4",
        lg: "h-touch-lg px-6 text-title",
        icon: "size-touch",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
