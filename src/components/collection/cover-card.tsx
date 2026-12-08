import Link from "next/link";

import { CoverImage } from "@/components/ui/cover-image";
import { StatusLabel } from "@/components/ui/status-label";
import { issueHref, issueName, type CatalogIssue, type CatalogSeries } from "@/lib/catalog";
import type { IssueStatus } from "@/lib/collection";

import { IssueStatusControl } from "./issue-status-control";

type CoverCardProps = {
  series: Pick<CatalogSeries, "key">;
  issue: CatalogIssue;
  status: IssueStatus | null;
  withToggle?: boolean;
  notOwnedLabel?: "missing" | "not-owned";
};

export function CoverCard({ series, issue, status, withToggle = false, notOwnedLabel = "missing" }: CoverCardProps) {
  const name = issueName(issue);
  return (
    <div className="flex flex-col gap-3">
      <Link href={issueHref(series, issue)} className="flex flex-col gap-3 rounded-cover">
        <CoverImage src={issue.imageUrl} alt={`${issue.title} cover`} size="m" fit="height" />
        <span className="text-small font-semibold">{name}</span>
      </Link>
      <div className="flex items-center gap-2">
        <StatusLabel kind={status ?? notOwnedLabel} />
      </div>
      {withToggle && <IssueStatusControl issueId={issue.id} status={status} compact label={`${name} status`} />}
    </div>
  );
}
