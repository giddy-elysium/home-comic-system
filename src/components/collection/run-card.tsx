import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Progress } from "@/components/ui/progress";
import { runHref, yearsLabel, type CatalogSeries } from "@/lib/catalog";
import type { RunStats } from "@/lib/run-stats";
import { cn } from "@/lib/utils";

export const cardSizes = {
  s: { label: "Small", min: 132, image: 200 },
  m: { label: "Medium", min: 184, image: 280 },
  l: { label: "Large", min: 264, image: 400 }
} as const;

export type CardSize = keyof typeof cardSizes;

type RunCardProps = { series: CatalogSeries; stats: RunStats; cover: string | null; size: CardSize };

function Count({ value, label, className }: { value: number; label: string; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap", value === 0 && "text-muted", className)}>
      <span className="font-semibold">{value}</span> {label}
    </span>
  );
}

export function RunCard({ series, stats, cover, size }: RunCardProps) {
  const small = size === "s";
  const headingId = `run-${series.id}`;

  return (
    <li className="flex min-w-0 flex-col">
      <Link href={runHref(series)} className="group rounded-cover" aria-describedby={`${headingId}-counts`}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-cover bg-shelf shadow-cover transition-transform group-hover:-translate-y-0.5">
          {cover ? (
            <Image src={cover} alt="" fill sizes={`${cardSizes[size].image}px`} className="object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center p-3 text-center font-display text-small font-semibold text-muted">{series.title}</span>
          )}
          {stats.complete && (
            <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-owned px-2 py-1 text-caption font-bold text-on-owned">
              <Check aria-hidden className="size-3" strokeWidth={3} />
              <span className={cn(small && "sr-only")}>Complete</span>
            </span>
          )}
        </div>
        <h2 id={headingId} className={cn("mt-3 font-semibold group-hover:underline", small ? "text-small" : "text-body", "line-clamp-2")}>
          {series.title}
        </h2>
      </Link>
      <p className="mt-0.5 caption tracking-normal normal-case">
        {series.publisher} · {yearsLabel(series)}
      </p>

      <div className="mt-2">
        <Progress value={stats.owned} max={stats.released} label={`${series.title} progress`} />
      </div>

      <p id={`${headingId}-counts`} className={cn("mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-small", small && "text-caption")}>
        <span className="whitespace-nowrap">
          <span className="font-semibold">{stats.owned}</span>
          <span className="text-muted"> of {stats.released} owned</span>
        </span>
        {stats.missing > 0 && <Count value={stats.missing} label="missing" className="text-missing" />}
        {stats.wanted > 0 && <Count value={stats.wanted} label="wanted" />}
        {!small && stats.upcoming > 0 && <Count value={stats.upcoming} label="coming" className="text-muted" />}
        {!small && stats.extrasOwned > 0 && <Count value={stats.extrasOwned} label={stats.extrasOwned === 1 ? "extra" : "extras"} />}
      </p>
    </li>
  );
}
