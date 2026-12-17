import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
        {description && <p className="mt-2 text-sm text-smoke">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className, title, action }: { children: React.ReactNode; className?: string; title?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-panel/60 p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="text-sm font-medium">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, delta, hint }: { label: string; value: string; delta?: number | null; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-panel/60 p-5">
      <p className="text-xs text-smoke">{label}</p>
      <p className="mt-3 font-display text-3xl tabular-nums" data-testid={`stat-${label}`}>{value}</p>
      <p className="mt-2 text-xs text-mist">
        {delta !== undefined && delta !== null && (
          <span className={cn("mr-1.5 font-mono", delta >= 0 ? "text-emerald-300" : "text-red-300")}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}%</span>
        )}
        {hint}
      </p>
    </div>
  );
}

export function Pagination({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-between text-sm">
      <span className="text-smoke">Page {page} of {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link href={href(page - 1)} className="btn btn-ghost btn-sm">Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="btn btn-ghost btn-sm">Next</Link>}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line p-10 text-center text-sm text-smoke">{children}</div>;
}
