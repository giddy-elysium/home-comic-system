import { Link2, Plus, Search } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ImageResults, ImageResultsLoading } from "@/components/find/image-results";
import { buttonVariants } from "@/components/ui/button";
import { CoverImage } from "@/components/ui/cover-image";
import { TextInput } from "@/components/ui/field";
import { PreviewSection } from "@/components/ui/preview";
import { Progress } from "@/components/ui/progress";
import { readCatalog, runHref, yearsLabel } from "@/lib/catalog";
import { readCollection } from "@/lib/collection-store";
import { pickString } from "@/lib/query";
import { runCover, runStats } from "@/lib/run-stats";
import { searchCatalog } from "@/lib/search";
import { imageLinkTarget } from "@/lib/sources/image-comics/links";

export const metadata = { title: "Find · Comic Collection" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const isLink = (text: string) => /^https?:\/\//i.test(text);

export default async function FindPage({ searchParams }: Props) {
  await connection();
  const query = (pickString((await searchParams).q) ?? "").trim().slice(0, 300);
  const link = isLink(query);
  const target = link ? imageLinkTarget(query) : null;
  if (target && "href" in target) redirect(target.href);
  const collection = readCollection();
  const catalog = readCatalog();
  const runs = query && !link ? searchCatalog(query, catalog, collection).map((group) => group.series) : [];

  return (
    <main className="max-w-[960px] px-12 pt-8 pb-16">
      <h1 className="font-display text-display font-semibold">Find</h1>
      <p className="mt-2 text-muted">Search your collection and Image Comics, or paste a link from imagecomics.com.</p>

      <form action="/find" role="search" aria-label="Find comics" className="mt-6 flex gap-3">
        <label className="flex-1">
          <span className="sr-only">Find a run</span>
          <TextInput name="q" type="search" defaultValue={query} placeholder="Title, issue number or an Image Comics link" autoFocus />
        </label>
        <button type="submit" className={buttonVariants({ variant: "primary" })}>
          <Search aria-hidden className="size-4" />
          Find
        </button>
      </form>

      {target && "message" in target && (
        <section aria-labelledby="open-link" className="mt-10">
          <h2 id="open-link" className="font-display text-h2 font-semibold">
            Open a link
          </h2>
          <p className="mt-3 flex items-center gap-2 rounded-control border border-border bg-surface p-4 text-small">
            <Link2 aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{query}</span>
          </p>
          <p role="alert" className="mt-3 text-small">
            {target.message} Nothing was saved.
          </p>
        </section>
      )}

      {!link && (
        <section aria-labelledby="in-collection" className="mt-10">
          <h2 id="in-collection" className="font-display text-h2 font-semibold">
            {query ? `In your catalogue` : "Your catalogue"}
          </h2>
          {query && runs.length === 0 && <p className="mt-3 text-muted">That run isn&apos;t in the catalogue yet.</p>}
          {(query ? runs : catalog).length > 0 && (
            <ul className="mt-3 border-t border-border">
              {(query ? runs : catalog).map((series) => {
                const stats = runStats(series, collection);
                const cover = runCover(series);
                return (
                  <li key={series.id} className="flex items-center gap-4 border-b border-border py-3">
                    {cover ? <CoverImage src={cover} alt="" size="s" /> : <span className="h-[72px] w-12 rounded-cover bg-shelf" />}
                    <div className="min-w-0 flex-1">
                      <Link href={runHref(series)} className="font-semibold underline-offset-3 hover:underline">
                        {series.title}
                      </Link>
                      <p className="mt-0.5 caption tracking-normal normal-case">
                        {series.publisher} · {yearsLabel(series)}
                      </p>
                    </div>
                    <div className="w-40">
                      <Progress value={stats.owned} max={stats.released} label={`${series.title} progress`} />
                      <p className="mt-1 text-small text-muted">
                        {stats.owned} of {stats.released} owned
                      </p>
                    </div>
                    <Link href={`${runHref(series)}?show=missing`} className={buttonVariants()}>
                      Mark what I own
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {!link && (
        <section aria-labelledby="from-image" className="mt-10">
          <h2 id="from-image" className="font-display text-h2 font-semibold">
            From Image Comics
          </h2>
          {query ? (
            <Suspense key={query} fallback={<ImageResultsLoading />}>
              <ImageResults query={query} catalogue={catalog} />
            </Suspense>
          ) : (
            <p className="mt-3 text-muted">Search for a title to find it among Image&apos;s series, then preview and add it.</p>
          )}
        </section>
      )}

      <PreviewSection title="New releases" note="Coming soon: this week's and upcoming Image releases, with a way to add a run to your Pull List.">
        <div className="grid grid-cols-6 gap-4">
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} className="aspect-[2/3] rounded-cover bg-shelf" />
          ))}
        </div>
      </PreviewSection>

      <div className="mt-10 rounded-control border border-dashed border-border-strong p-5">
        <p className="font-semibold">Can&apos;t find it?</p>
        <p className="mt-1 text-small text-muted">Add the run yourself, then its issues.</p>
        <Link href={`/runs/new${query && !link ? `?title=${encodeURIComponent(query)}` : ""}`} className={buttonVariants({ className: "mt-4" })}>
          <Plus aria-hidden className="size-4" />
          Add a series
        </Link>
      </div>
    </main>
  );
}
