"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";

import { importBrowserMarks, setIssueStatus } from "@/app/actions";
import type { CatalogSeries } from "@/lib/catalog";
import { countCollectionStatus, type CollectionState, type IssueStatus } from "@/lib/collection";

import { CoverWall } from "./cover-wall";
import { IssuePanel } from "./issue-panel";
import { SeriesRail } from "./series-rail";

type DashboardProps = {
  series: CatalogSeries[];
  collection: CollectionState;
};

type StatusChange = {
  seriesId: string;
  issueNumber: number;
  status: IssueStatus | null;
};

const legacyStorageKey = "back-issue-radar-collection-v1";

function applyStatusChange(state: CollectionState, { seriesId, issueNumber, status }: StatusChange) {
  const nextSeriesState = { ...(state[seriesId] ?? {}) };

  if (status) {
    nextSeriesState[issueNumber] = status;
  } else {
    delete nextSeriesState[issueNumber];
  }

  return { ...state, [seriesId]: nextSeriesState };
}

export function Dashboard({ series, collection }: DashboardProps) {
  const [selectedSeriesId, setSelectedSeriesId] = useState(series[0]?.id ?? "");
  const [selectedIssueNumber, setSelectedIssueNumber] = useState(1);
  const [collectionState, applyOptimisticChange] = useOptimistic(collection, applyStatusChange);
  const [saving, startTransition] = useTransition();
  const [failed, setFailed] = useState<StatusChange | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(legacyStorageKey);

    if (!saved) {
      return;
    }

    importBrowserMarks(saved).then(() => window.localStorage.removeItem(legacyStorageKey));
  }, []);

  const selectedSeries = series.find((entry) => entry.id === selectedSeriesId) ?? series[0];
  const selectedIssue =
    selectedSeries?.issues.find((issue) => issue.issueNumber === selectedIssueNumber) ?? selectedSeries?.issues[0];

  if (!selectedSeries || !selectedIssue) {
    return null;
  }

  const seriesState = collectionState[selectedSeries.id] ?? {};
  const failedHere =
    failed?.seriesId === selectedSeries.id && failed.issueNumber === selectedIssue.issueNumber;

  function selectSeries(seriesId: string) {
    setSelectedSeriesId(seriesId);
    setSelectedIssueNumber(1);
  }

  function save(change: StatusChange) {
    setFailed(null);
    startTransition(async () => {
      applyOptimisticChange(change);
      try {
        await setIssueStatus(change);
      } catch {
        setFailed(change);
      }
    });
  }

  return (
    <div className="grid grid-cols-[240px_1fr] gap-12 px-12 pt-8 pb-16">
      <SeriesRail series={series} collection={collectionState} selectedSeriesId={selectedSeries.id} onSelect={selectSeries} />

      <main className="min-w-0">
        <h1 className="font-display text-display font-semibold">Collection</h1>
        <p className="mt-2 text-muted">
          {series.length} runs · {countCollectionStatus(collectionState, "owned")} issues owned ·{" "}
          {countCollectionStatus(collectionState, "wanted")} wanted
        </p>

        <IssuePanel
          series={selectedSeries}
          issue={selectedIssue}
          seriesState={seriesState}
          saving={saving}
          failed={failedHere}
          onSetStatus={(status) =>
            save({ seriesId: selectedSeries.id, issueNumber: selectedIssue.issueNumber, status })
          }
          onRetry={() => failed && save(failed)}
        />

        <CoverWall
          series={selectedSeries}
          seriesState={seriesState}
          selectedIssueNumber={selectedIssue.issueNumber}
          onSelect={setSelectedIssueNumber}
        />
      </main>
    </div>
  );
}
