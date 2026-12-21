export type FarmRole = "owner" | "admin" | "employee";

export type PlotStatus = "active" | "formation" | "renovation" | "archived";

export type MemberStatus = "active" | "inactive";

export interface FarmPermissions {
  view_dashboard: boolean;
  manage_property: boolean;
  manage_plots: boolean;
  manage_production: boolean;
  view_financial: boolean;
  manage_financial: boolean;
  view_costs: boolean;
  manage_inventory: boolean;
  manage_team: boolean;
  view_reports: boolean;
  manage_settings: boolean;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Farm {
  id: string;
  owner_id: string;
  name: string;
  document: string | null;
  city: string | null;
  state: string | null;
  address: string | null;
  total_area: number;
  productive_area: number;
  other_areas: number;
  primary_activity: string;
  enabled_modules: string[];
  created_at: string;
  updated_at: string;
}

export interface FarmMember {
  id: string;
  farm_id: string;
  user_id: string;
  role: FarmRole;
  permissions: FarmPermissions;
  status: MemberStatus;
  created_at: string;
  updated_at: string;
  profile?: Profile | null;
}

export interface FarmInvitation {
  id: string;
  farm_id: string;
  email: string;
  full_name: string | null;
  role: Exclude<FarmRole, "owner">;
  permissions: FarmPermissions;
  invited_by: string | null;
  status: "pending" | "accepted" | "revoked";
  expires_at: string;
  created_at: string;
}

export interface Plot {
  id: string;
  farm_id: string;
  name: string;
  area_hectares: number;
  coffee_variety: string | null;
  plant_quantity: number | null;
  spacing: string | null;
  planting_year: number | null;
  cultivation_system: string | null;
  status: PlotStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  farm_id: string;
  user_id: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
  actor?: Pick<Profile, "full_name" | "email"> | null;
}
