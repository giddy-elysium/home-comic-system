import Image from "next/image";

import type { CatalogSeries } from "@/lib/catalog";
import type { SeriesState } from "@/lib/collection";

type CoverWallProps = {
  series: CatalogSeries;
  seriesState: SeriesState;
  selectedIssueNumber: number;
  onSelect: (issueNumber: number) => void;
};

export function CoverWall({ series, seriesState, selectedIssueNumber, onSelect }: CoverWallProps) {
  return (
    <section className="panel panelWall">
      <div className="wallHead">
        <div>
          <p className="sectionLabel">Issue wall</p>
          <h2>{series.title}</h2>
        </div>
        <span className="wallCount">{series.issueCount} issues</span>
      </div>

      <div className="coverWall">
        {series.issues.map((issue) => {
          const status = seriesState[issue.issueNumber];

          return (
            <button
              className={`coverCard ${selectedIssueNumber === issue.issueNumber ? "selected" : ""} ${status ?? "neutral"}`}
              key={`${series.id}-${issue.issueNumber}`}
              onClick={() => onSelect(issue.issueNumber)}
              type="button"
            >
              <Image src={issue.imageUrl} alt={issue.title} width={400} height={600} sizes="200px" />
              <div className="coverMeta">
                <strong>#{issue.issueNumber}</strong>
                <span>{status ?? "unmarked"}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
