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

const key = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const imageSeriesRef = z
  .string()
  .regex(/^[\p{Ll}\p{N}]+(-[\p{Ll}\p{N}]+)*$/u)
  .max(120)
  .meta({
    description: "The series' name in its Image Comics address, as in `imagecomics.com/comics/series/final-boss`.",
    examples: ["final-boss", "m-a-s-k"]
  });

export const addImageSeriesInput = z
  .object({
    series: imageSeriesRef.meta({ description: "The series' or release's name in its Image Comics address.", examples: ["final-boss", "gray-lady-1"] }),
    from: z
      .enum(["series", "release"])
      .default("series")
      .meta({ description: "`release` for a comic with no series page, read from `imagecomics.com/comics/releases/<name>`." }),
    runs: z
      .array(
        z.object({
          key: key.meta({ description: "The run's key from the preview.", examples: ["final-boss-2024"] }),
          owned: z
            .array(key)
            .max(2000)
            .meta({ description: "Keys of the issues you own. Each gets a copy of its main cover.", examples: [["1", "2"]] })
        })
      )
      .min(1)
      .max(50)
      .meta({ description: "The runs to add, with what you own in each." })
  })
  .meta({ id: "AddImageSeriesInput" });

export const addImageSeriesResult = z
  .object({
    href: z
      .string()
      .optional()
      .meta({ description: "The first added run's page, when the runs were saved.", examples: ["/runs/final-boss-2024"] }),
    error: z
      .string()
      .optional()
      .meta({ description: "Why nothing was saved.", examples: ["Nothing was saved. Image Comics couldn't be reached."] })
  })
  .meta({ id: "AddImageSeriesResult", description: "Either `href` or `error`." });

const previewIssue = z
  .object({
    key,
    label: z.string().meta({ examples: ["#1", "Vol. 1 TP"] }),
    kind: z.enum(["main", "annual", "special", "one-shot", "collected"]),
    title: z.string(),
    releaseDate: z.string().nullable().meta({ description: "ISO date, or `null` when Image gives none." }),
    imageUrl: z.string().meta({ description: "The main cover. Empty when Image has none." }),
    variants: z.number().int().nonnegative().meta({ description: "How many other covers the issue has." })
  })
  .meta({ id: "PreviewIssue" });

export const previewRun = z
  .object({
    key,
    title: z.string().meta({ examples: ["Final Boss"] }),
    startYear: z.number().int(),
    endYear: z.number().int().nullable(),
    catalogueHref: z.string().nullable().meta({ description: "The run's page when it is already in your catalogue. Adding it again updates it." }),
    issues: z.array(previewIssue)
  })
  .meta({ id: "PreviewRun" });

export const seriesProgressEvent = z
  .object({
    type: z.literal("progress"),
    done: z.number().int().nonnegative(),
    total: z.number().int().nonnegative().nullable().meta({ description: "`null` until the release lists are read." })
  })
  .meta({ id: "SeriesProgressEvent", description: "Sent before each page is read." });

export const seriesPreviewEvent = z
  .object({
    type: z.literal("preview"),
    runs: z.array(previewRun),
    problems: z.array(z.object({ url: z.string(), message: z.string() })).meta({ description: "Anything to look at, such as a release that couldn't be read." })
  })
  .meta({ id: "SeriesPreviewEvent", description: "Sent once, last, when the series is read." });

export const seriesErrorEvent = z
  .object({ type: z.literal("error"), message: z.string().meta({ examples: ["Image Comics couldn't be reached. Try again in a minute."] }) })
  .meta({ id: "SeriesErrorEvent", description: "Sent instead of the preview when the series can't be read." });

export const seriesEvent = z.discriminatedUnion("type", [seriesProgressEvent, seriesPreviewEvent, seriesErrorEvent]);

export type SeriesEvent = z.infer<typeof seriesEvent>;
export type PreviewRun = z.infer<typeof previewRun>;

const correctedTitle = z
  .string()
  .max(200)
  .nullable()
  .meta({ description: "Your title. Empty, `null` or the catalogue's own title clears the correction.", examples: ["Final Boss"] });

export const correctionInput = z
  .discriminatedUnion("target", [
    z.object({
      target: z.literal("run"),
      id: z.number().int().positive().meta({ description: "The run's id." }),
      title: correctedTitle
    }),
    z.object({
      target: z.literal("issue"),
      id: z.number().int().positive().meta({ description: "The issue's id." }),
      title: correctedTitle,
      releaseDate: z
        .union([z.iso.date(), z.literal("")])
        .nullable()
        .meta({ description: "Your release date, as `YYYY-MM-DD`. Empty, `null` or the catalogue's own date clears it.", examples: ["2025-12-24"] })
    })
  ])
  .meta({ id: "CorrectionInput" });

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
  {
    name: "addImageSeries",
    summary:
      "Add runs from an Image Comics series to the catalogue, with a copy of the main cover of each issue you own, all or nothing. Adding again updates the runs and adds no second copy.",
    input: addImageSeriesInput,
    returns: addImageSeriesResult,
    usedBy: "Add on an Image Comics series or comic preview"
  },
  {
    name: "correctCatalogue",
    summary:
      "Correct a run's title, or an issue's title or release date. A catalogue refresh never changes a correction, and it is shown instead of the catalogue's value.",
    input: correctionInput,
    returns: undefined,
    usedBy: "Correct on a run or issue page"
  },
  { name: "setTheme", summary: "Save the theme in a cookie for a year, or clear it for System.", input: themeInput, returns: undefined, usedBy: "Settings" }
] as const;

export const outsideServices = [
  {
    name: "Image Comics website",
    url: "https://imagecomics.com/comics/series",
    use: "Find searches Image's list of series, and a preview reads a series' releases, collections and covers, one page a second. `npm run import:image` and `npm run sync:series` use the same reader. Pages are kept in `data/cache/`: the list for a day, releases for 30 days.",
    when: "When you search on Find, open a preview, or run the scripts"
  },
  {
    name: "Marvel and Image cover images",
    url: "https://cdn.imagecomics.com",
    use: "Cover images, loaded through Next.js image optimisation.",
    when: "When a page shows a cover"
  }
] as const;
