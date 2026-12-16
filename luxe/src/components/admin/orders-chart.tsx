"use client";
import { useState } from "react";

/** Single-series bar chart: orders per day, last 14 days. Hover tooltip + table view. */
export function OrdersChart({ days }: { days: { date: string; count: number; revenue: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 700, H = 220, pad = { l: 28, r: 8, t: 16, b: 28 };
  const max = Math.max(1, ...days.map((d) => d.count));
  const step = (W - pad.l - pad.r) / days.length;
  const bw = Math.max(4, step - 2); // 2px surface gap between bars
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = Array.from(new Set([0, Math.ceil(max / 2), max]));
  const label = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  return (
    <figure className="rounded border border-ivory/10 bg-coal p-5">
      <figcaption className="mb-3 text-[10px] tracking-[0.18em] text-ivory/50 uppercase">Orders per day · last 14 days</figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Orders per day, last 14 days">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#f5f0e7" strokeOpacity={t === 0 ? 0.25 : 0.07} />
              <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#f5f0e7" fillOpacity="0.45">{t}</text>
            </g>
          ))}
          {days.map((d, i) => {
            const x = pad.l + i * step + 1;
            const top = y(d.count), base = y(0), h = Math.max(0, base - top);
            const r = Math.min(4, h);
            return (
              <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={pad.l + i * step} y={pad.t} width={step} height={H - pad.t - pad.b} fill="transparent" />
                {h > 0 && <path d={`M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${base} Z`} fill="#c8a86b" fillOpacity={hover === null || hover === i ? 1 : 0.45} />}
                {(i % 3 === 0 || i === days.length - 1) && <text x={x + bw / 2} y={H - 10} textAnchor="middle" fontSize="10" fill="#f5f0e7" fillOpacity="0.45">{label(d.date)}</text>}
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-0 rounded border border-ivory/15 bg-ink px-3 py-2 text-xs shadow-xl" style={{ left: `${((pad.l + hover * step + step / 2) / W) * 100}%`, transform: "translateX(-50%)" }}>
            <p className="text-ivory/50">{label(days[hover].date)}</p>
            <p>{days[hover].count} orders</p>
            <p className="text-ivory/60">{days[hover].revenue.toLocaleString("en")} so‘m</p>
          </div>
        )}
      </div>
      <details className="mt-3 text-xs text-ivory/60">
        <summary className="cursor-pointer text-ivory/40">Table view</summary>
        <table className="mt-2 w-full"><tbody>{days.map((d) => <tr key={d.date} className="border-t border-ivory/5"><td className="py-1">{label(d.date)}</td><td className="text-right">{d.count}</td><td className="text-right">{d.revenue.toLocaleString("en")}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
