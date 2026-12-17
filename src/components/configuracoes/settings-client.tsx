"use client";

import * as React from "react";
import { useActionState } from "react";
import { CheckCircle2, Layers, Loader2, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  updateProfileAction,
  type ProfileActionState,
} from "@/app/(app)/configuracoes/actions";
import { ROLE_LABELS } from "@/lib/permissions";
import type { Farm, FarmRole, Profile } from "@/types/database";

const initialState: ProfileActionState = {};

const MODULAR_ACTIVITIES = [
  { name: "Cafeicultura", active: true, desc: "Talhões, safras, colheita em litros/sacas e beneficiamento." },
  { name: "Soja & Milho (Grãos)", active: false, desc: "Módulo futuro acoplável à mesma estrutura de talhões e custos." },
  { name: "Pecuária Leiteira", active: false, desc: "Módulo futuro para rebanho, ordenha e receita leiteira." },
  { name: "Pecuária de Corte", active: false, desc: "Módulo futuro para lotes de gado, manejo e venda de animais." },
];

export function SettingsClient({
  profile,
  farm,
  role,
}: {
  profile: Profile;
  farm: Farm;
  role: FarmRole;
}) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#183D2B]">
          Configurações
        </h1>
        <p className="text-sm text-[#747D76]">
          Preferências da sua conta, arquitetura modular da propriedade e
          preparo para uso em campo.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#287A4B]" />
              Meu perfil
            </CardTitle>
            <CardDescription>
              Perfil atual em {farm.name}: <strong>{ROLE_LABELS[role]}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={formAction} className="space-y-4">
              {state.error && (
                <FeedbackBanner type="error" message={state.error} />
              )}
              {state.success && (
                <FeedbackBanner type="success" message={state.success} />
              )}

              <div className="space-y-1.5">
                <Label htmlFor="settings-email">E-mail</Label>
                <Input
                  id="settings-email"
                  value={profile.email}
                  disabled
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Nome completo</Label>
                <Input
                  id="settings-name"
                  name="full_name"
                  defaultValue={profile.full_name}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-phone">Telefone / WhatsApp</Label>
                <Input
                  id="settings-phone"
                  name="phone"
                  placeholder="(34) 99999-9999"
                  defaultValue={profile.phone ?? ""}
                />
              </div>

              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  "Salvar perfil"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#287A4B]" />
              Arquitetura modular de atividades
            </CardTitle>
            <CardDescription>
              Estrutura preparada para expandir além da cafeicultura sem
              reconstruir o banco ou o financeiro.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {MODULAR_ACTIVITIES.map((mod) => (
              <div
                key={mod.name}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#DCE4DE] bg-[#F5F7F5]/70 p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-[#183D2B] flex items-center gap-2">
                    {mod.name}
                    {mod.active && (
                      <CheckCircle2 className="h-4 w-4 text-[#287A4B]" />
                    )}
                  </p>
                  <p className="text-xs text-[#747D76] mt-0.5">{mod.desc}</p>
                </div>
                <Badge variant={mod.active ? "default" : "muted"}>
                  {mod.active ? "Ativo" : "Planejado"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
