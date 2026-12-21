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
    success: "bg-profit-bg border-profit/30 text-profit-ink",
    error: "bg-loss-bg border-loss/30 text-loss-ink",
    info: "bg-warn-bg border-warn/30 text-warn-ink",
  }[type];

  const Icon =
    type === "success" ? CheckCircle2 : type === "error" ? AlertCircle : Info;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-card border px-4 py-3 text-body font-medium",
        styles,
        className
      )}
    >
      <Icon className="size-5 shrink-0 mt-0.5" aria-hidden />
      <span>{message}</span>
    </div>
  );
}
