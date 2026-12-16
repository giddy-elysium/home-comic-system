import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { openDatabase } from "@/db";
import type { SeedRun } from "@/db/seed";
import { politeFetcher } from "@/lib/sources/fetcher";
import { imageComicsSource } from "@/lib/sources/image-comics";
import { normaliseTitle } from "@/lib/sources/image-comics/runs";
import { importRuns, refreshSeedRun } from "@/lib/sources/import";
import type { ImportProblem } from "@/lib/sources/types";

const usage = `Reads series from imagecomics.com into the catalogue.

  npm run import:image -- <series> [<series>…] [--dry-run]
      <series> is the name in the address, such as final-boss, or the whole address.
      --dry-run reports what would change and writes nothing.

  npm run sync:series [-- --dry-run]
      Refreshes the Image runs in src/db/seed/catalog/ and keeps their keys.`;

const seedDir = path.join(process.cwd(), "src", "db", "seed", "catalog");
const source = imageComicsSource(politeFetcher({ cacheDir: path.join(process.cwd(), "data", "cache", "image-comics") }));

function summary(run: SeedRun) {
  const counts = new Map<string, number>();
  for (const issue of run.issues) counts.set(issue.kind, (counts.get(issue.kind) ?? 0) + 1);
  const variants = run.issues.reduce((total, issue) => total + issue.editions.length - 1, 0);
  const parts = [...counts].map(([kind, count]) => `${count} ${kind}`);
  if (variants) parts.push(`${variants} variant covers`);
  return `  ${run.title} (${run.startYear}–${run.endYear ?? "ongoing"}) ${run.key}: ${parts.join(", ")}`;
}

function report(problems: ImportProblem[]) {
  if (problems.length === 0) return;
  console.log(`\n${problems.length} to look at:`);
  for (const problem of problems) console.log(`  - ${problem.message}\n    ${problem.url}`);
}

async function importSeries(refs: string[], dryRun: boolean) {
  const runs: SeedRun[] = [];
  const problems: ImportProblem[] = [];
  for (const ref of refs) {
    console.log(`Reading ${ref}…`);
    const result = await source.readSeries(ref);
    runs.push(...result.runs);
    problems.push(...result.problems);
  }

  console.log(`\n${runs.length} runs${dryRun ? " (dry run, nothing written)" : ""}:`);
  runs.forEach((run) => console.log(summary(run)));

  if (!dryRun) {
    const db = openDatabase(path.resolve(process.env.DATABASE_PATH ?? "data/collection.db"));
    const result = importRuns(db, runs);
    problems.push(...result.problems);
    db.$client.close();
    console.log(`\nWrote ${result.written.length} runs to the catalogue.`);
  }
  report(problems);
}

async function syncSeed(dryRun: boolean) {
  const problems: ImportProblem[] = [];
  const updates: { target: string; run: SeedRun }[] = [];
  for (const file of (await readdir(seedDir)).filter((name) => name.endsWith(".json"))) {
    const target = path.join(seedDir, file);
    const current = JSON.parse(await readFile(target, "utf8")) as SeedRun;
    if (!current.sourceUrl?.includes("imagecomics.com")) continue;

    const result = await source.readSeries(current.sourceUrl);
    problems.push(...result.problems);
    const fresh = result.runs.find((run) => normaliseTitle(run.title) === normaliseTitle(current.title));
    if (!fresh) {
      problems.push({ url: current.sourceUrl, message: `${current.title} wasn't found, so ${file} was left as it was.` });
      continue;
    }

    const updated = refreshSeedRun(current, fresh, problems);
    if (!updated) continue;
    console.log(summary(updated));
    updates.push({ target, run: updated });
  }

  // Nothing is written until every series is read and checked, and each file is replaced whole, so stopping
  // part-way leaves the seed files as they were.
  if (!dryRun) {
    for (const { target, run } of updates) {
      await writeFile(`${target}.tmp`, `${JSON.stringify(run, null, 2)}\n`, "utf8");
      await rename(`${target}.tmp`, target);
    }
  }
  report(problems);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { "dry-run": { type: "boolean" }, seed: { type: "boolean" }, help: { type: "boolean" } }
});

const run = values.seed ? syncSeed(values["dry-run"] ?? false) : positionals.length ? importSeries(positionals, values["dry-run"] ?? false) : null;

if (!run || values.help) {
  console.log(usage);
} else {
  run.catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
