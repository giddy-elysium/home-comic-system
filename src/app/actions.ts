"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { z } from "zod";

import { getDb } from "@/db";
import { addImageSeriesInput, correctionInput, coverStatusInput, issueStatusInput, themeInput, type addImageSeriesResult } from "@/lib/api/contracts";
import { isCatalogIssue, isEditionOf, runHref } from "@/lib/catalog";
import { writeCoverStatus, writeIssueStatus } from "@/lib/collection-store";
import { correctIssue, correctRun } from "@/lib/corrections";
import { AddSeriesError, addSeries } from "@/lib/sources/add-series";
import { liveImageComics } from "@/lib/sources/image-comics/live";
import { themeCookie } from "@/lib/theme";

export async function setIssueStatus(input: z.input<typeof issueStatusInput>) {
  const { issueId, status } = issueStatusInput.parse(input);
  if (!isCatalogIssue(issueId)) throw new Error("Unknown issue.");
  writeIssueStatus(issueId, status);
  revalidatePath("/", "layout");
}

export async function setCoverStatus(input: z.input<typeof coverStatusInput>) {
  const { issueId, editionId, status } = coverStatusInput.parse(input);
  if (!isEditionOf(editionId, issueId)) throw new Error("Unknown cover.");
  writeCoverStatus(issueId, editionId, status);
  revalidatePath("/", "layout");
}

export async function setTheme(input: unknown) {
  const theme = themeInput.parse(input);
  const store = await cookies();
  if (theme === "system") store.delete(themeCookie);
  else store.set(themeCookie, theme, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
}

export async function addImageSeries(input: z.input<typeof addImageSeriesInput>): Promise<z.infer<typeof addImageSeriesResult>> {
  const { series, from, runs } = addImageSeriesInput.parse(input);
  const source = liveImageComics();
  try {
    const written = await addSeries(getDb(), () => (from === "release" ? source.readRelease!(series) : source.readSeries(series)), runs);
    revalidatePath("/", "layout");
    return { href: runHref(written[0]) };
  } catch (error) {
    if (error instanceof AddSeriesError) return { error: error.message };
    throw error;
  }
}

export async function correctCatalogue(input: z.input<typeof correctionInput>) {
  const correction = correctionInput.parse(input);
  const found =
    correction.target === "run"
      ? correctRun(correction.id, correction.title)
      : correctIssue(correction.id, { title: correction.title, releaseDate: correction.releaseDate || null });
  if (!found) throw new Error(`Unknown ${correction.target}.`);
  revalidatePath("/", "layout");
}
