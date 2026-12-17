import * as React from "react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-lg border border-[#DCE4DE] bg-white px-3 py-2 text-sm text-[#14241B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#287A4B]/40 focus-visible:border-[#287A4B] disabled:cursor-not-allowed disabled:bg-[#F5F7F5] disabled:opacity-60",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";

export { Select };
