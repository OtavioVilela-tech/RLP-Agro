import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { CreateFarmForm } from "@/components/onboarding/create-farm-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthenticatedProfile } from "@/lib/farm-context";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;
  const { supabase, user, profile } = await getAuthenticatedProfile();

  const { data: existingMemberships } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user.id)
    .eq("status", "active");

  const hasFarms = (existingMemberships?.length ?? 0) > 0;
  if (hasFarms && params.new !== "1") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#F5F7F5] px-4 py-10">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          {hasFarms && (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#287A4B] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar ao painel
            </Link>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              {hasFarms
                ? "Cadastrar nova propriedade"
                : `Bem-vindo(a), ${profile.full_name}!`}
            </CardTitle>
            <CardDescription>
              Cadastre os dados básicos da sua fazenda. Você poderá completar ou
              alterar as áreas e os talhões a qualquer momento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateFarmForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
