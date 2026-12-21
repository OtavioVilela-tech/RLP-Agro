"use client";

import * as React from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { MarginByPlotChart } from "@/components/dashboard/margin-by-plot-chart";
import { QuickEntry } from "@/components/ui/quick-entry";

export function UnitToggleDemo() {
  const [unit, setUnit] = React.useState<"alq" | "ha">("alq");
  return (
    <div className="flex flex-wrap items-center gap-4">
      <SegmentedControl
        label="Unidade de área"
        value={unit}
        onValueChange={setUnit}
        options={[
          { value: "alq", label: "Alqueire" },
          { value: "ha", label: "Hectare" },
        ]}
      />
      <span className="text-body text-ink-muted">
        Talhão 1: {unit === "alq" ? "2,5 Alq" : "12,1 ha"}
      </span>
    </div>
  );
}

export function MarginChartDemo() {
  return (
    <MarginByPlotChart
      data={[
        { name: "Talhão 1", margin: 48200 },
        { name: "Talhão 2", margin: 21500 },
        { name: "Talhão 4", margin: 6300 },
        { name: "Talhão 3", margin: -9800 },
      ]}
    />
  );
}

export function QuickEntryDemo() {
  return (
    <QuickEntry
      hrefs={{
        gasto: "#gasto",
        colheita: "#colheita",
        venda: "#venda",
        caderno: "#caderno",
      }}
    />
  );
}
