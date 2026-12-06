import Image from "next/image";

import type { CatalogIssue, CatalogSeries } from "@/lib/catalog";
import { countStatus, type IssueStatus, type SeriesState } from "@/lib/collection";

type IssuePanelProps = {
  series: CatalogSeries;
  issue: CatalogIssue;
  seriesState: SeriesState;
  onSetStatus: (status: IssueStatus | null) => void;
};

export function IssuePanel({ series, issue, seriesState, onSetStatus }: IssuePanelProps) {
  const status = seriesState[issue.issueNumber];
  const ownedCount = countStatus(seriesState, "owned");
  const wantedCount = countStatus(seriesState, "wanted");
  const progress = Math.round((ownedCount / series.issueCount) * 100);

  return (
    <section className="panel panelHero">
      <div className="heroHead">
        <div>
          <p className="sectionLabel">Selected run</p>
          <h2>{series.title}</h2>
          <p className="seriesMeta">
            {series.publisher} | {series.rangeLabel} | {series.issueCount} issues
          </p>
        </div>
        <div className="heroBadges">
          <a className="externalButton" href={issue.issueUrl} target="_blank" rel="noreferrer">
            View on publisher site
          </a>
        </div>
      </div>

      <div className="heroBody">
        <div className="coverStage">
          <Image
            className="coverImage"
            src={issue.imageUrl}
            alt={issue.title}
            width={800}
            height={1200}
            sizes="(max-width: 900px) 100vw, 50vw"
          />
        </div>

        <div className="controlStage">
          <div className="detailCard">
            <p className="detailLabel">Current issue</p>
            <h3>
              {issue.title}
              <span>#{issue.issueNumber}</span>
            </h3>
            <p>{issue.releaseDate || series.planningNote}</p>
          </div>

          <div className="panelSection progressPanel">
            <div className="progressHeader">
              <span>Run progress</span>
              <strong>{progress}%</strong>
            </div>
            <div className="progressBar">
              <span style={{ width: `${progress}%` }} />
            </div>
            <div className="progressStats">
              <span>{ownedCount} owned</span>
              <span>{series.issueCount - ownedCount} open</span>
              <span>{wantedCount} wanted</span>
            </div>
          </div>

          <div className="statusPills">
            <span className={`statusPill ${status === "owned" ? "owned" : ""}`}>
              {status === "owned" ? "Owned" : "Not owned"}
            </span>
            <span className={`statusPill ${status === "wanted" ? "wanted" : ""}`}>
              {status === "wanted" ? "On want list" : "Not on want list"}
            </span>
          </div>

          <div className="actionGrid">
            <button className="actionButton owned" onClick={() => onSetStatus("owned")} type="button">
              Mark owned
            </button>
            <button className="actionButton wanted" onClick={() => onSetStatus("wanted")} type="button">
              Mark wanted
            </button>
            <button className="actionButton clear" onClick={() => onSetStatus(null)} type="button">
              Clear
            </button>
          </div>

          <div className="detailCard noteCard">
            <p className="detailLabel">Source</p>
            <p>{series.sourceNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
