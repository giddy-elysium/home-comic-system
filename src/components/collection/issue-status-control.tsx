"use client";

import { useOptimistic, useState, useTransition } from "react";

import { setIssueStatus } from "@/app/actions";
import { StatusToggle } from "@/components/ui/status-toggle";
import type { IssueStatus } from "@/lib/collection";

type IssueStatusControlProps = {
  seriesId: string;
  issueNumber: number;
  status: IssueStatus | null;
  compact?: boolean;
  label?: string;
};

export function IssueStatusControl({ seriesId, issueNumber, status, compact, label }: IssueStatusControlProps) {
  const [shown, setShown] = useOptimistic(status);
  const [saving, startTransition] = useTransition();
  const [failed, setFailed] = useState<IssueStatus | null | undefined>(undefined);

  function save(next: IssueStatus | null) {
    setFailed(undefined);
    startTransition(async () => {
      setShown(next);
      try {
        await setIssueStatus({ seriesId, issueNumber, status: next });
      } catch {
        setFailed(next);
      }
    });
  }

  return (
    <StatusToggle
      status={shown}
      saving={saving}
      failed={failed !== undefined}
      onChange={save}
      onRetry={() => failed !== undefined && save(failed)}
      compact={compact}
      label={label}
    />
  );
}
