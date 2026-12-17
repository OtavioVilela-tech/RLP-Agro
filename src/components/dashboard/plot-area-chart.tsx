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

export function PlotAreaChart({ data }: { data: PlotChartDatum[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#DCE4DE] bg-[#F5F7F5]/60 text-sm text-[#747D76]">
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
          <CartesianGrid strokeDasharray="3 3" stroke="#DCE4DE" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "#747D76", fontSize: 12 }}
            axisLine={{ stroke: "#DCE4DE" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#747D76", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            unit=" ha"
          />
          <Tooltip
            formatter={(value) => [`${Number(value).toFixed(2)} ha`, "Área"]}
            contentStyle={{
              backgroundColor: "#FFFFFF",
              borderColor: "#DCE4DE",
              borderRadius: "10px",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="area"
            fill="#287A4B"
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
