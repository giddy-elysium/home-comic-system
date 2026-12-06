import { CoverImage } from "@/components/ui/cover-image";
import { StatusLabel } from "@/components/ui/status-label";
import type { CatalogSeries } from "@/lib/catalog";
import type { SeriesState } from "@/lib/collection";
import { cn } from "@/lib/utils";

type CoverWallProps = {
  series: CatalogSeries;
  seriesState: SeriesState;
  selectedIssueNumber: number;
  onSelect: (issueNumber: number) => void;
};

export function CoverWall({ series, seriesState, selectedIssueNumber, onSelect }: CoverWallProps) {
  return (
    <section aria-label={`${series.title} issues`} className="mt-12">
      <ul className="flex flex-wrap items-start gap-x-6 gap-y-8 border-b-[10px] border-shelf pb-6 pl-2">
        {series.issues.map((issue) => {
          const selected = selectedIssueNumber === issue.issueNumber;

          return (
            <li key={`${series.id}-${issue.issueNumber}`}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(issue.issueNumber)}
                className={cn("flex w-[150px] cursor-pointer flex-col gap-3 rounded-cover text-left", selected && "outline-2 outline-offset-4 outline-accent")}
              >
                <CoverImage src={issue.imageUrl} alt={`${issue.title} cover`} size="m" />
                <span className="text-small font-semibold">#{issue.issueNumber}</span>
                <StatusLabel kind={seriesState[issue.issueNumber] ?? "missing"} className="self-start" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
