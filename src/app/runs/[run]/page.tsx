import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { CoverCard } from "@/components/collection/cover-card";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { Progress } from "@/components/ui/progress";
import { findSeries, mainRun, runHref, runName, yearsLabel } from "@/lib/catalog";
import { countStatus } from "@/lib/collection";
import { readCollection } from "@/lib/collection-store";
import { hrefWith, pickString } from "@/lib/query";
import { cn } from "@/lib/utils";

const filters = [
  { value: "all", label: "All" },
  { value: "missing", label: "Missing" },
  { value: "owned", label: "Owned" },
  { value: "wanted", label: "Wanted" }
] as const;

type Props = {
  params: Promise<{ run: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RunPage({ params, searchParams }: Props) {
  await connection();
  const { run } = await params;
  const series = findSeries(run);
  if (!series) notFound();

  const requested = pickString((await searchParams).show);
  const show = filters.find((filter) => filter.value === requested)?.value ?? "all";
  const collection = readCollection();
  const owned = countStatus(mainRun(series), collection, "owned");
  const wanted = countStatus(series.issues, collection, "wanted");
  const ownedAll = countStatus(series.issues, collection, "owned");
  const counts = { all: series.issues.length, owned, wanted, missing: series.issues.length - ownedAll - wanted };

  const issues = series.issues.filter((issue) => {
    const status = collection[issue.id];
    return show === "all" || (show === "missing" ? !status : status === show);
  });

  return (
    <>
      <Breadcrumbs items={[{ label: "Collection", href: "/collection" }, { label: runName(series) }]} />
      <main className="px-12 pt-6 pb-16">
        <p className="caption">
          {series.publisher} · {yearsLabel(series)}
        </p>
        <h1 className="mt-2 font-display text-display font-semibold">{series.title}</h1>
        <div className="mt-6 flex items-baseline justify-between text-small">
          <span className="font-semibold">
            {owned} of {mainRun(series).length} <span className="font-normal text-muted">main run owned · {wanted} wanted</span>
          </span>
        </div>
        <div className="mt-3">
          <Progress value={owned} max={mainRun(series).length} label={`${series.title} progress`} />
        </div>

        <nav aria-label="Show" className="mt-8 flex gap-2">
          {filters.map((filter) => (
            <Link
              key={filter.value}
              href={hrefWith(runHref(series), {}, { show: filter.value === "all" ? undefined : filter.value })}
              aria-current={show === filter.value ? "true" : undefined}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border border-border-strong bg-surface px-3 text-label font-semibold",
                show === filter.value && "border-text bg-text text-bg"
              )}
            >
              {filter.label} <span className="font-normal">{counts[filter.value]}</span>
            </Link>
          ))}
        </nav>

        {issues.length === 0 ? (
          <p className="mt-10 text-muted">
            No {show} issues in this run.{" "}
            <Link href={runHref(series)} className="underline underline-offset-3">
              Show all
            </Link>
          </p>
        ) : (
          <ul className="mt-8 flex flex-wrap items-start gap-x-6 gap-y-10">
            {issues.map((issue) => (
              <li key={issue.id}>
                <CoverCard series={series} issue={issue} status={collection[issue.id] ?? null} withToggle />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
