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
  /** The catalogue's own values, when you have corrected the title or release date. */
  catalogue?: { title: string; releaseDate: string | null };
};

export type CatalogSeries = {
  id: number;
  key: string;
  title: string;
  publisher: string;
  startYear: number;
  endYear: number | null;
  /** Where the run was read from, such as its Image Comics series page. */
  sourceUrl: string | null;
  /** The catalogue's own title, when you have corrected it. */
  catalogueTitle?: string;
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
    title: row.correctedTitle ?? row.title,
    ...(row.correctedTitle !== null && { catalogueTitle: row.title }),
    publisher: row.publisher.name,
    startYear: row.startYear,
    endYear: row.endYear,
    sourceUrl: row.sourceUrl,
    issues: row.issues.sort(compareIssues).map((issue) => ({
      id: issue.id,
      key: issue.key,
      label: issue.label,
      kind: issue.kind,
      title: issue.correctedTitle ?? issue.title,
      releaseDate: issue.correctedReleaseDate ?? issue.releaseDate,
      imageUrl: issue.editions[0]?.imageUrl ?? "",
      issueUrl: issue.sourceUrl ?? "",
      ...((issue.correctedTitle !== null || issue.correctedReleaseDate !== null) && {
        catalogue: { title: issue.title, releaseDate: issue.releaseDate }
      })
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

export type CatalogEdition = { id: number; issueId: number; key: string; name: string; imageUrl: string; isDefault: boolean };

/** Every cover of every issue in a run, the default cover first. */
export function readRunEditions(seriesId: number): Record<number, CatalogEdition[]> {
  const rows = getDb()
    .$client.prepare(
      "SELECT e.id, e.issue_id AS issueId, e.key, e.name, coalesce(e.image_url, '') AS imageUrl, e.is_default AS isDefault FROM editions e JOIN issues i ON i.id = e.issue_id WHERE i.series_id = ? ORDER BY e.issue_id, e.is_default DESC, e.id"
    )
    .all(seriesId) as (Omit<CatalogEdition, "isDefault"> & { isDefault: number })[];

  const byIssue: Record<number, CatalogEdition[]> = {};
  for (const row of rows) (byIssue[row.issueId] ??= []).push({ ...row, isDefault: row.isDefault === 1 });
  return byIssue;
}

export function isEditionOf(editionId: number, issueId: number) {
  return getDb().$client.prepare("SELECT 1 FROM editions WHERE id = ? AND issue_id = ?").get(editionId, issueId) !== undefined;
}

export const yearsLabel = (series: Pick<CatalogSeries, "startYear" | "endYear">) =>
  series.endYear === null
    ? `${series.startYear}-present`
    : series.endYear === series.startYear
      ? `${series.startYear}`
      : `${series.startYear}-${series.endYear}`;

export const runName = (series: Pick<CatalogSeries, "title" | "startYear">) => `${series.title} (${series.startYear})`;

/** "#4", "Annual #1" and "#1 Reprint", but "Vol. 1 TP" and "Masked Vigilante" have no number to mark. */
export { issueName } from "./issue-name";

export const runHref = (series: Pick<CatalogSeries, "key">) => `/runs/${series.key}`;

export const issueHref = (series: Pick<CatalogSeries, "key">, issue: Pick<CatalogIssue, "key">) => `${runHref(series)}/issues/${issue.key}`;

const releaseDateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const formatReleaseDate = (isoDate: string) => releaseDateFormat.format(new Date(`${isoDate}T00:00:00Z`));
