import { z } from "zod";

import { quickResultLimit, searchQuery, searchQueryLength, searchResponse } from "@/lib/api/contracts";
import { catalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";
import { searchCatalog } from "@/lib/search";

export type QuickResult = z.infer<typeof searchResponse>["results"][number];

export function GET(request: Request) {
  const query = searchQuery.parse(new URL(request.url).searchParams.get("q") ?? undefined).slice(0, searchQueryLength);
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
    .slice(0, quickResultLimit);

  return Response.json(searchResponse.parse({ results, total }), { headers: { "Cache-Control": "no-store" } });
}
