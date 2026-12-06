import { z } from "zod";

import { isCatalogIssue } from "@/lib/catalog";
import type { IssueStatusEntry } from "@/lib/collection";

const browserMarksSchema = z.record(z.string(), z.record(z.string(), z.unknown()));
const statusSchema = z.enum(["owned", "wanted"]);

export type ParsedBrowserMarks = {
  entries: IssueStatusEntry[];
  rejected: number;
};

export function parseBrowserMarks(raw: string): ParsedBrowserMarks {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { entries: [], rejected: 0 };
  }

  const result = browserMarksSchema.safeParse(parsed);
  if (!result.success) {
    return { entries: [], rejected: 0 };
  }

  const entries: IssueStatusEntry[] = [];
  let rejected = 0;

  for (const [seriesId, issues] of Object.entries(result.data)) {
    for (const [key, value] of Object.entries(issues)) {
      const issueNumber = Number(key);
      const status = statusSchema.safeParse(value);
      if (status.success && Number.isInteger(issueNumber) && isCatalogIssue(seriesId, issueNumber)) {
        entries.push({ seriesId, issueNumber, status: status.data });
      } else {
        rejected++;
      }
    }
  }

  return { entries, rejected };
}
