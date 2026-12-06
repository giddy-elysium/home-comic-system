import { Check, Star } from "lucide-react";

import { cn } from "@/lib/utils";

export type LabelKind = "owned" | "wanted" | "missing" | "not-owned" | "read";

const styles: Record<LabelKind, string> = {
  owned: "bg-owned text-on-owned",
  wanted: "bg-wanted text-on-wanted",
  missing: "border-2 border-dashed border-missing text-missing",
  "not-owned": "border border-border-strong font-semibold text-muted",
  read: "px-0.5 font-semibold text-muted"
};

const text: Record<LabelKind, string> = {
  owned: "Owned",
  wanted: "Wanted",
  missing: "Missing",
  "not-owned": "Not owned",
  read: "Read"
};

export function StatusLabel({ kind, className }: { kind: LabelKind; className?: string }) {
  const Icon = kind === "wanted" ? Star : kind === "owned" || kind === "read" ? Check : null;

  return (
    <span
      className={cn(
        "inline-flex h-[26px] items-center gap-1.5 whitespace-nowrap rounded-control px-2.5 text-label font-bold tracking-[0.02em]",
        styles[kind],
        className
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5" strokeWidth={3} />}
      {text[kind]}
    </span>
  );
}

export function NewBadge() {
  return (
    <span className="rounded-control bg-new px-[7px] py-[5px] text-[11px] leading-none font-extrabold tracking-[0.08em] text-on-new">
      NEW
    </span>
  );
}
