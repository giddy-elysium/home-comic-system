"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { parseBrowserMarks } from "@/lib/browser-import";
import { isCatalogIssue } from "@/lib/catalog";
import { importIssueStatuses, writeIssueStatus } from "@/lib/collection-store";
import { themeCookie, themes } from "@/lib/theme";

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

export async function setTheme(input: unknown) {
  const theme = z.enum(themes).parse(input);
  const store = await cookies();
  if (theme === "system") store.delete(themeCookie);
  else store.set(themeCookie, theme, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
}
