import aManAmongYeIssues from "@/db/seed/catalog/a-man-among-ye.json";
import newMutantsIssues from "@/db/seed/catalog/new-mutants.json";

export type CatalogIssue = {
  issueNumber: number;
  title: string;
  releaseDate: string;
  imageUrl: string;
  issueUrl: string;
};

export type CatalogSeries = {
  id: string;
  title: string;
  rangeLabel: string;
  publisher: string;
  issueCount: number;
  planningNote: string;
  sourceNote: string;
  issues: CatalogIssue[];
};

export const catalog: CatalogSeries[] = [
  {
    id: "new-mutants",
    title: "New Mutants",
    rangeLabel: "2019-2022",
    publisher: "Marvel",
    issueCount: 33,
    planningNote: "Fully loaded with official primary issue covers for the run.",
    sourceNote: "Verified from Marvel's official issue pages.",
    issues: newMutantsIssues
  },
  {
    id: "a-man-among-ye",
    title: "A Man Among Ye",
    rangeLabel: "2020-2022",
    publisher: "Image",
    issueCount: 8,
    planningNote: "Fully loaded with official release covers and published dates.",
    sourceNote: "Verified from Image Comics release pages.",
    issues: aManAmongYeIssues
  }
];

export function isCatalogIssue(seriesId: string, issueNumber: number) {
  return catalog.some(
    (series) => series.id === seriesId && series.issues.some((issue) => issue.issueNumber === issueNumber)
  );
}
