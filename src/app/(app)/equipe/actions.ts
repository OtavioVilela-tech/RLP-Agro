"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveFarmContext } from "@/lib/farm-context";
import {
  getDefaultPermissionsForRole,
  hasPermission,
  normalizePermissions,
} from "@/lib/permissions";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";
import type { FarmPermissions, FarmRole, MemberStatus } from "@/types/database";

export interface TeamActionResult {
  error?: string;
  success?: string;
}

/**
 * Espelha private.can_grant (migração 0006) para dar uma mensagem clara antes
 * de o banco recusar. Quem não é proprietário só gerencia funcionários, só
 * concede permissões que também tem e nunca concede "gerenciar equipe".
 * A regra que vale de verdade é a do banco (RLS); esta é só para a UX.
 */
function grantError(
  actorRole: FarmRole,
  actorPermissions: FarmPermissions,
  targetRole: FarmRole,
  permissions: FarmPermissions
): string | null {
  if (actorRole === "owner") return null;
  if (targetRole !== "employee") {
    return "Apenas o proprietário pode adicionar ou alterar administradores.";
  }
  for (const [key, value] of Object.entries(permissions)) {
    if (!value) continue;
    if (key === "manage_team") {
      return "Apenas o proprietário pode conceder a permissão de gerenciar a equipe.";
    }
    if (!hasPermission(actorRole, actorPermissions, key as keyof FarmPermissions)) {
      return "Você só pode conceder permissões que você também tem.";
    }
  }
  return null;
}

const inviteSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido."),
  full_name: z.string().trim().optional(),
  role: z.enum(["admin", "employee"]),
});

export async function addOrInviteMemberAction(
  payload: {
    email: string;
    full_name?: string;
    role: Exclude<FarmRole, "owner">;
    permissions: Partial<FarmPermissions>;
  }
): Promise<TeamActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_team")) {
    return { error: "Você não tem permissão para gerenciar a equipe." };
  }

  const parsed = inviteSchema.safeParse({
    email: payload.email,
    full_name: payload.full_name,
    role: payload.role,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const resolvedPermissions = normalizePermissions(
    parsed.data.role,
    payload.permissions
  );

  const inviteGrantError = grantError(
    ctx.role,
    ctx.permissions,
    parsed.data.role,
    resolvedPermissions
  );
  if (inviteGrantError) return { error: inviteGrantError };

  const supabase = await createServerSupabaseClient();
  const adminClient = createAdminSupabaseClient();

  // Verifica se já existe usuário cadastrado com este e-mail
  let existingProfileId: string | null = null;
  if (adminClient) {
    const { data: prof } = await adminClient
      .from("profiles")
      .select("id")
      // eq (e não ilike): "_" e "%" em e-mails não podem virar curingas de busca
      .eq("email", normalizedEmail)
      .maybeSingle();

    // Só vincula direto quem tem conta com ESSE e-mail já confirmado no Auth
    // (fonte da verdade). Caso contrário, segue como convite pendente.
    if (prof?.id) {
      const { data: authUser } = await adminClient.auth.admin.getUserById(
        prof.id
      );
      const confirmed =
        authUser?.user?.email_confirmed_at &&
        authUser.user.email?.toLowerCase() === normalizedEmail;
      existingProfileId = confirmed ? prof.id : null;
    }
  }

  if (existingProfileId) {
    const { data: alreadyMember } = await supabase
      .from("farm_members")
      .select("id")
      .eq("farm_id", ctx.activeFarm.id)
      .eq("user_id", existingProfileId)
      .maybeSingle();

    if (alreadyMember) {
      return {
        error: "Este usuário já faz parte da equipe desta propriedade.",
      };
    }

    const { data: inserted, error } = await supabase
      .from("farm_members")
      .insert({
        farm_id: ctx.activeFarm.id,
        user_id: existingProfileId,
        role: parsed.data.role,
        permissions: resolvedPermissions,
        status: "active",
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return { error: `Erro ao vincular membro: ${error?.message ?? ""}` };
    }

    await supabase.from("audit_logs").insert({
      farm_id: ctx.activeFarm.id,
      user_id: ctx.user.id,
      action: "ADD_MEMBER",
      table_name: "farm_members",
      record_id: inserted.id,
      new_data: {
        email: normalizedEmail,
        role: parsed.data.role,
        permissions: resolvedPermissions,
      },
    });

    revalidatePath("/equipe");
    return {
      success: `Usuário ${normalizedEmail} vinculado à equipe com sucesso.`,
    };
  }

  // Caso ainda não tenha conta no sistema, registra o convite pendente:
  // quando o usuário se cadastrar com esse e-mail, o trigger handle_new_user vincula automaticamente.
  const { data: invitation, error: invError } = await supabase
    .from("farm_invitations")
    .upsert(
      {
        farm_id: ctx.activeFarm.id,
        email: normalizedEmail,
        full_name: parsed.data.full_name || null,
        role: parsed.data.role,
        permissions: resolvedPermissions,
        invited_by: ctx.user.id,
        status: "pending",
      },
      { onConflict: "farm_id,email" }
    )
    .select("*")
    .single();

  if (invError || !invitation) {
    return {
      error: `Não foi possível registrar o convite: ${invError?.message ?? ""}`,
    };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: "INVITE_MEMBER",
    table_name: "farm_invitations",
    record_id: invitation.id,
    new_data: {
      email: normalizedEmail,
      role: parsed.data.role,
    },
  });

  revalidatePath("/equipe");
  return {
    success: `Convite registrado para ${normalizedEmail}. Assim que criar conta com este e-mail, entrará automaticamente na fazenda.`,
  };
}

export async function updateMemberPermissionsAction(payload: {
  memberId: string;
  role: Exclude<FarmRole, "owner">;
  permissions: FarmPermissions;
  status: MemberStatus;
}): Promise<TeamActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_team")) {
    return { error: "Você não tem permissão para alterar permissões." };
  }

  const supabase = await createServerSupabaseClient();
  const { data: target } = await supabase
    .from("farm_members")
    .select("*")
    .eq("id", payload.memberId)
    .eq("farm_id", ctx.activeFarm.id)
    .maybeSingle();

  if (!target) {
    return { error: "Membro não encontrado." };
  }

  if (target.role === "owner") {
    return {
      error: "Não é permitido alterar o perfil ou desativar o proprietário.",
    };
  }

  const normalized = normalizePermissions(payload.role, payload.permissions);

  if (ctx.role !== "owner" && target.role !== "employee") {
    return {
      error: "Apenas o proprietário pode adicionar ou alterar administradores.",
    };
  }
  if (target.user_id === ctx.user.id) {
    return { error: "Você não pode alterar as próprias permissões." };
  }
  if (payload.status !== "inactive") {
    const updateGrantError = grantError(
      ctx.role,
      ctx.permissions,
      payload.role,
      normalized
    );
    if (updateGrantError) return { error: updateGrantError };
  }

  const { error } = await supabase
    .from("farm_members")
    .update({
      role: payload.role,
      permissions: normalized,
      status: payload.status,
    })
    .eq("id", payload.memberId)
    .eq("farm_id", ctx.activeFarm.id);

  if (error) {
    return { error: `Erro ao atualizar membro: ${error.message}` };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: "UPDATE_MEMBER_PERMISSIONS",
    table_name: "farm_members",
    record_id: payload.memberId,
    old_data: {
      role: target.role,
      status: target.status,
      permissions: target.permissions,
    },
    new_data: {
      role: payload.role,
      status: payload.status,
      permissions: normalized,
    },
  });

  revalidatePath("/equipe");
  return { success: "Permissões e perfil do membro atualizados." };
}

export async function revokeInvitationAction(
  invitationId: string
): Promise<TeamActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_team")) {
    return { error: "Sem permissão para revogar convites." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("farm_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("farm_id", ctx.activeFarm.id);

  if (error) {
    return { error: `Erro ao revogar convite: ${error.message}` };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: "REVOKE_INVITATION",
    table_name: "farm_invitations",
    record_id: invitationId,
  });

  revalidatePath("/equipe");
  return { success: "Convite revogado." };
}

export async function getPresetPermissionsAction(role: FarmRole) {
  return getDefaultPermissionsForRole(role);
}
