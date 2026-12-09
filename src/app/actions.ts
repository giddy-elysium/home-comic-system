"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { z } from "zod";

import { coverStatusInput, issueStatusInput, themeInput } from "@/lib/api/contracts";
import { isCatalogIssue, isEditionOf } from "@/lib/catalog";
import { writeCoverStatus, writeIssueStatus } from "@/lib/collection-store";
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
