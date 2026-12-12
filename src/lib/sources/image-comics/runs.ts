import type { SeedRun } from "@/db/seed";

import { isPortraitCover, type Variant } from "./parse";

import type { ImportProblem } from "../types";

type Kind = SeedRun["issues"][number]["kind"];

export type Heading = {
  runTitle: string;
  kind: Kind;
  /** The label without the run's title, such as `4`, `Vol. 1 TP` or `Masked Vigilante`. */
  label: string;
  number: number | null;
  /** The planned length of a limited series, from "(of 6)". */
  of: number | null;
};

export type Release = {
  url: string;
  heading: string;
  releaseDate: string | null;
  coverUrl: string | null;
  variants: Variant[];
};

const smallWords = new Set(["a", "an", "and", "at", "by", "for", "in", "of", "on", "or", "the", "to"]);

export function titleCase(text: string) {
  if (text !== text.toUpperCase()) return text;
  return text
    .toLowerCase()
    .split(" ")
    .map((word, index) => {
      if (/^([a-z]\.)+$/.test(word)) return word.toUpperCase();
      if (index > 0 && smallWords.has(word)) return word;
      return word.replace(/(^|[-'’(])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase());
    })
    .join(" ");
}

export const normaliseTitle = (title: string) =>
  title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const slug = (text: string) => normaliseTitle(text.replace(/½/g, " half ").replace(/[./-]/g, " ")).replace(/ /g, "-").replace(/-+/g, "-");

const trimRunTitle = (text: string) => text.replace(/[\s,:–-]+$/, "").trim();

export function parseHeading(raw: string): Heading | null {
  const text = raw
    .replace(/\s+/g, " ")
    .replace(/#\s+/g, "#")
    .replace(/\((MR|M)\)/gi, "")
    .trim();

  const collected = /^(.*?)[\s,]+(?:VOL(?:UME)?\.?\s*(\d+)\s+(TP|HC)|(TP|HC)(?:\s+VOL(?:UME)?\.?\s*(\d+))?)\b/i.exec(text);
  if (collected) {
    const volume = collected[2] ?? collected[5];
    const format = (collected[3] ?? collected[4]).toUpperCase();
    const number = volume ? Number(volume) : null;
    return {
      runTitle: trimRunTitle(collected[1]),
      kind: "collected",
      label: number ? `Vol. ${number} ${format}` : format,
      number,
      of: null
    };
  }

  const oneShot = /\(?\bONE[- ]?SHOT\b\)?/i;
  if (oneShot.test(text)) {
    return { runTitle: trimRunTitle(text.replace(oneShot, "")), kind: "one-shot", label: "", number: null, of: null };
  }

  const annual = /^(.*?)\s+ANNUAL\s*#?(\d+)/i.exec(text);
  if (annual) {
    return { runTitle: trimRunTitle(annual[1]), kind: "annual", label: `Annual ${annual[2]}`, number: Number(annual[2]), of: null };
  }

  const numbered = /^(.*?)\s*#(\d+(?:\.\d+)?|½)\s*(.*)$/.exec(text);
  if (!numbered) return null;

  const of = /\(of\s*(\d+)\)/i.exec(numbered[3]);
  const rest = numbered[3].replace(/\(of\s*\d+\)/i, "").trim();
  const number = numbered[2] === "½" ? 0.5 : Number(numbered[2]);
  return {
    runTitle: trimRunTitle(numbered[1]),
    kind: rest ? "special" : "main",
    label: rest ? `${numbered[2]} ${titleCase(rest)}` : numbered[2],
    number,
    of: of ? Number(of[1]) : null
  };
}

const kindOrder: Record<Kind, number> = { main: 0, annual: 1, special: 2, "one-shot": 3, collected: 4 };

function sortKey(heading: Heading, index: number) {
  if (heading.kind === "main") return heading.number!;
  return kindOrder[heading.kind] * 10000 + (heading.number ?? 0) * 10 + index / 1000;
}

function issueTitle(run: string, kind: Kind, label: string, number: number | null) {
  if (kind === "collected") return `${run}, ${label}`;
  if (kind === "one-shot") return label === "One-shot" ? `${run} (One-shot)` : `${run}: ${label}`;
  if (kind === "annual" || number === null) return `${run} ${label}`;
  return `${run} #${label}`;
}

const year = (date: string | null) => (date ? Number(date.slice(0, 4)) : null);

type Draft = { title: string; items: { release: Release; heading: Heading }[] };

/**
 * Splits one Image series page into runs by title, so M.A.S.K. and M.A.S.K. Origins are two runs.
 * A one-shot or special without a number joins the run whose title starts its own.
 */
export function buildRuns(input: { seriesName: string; seriesUrl: string; releases: Release[] }) {
  const problems: ImportProblem[] = [];
  const drafts = new Map<string, Draft>();
  const loose: { release: Release; heading: Heading }[] = [];
  const seriesKey = normaliseTitle(input.seriesName);

  for (const release of input.releases) {
    const heading = parseHeading(release.heading);
    if (!heading || !heading.runTitle) {
      problems.push({ url: release.url, message: `Couldn't read the issue from “${release.heading}”, so it was left out.` });
      continue;
    }
    if (heading.kind === "one-shot") {
      loose.push({ release, heading });
      continue;
    }
    const key = normaliseTitle(heading.runTitle);
    const draft = drafts.get(key) ?? { title: key === seriesKey ? input.seriesName : titleCase(heading.runTitle), items: [] };
    draft.items.push({ release, heading });
    drafts.set(key, draft);
  }

  for (const item of loose) {
    const title = normaliseTitle(item.heading.runTitle);
    const parent = [...drafts.keys()].filter((key) => title.startsWith(`${key} `)).sort((a, b) => b.length - a.length)[0];
    if (parent) {
      const subtitle = item.heading.runTitle
        .split(" ")
        .slice(parent.split(" ").length)
        .join(" ")
        .replace(/^[\s:,–-]+/, "");
      drafts.get(parent)!.items.push({ release: item.release, heading: { ...item.heading, label: titleCase(subtitle) || "One-shot" } });
    } else {
      const draft = drafts.get(title) ?? { title: title === seriesKey ? input.seriesName : titleCase(item.heading.runTitle), items: [] };
      draft.items.push({ release: item.release, heading: { ...item.heading, label: "One-shot" } });
      drafts.set(title, draft);
    }
  }

  const runs: SeedRun[] = [];
  for (const draft of drafts.values()) {
    const issued = draft.items.filter((item) => item.heading.kind !== "collected");
    const years = (issued.length ? issued : draft.items).map((item) => year(item.release.releaseDate)).filter((value) => value !== null);
    if (years.length === 0) {
      problems.push({ url: input.seriesUrl, message: `${draft.title} has no release dates, so it was left out.` });
      continue;
    }
    const startYear = Math.min(...years);
    const main = draft.items.filter((item) => item.heading.kind === "main");
    const planned = main.find((item) => item.heading.of)?.heading.of;
    const finished = issued.length > 0 && (planned ? main.length >= planned : main.length === 0);

    const issues: SeedRun["issues"] = [];
    const seen = new Set<string>();
    draft.items.forEach(({ release, heading }, index) => {
      const label = heading.label || "One-shot";
      const key = slug(label) || `item-${index + 1}`;
      if (seen.has(key)) {
        problems.push({ url: release.url, message: `${draft.title} lists ${label} twice, so the second was left out.` });
        return;
      }
      seen.add(key);

      const cover = isPortraitCover(release.coverUrl) ? release.coverUrl : undefined;
      if (!cover) problems.push({ url: release.url, message: `${draft.title} ${label} has no portrait cover, so a placeholder shows.` });
      if (!release.releaseDate) problems.push({ url: release.url, message: `${draft.title} ${label} has no release date.` });

      issues.push({
        key,
        label,
        kind: heading.kind,
        sortKey: sortKey(heading, index),
        title: issueTitle(draft.title, heading.kind, label, heading.number),
        releaseDate: release.releaseDate ?? "",
        issueUrl: release.url,
        editions: [
          { key: "a", name: "Cover A", default: true, imageUrl: cover },
          ...release.variants
            .filter((variant) => isPortraitCover(variant.imageUrl))
            .map((variant) => ({ key: variant.key, name: variant.name, imageUrl: variant.imageUrl }))
        ]
      });
    });

    runs.push({
      key: `${slug(draft.title)}-${startYear}`,
      title: draft.title,
      publisher: { key: "image", name: "Image" },
      startYear,
      endYear: finished ? Math.max(startYear, ...years) : null,
      sourceUrl: input.seriesUrl,
      issues: issues.sort((a, b) => a.sortKey - b.sortKey)
    });
  }

  return { runs, problems };
}
