import Link from "next/link";
import { connection } from "next/server";

import { CoverCard } from "@/components/collection/cover-card";
import { Progress } from "@/components/ui/progress";
import { mainRun, readCatalog, runHref, yearsLabel } from "@/lib/catalog";
import { countStatus } from "@/lib/collection";
import { readCollection } from "@/lib/collection-store";
import { pickString } from "@/lib/query";
import { searchCatalog } from "@/lib/search";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props) {
  const query = pickString((await searchParams).q)?.trim();
  return { title: query ? `“${query}” · Search · Comic Collection` : "Search · Comic Collection" };
}

export default async function SearchPage({ searchParams }: Props) {
  await connection();
  const query = (pickString((await searchParams).q) ?? "").trim().slice(0, 100);
  const collection = readCollection();
  const groups = query ? searchCatalog(query, readCatalog(), collection) : [];
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  return (
    <main className="px-12 pt-8 pb-16">
      <h1 className="font-display text-display font-semibold">{query ? <>Results for “{query}”</> : "Search"}</h1>

      {!query && (
        <p className="mt-3 text-muted">
          Type a title, an issue number or both, such as <strong className="text-text">new mutants 4</strong>, in the search box. Press{" "}
          <kbd className="font-semibold">/</kbd> to jump to it.
        </p>
      )}

      {query && groups.length === 0 && (
        <div className="mt-3 max-w-[720px] text-muted">
          <p>Nothing in the catalogue matches. Check the spelling, or search for the title without the issue number.</p>
          <p className="mt-3">
            <Link href={`/find?q=${encodeURIComponent(query)}`} className="text-text underline underline-offset-3">
              Add it to your collection
            </Link>{" "}
            if it isn&apos;t in the catalogue yet.
          </p>
        </div>
      )}

      {groups.length > 0 && (
        <p className="mt-2 text-muted" role="status">
          {total} {total === 1 ? "issue" : "issues"} in {groups.length} {groups.length === 1 ? "run" : "runs"}
        </p>
      )}

      {groups.map(({ series, hits }) => {
        const owned = countStatus(mainRun(series), collection, "owned");
        return (
          <section key={series.id} aria-labelledby={`result-${series.id}`} className="mt-12">
            <div className="flex items-baseline gap-4">
              <h2 id={`result-${series.id}`} className="font-display text-h2 font-semibold">
                <Link href={runHref(series)} className="underline-offset-4 hover:underline">
                  {series.title}
                </Link>
              </h2>
              <span className="caption">
                {series.publisher} · {yearsLabel(series)}
              </span>
              <span className="ml-auto text-small font-semibold">
                {owned} of {mainRun(series).length} <span className="font-normal text-muted">owned</span>
              </span>
            </div>
            <div className="mt-3">
              <Progress value={owned} max={mainRun(series).length} label={`${series.title} progress`} />
            </div>
            <ul className="mt-6 flex flex-wrap items-start gap-x-6 gap-y-10">
              {hits.map(({ issue, status }) => (
                <li key={issue.id}>
                  <CoverCard series={series} issue={issue} status={status} withToggle notOwnedLabel="not-owned" />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
