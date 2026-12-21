"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  History,
  Loader2,
  MailPlus,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  addOrInviteMemberAction,
  revokeInvitationAction,
  updateMemberPermissionsAction,
} from "@/app/(app)/equipe/actions";
import {
  PERMISSION_LABELS,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  getDefaultPermissionsForRole,
  type PermissionKey,
} from "@/lib/permissions";
import { formatDateTimeBR } from "@/lib/utils";
import type {
  AuditLog,
  FarmInvitation,
  FarmMember,
  FarmPermissions,
  FarmRole,
  MemberStatus,
} from "@/types/database";

interface TeamClientProps {
  members: FarmMember[];
  invitations: FarmInvitation[];
  auditLogs: AuditLog[];
  canManageTeam: boolean;
  canViewAudit: boolean;
  currentUserId: string;
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  CREATE_FARM: "Propriedade cadastrada",
  UPDATE_FARM: "Propriedade atualizada",
  CREATE_PLOT: "Talhão cadastrado",
  UPDATE_PLOT: "Talhão atualizado",
  ARCHIVE_PLOT: "Talhão arquivado",
  RESTORE_PLOT: "Talhão reativado",
  ADD_MEMBER: "Membro vinculado",
  INVITE_MEMBER: "Convite enviado",
  UPDATE_MEMBER_PERMISSIONS: "Permissões alteradas",
  REVOKE_INVITATION: "Convite revogado",
};

export function TeamClient({
  members,
  invitations,
  auditLogs,
  canManageTeam,
  canViewAudit,
  currentUserId,
}: TeamClientProps) {
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [editingMember, setEditingMember] = React.useState<FarmMember | null>(
    null
  );
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Estado do formulário de convite
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteName, setInviteName] = React.useState("");
  const [inviteRole, setInviteRole] =
    React.useState<Exclude<FarmRole, "owner">>("employee");
  const [invitePerms, setInvitePerms] = React.useState<FarmPermissions>(() =>
    getDefaultPermissionsForRole("employee")
  );
  const [submittingInvite, setSubmittingInvite] = React.useState(false);

  // Estado do modal de edição de membro
  const [editRole, setEditRole] =
    React.useState<Exclude<FarmRole, "owner">>("employee");
  const [editStatus, setEditStatus] = React.useState<MemberStatus>("active");
  const [editPerms, setEditPerms] = React.useState<FarmPermissions>(() =>
    getDefaultPermissionsForRole("employee")
  );
  const [submittingEdit, setSubmittingEdit] = React.useState(false);

  function openEditMember(member: FarmMember) {
    if (member.role === "owner") return;
    setEditingMember(member);
    setEditRole(member.role);
    setEditStatus(member.status);
    setEditPerms(member.permissions);
  }

  function handleInviteRoleChange(role: Exclude<FarmRole, "owner">) {
    setInviteRole(role);
    setInvitePerms(getDefaultPermissionsForRole(role));
  }

  function handleEditRoleChange(role: Exclude<FarmRole, "owner">) {
    setEditRole(role);
    setEditPerms(getDefaultPermissionsForRole(role));
  }

  async function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingInvite(true);
    setFeedback(null);

    const res = await addOrInviteMemberAction({
      email: inviteEmail,
      full_name: inviteName,
      role: inviteRole,
      permissions: invitePerms,
    });

    setSubmittingInvite(false);
    if (res.error) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setFeedback({
      type: "success",
      message: res.success ?? "Operação realizada com sucesso.",
    });
    setInviteOpen(false);
    setInviteEmail("");
    setInviteName("");
    router.refresh();
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember || editingMember.role === "owner") return;
    setSubmittingEdit(true);
    setFeedback(null);

    const res = await updateMemberPermissionsAction({
      memberId: editingMember.id,
      role: editRole,
      permissions: editPerms,
      status: editStatus,
    });

    setSubmittingEdit(false);
    if (res.error) {
      setFeedback({ type: "error", message: res.error });
      return;
    }

    setFeedback({
      type: "success",
      message: res.success ?? "Permissões atualizadas.",
    });
    setEditingMember(null);
    router.refresh();
  }

  async function handleRevokeInvitation(id: string) {
    setFeedback(null);
    const res = await revokeInvitationAction(id);
    if (res.error) {
      setFeedback({ type: "error", message: res.error });
    } else if (res.success) {
      setFeedback({ type: "success", message: res.success });
      router.refresh();
    }
  }

  const permissionKeys = Object.keys(PERMISSION_LABELS) as PermissionKey[];

  return (
    <div className="space-y-6">
      {feedback && (
        <FeedbackBanner type={feedback.type} message={feedback.message} />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-page font-bold text-ink">
            Funcionários e equipe
          </h1>
          <p className="text-body text-ink-muted">
            Gerencie perfis de acesso, permissões financeiras e histórico de
            operações da propriedade.
          </p>
        </div>

        {canManageTeam && (
          <Button onClick={() => setInviteOpen(true)}>
            <MailPlus className="h-4 w-4" />
            Adicionar ou convidar membro
          </Button>
        )}
      </div>

      {/* Cards de resumo de perfis */}
      <div className="grid gap-4 md:grid-cols-3">
        {(["owner", "admin", "employee"] as const).map((roleKey) => (
          <Card key={roleKey}>
            <CardContent className="p-4 flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Shield className="h-4 w-4" />
              </div>
              <div>
                <p className="text-body font-semibold text-brand-strong">
                  {ROLE_LABELS[roleKey]}
                </p>
                <p className="text-caption text-ink-muted mt-0.5 leading-relaxed">
                  {ROLE_DESCRIPTIONS[roleKey]}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Membros vinculados */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-brand" />
            Equipe da propriedade ({members.length})
          </CardTitle>
          <CardDescription>
            Usuários com acesso ativo ou inativo a esta fazenda. Funcionários
            não visualizam dados financeiros sem autorização explícita.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body">
              <thead>
                <tr className="border-b border-line text-caption font-semibold uppercase tracking-wide text-ink-muted">
                  <th className="py-3 pr-4">Membro</th>
                  <th className="py-3 pr-4">Perfil</th>
                  <th className="py-3 pr-4 hidden md:table-cell">
                    Acesso financeiro
                  </th>
                  <th className="py-3 pr-4">Status</th>
                  {canManageTeam && <th className="py-3 text-right">Ações</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {members.map((member) => {
                  const hasFinancialAccess =
                    member.role === "owner" ||
                    member.permissions.view_financial ||
                    member.permissions.manage_financial;

                  return (
                    <tr key={member.id} className="hover:bg-canvas/80">
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-brand-strong">
                            {member.profile?.full_name ?? "Usuário"}
                          </span>
                          {member.user_id === currentUserId && (
                            <Badge variant="default">Você</Badge>
                          )}
                        </div>
                        <p className="text-caption text-ink-muted">
                          {member.profile?.email ?? "—"}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={
                            member.role === "owner"
                              ? "solid"
                              : member.role === "admin"
                              ? "coffee"
                              : "default"
                          }
                        >
                          {ROLE_LABELS[member.role]}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 hidden md:table-cell text-caption">
                        {hasFinancialAccess ? (
                          <span className="inline-flex items-center gap-1 text-brand font-medium">
                            <UserCheck className="h-3.5 w-3.5" />
                            Autorizado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-ink-muted">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Restrito
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={
                            member.status === "active" ? "default" : "muted"
                          }
                        >
                          {member.status === "active" ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                      {canManageTeam && (
                        <td className="py-3.5 text-right">
                          {member.role === "owner" ? (
                            <span className="text-caption text-ink-muted">
                              Acesso integral
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditMember(member)}
                            >
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                              Permissões
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Convites pendentes */}
      {canManageTeam && invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Convites pendentes</CardTitle>
            <CardDescription>
              Quando o usuário criar conta no RLP Agro com o e-mail convidado, o
              vínculo com a propriedade é feito automaticamente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-card border border-line bg-canvas px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-body font-semibold text-brand-strong truncate">
                    {inv.full_name ? `${inv.full_name} (${inv.email})` : inv.email}
                  </p>
                  <p className="text-caption text-ink-muted">
                    Perfil previsto: {ROLE_LABELS[inv.role]} • Enviado em{" "}
                    {formatDateTimeBR(inv.created_at)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleRevokeInvitation(inv.id)}
                >
                  <Trash2 className="h-4 w-4" />
                  Revogar
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Histórico de ações (Audit Log) */}
      {canViewAudit && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <History className="h-5 w-5 text-brand" />
              Histórico de ações
            </CardTitle>
            <CardDescription>
              Registro de quem realizou cada operação e quando, garantindo
              rastreabilidade.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="text-body text-ink-muted">
                Nenhuma ação registrada ainda nesta propriedade.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-caption sm:text-body">
                  <thead>
                    <tr className="border-b border-line text-caption font-semibold uppercase tracking-wide text-ink-muted">
                      <th className="py-2.5 pr-4">Data / Hora</th>
                      <th className="py-2.5 pr-4">Responsável</th>
                      <th className="py-2.5 pr-4">Operação</th>
                      <th className="py-2.5">Módulo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-4 font-mono text-caption text-ink-muted whitespace-nowrap">
                          {formatDateTimeBR(log.created_at)}
                        </td>
                        <td className="py-2.5 pr-4 font-medium text-brand-strong">
                          {log.actor?.full_name ?? "Sistema"}
                        </td>
                        <td className="py-2.5 pr-4 text-ink">
                          {AUDIT_ACTION_LABELS[log.action] ?? log.action}
                        </td>
                        <td className="py-2.5 font-mono text-caption text-ink-muted">
                          {log.table_name}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal: Adicionar ou convidar membro */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Adicionar ou convidar membro</DialogTitle>
            <DialogDescription>
              Informe o e-mail e personalize exatamente o que esta pessoa poderá
              acessar na fazenda.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInviteSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="invite-email">E-mail do usuário *</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="colaborador@fazenda.com.br"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="invite-name">Nome (opcional)</Label>
                <Input
                  id="invite-name"
                  placeholder="Ex.: Carlos Eduardo"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="invite-role">Perfil inicial</Label>
              <Select
                id="invite-role"
                value={inviteRole}
                onChange={(e) =>
                  handleInviteRoleChange(
                    e.target.value as Exclude<FarmRole, "owner">
                  )
                }
              >
                <option value="employee">Funcionário (campo / operacional)</option>
                <option value="admin">Administrador (gestão)</option>
              </Select>
            </div>

            <div className="space-y-2 rounded-card border border-line bg-canvas p-4">
              <p className="text-caption font-semibold uppercase tracking-wide text-brand-strong">
                Permissões personalizadas
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {permissionKeys.map((key) => {
                  const meta = PERMISSION_LABELS[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 border border-line/70"
                    >
                      <div className="min-w-0">
                        <p className="text-caption font-semibold text-brand-strong flex items-center gap-1.5">
                          {meta.label}
                          {meta.sensitive && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-caption text-amber-800">
                              Sensível
                            </span>
                          )}
                        </p>
                        <p className="text-caption text-ink-muted truncate">
                          {meta.description}
                        </p>
                      </div>
                      <Switch
                        checked={invitePerms[key]}
                        onCheckedChange={(checked) =>
                          setInvitePerms((prev) => ({ ...prev, [key]: checked }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={submittingInvite}>
                {submittingInvite ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Adicionar / Enviar convite"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Editar permissões de membro */}
      <Dialog
        open={Boolean(editingMember)}
        onOpenChange={(open) => {
          if (!open) setEditingMember(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          {editingMember && (
            <>
              <DialogHeader>
                <DialogTitle>
                  Permissões: {editingMember.profile?.full_name ?? "Membro"}
                </DialogTitle>
                <DialogDescription>
                  {editingMember.profile?.email}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-member-role">Perfil</Label>
                    <Select
                      id="edit-member-role"
                      value={editRole}
                      onChange={(e) =>
                        handleEditRoleChange(
                          e.target.value as Exclude<FarmRole, "owner">
                        )
                      }
                    >
                      <option value="employee">Funcionário</option>
                      <option value="admin">Administrador</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-member-status">Status na fazenda</Label>
                    <Select
                      id="edit-member-status"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as MemberStatus)
                      }
                    >
                      <option value="active">Ativo</option>
                      <option value="inactive">Inativo (acesso suspenso)</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2 rounded-card border border-line bg-canvas p-4">
                  <p className="text-caption font-semibold uppercase tracking-wide text-brand-strong">
                    Controle granular de módulos
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {permissionKeys.map((key) => {
                      const meta = PERMISSION_LABELS[key];
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 border border-line/70"
                        >
                          <div className="min-w-0">
                            <p className="text-caption font-semibold text-brand-strong flex items-center gap-1.5">
                              {meta.label}
                              {meta.sensitive && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-caption text-amber-800">
                                  Sensível
                                </span>
                              )}
                            </p>
                            <p className="text-caption text-ink-muted truncate">
                              {meta.description}
                            </p>
                          </div>
                          <Switch
                            checked={editPerms[key]}
                            onCheckedChange={(checked) =>
                              setEditPerms((prev) => ({
                                ...prev,
                                [key]: checked,
                              }))
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingMember(null)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={submittingEdit}>
                    {submittingEdit ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      "Salvar permissões"
                    )}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
