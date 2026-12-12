import { notFound } from "next/navigation";
import { connection } from "next/server";

import { SeriesPreview } from "@/components/find/series-preview";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { imageSeriesRef } from "@/lib/api/contracts";
import { pickString } from "@/lib/query";
import { imageComicsFetcher } from "@/lib/sources/image-comics/live";
import { titleCase } from "@/lib/sources/image-comics/runs";
import { readSeriesIndex } from "@/lib/sources/image-comics/series-index";

type Props = {
  params: Promise<{ series: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function seriesName(slug: string) {
  const fallback = titleCase(slug.replace(/-/g, " ").toUpperCase());
  try {
    return (await readSeriesIndex(imageComicsFetcher())).find((entry) => entry.slug === slug)?.name ?? fallback;
  } catch {
    return fallback;
  }
}

export async function generateMetadata({ params }: Props) {
  const ref = imageSeriesRef.safeParse((await params).series);
  return { title: `${ref.success ? await seriesName(ref.data) : "Image Comics"} · Find · Comic Collection` };
}

export default async function ImageSeriesPage({ params, searchParams }: Props) {
  await connection();
  const ref = imageSeriesRef.safeParse((await params).series);
  if (!ref.success) notFound();

  const query = pickString((await searchParams).q)?.trim();
  const backHref = query ? `/find?q=${encodeURIComponent(query)}` : "/find";
  const name = await seriesName(ref.data);

  return (
    <>
      <Breadcrumbs items={[{ label: "Find", href: backHref }, { label: name }]} />
      <main className="max-w-[1040px] px-12 pt-6 pb-16">
        <p className="caption">From Image Comics</p>
        <h1 className="mt-2 font-display text-display font-semibold">{name}</h1>
        <SeriesPreview series={ref.data} name={name} backHref={backHref} />
      </main>
    </>
  );
}
