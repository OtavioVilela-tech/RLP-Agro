import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function FeedbackBanner({
  type,
  message,
  className,
}: {
  type: "success" | "error" | "info";
  message: string;
  className?: string;
}) {
  if (!message) return null;

  const styles = {
    success: "bg-[#E8F2EA] border-[#287A4B]/30 text-[#183D2B]",
    error: "bg-red-50 border-red-200 text-red-800",
    info: "bg-amber-50 border-amber-200 text-amber-900",
  }[type];

  const Icon =
    type === "success"
      ? CheckCircle2
      : type === "error"
      ? AlertCircle
      : Info;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium",
        styles,
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0 mt-0.5" />
      <span>{message}</span>
    </div>
  );
}
