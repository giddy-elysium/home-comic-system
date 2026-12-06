import Link from "next/link";
import { connection } from "next/server";

import { BoughtButton, BoughtNotice } from "@/components/collection/bought-button";
import { buttonVariants } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { PreviewBadge } from "@/components/ui/preview";
import { StatusLabel } from "@/components/ui/status-label";
import { catalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";

export const metadata = { title: "Wishlist · Comic Collection" };

export default async function WishlistPage() {
  await connection();
  const collection = readCollection();
  const groups = catalog
    .map((series) => ({
      series,
      issues: series.issues.filter((issue) => collection[series.id]?.[issue.issueNumber] === "wanted")
    }))
    .filter((group) => group.issues.length > 0);
  const total = groups.reduce((sum, group) => sum + group.issues.length, 0);

  return (
    <main className="px-12 pt-8 pb-16">
      <h1 className="font-display text-display font-semibold">Wishlist</h1>
      <div className="mt-2 flex items-center gap-3 text-muted">
        <p>{total === 0 ? "Nothing wanted yet" : `${total} wanted across ${groups.length} ${groups.length === 1 ? "run" : "runs"}`}</p>
        <span className="ml-auto flex items-center gap-2 text-small" inert>
          Sort: By run <PreviewBadge />
        </span>
      </div>

      <BoughtNotice />

      {total === 0 && (
        <p className="mt-8 max-w-[640px] text-muted">
          Mark an issue as <StatusLabel kind="wanted" className="mx-1 align-middle" /> on a run or issue page, and it appears here.{" "}
          <Link href="/collection" className="text-text underline underline-offset-3">
            Go to your collection
          </Link>
        </p>
      )}

      {groups.map(({ series, issues }) => (
        <section key={series.id} aria-labelledby={`wish-${series.id}`} className="mt-10">
          <div className="flex items-baseline gap-4 border-b border-border pb-3">
            <h2 id={`wish-${series.id}`} className="font-display text-h2 font-semibold">
              <Link href={`/runs/${series.id}?show=wanted`} className="underline-offset-4 hover:underline">
                {series.title}
              </Link>
            </h2>
            <span className="caption">
              {series.publisher} · {series.rangeLabel}
            </span>
          </div>
          <ul>
            {issues.map((issue) => {
              const label = `${series.title} #${issue.issueNumber}`;
              return (
                <li key={issue.issueNumber} className="grid grid-cols-[48px_1fr_auto] items-center gap-5 border-b border-border py-3">
                  <CoverImage src={issue.imageUrl} alt="" size="s" />
                  <div>
                    <Link href={`/runs/${series.id}/issues/${issue.issueNumber}`} className="font-semibold underline-offset-3 hover:underline">
                      #{issue.issueNumber}
                    </Link>
                    <p className="flex items-center gap-2 text-small text-muted">
                      Any cover <PreviewBadge />
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Link href={`/runs/${series.id}/issues/${issue.issueNumber}/copies/new?from=wishlist`} className={buttonVariants()}>
                      Add copy details
                    </Link>
                    <BoughtButton seriesId={series.id} issueNumber={issue.issueNumber} label={label} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
