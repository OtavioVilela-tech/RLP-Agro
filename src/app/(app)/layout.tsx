import { AppShell } from "@/components/app-shell";
import { getActiveFarmContext } from "@/lib/farm-context";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getActiveFarmContext();

  return (
    <AppShell
      profile={ctx.profile}
      activeFarm={ctx.activeFarm}
      role={ctx.role}
      permissions={ctx.permissions}
      farms={ctx.farms}
    >
      {children}
    </AppShell>
  );
}
