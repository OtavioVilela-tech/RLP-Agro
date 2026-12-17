import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { normalizePermissions } from "@/lib/permissions";
import type {
  Farm,
  FarmPermissions,
  FarmRole,
  Profile,
} from "@/types/database";

export const ACTIVE_FARM_COOKIE = "rlp_active_farm_id";

export interface FarmMembershipSummary {
  farm: Farm;
  role: FarmRole;
  permissions: FarmPermissions;
}

export interface ActiveFarmContext {
  user: { id: string; email: string };
  profile: Profile;
  activeFarm: Farm;
  role: FarmRole;
  permissions: FarmPermissions;
  farms: FarmMembershipSummary[];
}

export async function getAuthenticatedProfile() {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const resolvedProfile: Profile = profile ?? {
    id: user.id,
    full_name:
      (user.user_metadata?.full_name as string | undefined) ??
      user.email?.split("@")[0] ??
      "Produtor",
    email: user.email ?? "",
    phone: null,
    avatar_url: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return { supabase, user, profile: resolvedProfile };
}

export async function getActiveFarmContext(): Promise<ActiveFarmContext> {
  const { supabase, user, profile } = await getAuthenticatedProfile();

  const { data: memberships, error } = await supabase
    .from("farm_members")
    .select("role, permissions, status, farm:farms(*)")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Erro ao carregar propriedades: ${error.message}`);
  }

  const farms: FarmMembershipSummary[] = (memberships ?? [])
    .filter((m) => m.farm !== null)
    .map((m) => {
      const farm = (Array.isArray(m.farm) ? m.farm[0] : m.farm) as Farm;
      const role = m.role as FarmRole;
      return {
        farm: {
          ...farm,
          total_area: Number(farm.total_area ?? 0),
          productive_area: Number(farm.productive_area ?? 0),
          other_areas: Number(farm.other_areas ?? 0),
        },
        role,
        permissions: normalizePermissions(
          role,
          m.permissions as Partial<FarmPermissions>
        ),
      };
    });

  if (farms.length === 0) {
    redirect("/onboarding");
  }

  const cookieStore = await cookies();
  const preferredFarmId = cookieStore.get(ACTIVE_FARM_COOKIE)?.value;

  const selected =
    farms.find((f) => f.farm.id === preferredFarmId) ?? farms[0];

  return {
    user: { id: user.id, email: user.email ?? "" },
    profile,
    activeFarm: selected.farm,
    role: selected.role,
    permissions: selected.permissions,
    farms,
  };
}
