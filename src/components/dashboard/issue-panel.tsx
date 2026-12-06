import { ExternalLink } from "lucide-react";

import { CoverImage } from "@/components/ui/cover-image";
import { Progress } from "@/components/ui/progress";
import { StatusLabel } from "@/components/ui/status-label";
import { StatusToggle } from "@/components/ui/status-toggle";
import type { CatalogIssue, CatalogSeries } from "@/lib/catalog";
import { countStatus, type IssueStatus, type SeriesState } from "@/lib/collection";

type IssuePanelProps = {
  series: CatalogSeries;
  issue: CatalogIssue;
  seriesState: SeriesState;
  saving: boolean;
  failed: boolean;
  onSetStatus: (status: IssueStatus | null) => void;
  onRetry: () => void;
};

export function IssuePanel({ series, issue, seriesState, saving, failed, onSetStatus, onRetry }: IssuePanelProps) {
  const status = seriesState[issue.issueNumber] ?? null;
  const owned = countStatus(seriesState, "owned");
  const wanted = countStatus(seriesState, "wanted");

  return (
    <section aria-labelledby="run-heading" className="mt-12">
      <div className="flex items-baseline gap-4">
        <h2 id="run-heading" className="font-display text-h2 font-semibold">
          {series.title}
        </h2>
        <span className="caption">
          {series.publisher} · {series.rangeLabel}
        </span>
        <span className="ml-auto text-small font-semibold">
          {owned} of {series.issueCount} <span className="font-normal text-muted">owned · {wanted} wanted</span>
        </span>
      </div>
      <div className="mt-3">
        <Progress value={owned} max={series.issueCount} label={`${series.title} progress`} />
      </div>

      <div className="mt-8 grid grid-cols-[280px_1fr] gap-12">
        <CoverImage src={issue.imageUrl} alt={`${issue.title} cover`} size="l" />
        <div>
          <p className="caption">
            {series.publisher} · {series.rangeLabel} · Main run
          </p>
          <h3 className="mt-2 font-display text-h1 font-semibold">{issue.title}</h3>
          <p className="mt-2 text-muted">{issue.releaseDate ? `Released ${issue.releaseDate}` : "Release date unknown"}</p>
          <div className="mt-5">
            <StatusLabel kind={status ?? "missing"} />
          </div>
          <div className="mt-6">
            <StatusToggle status={status} saving={saving} failed={failed} onChange={onSetStatus} onRetry={onRetry} />
          </div>
          <a
            href={issue.issueUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-1.5 text-small underline underline-offset-3"
          >
            View on the publisher&apos;s site
            <ExternalLink aria-hidden className="size-3.5" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>
    </section>
  );
}
