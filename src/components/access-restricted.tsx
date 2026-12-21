import Link from "next/link";
import { Button } from "@/components/ui/button";

export function AccessRestrictedCard({ moduleName }: { moduleName: string }) {
  return (
    <div className="mx-auto mt-10 max-w-lg space-y-4 rounded-card border border-line bg-surface p-8 text-center">
      <h1 className="text-heading font-bold text-ink">Sem acesso a {moduleName}</h1>
      <p className="text-body text-ink-muted">Peça acesso ao dono da fazenda.</p>
      <Button asChild variant="outline">
        <Link href="/dashboard">Voltar ao painel</Link>
      </Button>
    </div>
  );
}
