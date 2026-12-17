import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[84px] w-full rounded-lg border border-[#DCE4DE] bg-white px-3 py-2 text-sm text-[#14241B] placeholder:text-[#747D76]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A4B]/40 focus-visible:border-[#287A4B] disabled:cursor-not-allowed disabled:bg-[#F5F7F5] disabled:opacity-60",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
