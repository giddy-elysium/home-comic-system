"use client";

import { Check, LoaderCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { addImageSeries } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { PreviewRun } from "@/lib/api/contracts";
import { issueName } from "@/lib/issue-name";
import { isReleased } from "@/lib/run-stats";
import { readSeriesEvents } from "@/lib/series-events";
import { cn } from "@/lib/utils";

type Problem = { url: string; message: string };

type State =
  { phase: "reading"; done: number; total: number | null } | { phase: "error"; message: string } | { phase: "ready"; runs: PreviewRun[]; problems: Problem[] };

type Owned = "none" | "all" | "choose";

type Choice = { add: boolean; owned: Owned; chosen: ReadonlySet<string> };

const groups = [
  { title: "Main run", kinds: ["main"] },
  { title: "Annuals, specials and one-shots", kinds: ["annual", "special", "one-shot"] },
  { title: "Collected editions", kinds: ["collected"] }
] as const;

const years = (run: PreviewRun) =>
  run.endYear === null ? `${run.startYear}-present` : run.endYear === run.startYear ? `${run.startYear}` : `${run.startYear}-${run.endYear}`;

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function ownedKeys(run: PreviewRun, choice: Choice) {
  if (choice.owned === "all") return run.issues.filter((issue) => isReleased(issue)).map((issue) => issue.key);
  if (choice.owned === "choose") return run.issues.filter((issue) => choice.chosen.has(issue.key)).map((issue) => issue.key);
  return [];
}

type Props = {
  series: string;
  name: string;
  backHref: string;
  /** `release` for a comic with no series page, read on the server and passed in `initial`. */
  from?: "series" | "release";
  initial?: { runs: PreviewRun[]; problems: Problem[] };
};

const startChoices = (runs: PreviewRun[]): Record<string, Choice> =>
  Object.fromEntries(runs.map((run) => [run.key, { add: true, owned: "none", chosen: new Set<string>() }]));

export function SeriesPreview({ series, name, backHref, from = "series", initial }: Props) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>(initial ? { phase: "ready", ...initial } : { phase: "reading", done: 0, total: null });
  const [choices, setChoices] = useState<Record<string, Choice>>(() => (initial ? startChoices(initial.runs) : {}));
  const [adding, startAdding] = useTransition();
  const [addError, setAddError] = useState<string | null>(null);
  const reading = useRef<AbortController | null>(null);
  const readyHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (initial) return;
    const controller = new AbortController();
    reading.current = controller;
    fetch(`/api/image-comics/series/${encodeURIComponent(series)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok || !response.body) throw new Error("This series couldn't be read.");
        await readSeriesEvents(response.body, (event) => {
          if (event.type === "progress") setState({ phase: "reading", done: event.done, total: event.total });
          else if (event.type === "error") setState({ phase: "error", message: event.message });
          else {
            setChoices(startChoices(event.runs));
            setState({ phase: "ready", runs: event.runs, problems: event.problems });
          }
        });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState({ phase: "error", message: error instanceof Error ? error.message : "This series couldn't be read." });
      });
    return () => controller.abort();
  }, [series, attempt, initial]);

  useEffect(() => {
    if (state.phase === "ready") readyHeading.current?.focus();
  }, [state.phase]);

  function cancel() {
    reading.current?.abort();
    router.push(backHref);
  }

  function retry() {
    setState({ phase: "reading", done: 0, total: null });
    setAttempt((count) => count + 1);
  }

  if (state.phase === "reading") {
    const counted = state.total !== null && state.total > 0;
    return (
      <section aria-labelledby="reading" className="mt-8 max-w-[640px] rounded-control border border-border bg-surface p-6">
        <h2 id="reading" className="font-display text-h3 font-semibold">
          Reading {name} from Image Comics
        </h2>
        <p role="status" className="mt-2 text-small">
          {counted ? `Read ${state.done} of ${plural(state.total!, "release")}…` : "Finding every release…"}
        </p>
        <div className="mt-3">
          <Progress value={state.done} max={counted ? state.total! : 1} label={`Reading ${name}`} />
        </div>
        <p className="mt-3 text-small text-muted">
          Image asks for one page a second, so a long series can take a minute the first time. Pages are kept, so it&apos;s quick after that.
        </p>
        <Button className="mt-5" onClick={cancel}>
          Cancel
        </Button>
      </section>
    );
  }

  if (state.phase === "error") {
    return (
      <section aria-labelledby="read-failed" className="mt-8 max-w-[640px] rounded-control border border-border bg-surface p-6">
        <h2 id="read-failed" className="font-display text-h3 font-semibold">
          {name} couldn&apos;t be read
        </h2>
        <p role="alert" className="mt-2 text-small">
          {state.message} Nothing was saved.
        </p>
        <div className="mt-5 flex gap-3">
          <Button variant="primary" onClick={retry}>
            Try again
          </Button>
          <Link href={backHref} className={buttonVariants()}>
            Back to Find
          </Link>
        </div>
      </section>
    );
  }

  const { runs, problems } = state;
  const toAdd = runs.filter((run) => choices[run.key]?.add);
  const ownedCount = toAdd.reduce((sum, run) => sum + ownedKeys(run, choices[run.key]).length, 0);
  const update = (key: string, change: Partial<Choice>) => setChoices((current) => ({ ...current, [key]: { ...current[key], ...change } }));

  function add() {
    setAddError(null);
    startAdding(async () => {
      const result = await addImageSeries({ series, from, runs: toAdd.map((run) => ({ key: run.key, owned: ownedKeys(run, choices[run.key]) })) });
      if (result.href) router.push(result.href);
      else setAddError(result.error ?? "Nothing was saved. Try again.");
    });
  }

  return (
    <>
      <h2 ref={readyHeading} tabIndex={-1} className="mt-8 font-display text-h2 font-semibold outline-none">
        {runs.length === 1 ? "Choose what you own" : `${plural(runs.length, "run")} on this Image page`}
      </h2>
      <p className="mt-1 text-small text-muted">
        Owned issues are recorded with their main cover. You can change the cover on the run page.
        {runs.length > 1 && " Untick a run you don't want."}
      </p>

      {problems.length > 0 && (
        <details className="mt-4 rounded-control border border-border bg-surface p-4 text-small">
          <summary className="cursor-pointer font-semibold">{plural(problems.length, "thing", "things")} to look at</summary>
          <ul className="mt-2 list-disc pl-5">
            {problems.map((problem, index) => (
              <li key={index}>{problem.message}</li>
            ))}
          </ul>
        </details>
      )}

      {runs.map((run) => (
        <RunChoice key={run.key} run={run} choice={choices[run.key]} onChange={(change) => update(run.key, change)} showAdd={runs.length > 1} />
      ))}

      <div className="sticky bottom-0 mt-8 flex items-center gap-4 border-t border-border bg-bg py-4">
        <Button variant="primary" onClick={add} disabled={toAdd.length === 0 || adding}>
          {adding && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {adding ? "Adding…" : toAdd.length === 1 ? `Add ${toAdd[0].title}` : `Add ${plural(toAdd.length, "run")}`}
        </Button>
        <p className="text-small text-muted">
          {toAdd.length === 0 ? "Choose a run to add." : ownedCount > 0 ? `Marks ${plural(ownedCount, "issue")} owned.` : "Nothing marked owned yet."}
        </p>
        <Link href={backHref} className={cn(buttonVariants({ variant: "quiet" }), "ml-auto")}>
          Back to Find
        </Link>
      </div>
      {addError && (
        <p role="alert" className="text-small text-danger">
          {addError}
        </p>
      )}
    </>
  );
}

type RunChoiceProps = { run: PreviewRun; choice: Choice; onChange: (change: Partial<Choice>) => void; showAdd: boolean };

function RunChoice({ run, choice, onChange, showAdd }: RunChoiceProps) {
  const headingId = `run-${run.key}`;
  const released = run.issues.filter((issue) => isReleased(issue));
  const cover = run.issues.find((issue) => issue.kind === "main" && issue.imageUrl)?.imageUrl ?? run.issues.find((issue) => issue.imageUrl)?.imageUrl;
  const options: { value: Owned; label: string }[] = [
    { value: "none", label: "None" },
    { value: "all", label: `All released (${released.length})` },
    { value: "choose", label: "Let me choose" }
  ];

  function toggle(key: string) {
    const chosen = new Set(choice.chosen);
    if (chosen.has(key)) chosen.delete(key);
    else chosen.add(key);
    onChange({ chosen });
  }

  return (
    <section aria-labelledby={headingId} className={cn("mt-8 border-t border-border pt-6", !choice.add && "opacity-60")}>
      <div className="flex gap-5">
        <div className="relative aspect-[2/3] w-[88px] shrink-0 overflow-hidden rounded-cover bg-shelf shadow-cover">
          {cover && <Image src={cover} alt="" fill sizes="88px" className="object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={headingId} className="font-display text-h3 font-semibold">
            {run.title}
          </h3>
          <p className="text-small text-muted">
            Image Comics · {years(run)} · {plural(run.issues.length, "release")}
          </p>
          {run.catalogueHref && (
            <p className="mt-1 text-small">
              Already in your catalogue.{" "}
              <Link href={run.catalogueHref} className="underline underline-offset-3">
                See the run
              </Link>
              . Adding it again updates it and keeps your copies.
            </p>
          )}
          {showAdd && (
            <label className="mt-3 flex w-fit cursor-pointer items-center gap-2 text-small font-semibold">
              <input type="checkbox" checked={choice.add} onChange={(event) => onChange({ add: event.target.checked })} className="size-4 accent-accent" />
              Add this run
            </label>
          )}
          <fieldset disabled={!choice.add} className="mt-3">
            <legend className="text-small font-semibold">Which do you own?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {options.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center rounded-full border border-border-strong bg-surface px-3 text-label font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
                    choice.owned === option.value && "border-text bg-text text-bg"
                  )}
                >
                  <input
                    type="radio"
                    name={`owned-${run.key}`}
                    value={option.value}
                    checked={choice.owned === option.value}
                    onChange={() => onChange({ owned: option.value })}
                    className="sr-only"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      {groups.map((group) => {
        const issues = run.issues.filter((issue) => (group.kinds as readonly string[]).includes(issue.kind));
        if (issues.length === 0) return null;
        return (
          <div key={group.title} className="mt-5">
            <h4 className="text-small font-semibold text-muted">{group.title}</h4>
            <ul className="mt-2 flex flex-wrap gap-3">
              {issues.map((issue) => {
                const out = isReleased(issue);
                const owned = choice.add && out && (choice.owned === "all" || (choice.owned === "choose" && choice.chosen.has(issue.key)));
                const label = issueName(issue);
                const tile = (
                  <>
                    <span
                      className={cn(
                        "relative block aspect-[2/3] w-[88px] overflow-hidden rounded-cover bg-shelf shadow-cover",
                        owned && "ring-[3px] ring-owned"
                      )}
                    >
                      {issue.imageUrl ? (
                        <Image src={issue.imageUrl} alt="" fill sizes="88px" className="object-cover" />
                      ) : (
                        <span className="absolute inset-0 grid place-items-center p-2 text-center text-caption text-muted">{label}</span>
                      )}
                      {owned && (
                        <span aria-hidden className="absolute right-1.5 bottom-1.5 grid size-6 place-items-center rounded-full bg-owned text-on-owned shadow">
                          <Check className="size-3.5" strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-caption leading-tight font-semibold">{label}</span>
                    <span className="block text-caption leading-tight text-muted">
                      {issue.releaseDate ? (out ? formatDate(issue.releaseDate) : `Out ${formatDate(issue.releaseDate)}`) : "Date unknown"}
                      {issue.variants > 0 && ` · ${plural(issue.variants + 1, "cover")}`}
                    </span>
                  </>
                );
                return (
                  <li key={issue.key} className="w-[88px]">
                    {choice.owned === "choose" && choice.add && out ? (
                      <label className="block cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus">
                        <input
                          type="checkbox"
                          checked={choice.chosen.has(issue.key)}
                          onChange={() => toggle(issue.key)}
                          aria-label={`I own ${run.title} ${label}`}
                          className="sr-only"
                        />
                        {tile}
                      </label>
                    ) : (
                      tile
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
