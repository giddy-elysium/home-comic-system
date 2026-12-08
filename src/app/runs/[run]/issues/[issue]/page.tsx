import { ExternalLink, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { IssueStatusControl } from "@/components/collection/issue-status-control";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { PreviewSection } from "@/components/ui/preview";
import { StatusLabel } from "@/components/ui/status-label";
import { findIssue } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";

type Props = { params: Promise<{ run: string; issue: string }> };

export default async function IssuePage({ params }: Props) {
  await connection();
  const { run, issue: issueKey } = await params;
  const found = findIssue(run, issueKey);
  if (!found) notFound();

  const { series, issue, previous, next } = found;
  const status = readCollection()[series.id]?.[issue.issueNumber] ?? null;
  const runHref = `/runs/${series.id}`;
  const runLabel = `${series.title} (${series.rangeLabel.slice(0, 4)})`;

  return (
    <>
      <Breadcrumbs items={[{ label: "Collection", href: "/collection" }, { label: runLabel, href: runHref }, { label: `#${issue.issueNumber}` }]} />
      <main className="grid grid-cols-[280px_1fr] gap-12 px-12 pt-6 pb-16">
        <div>
          <CoverImage src={issue.imageUrl} alt={`${issue.title} cover`} size="l" />
        </div>

        <div className="min-w-0">
          <p className="caption">
            {series.publisher} · {series.rangeLabel} · Main run
          </p>
          <h1 className="mt-2 font-display text-display font-semibold">
            {series.title} #{issue.issueNumber}
          </h1>
          <p className="mt-2 text-muted">{issue.releaseDate ? `Released ${issue.releaseDate}` : "Release date unknown"}</p>

          <div className="mt-6 flex items-center gap-4">
            <StatusLabel kind={status ?? "missing"} />
            <IssueStatusControl seriesId={series.id} issueNumber={issue.issueNumber} status={status} label={`#${issue.issueNumber} status`} />
          </div>

          <nav aria-label="Issues in this run" className="mt-6 flex items-center gap-3">
            {previous && (
              <Link href={`${runHref}/issues/${previous.issueNumber}`} className={buttonVariants()}>
                ‹ #{previous.issueNumber}
              </Link>
            )}
            {next && (
              <Link href={`${runHref}/issues/${next.issueNumber}`} className={buttonVariants()}>
                #{next.issueNumber} ›
              </Link>
            )}
            <a href={issue.issueUrl} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1.5 text-small underline underline-offset-3">
              View on the publisher&apos;s site
              <ExternalLink aria-hidden className="size-3.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </nav>

          <PreviewSection
            title="Covers"
            note="Every cover of this issue, and which ones you own or want. The catalogue only has the main cover so far, so Cover B is a sample."
          >
            <div className="flex items-start gap-6">
              <div className="flex flex-col items-start gap-2">
                <CoverImage src={issue.imageUrl} alt="" size="m" />
                <span className="text-small font-semibold">Cover A</span>
                <StatusLabel kind={status ?? "not-owned"} />
              </div>
              <div className="flex flex-col items-start gap-2">
                <div className="flex h-[225px] w-[150px] items-center justify-center rounded-cover border border-border-strong text-small text-muted">
                  Variant cover
                </div>
                <span className="text-small font-semibold">Cover B</span>
                <StatusLabel kind="wanted" />
              </div>
            </div>
          </PreviewSection>

          <PreviewSection
            title="Your copies"
            note="One row per copy you own, with its grade, certificate and box. Sample data."
            actions={
              <>
                <Link href={`${runHref}/issues/${issue.issueNumber}/copies/new`} className={buttonVariants({ variant: "primary" })}>
                  Add a copy
                </Link>
                <Link href="/copies/sample" className={buttonVariants()}>
                  Edit the sample copy
                </Link>
              </>
            }
          >
            <table className="w-full max-w-[720px] border-collapse rounded-control bg-surface text-small">
              <thead>
                <tr className="border-b border-border text-left caption">
                  {["Cover", "Grade", "Certificate", "Box", "Paid"].map((heading) => (
                    <th key={heading} className="p-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="p-3">Cover A</td>
                  <td className="p-3">9.4</td>
                  <td className="p-3 text-muted">None</td>
                  <td className="p-3">Box 3</td>
                  <td className="p-3">£4.99</td>
                </tr>
              </tbody>
            </table>
          </PreviewSection>

          <PreviewSection title="Reading" note="Read or unread and a rating, separate from owning it.">
            <div className="flex items-center gap-4">
              <div className="inline-flex overflow-hidden rounded-control border border-border-strong bg-surface">
                <span className="flex h-9 items-center bg-text px-3.5 text-label font-semibold text-bg">Unread</span>
                <span className="flex h-9 items-center border-l border-border-strong px-3.5 text-label font-semibold">Read</span>
              </div>
              <span aria-label="No rating" className="flex gap-1 text-muted">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} aria-hidden className="size-5" />
                ))}
              </span>
            </div>
          </PreviewSection>
        </div>
      </main>
    </>
  );
}
