import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function AccessRestrictedCard({ moduleName }: { moduleName: string }) {
  return (
    <Card className="max-w-lg mx-auto mt-10">
      <CardContent className="p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-heading font-bold text-ink">
            Acesso restrito a {moduleName}
          </h1>
          <p className="text-body text-ink-muted">
            Seu perfil atual não possui permissão para visualizar este módulo.
            Solicite ao proprietário da fazenda caso precise de acesso.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/dashboard">Voltar à Visão geral</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
