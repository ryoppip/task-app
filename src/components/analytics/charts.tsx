"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { ReactNode } from "react";

/** グラフの色は globals.css のトークンを使う */
const COLOR = {
  mark: "var(--color-primary)",
  grid: "var(--color-line)",
  text: "var(--color-muted)",
  surface: "var(--color-card)",
};
const AXIS_TICK = { fill: COLOR.text, fontSize: 12 };

function ChartTooltip({
  active,
  payload,
  label,
  format,
}: TooltipContentProps & { format: (value: number) => string }) {
  const value = payload?.[0]?.value;
  if (!active || typeof value !== "number") return null;
  return (
    <div className="rounded-control border border-line bg-card px-3 py-2 text-sm shadow-sm">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-semibold text-foreground">{format(value)}</p>
    </div>
  );
}

/** 表で見る(読み上げ・色が見分けにくい人向けに、同じ数値を表でも出す) */
function DataTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: [string, string];
  rows: [string, string][];
}) {
  return (
    <details className="mt-2">
      <summary className="rounded-control py-1 text-xs text-muted">表で見る</summary>
      <table className="mt-2 w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th className="py-1 font-normal">{headers[0]}</th>
            <th className="py-1 text-right font-normal">{headers[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, value]) => (
            <tr key={name} className="border-b border-line last:border-0">
              <td className="py-1">{name}</td>
              <td className="py-1 text-right tabular-nums">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

interface SeriesPoint {
  label: string;
  value: number | null;
}

function ChartFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

/** 期間ごとの量(1系列の縦棒) */
export function ColumnChart({
  title,
  data,
  unit,
}: {
  title: string;
  data: SeriesPoint[];
  unit: string;
}) {
  const format = (value: number) => `${value.toLocaleString("ja-JP")}${unit}`;
  return (
    <>
      <ChartFrame label={`${title}の棒グラフ`}>
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -16 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke={COLOR.grid} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: COLOR.grid }} interval="preserveStartEnd" />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: COLOR.grid, opacity: 0.6 }}
            content={(props) => <ChartTooltip {...props} format={format} />}
          />
          <Bar dataKey="value" fill={COLOR.mark} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ChartFrame>
      <DataTable
        caption={title}
        headers={["期間", title]}
        rows={data.map(({ label, value }) => [label, value === null ? "-" : format(value)])}
      />
    </>
  );
}

/** 割合の推移(1系列の折れ線、0〜100%) */
export function RateLineChart({ title, data }: { title: string; data: SeriesPoint[] }) {
  const format = (value: number) => `${Math.round(value)}%`;
  return (
    <>
      <ChartFrame label={`${title}の折れ線グラフ`}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke={COLOR.grid} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: COLOR.grid }} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={AXIS_TICK} tickLine={false} axisLine={false} unit="%" />
          <Tooltip
            cursor={{ stroke: COLOR.text, strokeDasharray: "3 3" }}
            content={(props) => <ChartTooltip {...props} format={format} />}
          />
          <Line
            dataKey="value"
            stroke={COLOR.mark}
            strokeWidth={2}
            dot={{ r: 4, fill: COLOR.mark, stroke: COLOR.surface, strokeWidth: 2 }}
            activeDot={{ r: 5, fill: COLOR.mark, stroke: COLOR.surface, strokeWidth: 2 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ChartFrame>
      <DataTable
        caption={title}
        headers={["週", "達成率"]}
        rows={data.map(({ label, value }) => [label, value === null ? "予定なし" : format(value)])}
      />
    </>
  );
}

/** 内訳(1系列の横棒、多い順)。値は棒の先に書く */
export function BreakdownChart({
  title,
  data,
}: {
  title: string;
  data: { label: string; value: number }[];
}) {
  const format = (value: number) => `${value.toLocaleString("ja-JP")}回`;
  const height = Math.max(120, data.length * 40 + 16);
  return (
    <>
      <div role="img" aria-label={`${title}の横棒グラフ`} style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barCategoryGap={8}>
            <XAxis type="number" hide allowDecimals={false} />
            <YAxis type="category" dataKey="label" width={112} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: COLOR.grid, opacity: 0.6 }}
              content={(props) => <ChartTooltip {...props} format={format} />}
            />
            <Bar dataKey="value" fill={COLOR.mark} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
              <LabelList dataKey="value" position="right" fill="var(--color-foreground)" fontSize={12} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable
        caption={title}
        headers={["項目", "達成回数"]}
        rows={data.map(({ label, value }) => [label, format(value)])}
      />
    </>
  );
}
