import Link from "next/link";

import { CoverImage } from "@/components/ui/cover-image";
import { StatusLabel } from "@/components/ui/status-label";
import type { CatalogIssue } from "@/lib/catalog";
import type { IssueStatus } from "@/lib/collection";

import { IssueStatusControl } from "./issue-status-control";

type CoverCardProps = {
  seriesId: string;
  issue: CatalogIssue;
  status: IssueStatus | null;
  withToggle?: boolean;
  notOwnedLabel?: "missing" | "not-owned";
};

export function CoverCard({ seriesId, issue, status, withToggle = false, notOwnedLabel = "missing" }: CoverCardProps) {
  return (
    <div className="flex flex-col gap-3">
      <Link href={`/runs/${seriesId}/issues/${issue.issueNumber}`} className="flex flex-col gap-3 rounded-cover">
        <CoverImage src={issue.imageUrl} alt={`${issue.title} cover`} size="m" fit="height" />
        <span className="text-small font-semibold">#{issue.issueNumber}</span>
      </Link>
      <div className="flex items-center gap-2">
        <StatusLabel kind={status ?? notOwnedLabel} />
      </div>
      {withToggle && (
        <IssueStatusControl seriesId={seriesId} issueNumber={issue.issueNumber} status={status} compact label={`#${issue.issueNumber} status`} />
      )}
    </div>
  );
}
