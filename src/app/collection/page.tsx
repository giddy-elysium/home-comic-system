import { Check, X } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";

import { cardSizes, RunCard, type CardSize } from "@/components/collection/run-card";
import { buttonVariants } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { PreviewBadge } from "@/components/ui/preview";
import { StatusLabel } from "@/components/ui/status-label";
import { issueHref, issueName, readCatalog, runName, type CatalogSeries } from "@/lib/catalog";
import { countCollectionStatus } from "@/lib/collection";
import { readCollection } from "@/lib/collection-store";
import { hrefWith, pickString, type Query } from "@/lib/query";
import { runCover, runStats, type RunStats } from "@/lib/run-stats";
import { cn } from "@/lib/utils";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const statusFilters = {
  complete: { label: "Complete", test: (stats: RunStats) => stats.complete },
  missing: { label: "Missing issues", test: (stats: RunStats) => stats.missing > 0 },
  wanted: { label: "Wanted issues", test: (stats: RunStats) => stats.wanted > 0 }
} as const;

type StatusFilter = keyof typeof statusFilters;

const pick = <T extends string>(value: string | undefined, options: readonly T[], fallback?: T) => (options.includes(value as T) ? (value as T) : fallback);

function FilterLink({ href, on, label, count }: { href: string; on: boolean; label: string; count?: number }) {
  return (
    <Link href={href} aria-current={on ? "true" : undefined} className="flex h-8 items-center gap-2">
      <span aria-hidden className={cn("grid size-[18px] place-items-center rounded border-[1.5px] border-border-strong", on && "border-text bg-text text-bg")}>
        {on && <Check className="size-3" strokeWidth={3} />}
      </span>
      {label}
      {count !== undefined && <span className="ml-auto text-muted">{count}</span>}
    </Link>
  );
}

function Segmented({ label, options }: { label: string; options: { key: string; label: string; href: string; on: boolean; title?: string }[] }) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded-control border border-border-strong bg-surface">
      {options.map((option, index) => (
        <Link
          key={option.key}
          href={option.href}
          title={option.title}
          aria-label={option.title}
          aria-current={option.on ? "true" : undefined}
          className={cn(
            "flex h-9 min-w-9 items-center justify-center px-3.5 text-label font-semibold",
            index > 0 && "border-l border-border-strong",
            option.on && "bg-text text-bg"
          )}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}

export default async function CollectionPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const params = await searchParams;
  const view = pickString(params.view) === "list" ? "list" : "grid";
  const size: CardSize = pick(pickString(params.size), ["s", "m", "l"] as const, "m")!;
  const publisher = pickString(params.publisher);
  const status = pick<StatusFilter>(pickString(params.status), Object.keys(statusFilters) as StatusFilter[]);
  const query: Query = { view: view === "list" ? "list" : undefined, size: size === "m" ? undefined : size, publisher, status };

  const collection = readCollection();
  const catalog = readCatalog().map((series) => ({ series, stats: runStats(series, collection), cover: runCover(series) }));
  const publishers = [...new Set(catalog.map(({ series }) => series.publisher))];
  const byPublisher = catalog.filter(({ series }) => !publisher || series.publisher === publisher);
  const runs = byPublisher.filter(({ stats }) => !status || statusFilters[status].test(stats));
  const owned = countCollectionStatus(collection, "owned");
  const wanted = countCollectionStatus(collection, "wanted");
  const filtered = Boolean(publisher || status);

  return (
    <div className="grid grid-cols-[220px_1fr] gap-12 px-12 pt-8 pb-16">
      <aside aria-label="Filters" className="flex flex-col gap-6 text-small">
        <div>
          <h2 className="mb-2 caption">Publisher</h2>
          <ul>
            {publishers.map((name) => (
              <li key={name}>
                <FilterLink
                  href={hrefWith("/collection", query, { publisher: publisher === name ? undefined : name })}
                  on={publisher === name}
                  label={name}
                  count={catalog.filter(({ series }) => series.publisher === name).length}
                />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 caption">Status</h2>
          <ul>
            {(Object.entries(statusFilters) as [StatusFilter, (typeof statusFilters)[StatusFilter]][]).map(([key, filter]) => (
              <li key={key}>
                <FilterLink
                  href={hrefWith("/collection", query, { status: status === key ? undefined : key })}
                  on={status === key}
                  label={filter.label}
                  count={byPublisher.filter(({ stats }) => filter.test(stats)).length}
                />
              </li>
            ))}
          </ul>
        </div>
        {[
          ["Format", ["Main run", "Annuals and specials", "Collected editions"]],
          ["Reading", ["All", "Unread", "Read"]]
        ].map(([heading, options]) => (
          <div key={heading as string} inert>
            <h2 className="mb-2 flex items-center gap-2 caption">
              {heading} <PreviewBadge />
            </h2>
            <ul className="text-muted">
              {(options as string[]).map((option) => (
                <li key={option} className="flex h-8 items-center gap-2">
                  <span aria-hidden className="size-[18px] rounded border-[1.5px] border-border-strong" />
                  {option}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {filtered && (
          <Link href={hrefWith("/collection", query, { publisher: undefined, status: undefined })} className="self-start underline underline-offset-3">
            Clear filters
          </Link>
        )}
      </aside>

      <main className="min-w-0">
        <h1 className="font-display text-display font-semibold">Collection</h1>
        <p className="mt-2 text-muted">
          {catalog.length} {catalog.length === 1 ? "run" : "runs"} · {owned} issues owned · {wanted} wanted
        </p>

        {owned + wanted === 0 && (
          <div className="mt-6 flex items-center gap-6 rounded-control border border-dashed border-border-strong p-5">
            <div>
              <h2 className="text-body font-semibold">Your collection is empty</h2>
              <p className="mt-1 text-small text-muted">Find a run, then mark the issues you own or want.</p>
            </div>
            <Link href="/find" className={buttonVariants({ variant: "primary", className: "ml-auto" })}>
              Find your first comic
            </Link>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Segmented
            label="View"
            options={(["grid", "list"] as const).map((option) => ({
              key: option,
              label: option === "grid" ? "Covers" : "List",
              href: hrefWith("/collection", query, { view: option === "list" ? "list" : undefined }),
              on: view === option
            }))}
          />
          {view === "grid" && (
            <Segmented
              label="Cover size"
              options={(Object.keys(cardSizes) as CardSize[]).map((option) => ({
                key: option,
                label: option.toUpperCase(),
                title: `${cardSizes[option].label} covers`,
                href: hrefWith("/collection", query, { size: option === "m" ? undefined : option }),
                on: size === option
              }))}
            />
          )}
          {[publisher && { key: "publisher", label: publisher }, status && { key: "status", label: statusFilters[status].label }]
            .filter((chip): chip is { key: string; label: string } => Boolean(chip))
            .map((chip) => (
              <Link
                key={chip.key}
                href={hrefWith("/collection", query, { [chip.key]: undefined })}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-text bg-text px-3 text-label font-semibold text-bg"
              >
                {chip.label}
                <X aria-hidden className="size-3.5" />
                <span className="sr-only">(remove filter)</span>
              </Link>
            ))}
          <span className="ml-auto flex items-center gap-2 text-small text-muted" inert>
            Sort: Title <PreviewBadge />
          </span>
        </div>

        {runs.length === 0 && <p className="mt-12 text-muted">No runs match these filters.</p>}

        {view === "grid" && runs.length > 0 && (
          <ul
            aria-label="Runs"
            className="mt-8 grid gap-x-6 gap-y-10"
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${cardSizes[size].min}px, 1fr))` }}
          >
            {runs.map(({ series, stats, cover }) => (
              <RunCard key={series.id} series={series} stats={stats} cover={cover} size={size} />
            ))}
          </ul>
        )}

        {view === "list" && <CollectionList runs={runs.map(({ series }) => series)} collection={collection} />}
      </main>
    </div>
  );
}

function CollectionList({ runs, collection }: { runs: CatalogSeries[]; collection: ReturnType<typeof readCollection> }) {
  const rows = runs.flatMap((series) =>
    series.issues.filter((issue) => collection[issue.id]).map((issue) => ({ series, issue, status: collection[issue.id] }))
  );

  if (rows.length === 0) {
    return (
      <p className="mt-12 text-muted">
        Nothing owned or wanted yet. Open a run from{" "}
        <Link href="/collection" className="underline underline-offset-3">
          Covers
        </Link>{" "}
        and mark the issues you have.
      </p>
    );
  }

  return (
    <table className="mt-8 w-full border-collapse rounded-control bg-surface text-small">
      <thead>
        <tr className="border-b border-border text-left caption">
          <th className="w-16 p-3 font-semibold">
            <span className="sr-only">Cover</span>
          </th>
          <th className="p-3 font-semibold">Run and issue</th>
          <th className="p-3 font-semibold">Status</th>
          <th className="p-3 font-semibold">
            Cover <PreviewBadge className="ml-1" />
          </th>
          <th className="p-3 font-semibold">
            Box <PreviewBadge className="ml-1" />
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ series, issue, status }) => (
          <tr key={issue.id} className="border-b border-border">
            <td className="p-3">
              <CoverImage src={issue.imageUrl} alt="" size="s" />
            </td>
            <td className="p-3">
              <Link href={issueHref(series, issue)} className="font-semibold underline-offset-3 hover:underline">
                {runName(series)}
              </Link>
              <div className="text-muted">{issueName(issue)}</div>
            </td>
            <td className="p-3">
              <StatusLabel kind={status} />
            </td>
            <td className="p-3 text-muted">Unknown</td>
            <td className="p-3 text-muted">—</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
