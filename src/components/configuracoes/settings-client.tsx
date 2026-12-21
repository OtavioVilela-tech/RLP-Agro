"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
import type { Profile } from "@/types/database";

const initialState: ProfileActionState = {};

export function SettingsClient({ profile }: { profile: Profile }) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-page font-bold text-ink">
          Configurações
        </h1>
      </div>

      <div className="max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>Meu perfil</CardTitle>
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
      </div>
    </div>
  );
}
