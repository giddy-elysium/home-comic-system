import { getDb } from "@/db";
import { issueKinds } from "@/db/schema";

export type IssueKind = (typeof issueKinds)[number];

export type CatalogIssue = {
  id: number;
  key: string;
  label: string;
  kind: IssueKind;
  title: string;
  releaseDate: string | null;
  imageUrl: string;
  issueUrl: string;
};

export type CatalogSeries = {
  id: number;
  key: string;
  title: string;
  publisher: string;
  startYear: number;
  endYear: number | null;
  issues: CatalogIssue[];
};

const kindOrder = (kind: IssueKind) => issueKinds.indexOf(kind);

export function compareIssues(a: Pick<CatalogIssue, "kind"> & { sortKey: number }, b: Pick<CatalogIssue, "kind"> & { sortKey: number }) {
  return kindOrder(a.kind) - kindOrder(b.kind) || a.sortKey - b.sortKey;
}

export function readCatalog(): CatalogSeries[] {
  const rows = getDb()
    .query.series.findMany({
      with: { publisher: true, issues: { with: { editions: { where: { isDefault: true } } } } },
      orderBy: { title: "asc", startYear: "asc" }
    })
    .sync();

  return rows.map((row) => ({
    id: row.id,
    key: row.key,
    title: row.title,
    publisher: row.publisher.name,
    startYear: row.startYear,
    endYear: row.endYear,
    issues: row.issues.sort(compareIssues).map((issue) => ({
      id: issue.id,
      key: issue.key,
      label: issue.label,
      kind: issue.kind,
      title: issue.title,
      releaseDate: issue.releaseDate,
      imageUrl: issue.editions[0]?.imageUrl ?? "",
      issueUrl: issue.sourceUrl ?? ""
    }))
  }));
}

export function isCatalogIssue(issueId: number) {
  return (
    getDb()
      .query.issues.findFirst({ columns: { id: true }, where: { id: issueId } })
      .sync() !== undefined
  );
}

export function findSeries(key: string) {
  return readCatalog().find((series) => series.key === key);
}

export function findIssue(seriesKey: string, issueKey: string) {
  const series = findSeries(seriesKey);
  const index = series?.issues.findIndex((issue) => issue.key === issueKey) ?? -1;
  if (!series || index === -1) return undefined;

  return { series, issue: series.issues[index], previous: series.issues[index - 1], next: series.issues[index + 1] };
}

export const mainRun = (series: CatalogSeries) => series.issues.filter((issue) => issue.kind === "main");

export const yearsLabel = (series: Pick<CatalogSeries, "startYear" | "endYear">) =>
  series.endYear === null
    ? `${series.startYear}-present`
    : series.endYear === series.startYear
      ? `${series.startYear}`
      : `${series.startYear}-${series.endYear}`;

export const runName = (series: Pick<CatalogSeries, "title" | "startYear">) => `${series.title} (${series.startYear})`;

/** "#4", "Annual #1" and "#1 Reprint", but "Vol. 1 TP" and "Masked Vigilante" have no number to mark. */
export function issueName(issue: Pick<CatalogIssue, "kind" | "label">) {
  if (issue.kind === "main" || /^(\d|½)/.test(issue.label)) return `#${issue.label}`;
  return issue.label.replace(/\s(\d[\d.]*|½)$/, " #$1");
}

export const runHref = (series: Pick<CatalogSeries, "key">) => `/runs/${series.key}`;

export const issueHref = (series: Pick<CatalogSeries, "key">, issue: Pick<CatalogIssue, "key">) => `${runHref(series)}/issues/${issue.key}`;

const releaseDateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const formatReleaseDate = (isoDate: string) => releaseDateFormat.format(new Date(`${isoDate}T00:00:00Z`));
