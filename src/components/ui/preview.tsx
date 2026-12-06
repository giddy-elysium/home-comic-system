import { cn } from "@/lib/utils";

export function PreviewBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-control border border-dashed border-border-strong px-2 py-0.5 text-caption font-semibold tracking-[0.08em] text-muted uppercase",
        className
      )}
    >
      Preview
    </span>
  );
}

export function PreviewSection({ title, note, children, actions }: { title: string; note: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="mt-10" aria-label={`${title} (preview)`}>
      <div className="flex items-center gap-3">
        <h2 className="font-display text-h2 font-semibold">{title}</h2>
        <PreviewBadge />
      </div>
      <p className="mt-1 text-small text-muted">{note}</p>
      <div className="mt-4" inert>
        {children}
      </div>
      {actions && <div className="mt-4 flex gap-3">{actions}</div>}
    </section>
  );
}
