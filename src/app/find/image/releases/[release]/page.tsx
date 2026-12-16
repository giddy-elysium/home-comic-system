import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import { SeriesPreview } from "@/components/find/series-preview";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { imageSeriesRef } from "@/lib/api/contracts";
import { readCatalog } from "@/lib/catalog";
import { liveImageComics } from "@/lib/sources/image-comics/live";
import { previewRuns } from "@/lib/sources/preview";

type Props = { params: Promise<{ release: string }> };

export const metadata = { title: "Image Comics release · Find · Comic Collection" };

export default async function ImageReleasePage({ params }: Props) {
  await connection();
  const ref = imageSeriesRef.safeParse((await params).release);
  if (!ref.success) notFound();

  const result = await liveImageComics().readRelease!(ref.data);
  if (result.seriesRef) redirect(`/find/image/${encodeURIComponent(result.seriesRef)}`);

  const name = result.runs[0]?.title ?? "Image Comics link";
  return (
    <>
      <Breadcrumbs items={[{ label: "Find", href: "/find" }, { label: name }]} />
      <main className="max-w-[1040px] px-12 pt-6 pb-16">
        <p className="caption">From Image Comics</p>
        <h1 className="mt-2 font-display text-display font-semibold">{name}</h1>
        {result.runs.length > 0 ? (
          <SeriesPreview
            series={ref.data}
            from="release"
            name={name}
            backHref="/find"
            initial={{ runs: previewRuns(result, readCatalog()), problems: result.problems }}
          />
        ) : (
          <section className="mt-8 max-w-[640px] rounded-control border border-border bg-surface p-6">
            <p role="alert" className="text-small">
              {result.problems[0]?.message ?? "This link couldn't be read."} Nothing was saved.
            </p>
            <Link href="/find" className={buttonVariants({ className: "mt-5" })}>
              Back to Find
            </Link>
          </section>
        )}
      </main>
    </>
  );
}
