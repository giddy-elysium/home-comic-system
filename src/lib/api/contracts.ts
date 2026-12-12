import { z } from "zod";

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
    href: z.string().meta({ description: "The issue's page in the app.", examples: ["/runs/new-mutants-2019/issues/4"] }),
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
    issueId: z
      .number()
      .int()
      .positive()
      .meta({ description: "The issue's id in the catalogue.", examples: [4] }),
    status: status.meta({ description: "`owned`, `wanted`, or `null` to clear the mark." })
  })
  .meta({ id: "IssueStatusInput" });

export const coverStatusInput = z
  .object({
    issueId: z
      .number()
      .int()
      .positive()
      .meta({ description: "The issue's id in the catalogue.", examples: [4] }),
    editionId: z
      .number()
      .int()
      .positive()
      .meta({ description: "The id of one of the issue's covers.", examples: [12] }),
    status: status.meta({ description: "`owned`, `wanted`, or `null` to clear the mark, for this cover only." })
  })
  .meta({ id: "CoverStatusInput" });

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
    name: "setCoverStatus",
    summary: "Mark one cover of an issue owned or wanted, or clear it. The issue counts as owned while you own any of its covers.",
    input: coverStatusInput,
    returns: undefined,
    usedBy: "The covers on a run page"
  },
  { name: "setTheme", summary: "Save the theme in a cookie for a year, or clear it for System.", input: themeInput, returns: undefined, usedBy: "Settings" }
] as const;

export const outsideServices = [
  {
    name: "Image Comics website",
    url: "https://imagecomics.com/comics/series",
    use: "`npm run import:image` and `npm run sync:series` read each series' releases, collections and covers for the catalogue, one page a second, and keep pages in `data/cache/`.",
    when: "Only when you run the scripts"
  },
  {
    name: "Marvel and Image cover images",
    url: "https://cdn.imagecomics.com",
    use: "Cover images, loaded through Next.js image optimisation.",
    when: "When a page shows a cover"
  }
] as const;
