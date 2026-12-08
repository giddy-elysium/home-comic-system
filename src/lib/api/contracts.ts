import { z } from "zod";

import { isCatalogIssue } from "@/lib/catalog";
import { themes } from "@/lib/theme";

export const quickResultLimit = 6;
export const searchQueryLength = 100;

const status = z.enum(["owned", "wanted"]).nullable().meta({ description: "Whether you own or want the issue. `null` when it is neither." });

export const searchQuery = z
  .string()
  .default("")
  .meta({
    description: `A title, an issue number, a year, or any of them together. Only the first ${searchQueryLength} characters are used.`,
    examples: ["new mutants 4", "among ye", "mutants 2020"]
  });

export const quickResult = z
  .object({
    href: z.string().meta({ description: "The issue's page in the app.", examples: ["/runs/new-mutants/issues/4"] }),
    runLabel: z.string().meta({ description: "The run's title, publisher and start year.", examples: ["New Mutants · Marvel · 2019"] }),
    issueLabel: z.string().meta({ examples: ["#4"] }),
    imageUrl: z.string().meta({ description: "The cover image. Empty when the catalogue has none." }),
    status
  })
  .meta({ id: "QuickResult", description: "One issue in the quick results under the search box." });

export const searchResponse = z
  .object({
    results: z
      .array(quickResult)
      .max(quickResultLimit)
      .meta({ description: `The best matches, at most ${quickResultLimit}.` }),
    total: z
      .number()
      .int()
      .nonnegative()
      .meta({ description: "How many issues match in all. The search page shows them all.", examples: [1] })
  })
  .meta({ id: "SearchResponse" });

export const issueStatusInput = z
  .object({
    seriesId: z.string().meta({ description: "The run's id.", examples: ["new-mutants"] }),
    issueNumber: z
      .number()
      .int()
      .positive()
      .meta({ examples: [4] }),
    status: status.meta({ description: "`owned`, `wanted`, or `null` to clear the mark." })
  })
  .refine((input) => isCatalogIssue(input.seriesId, input.issueNumber), "Unknown series or issue.")
  .meta({ id: "IssueStatusInput" });

export const browserMarksInput = z.string().meta({
  id: "BrowserMarksInput",
  description: 'The JSON text version 0.3.0 kept in the browser: `{ runId: { issueNumber: "owned" | "wanted" } }`.',
  examples: ['{"new-mutants":{"4":"owned","5":"wanted"}}']
});

export const browserMarksResult = z
  .object({
    inserted: z.number().int().nonnegative().meta({ description: "Marks added." }),
    skipped: z.number().int().nonnegative().meta({ description: "Marks you already had, which are kept as they are." }),
    rejected: z.number().int().nonnegative().meta({ description: "Entries that aren't a known issue or status." })
  })
  .meta({ id: "BrowserMarksResult" });

export const themeInput = z.enum(themes).meta({ id: "ThemeInput", description: "`system` follows the computer's setting." });

export const serverActions = [
  {
    name: "setIssueStatus",
    summary: "Mark an issue owned or wanted, or clear the mark.",
    input: issueStatusInput,
    returns: undefined,
    usedBy: "Owned and Wanted buttons, I bought it"
  },
  {
    name: "importBrowserMarks",
    summary: "Copy marks from version 0.3.0 into the collection, without replacing newer ones.",
    input: browserMarksInput,
    returns: browserMarksResult,
    usedBy: "The first visit after upgrading"
  },
  { name: "setTheme", summary: "Save the theme in a cookie for a year, or clear it for System.", input: themeInput, returns: undefined, usedBy: "Settings" }
] as const;

export const outsideServices = [
  {
    name: "Marvel and Image websites",
    url: "https://www.marvel.com/comics",
    use: "`npm run sync:series` reads issue lists and cover links for the catalogue.",
    when: "Only when you run the script"
  },
  {
    name: "Marvel and Image cover images",
    url: "https://cdn.marvel.com",
    use: "Cover images, loaded through Next.js image optimisation.",
    when: "When a page shows a cover"
  }
] as const;
