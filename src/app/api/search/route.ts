import { catalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";
import { searchCatalog } from "@/lib/search";

const quickLimit = 6;

export type QuickResult = {
  href: string;
  runLabel: string;
  issueLabel: string;
  imageUrl: string;
  status: "owned" | "wanted" | null;
};

export function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 100);
  const groups = searchCatalog(query, catalog, readCollection());
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  const results: QuickResult[] = groups
    .flatMap((group) =>
      group.hits.map(({ issue, status }) => ({
        href: `/runs/${group.series.id}/issues/${issue.issueNumber}`,
        runLabel: `${group.series.title} · ${group.series.publisher} · ${group.series.rangeLabel.slice(0, 4)}`,
        issueLabel: `#${issue.issueNumber}`,
        imageUrl: issue.imageUrl,
        status
      }))
    )
    .slice(0, quickLimit);

  return Response.json({ results, total }, { headers: { "Cache-Control": "no-store" } });
}
