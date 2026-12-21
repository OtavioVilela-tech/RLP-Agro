import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { cn, formatCurrency, formatSigned } from "@/lib/utils";

/**
 * Resultado financeiro (lucro / prejuízo). Nunca só cor:
 * sempre sinal (+ / −) + ícone + cor, e opcionalmente a palavra.
 */
export function ResultValue({
  value,
  size = "md",
  showWord = false,
  format = formatCurrency,
  inverse = false,
  className,
}: {
  value: number;
  size?: "sm" | "md" | "lg";
  showWord?: boolean;
  format?: (n: number) => string;
  /** Sobre fundo escuro (bloco de destaque): texto branco; sinal e ícone seguem dizendo o resultado. */
  inverse?: boolean;
  className?: string;
}) {
  const tone = value > 0 ? "profit" : value < 0 ? "loss" : "neutral";
  const Icon = tone === "profit" ? TrendingUp : tone === "loss" ? TrendingDown : Minus;
  const word = tone === "profit" ? "lucro" : tone === "loss" ? "prejuízo" : "empate";
  const text = formatSigned(value, format);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap font-bold tabular-nums",
        !inverse && tone === "profit" && "text-profit-ink",
        !inverse && tone === "loss" && "text-loss-ink",
        !inverse && tone === "neutral" && "text-ink-muted",
        inverse && "text-white",
        size === "sm" && "text-body [&_svg]:size-4",
        size === "md" && "text-heading [&_svg]:size-5",
        size === "lg" && "text-hero [&_svg]:size-7",
        className
      )}
    >
      <Icon aria-hidden />
      <span>{text}</span>
      {showWord ? (
        <span className="text-[0.6em] font-semibold uppercase tracking-wide">
          {word}
        </span>
      ) : (
        <span className="sr-only">{word}</span>
      )}
    </span>
  );
}
