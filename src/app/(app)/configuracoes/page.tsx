import { SettingsClient } from "@/components/configuracoes/settings-client";
import { getActiveFarmContext } from "@/lib/farm-context";

export default async function ConfiguracoesPage() {
  const ctx = await getActiveFarmContext();

  return (
    <SettingsClient
      profile={ctx.profile}
      farm={ctx.activeFarm}
      role={ctx.role}
    />
  );
}
