"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { catalog } from "@/lib/catalog";
import type { IssueStatusEntry } from "@/lib/collection";
import { importIssueStatuses, writeIssueStatus } from "@/lib/collection-store";

const issueStatusSchema = z.enum(["owned", "wanted"]);

function isCatalogIssue(seriesId: string, issueNumber: number) {
  return catalog.some(
    (series) => series.id === seriesId && series.issues.some((issue) => issue.issueNumber === issueNumber)
  );
}

const setIssueStatusInput = z
  .object({
    seriesId: z.string(),
    issueNumber: z.number().int().positive(),
    status: issueStatusSchema.nullable()
  })
  .refine((input) => isCatalogIssue(input.seriesId, input.issueNumber), "Unknown series or issue.");

const browserMarksSchema = z.record(z.string(), z.record(z.string(), issueStatusSchema));

export async function setIssueStatus(input: z.input<typeof setIssueStatusInput>) {
  const { seriesId, issueNumber, status } = setIssueStatusInput.parse(input);
  writeIssueStatus(seriesId, issueNumber, status);
  revalidatePath("/");
}

export async function importBrowserMarks(raw: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { imported: 0 };
  }

  const result = browserMarksSchema.safeParse(parsed);
  if (!result.success) {
    return { imported: 0 };
  }

  const entries: IssueStatusEntry[] = Object.entries(result.data).flatMap(([seriesId, issues]) =>
    Object.entries(issues)
      .map(([issueNumber, status]) => ({ seriesId, issueNumber: Number(issueNumber), status }))
      .filter((entry) => isCatalogIssue(entry.seriesId, entry.issueNumber))
  );

  importIssueStatuses(entries);
  revalidatePath("/");
  return { imported: entries.length };
}
