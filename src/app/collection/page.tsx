import { Check, X } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";

import { CoverCard } from "@/components/collection/cover-card";
import { buttonVariants } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { PreviewBadge } from "@/components/ui/preview";
import { Progress } from "@/components/ui/progress";
import { StatusLabel } from "@/components/ui/status-label";
import { catalog } from "@/lib/catalog";
import { countCollectionStatus, countStatus } from "@/lib/collection";
import { readCollection } from "@/lib/collection-store";
import { hrefWith, pickString } from "@/lib/query";
import { cn } from "@/lib/utils";

const shelfLength = 8;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CollectionPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const params = await searchParams;
  const view = pickString(params.view) === "list" ? "list" : "shelves";
  const publisher = pickString(params.publisher);
  const query = { view: view === "list" ? "list" : undefined, publisher };

  const collection = readCollection();
  const publishers = [...new Set(catalog.map((series) => series.publisher))];
  const runs = catalog.filter((series) => !publisher || series.publisher === publisher);
  const owned = countCollectionStatus(collection, "owned");
  const wanted = countCollectionStatus(collection, "wanted");

  return (
    <div className="grid grid-cols-[240px_1fr] gap-12 px-12 pt-8 pb-16">
      <aside aria-label="Filters" className="flex flex-col gap-6 text-small">
        <div>
          <h2 className="caption mb-2">Publisher</h2>
          <ul>
            {publishers.map((name) => {
              const on = publisher === name;
              return (
                <li key={name}>
                  <Link
                    href={hrefWith("/collection", query, { publisher: on ? undefined : name })}
                    aria-current={on ? "true" : undefined}
                    className="flex h-8 items-center gap-2"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-[18px] place-items-center rounded border-[1.5px] border-border-strong",
                        on && "border-text bg-text text-bg"
                      )}
                    >
                      {on && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    {name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        {[
          ["Format", ["Main run", "Annuals and specials", "Collected editions"]],
          ["Reading", ["All", "Unread", "Read"]]
        ].map(([heading, options]) => (
          <div key={heading as string} inert>
            <h2 className="caption mb-2 flex items-center gap-2">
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
        {publisher && (
          <Link href={hrefWith("/collection", query, { publisher: undefined })} className="self-start underline underline-offset-3">
            Clear filters
          </Link>
        )}
      </aside>

      <main className="min-w-0">
        <h1 className="font-display text-display font-semibold">Collection</h1>
        <p className="mt-2 text-muted">
          {runs.length} {runs.length === 1 ? "run" : "runs"} · {owned} issues owned · {wanted} wanted
        </p>

        {owned + wanted === 0 && (
          <div className="mt-6 flex items-center gap-6 rounded-control border border-dashed border-border-strong p-5">
            <div>
              <h2 className="text-body font-semibold">Your collection is empty</h2>
              <p className="mt-1 text-small text-muted">Find a run, then mark the issues you own or want.</p>
            </div>
            <Link href="/add" className={buttonVariants({ variant: "primary", className: "ml-auto" })}>
              Add your first comic
            </Link>
          </div>
        )}

        <div className="mt-6 flex items-center gap-3">
          <div role="group" aria-label="View" className="inline-flex overflow-hidden rounded-control border border-border-strong bg-surface">
            {(["shelves", "list"] as const).map((option, index) => (
              <Link
                key={option}
                href={hrefWith("/collection", query, { view: option === "list" ? "list" : undefined })}
                aria-current={view === option ? "true" : undefined}
                className={cn(
                  "flex h-9 items-center px-3.5 text-label font-semibold capitalize",
                  index > 0 && "border-l border-border-strong",
                  view === option && "bg-text text-bg"
                )}
              >
                {option}
              </Link>
            ))}
          </div>
          {publisher && (
            <Link
              href={hrefWith("/collection", query, { publisher: undefined })}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-text bg-text px-3 text-label font-semibold text-bg"
            >
              {publisher}
              <X aria-hidden className="size-3.5" />
              <span className="sr-only">(remove filter)</span>
            </Link>
          )}
          <span className="ml-auto flex items-center gap-2 text-small text-muted" inert>
            Sort: Recently added <PreviewBadge />
          </span>
        </div>

        {runs.length === 0 && <p className="mt-12 text-muted">No runs match these filters.</p>}

        {view === "shelves" &&
          runs.map((series) => {
            const state = collection[series.id] ?? {};
            const owned = countStatus(state, "owned");
            return (
              <section key={series.id} aria-labelledby={`shelf-${series.id}`} className="mt-12">
                <div className="flex items-baseline gap-4">
                  <h2 id={`shelf-${series.id}`} className="font-display text-h2 font-semibold">
                    <Link href={`/runs/${series.id}`}>{series.title}</Link>
                  </h2>
                  <span className="caption">
                    {series.publisher} · {series.rangeLabel}
                  </span>
                  <span className="ml-auto text-small font-semibold">
                    {owned} of {series.issueCount} <span className="font-normal text-muted">main run</span>
                  </span>
                </div>
                <div className="mt-3">
                  <Progress value={owned} max={series.issueCount} label={`${series.title} progress`} />
                </div>
                <div className="mt-6 flex items-start gap-6 overflow-x-auto border-b-[10px] border-shelf pb-6 pl-2">
                  {series.issues.slice(0, shelfLength).map((issue) => (
                    <CoverCard key={issue.issueNumber} seriesId={series.id} issue={issue} status={state[issue.issueNumber] ?? null} />
                  ))}
                  {series.issues.length > shelfLength && (
                    <Link
                      href={`/runs/${series.id}`}
                      className="flex h-[225px] w-[150px] shrink-0 items-center justify-center rounded-cover border border-border-strong text-small font-semibold"
                    >
                      See all {series.issues.length} ›
                    </Link>
                  )}
                </div>
              </section>
            );
          })}

        {view === "list" && <CollectionList runs={runs} collection={collection} />}
      </main>
    </div>
  );
}

function CollectionList({ runs, collection }: { runs: typeof catalog; collection: ReturnType<typeof readCollection> }) {
  const rows = runs.flatMap((series) =>
    series.issues
      .filter((issue) => collection[series.id]?.[issue.issueNumber])
      .map((issue) => ({ series, issue, status: collection[series.id][issue.issueNumber] }))
  );

  if (rows.length === 0) {
    return (
      <p className="mt-12 text-muted">
        Nothing owned or wanted yet. Open a run from <Link href="/collection" className="underline underline-offset-3">Shelves</Link>{" "}
        and mark the issues you have.
      </p>
    );
  }

  return (
    <table className="mt-8 w-full border-collapse rounded-control bg-surface text-small">
      <thead>
        <tr className="caption border-b border-border text-left">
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
          <tr key={`${series.id}-${issue.issueNumber}`} className="border-b border-border">
            <td className="p-3">
              <CoverImage src={issue.imageUrl} alt="" size="s" />
            </td>
            <td className="p-3">
              <Link href={`/runs/${series.id}/issues/${issue.issueNumber}`} className="font-semibold underline-offset-3 hover:underline">
                {series.title} ({series.rangeLabel.slice(0, 4)})
              </Link>
              <div className="text-muted">#{issue.issueNumber}</div>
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
