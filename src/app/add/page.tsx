import { Plus } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";

import { buttonVariants } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { mainRun, readCatalog, runHref, yearsLabel } from "@/lib/catalog";
import { countStatus } from "@/lib/collection";
import { readCollection } from "@/lib/collection-store";
import { pickString } from "@/lib/query";
import { searchCatalog } from "@/lib/search";

export const metadata = { title: "Add a comic · Comic Collection" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AddPage({ searchParams }: Props) {
  await connection();
  const query = (pickString((await searchParams).q) ?? "").trim().slice(0, 100);
  const collection = readCollection();
  const catalog = readCatalog();
  const runs = query ? searchCatalog(query, catalog, collection).map((group) => group.series) : catalog;

  return (
    <main className="max-w-[880px] px-12 pt-8 pb-16">
      <h1 className="font-display text-display font-semibold">Add a comic</h1>
      <p className="mt-2 text-muted">Start by finding the run in the catalogue, so nothing is added twice.</p>

      <form action="/add" role="search" aria-label="Find a run in the catalogue" className="mt-6 flex gap-3">
        <label className="flex-1">
          <span className="sr-only">Find a run</span>
          <TextInput name="q" type="search" defaultValue={query} placeholder="Title, publisher or year" autoFocus />
        </label>
        <button type="submit" className={buttonVariants()}>
          Find
        </button>
      </form>

      <h2 className="mt-10 caption">{query ? `Runs matching “${query}”` : "Runs in the catalogue"}</h2>
      {runs.length === 0 ? (
        <p className="mt-3 text-muted">That run isn&apos;t in the catalogue yet.</p>
      ) : (
        <ul className="mt-3 border-t border-border">
          {runs.map((series) => (
            <li key={series.id} className="flex items-center gap-4 border-b border-border py-3">
              <div>
                <Link href={runHref(series)} className="font-semibold underline-offset-3 hover:underline">
                  {series.title}
                </Link>
                <p className="mt-1 caption">
                  {series.publisher} · {yearsLabel(series)}
                </p>
              </div>
              <span className="ml-auto text-small text-muted">
                {countStatus(mainRun(series), collection, "owned")} of {mainRun(series).length} owned
              </span>
              <Link href={`${runHref(series)}?show=missing`} className={buttonVariants()}>
                Mark what I own
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 rounded-control border border-dashed border-border-strong p-5">
        <p className="font-semibold">Not in the catalogue?</p>
        <p className="mt-1 text-small text-muted">Add the run yourself, then its issues.</p>
        <Link href={`/runs/new${query ? `?title=${encodeURIComponent(query)}` : ""}`} className={buttonVariants({ variant: "primary", className: "mt-4" })}>
          <Plus aria-hidden className="size-4" />
          Add a series
        </Link>
      </div>
    </main>
  );
}
