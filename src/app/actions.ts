"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { parseBrowserMarks } from "@/lib/browser-import";
import { isCatalogIssue } from "@/lib/catalog";
import { importIssueStatuses, writeIssueStatus } from "@/lib/collection-store";

const setIssueStatusInput = z
  .object({
    seriesId: z.string(),
    issueNumber: z.number().int().positive(),
    status: z.enum(["owned", "wanted"]).nullable()
  })
  .refine((input) => isCatalogIssue(input.seriesId, input.issueNumber), "Unknown series or issue.");

export async function setIssueStatus(input: z.input<typeof setIssueStatusInput>) {
  const { seriesId, issueNumber, status } = setIssueStatusInput.parse(input);
  writeIssueStatus(seriesId, issueNumber, status);
  revalidatePath("/", "layout");
}

export async function importBrowserMarks(raw: string) {
  const { entries, rejected } = parseBrowserMarks(raw);
  const { inserted, skipped } = importIssueStatuses(entries);
  if (inserted > 0) {
    revalidatePath("/", "layout");
  }
  return { inserted, skipped, rejected };
}
