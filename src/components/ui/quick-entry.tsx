"use client";

import * as React from "react";
import Link from "next/link";
import { Coins, NotebookPen, Plus, Receipt, Sprout } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

export type QuickEntryKind = "gasto" | "colheita" | "venda" | "caderno";

const KINDS: Record<
  QuickEntryKind,
  { label: string; description: string; icon: React.ComponentType<{ className?: string }> }
> = {
  gasto: { label: "Gasto", description: "Adubo, defensivo, diária, diesel…", icon: Receipt },
  colheita: { label: "Colheita", description: "Sacas colhidas por talhão", icon: Sprout },
  venda: { label: "Venda", description: "Sacas vendidas e preço", icon: Coins },
  caderno: { label: "Caderno de campo", description: "Aplicação, adubação, poda", icon: NotebookPen },
};

/**
 * Botão "+ Lançar" fixo no canto da tela. Abre as 4 opções de lançamento.
 * Meta: qualquer lançamento em até 15 segundos.
 */
export function QuickEntry({
  hrefs,
  className,
}: {
  hrefs: Partial<Record<QuickEntryKind, string>>;
  className?: string;
}) {
  const items = (Object.keys(KINDS) as QuickEntryKind[]).filter((k) => hrefs[k]);
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "fixed bottom-5 right-5 z-40 inline-flex h-touch-lg items-center gap-2 rounded-full bg-brand pl-5 pr-6 text-title font-bold text-on-brand shadow-float hover:bg-brand-strong cursor-pointer",
            className
          )}
        >
          <Plus aria-hidden className="size-6" />
          Lançar
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>O que você quer lançar?</DialogTitle>
          <DialogDescription>Escolha uma opção. Leva poucos segundos.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {items.map((k) => {
            const { label, description, icon: Icon } = KINDS[k];
            return (
              <Link
                key={k}
                href={hrefs[k]!}
                onClick={() => setOpen(false)}
                className="flex min-h-32 flex-col justify-between gap-2 rounded-card border border-line bg-surface p-4 hover:border-brand hover:bg-brand-soft"
              >
                <Icon className="size-7 text-brand-strong" />
                <span>
                  <span className="block text-title font-semibold text-ink">{label}</span>
                  <span className="block text-caption text-ink-muted">{description}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
