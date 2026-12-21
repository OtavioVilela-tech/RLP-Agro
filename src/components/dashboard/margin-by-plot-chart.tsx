"use client";

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatSigned } from "@/lib/utils";

export interface PlotMarginDatum {
  name: string;
  /** Margem em R$ (por área ou total, conforme o título do gráfico). */
  margin: number;
}

const compact = (n: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);

/**
 * Margem por talhão: barras horizontais divergentes a partir do zero.
 * Lucro em verde, prejuízo em vermelho, sempre com sinal no rótulo.
 * O título (fora do componente) deve dizer a conclusão,
 * ex.: "Talhão 3 deu prejuízo; Talhão 1 sustenta a safra".
 */
export function MarginByPlotChart({ data }: { data: PlotMarginDatum[] }) {
  const sorted = [...data].sort((a, b) => b.margin - a.margin);
  const height = Math.max(160, sorted.length * 52 + 40);

  return (
    <div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted}
            layout="vertical"
            margin={{ top: 8, right: 120, left: 8, bottom: 8 }}
            barCategoryGap={10}
          >
            <XAxis type="number" hide domain={["dataMin", "dataMax"]} />
            <YAxis
              type="category"
              dataKey="name"
              width={110}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--ink)", fontSize: 16, fontWeight: 600 }}
            />
            <ReferenceLine x={0} stroke="var(--line-strong)" strokeWidth={1} />
            <Tooltip
              cursor={{ fill: "var(--surface-sunken)" }}
              formatter={(value) => [formatSigned(Number(value)), "Margem"]}
              contentStyle={{
                backgroundColor: "var(--surface)",
                borderColor: "var(--line)",
                borderRadius: 10,
                color: "var(--ink)",
                fontSize: 14,
              }}
            />
            <Bar dataKey="margin" radius={4} maxBarSize={32} isAnimationActive={false}>
              {sorted.map((d) => (
                <Cell
                  key={d.name}
                  fill={d.margin >= 0 ? "var(--profit)" : "var(--loss)"}
                />
              ))}
              <LabelList
                dataKey="margin"
                content={(props) => {
                  const x = Number(props.x ?? 0);
                  const y = Number(props.y ?? 0);
                  const w = Number(props.width ?? 0);
                  const h = Number(props.height ?? 0);
                  // Sempre à direita da barra; no prejuízo, à direita do zero.
                  return (
                    <text
                      x={Math.max(x, x + w) + 8}
                      y={y + h / 2}
                      dominantBaseline="central"
                      style={{ fill: "var(--ink)", fontSize: 14, fontWeight: 700 }}
                    >
                      {formatSigned(Number(props.value), compact)}
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-body">
        <summary className="cursor-pointer py-2 font-semibold text-brand-strong">
          Ver em tabela
        </summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead>
            <tr className="border-b border-line text-ink-muted">
              <th className="py-2 font-medium">Talhão</th>
              <th className="py-2 text-right font-medium">Margem</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((d) => (
              <tr key={d.name} className="border-b border-line">
                <td className="py-2">{d.name}</td>
                <td className="py-2 text-right font-semibold">
                  {d.margin === 0 ? formatCurrency(0) : formatSigned(d.margin)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
