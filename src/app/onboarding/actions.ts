"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ACTIVE_FARM_COOKIE } from "@/lib/farm-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const createFarmSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da fazenda (mínimo 2 caracteres)."),
  document: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().max(2, "Use a sigla do estado (ex.: MG).").optional(),
  address: z.string().trim().optional(),
  total_area: z.coerce.number().min(0, "A área total não pode ser negativa.").default(0),
  productive_area: z.coerce
    .number()
    .min(0, "A área produtiva não pode ser negativa.")
    .default(0),
  other_areas: z.coerce.number().min(0, "Outras áreas não podem ser negativas.").default(0),
});

export interface CreateFarmState {
  error?: string;
}

export async function createFarmAction(
  _prevState: CreateFarmState,
  formData: FormData
): Promise<CreateFarmState> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const parsed = createFarmSchema.safeParse({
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

  const values = parsed.data;
  if (
    values.total_area > 0 &&
    values.productive_area + values.other_areas > values.total_area
  ) {
    return {
      error:
        "A soma da área produtiva com outras áreas não pode ultrapassar a área total da fazenda.",
    };
  }

  const { data: farm, error } = await supabase.rpc("create_farm_with_owner", {
    p_name: values.name,
    p_document: values.document ?? null,
    p_city: values.city ?? null,
    p_state: values.state ? values.state.toUpperCase() : null,
    p_address: values.address ?? null,
    p_total_area: values.total_area,
    p_productive_area: values.productive_area,
    p_other_areas: values.other_areas,
  });

  if (error || !farm) {
    return {
      error: error?.message ?? "Não foi possível cadastrar a propriedade.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_FARM_COOKIE, farm.id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  redirect("/propriedade?welcome=1");
}
