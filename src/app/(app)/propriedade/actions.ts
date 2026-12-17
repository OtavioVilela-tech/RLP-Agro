"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveFarmContext } from "@/lib/farm-context";
import { hasPermission } from "@/lib/permissions";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { PlotStatus } from "@/types/database";

const updateFarmSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da fazenda."),
  document: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().max(2, "Use a sigla do estado (ex.: MG).").optional(),
  address: z.string().trim().optional(),
  total_area: z.coerce.number().min(0, "Área total inválida.").default(0),
  productive_area: z.coerce.number().min(0, "Área produtiva inválida.").default(0),
  other_areas: z.coerce.number().min(0, "Outras áreas inválidas.").default(0),
});

const plotSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome ou identificação do talhão."),
  area_hectares: z.coerce
    .number()
    .positive("A área do talhão deve ser maior que zero."),
  coffee_variety: z.string().trim().optional(),
  plant_quantity: z
    .union([z.literal(""), z.coerce.number().int().min(0)])
    .optional(),
  spacing: z.string().trim().optional(),
  planting_year: z
    .union([
      z.literal(""),
      z.coerce
        .number()
        .int()
        .min(1900, "Ano de plantio inválido.")
        .max(2100, "Ano de plantio inválido."),
    ])
    .optional(),
  cultivation_system: z.string().trim().optional(),
  status: z.enum(["active", "formation", "renovation", "archived"]).default("active"),
  notes: z.string().trim().optional(),
});

export interface ActionResult {
  error?: string;
  success?: string;
}

export async function updateFarmAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_property")) {
    return {
      error: "Você não tem permissão para editar os dados da propriedade.",
    };
  }

  const parsed = updateFarmSchema.safeParse({
    name: formData.get("name"),
    document: formData.get("document") || undefined,
    city: formData.get("city") || undefined,
    state: formData.get("state") || undefined,
    address: formData.get("address") || undefined,
    total_area: formData.get("total_area") || 0,
    productive_area: formData.get("productive_area") || 0,
    other_areas: formData.get("other_areas") || 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const v = parsed.data;
  if (v.total_area > 0 && v.productive_area + v.other_areas > v.total_area) {
    return {
      error:
        "A soma da área produtiva com outras áreas não pode superar a área total.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const updatePayload = {
    name: v.name,
    document: v.document || null,
    city: v.city || null,
    state: v.state ? v.state.toUpperCase() : null,
    address: v.address || null,
    total_area: v.total_area,
    productive_area: v.productive_area,
    other_areas: v.other_areas,
  };

  const { error } = await supabase
    .from("farms")
    .update(updatePayload)
    .eq("id", ctx.activeFarm.id);

  if (error) {
    return { error: `Erro ao atualizar propriedade: ${error.message}` };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: "UPDATE_FARM",
    table_name: "farms",
    record_id: ctx.activeFarm.id,
    old_data: {
      name: ctx.activeFarm.name,
      total_area: ctx.activeFarm.total_area,
      productive_area: ctx.activeFarm.productive_area,
    },
    new_data: updatePayload,
  });

  revalidatePath("/propriedade");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
  return { success: "Dados da propriedade atualizados com sucesso." };
}

export async function createPlotAction(
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_plots")) {
    return { error: "Você não tem permissão para cadastrar talhões." };
  }

  const parsed = plotSchema.safeParse({
    name: formData.get("name"),
    area_hectares: formData.get("area_hectares"),
    coffee_variety: formData.get("coffee_variety") || undefined,
    plant_quantity: formData.get("plant_quantity") ?? "",
    spacing: formData.get("spacing") || undefined,
    planting_year: formData.get("planting_year") ?? "",
    cultivation_system: formData.get("cultivation_system") || undefined,
    status: (formData.get("status") as PlotStatus) || "active",
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados do talhão inválidos." };
  }

  const v = parsed.data;
  const supabase = await createServerSupabaseClient();

  const insertPayload = {
    farm_id: ctx.activeFarm.id,
    name: v.name,
    area_hectares: v.area_hectares,
    coffee_variety: v.coffee_variety || null,
    plant_quantity:
      v.plant_quantity === "" || v.plant_quantity === undefined
        ? null
        : Number(v.plant_quantity),
    spacing: v.spacing || null,
    planting_year:
      v.planting_year === "" || v.planting_year === undefined
        ? null
        : Number(v.planting_year),
    cultivation_system: v.cultivation_system || null,
    status: v.status,
    notes: v.notes || null,
  };

  const { data: created, error } = await supabase
    .from("plots")
    .insert(insertPayload)
    .select("*")
    .single();

  if (error || !created) {
    return { error: `Erro ao cadastrar talhão: ${error?.message ?? "falha desconhecida"}` };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: "CREATE_PLOT",
    table_name: "plots",
    record_id: created.id,
    new_data: insertPayload,
  });

  revalidatePath("/propriedade");
  revalidatePath("/dashboard");
  return { success: `Talhão "${v.name}" cadastrado com sucesso.` };
}

export async function updatePlotAction(
  plotId: string,
  _prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_plots")) {
    return { error: "Você não tem permissão para editar talhões." };
  }

  const parsed = plotSchema.safeParse({
    name: formData.get("name"),
    area_hectares: formData.get("area_hectares"),
    coffee_variety: formData.get("coffee_variety") || undefined,
    plant_quantity: formData.get("plant_quantity") ?? "",
    spacing: formData.get("spacing") || undefined,
    planting_year: formData.get("planting_year") ?? "",
    cultivation_system: formData.get("cultivation_system") || undefined,
    status: (formData.get("status") as PlotStatus) || "active",
    notes: formData.get("notes") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados do talhão inválidos." };
  }

  const v = parsed.data;
  const supabase = await createServerSupabaseClient();

  const { data: existing } = await supabase
    .from("plots")
    .select("*")
    .eq("id", plotId)
    .eq("farm_id", ctx.activeFarm.id)
    .maybeSingle();

  if (!existing) {
    return { error: "Talhão não encontrado nesta propriedade." };
  }

  const updatePayload = {
    name: v.name,
    area_hectares: v.area_hectares,
    coffee_variety: v.coffee_variety || null,
    plant_quantity:
      v.plant_quantity === "" || v.plant_quantity === undefined
        ? null
        : Number(v.plant_quantity),
    spacing: v.spacing || null,
    planting_year:
      v.planting_year === "" || v.planting_year === undefined
        ? null
        : Number(v.planting_year),
    cultivation_system: v.cultivation_system || null,
    status: v.status,
    notes: v.notes || null,
  };

  const { error } = await supabase
    .from("plots")
    .update(updatePayload)
    .eq("id", plotId)
    .eq("farm_id", ctx.activeFarm.id);

  if (error) {
    return { error: `Erro ao atualizar talhão: ${error.message}` };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: "UPDATE_PLOT",
    table_name: "plots",
    record_id: plotId,
    old_data: existing,
    new_data: updatePayload,
  });

  revalidatePath("/propriedade");
  revalidatePath("/dashboard");
  return { success: `Talhão "${v.name}" atualizado com sucesso.` };
}

export async function togglePlotArchiveAction(
  plotId: string,
  nextStatus: PlotStatus
): Promise<ActionResult> {
  const ctx = await getActiveFarmContext();
  if (!hasPermission(ctx.role, ctx.permissions, "manage_plots")) {
    return { error: "Você não tem permissão para alterar o status de talhões." };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("plots")
    .select("id, name, status")
    .eq("id", plotId)
    .eq("farm_id", ctx.activeFarm.id)
    .maybeSingle();

  if (!existing) {
    return { error: "Talhão não encontrado nesta propriedade." };
  }

  const { error } = await supabase
    .from("plots")
    .update({ status: nextStatus })
    .eq("id", plotId)
    .eq("farm_id", ctx.activeFarm.id);

  if (error) {
    return { error: `Erro ao alterar status do talhão: ${error.message}` };
  }

  await supabase.from("audit_logs").insert({
    farm_id: ctx.activeFarm.id,
    user_id: ctx.user.id,
    action: nextStatus === "archived" ? "ARCHIVE_PLOT" : "RESTORE_PLOT",
    table_name: "plots",
    record_id: plotId,
    old_data: { status: existing.status },
    new_data: { status: nextStatus },
  });

  revalidatePath("/propriedade");
  revalidatePath("/dashboard");
  return {
    success:
      nextStatus === "archived"
        ? `Talhão "${existing.name}" arquivado.`
        : `Talhão "${existing.name}" reativado.`,
  };
}
