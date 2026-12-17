import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function PhaseModulePreview({
  phase,
  title,
  subtitle,
  features,
  tablesReady,
}: {
  phase: string;
  title: string;
  subtitle: string;
  features: string[];
  tablesReady: string[];
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="coffee">
              <Clock className="h-3 w-3" />
              {phase}
            </Badge>
            <Badge variant="default">Estrutura do banco pronta</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#183D2B]">
            {title}
          </h1>
          <p className="text-sm text-[#747D76] mt-1">{subtitle}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/propriedade">
            Ir para Minha propriedade
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Funcionalidades planejadas para este módulo</CardTitle>
            <CardDescription>
              Implementação progressiva seguindo o roteiro do projeto.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {features.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 rounded-lg bg-[#F5F7F5] px-3 py-2.5 text-sm text-[#14241B]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#287A4B] mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tabelas e isolamento já preparados</CardTitle>
            <CardDescription>
              Schema PostgreSQL, RLS por propriedade (`farm_id`) e chaves
              estrangeiras já configurados na migration inicial.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {tablesReady.map((table) => (
                <code
                  key={table}
                  className="rounded-md border border-[#DCE4DE] bg-[#E8F2EA]/60 px-2.5 py-1 font-mono text-xs font-medium text-[#183D2B]"
                >
                  {table}
                </code>
              ))}
            </div>
            <p className="text-xs text-[#747D76] leading-relaxed">
              Na Fase 1 você já pode cadastrar sua propriedade, configurar os
              talhões da lavoura e definir permissões da equipe — dados que serão
              usados diretamente por este módulo nas próximas etapas.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
