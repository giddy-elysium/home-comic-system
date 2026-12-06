import type { CatalogSeries } from "@/lib/catalog";
import { countStatus, type CollectionState } from "@/lib/collection";

type SeriesRailProps = {
  series: CatalogSeries[];
  collection: CollectionState;
  selectedSeriesId: string;
  onSelect: (seriesId: string) => void;
};

export function SeriesRail({ series, collection, selectedSeriesId, onSelect }: SeriesRailProps) {
  return (
    <aside className="panel panelSeriesRail">
      <div className="panelSection">
        <p className="sectionLabel">Series</p>
        <h2>Your shelves</h2>
        <p className="seriesCopy">Pick a series to see its covers and mark issues as owned or wanted.</p>
      </div>

      <div className="seriesList">
        {series.map((entry) => {
          const seriesState = collection[entry.id] ?? {};

          return (
            <button
              className={`seriesCard ${entry.id === selectedSeriesId ? "active" : ""}`}
              key={entry.id}
              onClick={() => onSelect(entry.id)}
              type="button"
            >
              <div>
                <strong>{entry.title}</strong>
                <span>
                  {entry.publisher} | {entry.rangeLabel}
                </span>
              </div>
              <div className="seriesCardMeta">
                <small>{entry.issueCount} issues</small>
                <small>
                  {countStatus(seriesState, "owned")} owned / {countStatus(seriesState, "wanted")} wanted
                </small>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
