import { Progress } from "@/components/ui/progress";
import type { CatalogSeries } from "@/lib/catalog";
import { countStatus, type CollectionState } from "@/lib/collection";
import { cn } from "@/lib/utils";

type SeriesRailProps = {
  series: CatalogSeries[];
  collection: CollectionState;
  selectedSeriesId: string;
  onSelect: (seriesId: string) => void;
};

export function SeriesRail({ series, collection, selectedSeriesId, onSelect }: SeriesRailProps) {
  return (
    <aside aria-labelledby="runs-heading">
      <h2 id="runs-heading" className="caption mb-3">
        Runs
      </h2>
      <ul className="flex flex-col gap-2">
        {series.map((entry) => {
          const owned = countStatus(collection[entry.id] ?? {}, "owned");
          const selected = entry.id === selectedSeriesId;

          return (
            <li key={entry.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(entry.id)}
                className={cn(
                  "flex w-full cursor-pointer flex-col gap-2 rounded-control border border-transparent p-3 text-left",
                  selected && "border-border-strong bg-surface"
                )}
              >
                <span className="text-small font-semibold">{entry.title}</span>
                <span className="caption">
                  {entry.publisher} · {entry.rangeLabel}
                </span>
                <Progress value={owned} max={entry.issueCount} label={`${entry.title} progress`} />
                <span className="text-caption text-muted">
                  {owned} of {entry.issueCount} owned
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
