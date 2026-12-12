"use client";

import { Pencil } from "lucide-react";
import { useState, useTransition } from "react";

import { correctCatalogue } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";

type Props = {
  target: "run" | "issue";
  id: number;
  /** What's shown now, your correction or the catalogue's value. */
  title: string;
  releaseDate?: string | null;
  /** The catalogue's own values, when you have corrected them. */
  catalogue?: { title: string; releaseDate?: string | null };
};

export function Correction({ target, id, title, releaseDate, catalogue }: Props) {
  const [editing, setEditing] = useState(false);
  const [saving, startSaving] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const withDate = target === "issue";
  const what = target === "run" ? "run" : "issue";

  function save(next: { title: string | null; releaseDate?: string | null }) {
    setError(null);
    startSaving(async () => {
      try {
        await correctCatalogue(target === "run" ? { target, id, title: next.title } : { target, id, title: next.title, releaseDate: next.releaseDate ?? null });
        setEditing(false);
      } catch {
        setError("Couldn't save. Check the date and try again.");
      }
    });
  }

  if (editing) {
    return (
      <form
        className="mt-4 flex max-w-[560px] flex-col gap-3 rounded-control border border-border bg-surface p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          save({ title: String(form.get("title") ?? ""), releaseDate: withDate ? String(form.get("releaseDate") ?? "") : undefined });
        }}
      >
        <p className="text-small text-muted">Your correction is kept when the catalogue is refreshed. Clear a box to go back to the catalogue&apos;s value.</p>
        <Field label="Title">
          <TextInput name="title" defaultValue={title} maxLength={200} />
        </Field>
        {withDate && (
          <Field label="Release date">
            <TextInput name="releaseDate" type="date" defaultValue={releaseDate ?? ""} />
          </Field>
        )}
        <div className="flex gap-3">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving…" : "Save correction"}
          </Button>
          <Button onClick={() => setEditing(false)}>Cancel</Button>
        </div>
        {error && (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        )}
      </form>
    );
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-muted">
      {catalogue && (
        <span>
          You corrected this {what}. The catalogue has &ldquo;{catalogue.title}&rdquo;
          {withDate && catalogue.releaseDate !== undefined && catalogue.releaseDate !== releaseDate && <> and {catalogue.releaseDate ?? "no date"}</>}.
        </span>
      )}
      <Button variant="quiet" className="h-auto" onClick={() => setEditing(true)}>
        <Pencil aria-hidden className="size-3.5" />
        Correct this {what}
      </Button>
      {catalogue && (
        <Button variant="quiet" className="h-auto" disabled={saving} onClick={() => save({ title: null, releaseDate: null })}>
          Undo my correction
        </Button>
      )}
      {error && (
        <span role="alert" className="text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
