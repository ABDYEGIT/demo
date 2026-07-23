"use client";

/**
 * Recharts sarmalayıcıları — koyu tema.
 * Seri renkleri #161F29 zemin üzerinde CVD/kontrast doğrulamasından geçirildi.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const CHART = {
  amber: "#B5861C",
  teal: "#279C90",
  rust: "#C4633F",
  blue: "#7C8FD9",
  grid: "#2C3A47",
  text: "#8A96A3",
};

const axisProps = {
  stroke: CHART.grid,
  tick: { fill: CHART.text, fontSize: 11, fontFamily: "'IBM Plex Mono', monospace" },
  tickLine: false,
} as const;

const tooltipStyle = {
  contentStyle: {
    background: "#0E141B",
    border: `1px solid ${CHART.grid}`,
    borderRadius: 8,
    fontSize: 12,
    fontFamily: "'IBM Plex Sans', sans-serif",
  },
  labelStyle: { color: "#E8E4DA", fontWeight: 600 },
  itemStyle: { color: "#E8E4DA" },
  cursor: { stroke: CHART.grid, fill: "rgba(44,58,71,0.25)" },
} as const;

/** Tek para birimi için günlük ciro çizgisi (TRY ve EUR ayrı eksen gerektirdiğinden ayrı grafikler). */
export function RevenueLine({
  data,
  color,
  suffix,
}: {
  data: { gun: string; tutar: number }[];
  color: string;
  suffix: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={140}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="gun" {...axisProps} interval="preserveStartEnd" minTickGap={40} />
        <YAxis
          {...axisProps}
          width={52}
          tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}b` : String(v))}
        />
        <Tooltip
          {...tooltipStyle}
          formatter={(v) => [`${Number(v).toLocaleString("tr-TR")} ${suffix}`, "Ciro"]}
        />
        <Line isAnimationActive={false} type="monotone" dataKey="tutar" stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Pareto: nedenler toplam duruşun yüzdesi olarak + kümülatif çizgi (tek % ekseni). */
export function ParetoChart({
  data,
}: {
  data: { ad: string; yuzde: number; kumulatif: number; dakika: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 40 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="2 4" vertical={false} />
        <XAxis
          dataKey="ad"
          {...axisProps}
          interval={0}
          angle={-32}
          textAnchor="end"
          height={70}
          tick={{ ...axisProps.tick, fontSize: 10 }}
        />
        <YAxis {...axisProps} width={40} domain={[0, 100]} tickFormatter={(v: number) => `%${v}`} />
        <Tooltip
          {...tooltipStyle}
          formatter={(v, name) => {
            if (name === "Pay") return [`%${Number(v).toFixed(1)}`, name];
            return [`%${Number(v).toFixed(1)}`, "Kümülatif"];
          }}
        />
        <Bar isAnimationActive={false} dataKey="yuzde" name="Pay" fill={CHART.amber} radius={[4, 4, 0, 0]} maxBarSize={42} />
        <Line isAnimationActive={false} type="monotone" dataKey="kumulatif" name="Kümülatif" stroke={CHART.teal} strokeWidth={2} dot={{ r: 3 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Günlük OEE trendi (%). */
export function OeeTrendChart({ data }: { data: { gun: string; oee: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="gun" {...axisProps} interval="preserveStartEnd" minTickGap={40} />
        <YAxis {...axisProps} width={40} domain={[0, 100]} tickFormatter={(v: number) => `%${v}`} />
        <Tooltip {...tooltipStyle} formatter={(v) => [`%${Number(v).toFixed(1)}`, "OEE"]} />
        <Line isAnimationActive={false} type="monotone" dataKey="oee" stroke={CHART.teal} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Vardiya karşılaştırması — tek ölçü (OEE %), vardiya başına bir çubuk. */
export function ShiftBarChart({ data }: { data: { vardiya: string; oee: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={CHART.grid} strokeDasharray="2 4" vertical={false} />
        <XAxis dataKey="vardiya" {...axisProps} />
        <YAxis {...axisProps} width={40} domain={[0, 100]} tickFormatter={(v: number) => `%${v}`} />
        <Tooltip {...tooltipStyle} formatter={(v) => [`%${Number(v).toFixed(1)}`, "OEE"]} />
        <Bar isAnimationActive={false} dataKey="oee" fill={CHART.amber} radius={[4, 4, 0, 0]} maxBarSize={64} />
      </BarChart>
    </ResponsiveContainer>
  );
}
