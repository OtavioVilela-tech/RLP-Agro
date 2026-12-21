import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect("/dashboard");
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <BrandLogo />
          <Button asChild variant="ghost">
            <Link href="/login">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-16 sm:px-6">
        <div className="max-w-2xl space-y-5">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">
            Quanto cada talhão deu de lucro, e por quê.
          </h1>
          <p className="text-title font-normal text-ink-muted">
            Gestão da fazenda de café, feita para o celular.
          </p>
          <div className="flex flex-wrap gap-3 pt-3">
            {configured ? (
              <Button asChild size="lg">
                <Link href="/cadastro">Criar conta</Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link href="/setup">Configurar ambiente</Link>
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Já tenho conta</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
