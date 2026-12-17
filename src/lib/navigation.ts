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
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Visão geral",
    href: "/dashboard",
    icon: "layout-dashboard",
    requiredPermission: "view_dashboard",
  },
  {
    label: "Minha propriedade",
    href: "/propriedade",
    icon: "map",
  },
  {
    label: "Produção e safras",
    href: "/producao",
    icon: "sprout",
    phaseBadge: "Fase 2",
  },
  {
    label: "Financeiro",
    href: "/financeiro",
    icon: "wallet",
    requiredPermission: "view_financial",
    phaseBadge: "Fase 3",
  },
  {
    label: "Custos e lucratividade",
    href: "/custos",
    icon: "trending-up",
    requiredPermission: "view_costs",
    phaseBadge: "Fase 4",
  },
  {
    label: "Estoque",
    href: "/estoque",
    icon: "package",
    phaseBadge: "Fase 5",
  },
  {
    label: "Funcionários e equipe",
    href: "/equipe",
    icon: "users",
  },
  {
    label: "Relatórios",
    href: "/relatorios",
    icon: "file-bar-chart",
    requiredPermission: "view_reports",
    phaseBadge: "Fase 5",
  },
  {
    label: "Configurações",
    href: "/configuracoes",
    icon: "settings",
  },
];
