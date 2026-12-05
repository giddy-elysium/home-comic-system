"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";

import { importBrowserMarks, setIssueStatus } from "@/app/actions";
import type { CatalogSeries } from "@/lib/catalog";
import { countCollectionStatus, type CollectionState, type IssueStatus } from "@/lib/collection";

import { CoverWall } from "./cover-wall";
import { HeaderStats } from "./header-stats";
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
  const [, startTransition] = useTransition();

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

  function selectSeries(seriesId: string) {
    setSelectedSeriesId(seriesId);
    setSelectedIssueNumber(1);
  }

  function setStatus(status: IssueStatus | null) {
    const change = { seriesId: selectedSeries.id, issueNumber: selectedIssue.issueNumber, status };

    startTransition(async () => {
      applyOptimisticChange(change);
      try {
        await setIssueStatus(change);
      } catch (error) {
        console.error("Could not save issue status.", error);
      }
    });
  }

  return (
    <main className="portalShell">
      <section className="portalFrame">
        <HeaderStats
          seriesCount={series.length}
          issueCount={series.reduce((sum, entry) => sum + entry.issueCount, 0)}
          ownedCount={countCollectionStatus(collectionState, "owned")}
          wantedCount={countCollectionStatus(collectionState, "wanted")}
        />

        <div className="workspaceShell">
          <SeriesRail
            series={series}
            collection={collectionState}
            selectedSeriesId={selectedSeries.id}
            onSelect={selectSeries}
          />
          <IssuePanel
            series={selectedSeries}
            issue={selectedIssue}
            seriesState={seriesState}
            onSetStatus={setStatus}
          />
          <CoverWall
            series={selectedSeries}
            seriesState={seriesState}
            selectedIssueNumber={selectedIssue.issueNumber}
            onSelect={setSelectedIssueNumber}
          />
        </div>
      </section>
    </main>
  );
}
