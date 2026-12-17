import type { FarmPermissions, FarmRole } from "@/types/database";

export type PermissionKey = keyof FarmPermissions;

export const PERMISSION_LABELS: Record<
  PermissionKey,
  { label: string; description: string; sensitive?: boolean }
> = {
  view_dashboard: {
    label: "Visualizar visão geral",
    description: "Acessar indicadores gerais da propriedade",
  },
  manage_property: {
    label: "Gerenciar propriedade",
    description: "Editar dados cadastrais e áreas da fazenda",
  },
  manage_plots: {
    label: "Gerenciar talhões",
    description: "Criar, editar e arquivar talhões da lavoura",
  },
  manage_production: {
    label: "Gerenciar produção e safras",
    description: "Cadastrar safras, atividades, colheitas e beneficiamento",
  },
  view_financial: {
    label: "Visualizar financeiro",
    description: "Consultar contas a pagar, receber e fluxo de caixa",
    sensitive: true,
  },
  manage_financial: {
    label: "Movimentar financeiro",
    description: "Lançar e baixar contas a pagar, receber e despesas",
    sensitive: true,
  },
  view_costs: {
    label: "Visualizar custos e lucratividade",
    description: "Analisar custo por saca, margem e ponto de equilíbrio",
    sensitive: true,
  },
  manage_inventory: {
    label: "Gerenciar estoque",
    description: "Cadastrar insumos e registrar entradas/saídas",
  },
  manage_team: {
    label: "Gerenciar equipe e permissões",
    description: "Convidar membros, definir perfis e consultar auditoria",
    sensitive: true,
  },
  view_reports: {
    label: "Acessar relatórios",
    description: "Gerar e exportar relatórios gerenciais",
    sensitive: true,
  },
  manage_settings: {
    label: "Configurações da fazenda",
    description: "Alterar configurações gerais e módulos ativos",
    sensitive: true,
  },
};

export const ROLE_LABELS: Record<FarmRole, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  employee: "Funcionário",
};

export const ROLE_DESCRIPTIONS: Record<FarmRole, string> = {
  owner: "Acesso total à propriedade, financeiro, equipe e configurações.",
  admin: "Gestão operacional e gerencial conforme permissões habilitadas.",
  employee: "Registro de campo (colheitas, manejo e consumo de insumos).",
};

export function getDefaultPermissionsForRole(role: FarmRole): FarmPermissions {
  if (role === "owner") {
    return {
      view_dashboard: true,
      manage_property: true,
      manage_plots: true,
      manage_production: true,
      view_financial: true,
      manage_financial: true,
      view_costs: true,
      manage_inventory: true,
      manage_team: true,
      view_reports: true,
      manage_settings: true,
    };
  }

  if (role === "admin") {
    return {
      view_dashboard: true,
      manage_property: true,
      manage_plots: true,
      manage_production: true,
      view_financial: true,
      manage_financial: true,
      view_costs: true,
      manage_inventory: true,
      manage_team: false,
      view_reports: true,
      manage_settings: false,
    };
  }

  return {
    view_dashboard: true,
    manage_property: false,
    manage_plots: false,
    manage_production: true,
    view_financial: false,
    manage_financial: false,
    view_costs: false,
    manage_inventory: true,
    manage_team: false,
    view_reports: false,
    manage_settings: false,
  };
}

export function normalizePermissions(
  role: FarmRole,
  raw?: Partial<FarmPermissions> | null
): FarmPermissions {
  const defaults = getDefaultPermissionsForRole(role);
  if (role === "owner") return defaults;
  return {
    ...defaults,
    ...(raw ?? {}),
  };
}

export function hasPermission(
  role: FarmRole,
  permissions: Partial<FarmPermissions> | null | undefined,
  key: PermissionKey
): boolean {
  if (role === "owner") return true;
  const normalized = normalizePermissions(role, permissions);
  return Boolean(normalized[key]);
}
