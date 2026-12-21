import type { PermissionKey } from "@/lib/permissions";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "map"
    | "sprout"
    | "wallet"
    | "trending-up"
    | "package"
    | "users"
    | "file-bar-chart"
    | "settings";
  requiredPermission?: PermissionKey;
  phaseBadge?: string;
  /** Módulo ainda não construído: fica fora do menu até estar pronto. */
  comingSoon?: boolean;
  /** Rótulo curto para a barra inferior do celular. */
  shortLabel?: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Painel",
    href: "/dashboard",
    icon: "layout-dashboard",
    requiredPermission: "view_dashboard",
  },
  {
    label: "Propriedade",
    href: "/propriedade",
    icon: "map",
  },
  {
    label: "Produção e safras",
    href: "/producao",
    icon: "sprout",
    phaseBadge: "Fase 2",
    comingSoon: true,
  },
  {
    label: "Financeiro",
    href: "/financeiro",
    icon: "wallet",
    requiredPermission: "view_financial",
    phaseBadge: "Fase 3",
    comingSoon: true,
  },
  {
    label: "Custos e lucratividade",
    href: "/custos",
    icon: "trending-up",
    requiredPermission: "view_costs",
    phaseBadge: "Fase 4",
    comingSoon: true,
  },
  {
    label: "Estoque",
    href: "/estoque",
    icon: "package",
    phaseBadge: "Fase 5",
    comingSoon: true,
  },
  {
    label: "Equipe",
    href: "/equipe",
    icon: "users",
  },
  {
    label: "Relatórios",
    href: "/relatorios",
    icon: "file-bar-chart",
    requiredPermission: "view_reports",
    phaseBadge: "Fase 5",
    comingSoon: true,
  },
  {
    label: "Configurações",
    shortLabel: "Ajustes",
    href: "/configuracoes",
    icon: "settings",
  },
];
