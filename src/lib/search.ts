import type { CatalogIssue, CatalogSeries } from "./catalog";
import type { CollectionState, IssueStatus } from "./collection";

export type SearchHit = { issue: CatalogIssue; status: IssueStatus | null };
export type SearchGroup = { series: CatalogSeries; hits: SearchHit[]; matchedIssue: boolean };

export const normaliseSearchText = (text: string) =>
  text
    .toLowerCase()
    // Dots and apostrophes join a word, so "mask" finds M.A.S.K. and "dorc" finds D'Orc.
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** A half issue can be typed as ½ or 1/2. */
const half = /(^|[\s#])(½|1\/2)(?=\s|$)/;

export function parseQuery(query: string) {
  const halfIssue = half.test(query);
  const words = normaliseSearchText(query.replace(half, " ").replace(/#/g, " ")).split(" ").filter(Boolean);
  const year = words.find((word) => /^(19|20)\d{2}$/.test(word));
  const issueWord = halfIssue ? undefined : [...words].reverse().find((word) => /^\d{1,3}$/.test(word));
  const text = words.filter((word) => word !== year && word !== issueWord);
  return { text, year, issueLabel: halfIssue ? "½" : issueWord ? String(Number(issueWord)) : undefined };
}

export function searchCatalog(query: string, series: CatalogSeries[], collection: CollectionState): SearchGroup[] {
  const { text, year, issueLabel } = parseQuery(query);
  if (text.length === 0 && !year && issueLabel === undefined) return [];

  return series.flatMap((entry) => {
    const title = normaliseSearchText(`${entry.title} ${entry.publisher}`);
    if (!text.every((word) => title.includes(word))) return [];

    if (year && !(Number(year) >= entry.startYear && Number(year) <= (entry.endYear ?? Number.POSITIVE_INFINITY))) return [];

    const issues = issueLabel === undefined ? entry.issues : entry.issues.filter((issue) => issue.kind === "main" && issue.label === issueLabel);
    if (issues.length === 0) return [];

    return [
      {
        series: entry,
        matchedIssue: issueLabel !== undefined,
        hits: issues.map((issue) => ({ issue, status: collection[issue.id] ?? null }))
      }
    ];
  });
}
