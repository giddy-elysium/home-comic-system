"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { z } from "zod";

import { browserMarksInput, issueStatusInput, themeInput } from "@/lib/api/contracts";
import { parseBrowserMarks } from "@/lib/browser-import";
import { importIssueStatuses, writeIssueStatus } from "@/lib/collection-store";
import { themeCookie } from "@/lib/theme";

export async function setIssueStatus(input: z.input<typeof issueStatusInput>) {
  const { seriesId, issueNumber, status } = issueStatusInput.parse(input);
  writeIssueStatus(seriesId, issueNumber, status);
  revalidatePath("/", "layout");
}

export async function importBrowserMarks(raw: string) {
  const { entries, rejected } = parseBrowserMarks(browserMarksInput.parse(raw));
  const { inserted, skipped } = importIssueStatuses(entries);
  if (inserted > 0) {
    revalidatePath("/", "layout");
  }
  return { inserted, skipped, rejected };
}

export async function setTheme(input: unknown) {
  const theme = themeInput.parse(input);
  const store = await cookies();
  if (theme === "system") store.delete(themeCookie);
  else store.set(themeCookie, theme, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" });
  revalidatePath("/", "layout");
}
