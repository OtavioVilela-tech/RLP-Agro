"use client";

import * as React from "react";
import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackBanner } from "@/components/ui/feedback-banner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { createFarmAction, type CreateFarmState } from "@/app/onboarding/actions";

const UF_LIST = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

const initialState: CreateFarmState = {};

export function CreateFarmForm() {
  const [state, formAction, isPending] = useActionState(
    createFarmAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <FeedbackBanner type="error" message={state.error} />}

      <div className="space-y-1.5">
        <Label htmlFor="name">Nome da fazenda / propriedade *</Label>
        <Input
          id="name"
          name="name"
          placeholder="Ex.: Fazenda Boa Esperança"
          required
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="document">CPF ou CNPJ (opcional)</Label>
          <Input
            id="document"
            name="document"
            placeholder="000.000.000-00"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="city">Município</Label>
            <Input id="city" name="city" placeholder="Ex.: Patrocínio" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="state">UF</Label>
            <Select id="state" name="state" defaultValue="MG">
              <option value="">--</option>
              {UF_LIST.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="address">Endereço ou referência rural (opcional)</Label>
        <Input
          id="address"
          name="address"
          placeholder="Ex.: Rodovia MG-230, km 18, Zona Rural"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="total_area">Área total (ha)</Label>
          <Input
            id="total_area"
            name="total_area"
            type="number"
            step="0.01"
            min="0"
            placeholder="0,00"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="productive_area">Área produtiva (ha)</Label>
          <Input
            id="productive_area"
            name="productive_area"
            type="number"
            step="0.01"
            min="0"
            placeholder="0,00"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="other_areas">Outras áreas (ha)</Label>
          <Input
            id="other_areas"
            name="other_areas"
            type="number"
            step="0.01"
            min="0"
            placeholder="0,00"
          />
        </div>
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Salvando propriedade...
          </>
        ) : (
          <>
            Salvar propriedade e continuar
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
