import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Ensina ao tailwind-merge os tokens do design system (globals.css).
 * Sem isso, "text-body" (tamanho) e "text-on-brand" (cor) parecem do mesmo
 * grupo e um apaga o outro.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "body", "title", "heading", "page", "hero"],
      radius: ["control", "card", "sheet"],
      shadow: ["card", "float"],
      spacing: ["touch", "touch-lg"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatHectares(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)} ha`;
}

export function formatNumber(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("pt-BR").format(num);
}

export function formatCurrency(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

export function formatDateBR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTimeBR(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Unidades de área. O banco guarda sempre hectares; a tela converte.
 * Alqueire muda de região para região — por isso é configuração da fazenda.
 */
export type AreaUnit = "ha" | "alq_paulista" | "alq_mineiro";

export const HECTARES_PER_UNIT: Record<AreaUnit, number> = {
  ha: 1,
  alq_paulista: 2.42,
  alq_mineiro: 4.84,
};

export const AREA_UNIT_SHORT: Record<AreaUnit, string> = {
  ha: "ha",
  alq_paulista: "Alq",
  alq_mineiro: "Alq",
};

/**
 * Unidade padrão pelo estado da fazenda, até existir a configuração própria.
 * Alqueire mineiro (4,84 ha) em MG, GO e RJ; paulista (2,42 ha) em SP, PR e MS.
 * Provisório: confirmar com o produtor qual alqueire ele usa.
 */
export function defaultAreaUnit(state: string | null | undefined): AreaUnit {
  const uf = (state ?? "").trim().toUpperCase();
  if (["MG", "GO", "RJ"].includes(uf)) return "alq_mineiro";
  if (["SP", "PR", "MS"].includes(uf)) return "alq_paulista";
  return "ha";
}

export function convertArea(hectares: number, unit: AreaUnit): number {
  return hectares / HECTARES_PER_UNIT[unit];
}

export function formatArea(
  hectares: number | null | undefined,
  unit: AreaUnit = "ha"
): string {
  const value = convertArea(Number(hectares ?? 0), unit);
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(value)} ${AREA_UNIT_SHORT[unit]}`;
}

/** Sinal de menos tipográfico (−), mais legível que o hífen. */
export const MINUS = "\u2212";

/** Valor com sinal explícito: "+ R$ 1.200,00", "− R$ 300,00", "R$ 0,00". */
export function formatSigned(
  value: number,
  format: (n: number) => string = formatCurrency
): string {
  if (value > 0) return `+ ${format(value)}`;
  if (value < 0) return `${MINUS} ${format(Math.abs(value))}`;
  return format(0);
}
