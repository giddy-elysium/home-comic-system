import Link from "next/link";
import { connection } from "next/server";

import { CoverImage } from "@/components/ui/cover-image";
import { PreviewBadge } from "@/components/ui/preview";
import { StatusLabel } from "@/components/ui/status-label";
import { formatReleaseDate, issueHref, issueName, readCatalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";
import { isReleased, today } from "@/lib/run-stats";

export const metadata = { title: "Pull List · Comic Collection" };

const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function PullListPage() {
  await connection();
  const collection = readCollection();
  const on = today();
  const upcoming = readCatalog()
    .flatMap((series) => series.issues.filter((issue) => issue.releaseDate && !isReleased(issue, on)).map((issue) => ({ series, issue })))
    .sort((a, b) => a.issue.releaseDate!.localeCompare(b.issue.releaseDate!));

  const months = new Map<string, typeof upcoming>();
  for (const item of upcoming) {
    const month = item.issue.releaseDate!.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), item]);
  }

  return (
    <main className="max-w-[880px] px-12 pt-8 pb-16">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-display font-semibold">Pull List</h1>
        <PreviewBadge />
      </div>
      <p className="mt-2 max-w-[640px] text-muted">
        Soon you&apos;ll choose the runs to follow, and each week&apos;s new issues will be waiting here. For now, this shows every issue announced for the runs
        in your catalogue.
      </p>

      {upcoming.length === 0 && <p className="mt-10 text-muted">No announced issues in your runs yet.</p>}

      {[...months].map(([month, items]) => (
        <section key={month} aria-labelledby={`month-${month}`} className="mt-10">
          <h2 id={`month-${month}`} className="font-display text-h2 font-semibold">
            {monthFormat.format(new Date(`${month}-01T00:00:00Z`))}
          </h2>
          <ul className="mt-3 border-t border-border">
            {items.map(({ series, issue }) => (
              <li key={issue.id} className="flex items-center gap-4 border-b border-border py-3">
                {issue.imageUrl ? <CoverImage src={issue.imageUrl} alt="" size="s" /> : <span className="h-[72px] w-12 rounded-cover bg-shelf" />}
                <div className="min-w-0">
                  <Link href={issueHref(series, issue)} className="font-semibold underline-offset-3 hover:underline">
                    {series.title} {issueName(issue)}
                  </Link>
                  <p className="mt-0.5 text-small text-muted">
                    {series.publisher} · out {formatReleaseDate(issue.releaseDate!)}
                  </p>
                </div>
                <span className="ml-auto">
                  <StatusLabel kind={collection[issue.id] ?? "not-owned"} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
