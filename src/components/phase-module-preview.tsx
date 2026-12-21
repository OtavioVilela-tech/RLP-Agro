import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Tela de módulo ainda não construído. Fica fora do menu até ficar pronto. */
export function PhaseModulePreview({
  title,
  features,
}: {
  title: string;
  features: string[];
  phase?: string;
  subtitle?: string;
  tablesReady?: string[];
}) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-page font-bold text-ink">{title}</h1>
        <p className="text-body text-ink-muted">Em construção.</p>
      </div>

      <ul className="divide-y divide-line rounded-card border border-line bg-surface">
        {features.map((item) => (
          <li key={item} className="px-5 py-4 text-body text-ink">
            {item}
          </li>
        ))}
      </ul>

      <div>
        <Button asChild variant="outline">
          <Link href="/dashboard">Voltar ao painel</Link>
        </Button>
      </div>
    </div>
  );
}
