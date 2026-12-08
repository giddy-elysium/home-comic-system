import { z } from "zod";

import { quickResultLimit, searchQuery, searchQueryLength, searchResponse } from "@/lib/api/contracts";
import { issueHref, issueName, readCatalog } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";
import { searchCatalog } from "@/lib/search";

export type QuickResult = z.infer<typeof searchResponse>["results"][number];

export function GET(request: Request) {
  const query = searchQuery.parse(new URL(request.url).searchParams.get("q") ?? undefined).slice(0, searchQueryLength);
  const groups = searchCatalog(query, readCatalog(), readCollection());
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);

  const results: QuickResult[] = groups
    .flatMap((group) =>
      group.hits.map(({ issue, status }) => ({
        href: issueHref(group.series, issue),
        runLabel: `${group.series.title} · ${group.series.publisher} · ${group.series.startYear}`,
        issueLabel: issueName(issue),
        imageUrl: issue.imageUrl,
        status
      }))
    )
    .slice(0, quickResultLimit);

  return Response.json(searchResponse.parse({ results, total }), { headers: { "Cache-Control": "no-store" } });
}
