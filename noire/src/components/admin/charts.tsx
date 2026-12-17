"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMoney } from "@/components/providers/settings-provider";

const AXIS = { stroke: "rgba(243,239,233,0.35)", fontSize: 11, tickLine: false, axisLine: false } as const;
const GRID = "rgba(243,239,233,0.07)";

function TooltipBox({ active, payload, label, format }: { active?: boolean; payload?: { value: number; name: string; payload: Record<string, unknown> }[]; label?: string; format: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-ink/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="text-smoke">{label}</p>
      {payload.map((p) => <p key={p.name} className="mt-1 font-mono text-bone">{format(p.value)}</p>)}
    </div>
  );
}

export function RevenueChart({ data, height = 280 }: { data: { d: string; revenue: number; orders: number }[]; height?: number }) {
  const money = useMoney();
  const rows = data.map((r) => ({ ...r, label: new Date(r.d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }));
  return (
    <div style={{ height }} role="img" aria-label={`Daily revenue, last ${data.length} days`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" {...AXIS} minTickGap={28} />
          <YAxis {...AXIS} width={64} tickFormatter={(v) => money(v).replace(/[.,]00$/, "")} />
          <Tooltip cursor={{ stroke: "rgba(243,239,233,0.3)" }} content={<TooltipBox format={money} />} />
          <Area type="monotone" dataKey="revenue" name="Revenue" stroke="var(--brand-primary)" strokeWidth={2} fill="url(#rev)" activeDot={{ r: 5, stroke: "#07060a", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBarChart({ data, format = "money", height }: { data: { name: string; value: number }[]; format?: "money" | "count"; height?: number }) {
  const money = useMoney();
  const fmt = format === "money" ? money : (n: number) => String(n);
  return (
    <div style={{ height: height ?? Math.max(160, data.length * 40) }} role="img" aria-label="Bar chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }} barCategoryGap={8}>
          <CartesianGrid stroke={GRID} horizontal={false} />
          <XAxis type="number" {...AXIS} tickFormatter={(v) => (format === "money" ? fmt(v).replace(/[.,]00$/, "") : String(v))} />
          <YAxis type="category" dataKey="name" {...AXIS} width={120} stroke="rgba(243,239,233,0.6)" />
          <Tooltip cursor={{ fill: "rgba(243,239,233,0.04)" }} content={<TooltipBox format={fmt} />} />
          <Bar dataKey="value" name="Value" fill="var(--brand-primary)" radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
