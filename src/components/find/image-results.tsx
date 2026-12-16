import { BookPlus } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { runHref, type CatalogSeries } from "@/lib/catalog";
import { imageComicsFetcher } from "@/lib/sources/image-comics/live";
import { readSeriesIndex, searchSeriesIndex, type IndexEntry } from "@/lib/sources/image-comics/series-index";

export const previewHref = (entry: Pick<IndexEntry, "slug">, query: string) => `/find/image/${encodeURIComponent(entry.slug)}?q=${encodeURIComponent(query)}`;

type Props = { query: string; catalogue: CatalogSeries[] };

export async function ImageResults({ query, catalogue }: Props) {
  let matches: IndexEntry[];
  try {
    matches = searchSeriesIndex(query, await readSeriesIndex(imageComicsFetcher()));
  } catch {
    return (
      <p role="status" className="mt-3 rounded-control border border-border bg-surface p-4 text-small">
        Image Comics couldn&apos;t be reached, so only your catalogue was searched. Try again in a minute.
      </p>
    );
  }

  if (matches.length === 0) {
    return (
      <p className="mt-3 text-muted">
        No Image Comics series matches &ldquo;{query}&rdquo;. A one-shot often sits on its series&apos; page, so try fewer words, or paste the comic&apos;s link
        from imagecomics.com.
      </p>
    );
  }

  return (
    <ul className="mt-3 border-t border-border">
      {matches.map((entry) => {
        const inCatalogue = catalogue.filter((series) => series.sourceUrl === entry.url);
        return (
          <li key={entry.slug} className="flex items-center gap-4 border-b border-border py-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{entry.name}</p>
              <p className="mt-0.5 text-small text-muted">
                {inCatalogue.length > 0 ? (
                  <>
                    In your catalogue:{" "}
                    {inCatalogue.map((series, index) => (
                      <span key={series.id}>
                        {index > 0 && ", "}
                        <Link href={runHref(series)} className="underline underline-offset-3">
                          {series.title}
                        </Link>
                      </span>
                    ))}
                  </>
                ) : (
                  "From Image Comics"
                )}
              </p>
            </div>
            <Link href={previewHref(entry, query)} className={buttonVariants()}>
              <BookPlus aria-hidden className="size-4" />
              {inCatalogue.length > 0 ? "Preview and update" : "Preview and add"}
              <span className="sr-only"> {entry.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ImageResultsLoading() {
  return (
    <p role="status" className="mt-3 text-small text-muted">
      Searching Image Comics…
    </p>
  );
}
