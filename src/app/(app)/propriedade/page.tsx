import { PropertyClient } from "@/components/propriedade/property-client";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Plot } from "@/types/database";

export default async function PropriedadePage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const params = await searchParams;
  const ctx = await getActiveFarmContext();
  const supabase = await createServerSupabaseClient();

  const [{ data: ownerProfile }, { data: plotsData }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", ctx.activeFarm.owner_id)
      .maybeSingle(),
    supabase
      .from("plots")
      .select("*")
      .eq("farm_id", ctx.activeFarm.id)
      .order("name", { ascending: true }),
  ]);

  const plots: Plot[] = (plotsData ?? []).map((p) => ({
    ...p,
    area_hectares: Number(p.area_hectares),
  }));

  return (
    <PropertyClient
      farm={ctx.activeFarm}
      ownerName={ownerProfile?.full_name ?? ctx.profile.full_name}
      plots={plots}
      canManageProperty={hasPermission(
        ctx.role,
        ctx.permissions,
        "manage_property"
      )}
      canManagePlots={hasPermission(ctx.role, ctx.permissions, "manage_plots")}
      showWelcome={params.welcome === "1"}
    />
  );
}
