"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface PlotChartDatum {
  name: string;
  area: number;
  variety: string;
}

/** Área por talhão, uma série só (chart-1). `area` já vem na unidade de `unitLabel`. */
export function PlotAreaChart({
  data,
  unitLabel = "ha",
}: {
  data: PlotChartDatum[];
  unitLabel?: string;
}) {
  const fmt = (n: number) =>
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(n);
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-card border border-dashed border-line bg-canvas/60 text-body text-ink-muted">
        Cadastre talhões em Minha propriedade para visualizar a distribuição de áreas.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "var(--ink-muted)", fontSize: 14 }}
            axisLine={{ stroke: "var(--line)" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "var(--ink-muted)", fontSize: 14 }}
            axisLine={false}
            tickLine={false}
            unit={` ${unitLabel}`}
          />
          <Tooltip
            formatter={(value) => [`${fmt(Number(value))} ${unitLabel}`, "Área"]}
            contentStyle={{
              backgroundColor: "var(--surface)",
              borderColor: "var(--line)",
              borderRadius: "10px",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="area"
            fill="var(--chart-1)"
            radius={[4, 4, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
