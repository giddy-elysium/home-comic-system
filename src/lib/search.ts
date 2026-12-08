import type { CatalogIssue, CatalogSeries } from "./catalog";
import type { CollectionState, IssueStatus } from "./collection";

export type SearchHit = { issue: CatalogIssue; status: IssueStatus | null };
export type SearchGroup = { series: CatalogSeries; hits: SearchHit[]; matchedIssue: boolean };

const normalise = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function parseQuery(query: string) {
  const words = normalise(query.replace(/#/g, " ")).split(" ").filter(Boolean);
  const year = words.find((word) => /^(19|20)\d{2}$/.test(word));
  const issueWord = [...words].reverse().find((word) => /^\d{1,3}$/.test(word));
  const text = words.filter((word) => word !== year && word !== issueWord);
  return { text, year, issueNumber: issueWord ? Number(issueWord) : undefined };
}

export function searchCatalog(query: string, series: CatalogSeries[], collection: CollectionState): SearchGroup[] {
  const { text, year, issueNumber } = parseQuery(query);
  if (text.length === 0 && !year && issueNumber === undefined) return [];

  return series.flatMap((entry) => {
    const title = normalise(`${entry.title} ${entry.publisher}`);
    if (!text.every((word) => title.includes(word))) return [];

    const [start, end] = entry.rangeLabel.split("-").map(Number);
    if (year && !(Number(year) >= start && Number(year) <= (end || start))) return [];

    const state = collection[entry.id] ?? {};
    const issues = issueNumber === undefined ? entry.issues : entry.issues.filter((issue) => issue.issueNumber === issueNumber);
    if (issues.length === 0) return [];

    return [
      {
        series: entry,
        matchedIssue: issueNumber !== undefined,
        hits: issues.map((issue) => ({ issue, status: state[issue.issueNumber] ?? null }))
      }
    ];
  });
}
