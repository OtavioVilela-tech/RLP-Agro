import { TeamClient } from "@/components/equipe/team-client";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission, normalizePermissions } from "@/lib/permissions";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  AuditLog,
  FarmInvitation,
  FarmMember,
  FarmPermissions,
  FarmRole,
  Profile,
} from "@/types/database";

export default async function EquipePage() {
  const ctx = await getActiveFarmContext();
  const supabase = await createServerSupabaseClient();

  const canManageTeam = hasPermission(ctx.role, ctx.permissions, "manage_team");
  const canViewAudit =
    ctx.role === "owner" || ctx.role === "admin" || canManageTeam;

  const [{ data: membersData }, { data: invitationsData }, { data: logsData }] =
    await Promise.all([
      supabase
        .from("farm_members")
        .select(
          "id, farm_id, user_id, role, permissions, status, created_at, updated_at, profile:profiles(id, full_name, email, phone, avatar_url, created_at, updated_at)"
        )
        .eq("farm_id", ctx.activeFarm.id)
        .order("created_at", { ascending: true }),
      canManageTeam
        ? supabase
            .from("farm_invitations")
            .select("*")
            .eq("farm_id", ctx.activeFarm.id)
            .eq("status", "pending")
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      canViewAudit
        ? supabase
            .from("audit_logs")
            .select(
              "id, farm_id, user_id, action, table_name, record_id, old_data, new_data, created_at, actor:profiles(full_name, email)"
            )
            .eq("farm_id", ctx.activeFarm.id)
            .order("created_at", { ascending: false })
            .limit(30)
        : Promise.resolve({ data: [] }),
    ]);

  const members: FarmMember[] = (membersData ?? []).map((m) => {
    const role = m.role as FarmRole;
    const rawProfile = Array.isArray(m.profile) ? m.profile[0] : m.profile;
    return {
      id: m.id,
      farm_id: m.farm_id,
      user_id: m.user_id,
      role,
      permissions: normalizePermissions(
        role,
        m.permissions as Partial<FarmPermissions>
      ),
      status: m.status,
      created_at: m.created_at,
      updated_at: m.updated_at,
      profile: (rawProfile as Profile | null) ?? null,
    };
  });

  const invitations: FarmInvitation[] = (invitationsData ?? []).map((inv) => ({
    ...inv,
    permissions: normalizePermissions(
      inv.role as FarmRole,
      inv.permissions as Partial<FarmPermissions>
    ),
  }));

  const auditLogs: AuditLog[] = (logsData ?? []).map((log) => {
    const actor = Array.isArray(log.actor) ? log.actor[0] : log.actor;
    return {
      ...log,
      actor: (actor as Pick<Profile, "full_name" | "email"> | null) ?? null,
    };
  });

  return (
    <TeamClient
      members={members}
      invitations={invitations}
      auditLogs={auditLogs}
      canManageTeam={canManageTeam}
      canViewAudit={canViewAudit}
      currentUserId={ctx.user.id}
    />
  );
}
