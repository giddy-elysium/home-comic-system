import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Correction } from "@/components/collection/correction";
import { CoverTile } from "@/components/collection/cover-tile";
import { KeptIssues, NoneShown, Shown } from "@/components/collection/kept-issues";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { Progress } from "@/components/ui/progress";
import { findSeries, formatReleaseDate, issueHref, issueName, readRunEditions, runHref, runName, yearsLabel, type CatalogIssue } from "@/lib/catalog";
import { readCollection, readCoverState } from "@/lib/collection-store";
import { hrefWith, pickString } from "@/lib/query";
import { isReleased, runCover, runStats, today } from "@/lib/run-stats";
import { cn } from "@/lib/utils";

const filters = [
  { value: "all", label: "All" },
  { value: "missing", label: "Missing" },
  { value: "owned", label: "Owned" },
  { value: "wanted", label: "Wanted" }
] as const;

type Filter = (typeof filters)[number]["value"];

const groups = [
  { title: "Main run", kinds: ["main"] },
  { title: "Annuals, specials and one-shots", kinds: ["annual", "special", "one-shot"] },
  { title: "Collected editions", kinds: ["collected"] }
] as const;

type Props = {
  params: Promise<{ run: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function RunPage({ params, searchParams }: Props) {
  await connection();
  const { run } = await params;
  const series = findSeries(run);
  if (!series) notFound();

  const requested = pickString((await searchParams).show);
  const show: Filter = filters.find((filter) => filter.value === requested)?.value ?? "all";
  const on = today();
  const collection = readCollection();
  const editions = readRunEditions(series.id);
  const covers = readCoverState(series.id);
  const stats = runStats(series, collection, on);
  const cover = runCover(series);

  const coverStatus = (editionId: number) => (covers.owned[editionId] ? "owned" : covers.wanted[editionId] ? "wanted" : null);
  const ownedCovers = (issue: CatalogIssue) => (editions[issue.id] ?? []).filter((edition) => covers.owned[edition.id]);
  const wantedCovers = (issue: CatalogIssue) => (editions[issue.id] ?? []).filter((edition) => covers.wanted[edition.id]);

  const copies = Object.values(covers.owned).reduce((sum, n) => sum + n, 0) + Object.values(covers.unknown).reduce((sum, n) => sum + n, 0);
  const variantCopies = series.issues.flatMap((issue) => ownedCovers(issue).filter((edition) => !edition.isDefault)).length;
  const coversWanted = Object.keys(covers.wanted).length;

  const matches = (issue: CatalogIssue, filter: Filter) => {
    const status = collection[issue.id];
    if (filter === "owned") return status === "owned";
    if (filter === "wanted") return status === "wanted" || wantedCovers(issue).length > 0;
    if (filter === "missing") return status !== "owned" && isReleased(issue, on);
    return true;
  };
  const counts = Object.fromEntries(filters.map((filter) => [filter.value, series.issues.filter((issue) => matches(issue, filter.value)).length])) as Record<
    Filter,
    number
  >;
  const allIds = series.issues.map((issue) => issue.id);
  const matching = new Set(series.issues.filter((issue) => matches(issue, show)).map((issue) => issue.id));
  const matchingOf = (ids: number[]) => ids.filter((id) => matching.has(id));

  return (
    <>
      <Breadcrumbs items={[{ label: "Collection", href: "/collection" }, { label: runName(series) }]} />
      <main className="px-12 pt-6 pb-16">
        <header className="flex gap-8">
          <div className="relative aspect-[2/3] w-[168px] shrink-0 overflow-hidden rounded-cover bg-shelf shadow-cover">
            {cover && <Image src={cover} alt={`${series.title} cover`} fill sizes="168px" className="object-cover" priority />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="caption">
              {series.publisher} · {yearsLabel(series)}
            </p>
            <h1 className="mt-2 font-display text-display font-semibold">{series.title}</h1>
            <Correction target="run" id={series.id} title={series.title} catalogue={series.catalogueTitle ? { title: series.catalogueTitle } : undefined} />

            <p className="mt-5 text-body">
              <span className="font-display text-h2 font-semibold">{stats.owned}</span>
              <span className="text-muted"> of {plural(stats.released, "issue")} out</span>
              <a
                href="https://github.com/giddy-elysium/home-comic-system/blob/main/docs/run-completion.md"
                className="ml-3 text-small text-muted underline underline-offset-3"
              >
                How this is counted
              </a>
              {stats.complete && <span className="ml-3 rounded-full bg-owned px-2.5 py-1 text-caption font-bold text-on-owned">Complete</span>}
            </p>
            <div className="mt-2 max-w-[520px]">
              <Progress value={stats.owned} max={stats.released} label={`${series.title} progress`} />
            </div>
            <p className="mt-1.5 text-small text-muted">
              {series.issues.some((issue) => issue.kind === "main")
                ? "Counts the main run's released issues, once each however many covers you own. Annuals, one-shots and collections are counted separately."
                : "This run has no numbered issues, so it counts its released one-shots and specials, once each however many covers you own."}
            </p>
            <ul aria-label="In this run" className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-small">
              <li>
                <span className="font-semibold">{plural(copies, "copy", "copies")}</span>
                {variantCopies > 0 && <span className="text-muted">, {plural(variantCopies, "variant")}</span>}
              </li>
              {stats.missing > 0 && <li className="text-missing">{stats.missing} missing</li>}
              {(stats.wanted > 0 || coversWanted > 0) && <li>{plural(Math.max(stats.wanted, coversWanted), "wanted", "wanted")}</li>}
              {stats.upcoming > 0 && <li className="text-muted">{stats.upcoming} still to come</li>}
              {stats.extrasOwned > 0 && <li className="text-muted">{plural(stats.extrasOwned, "extra")} owned</li>}
            </ul>

            <nav aria-label="Show" className="mt-auto flex gap-2 pt-6">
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
          </div>
        </header>

        <p className="mt-8 text-small text-muted">
          Click a cover you own to mark it. The star marks a cover you want. An issue counts once, however many of its covers you have.
        </p>

        <KeptIssues key={show}>
          <NoneShown issueIds={allIds} matching={matchingOf(allIds)}>
            <p className="mt-10 text-muted">
              No {show} issues in this run.{" "}
              <Link href={runHref(series)} className="underline underline-offset-3">
                Show all
              </Link>
            </p>
          </NoneShown>

          {groups.map((group) => {
            const issues = series.issues.filter((issue) => (group.kinds as readonly string[]).includes(issue.kind));
            if (issues.length === 0) return null;
            const groupIds = issues.map((issue) => issue.id);
            return (
              <Shown key={group.title} issueIds={groupIds} matching={matchingOf(groupIds)}>
                <section aria-labelledby={`group-${group.kinds[0]}`} className="mt-10">
                  <h2 id={`group-${group.kinds[0]}`} className="border-b border-border pb-2 font-display text-h2 font-semibold">
                    {group.title}
                  </h2>
                  <ul>
                    {issues.map((issue) => {
                      const issueCovers = editions[issue.id] ?? [];
                      const owned = ownedCovers(issue).length;
                      const unknown = covers.unknown[issue.id] ?? 0;
                      const released = isReleased(issue, on);
                      const name = issueName(issue);
                      const status = collection[issue.id];
                      return (
                        <Shown key={issue.id} issueIds={[issue.id]} matching={matchingOf([issue.id])}>
                          <li className="grid grid-cols-[176px_1fr] gap-6 border-b border-border py-5">
                            <div className="flex flex-col gap-1">
                              <Link href={issueHref(series, issue)} className="font-display text-h3 font-semibold underline-offset-3 hover:underline">
                                {name}
                              </Link>
                              <span className="text-small text-muted">
                                {issue.releaseDate
                                  ? released
                                    ? formatReleaseDate(issue.releaseDate)
                                    : `Out ${formatReleaseDate(issue.releaseDate)}`
                                  : "Date unknown"}
                              </span>
                              <span
                                className={cn(
                                  "mt-1 text-small font-semibold",
                                  status === "owned" ? "text-owned" : released && status !== "wanted" ? "text-missing" : "text-muted"
                                )}
                              >
                                {owned > 0
                                  ? `${owned} of ${plural(issueCovers.length, "cover")}`
                                  : unknown > 0
                                    ? "Owned"
                                    : status === "wanted"
                                      ? "Wanted"
                                      : released
                                        ? "Missing"
                                        : "Not out yet"}
                              </span>
                              {unknown > 0 && (
                                <span className="text-caption text-muted">
                                  {plural(unknown, "copy", "copies")} without a cover recorded. Click the cover you have.
                                </span>
                              )}
                            </div>
                            <div role="group" aria-label={`${name} covers`} className="flex flex-wrap items-start gap-3">
                              {issueCovers.map((edition) => (
                                <CoverTile
                                  key={edition.id}
                                  issueId={issue.id}
                                  editionId={edition.id}
                                  name={edition.name}
                                  imageUrl={edition.imageUrl}
                                  status={coverStatus(edition.id)}
                                  main={edition.isDefault}
                                />
                              ))}
                            </div>
                          </li>
                        </Shown>
                      );
                    })}
                  </ul>
                </section>
              </Shown>
            );
          })}
        </KeptIssues>
      </main>
    </>
  );
}
