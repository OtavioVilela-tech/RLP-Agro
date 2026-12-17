"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActiveFarmContext } from "@/lib/farm-context";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Informe seu nome completo."),
  phone: z.string().trim().optional(),
});

export interface ProfileActionState {
  error?: string;
  success?: string;
}

export async function updateProfileAction(
  _prev: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const ctx = await getActiveFarmContext();
  const parsed = profileSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
    })
    .eq("id", ctx.user.id);

  if (error) {
    return { error: `Erro ao atualizar perfil: ${error.message}` };
  }

  revalidatePath("/configuracoes");
  revalidatePath("/", "layout");
  return { success: "Seus dados pessoais foram atualizados." };
}
