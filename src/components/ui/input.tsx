import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg border border-[#DCE4DE] bg-white px-3 py-2 text-sm text-[#14241B] placeholder:text-[#747D76]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A4B]/40 focus-visible:border-[#287A4B] disabled:cursor-not-allowed disabled:bg-[#F5F7F5] disabled:opacity-60",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
