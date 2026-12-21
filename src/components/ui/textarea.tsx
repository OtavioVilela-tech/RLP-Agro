import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex w-full rounded-control border border-line-strong bg-surface px-3.5 text-body text-ink placeholder:text-ink-muted focus-visible:border-brand disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60 aria-invalid:border-loss min-h-24 py-3",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
