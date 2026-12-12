"use client";

import { Check, LoaderCircle, Star } from "lucide-react";
import Image from "next/image";
import { useOptimistic, useState, useTransition } from "react";

import { setCoverStatus } from "@/app/actions";
import { useKeepIssue } from "@/components/collection/kept-issues";
import type { IssueStatus } from "@/lib/collection";
import { cn } from "@/lib/utils";

type CoverTileProps = {
  issueId: number;
  editionId: number;
  name: string;
  imageUrl: string;
  status: IssueStatus | null;
  /** The cover issues are known by gets a little more room. */
  main?: boolean;
};

export function CoverTile({ issueId, editionId, name, imageUrl, status, main = false }: CoverTileProps) {
  const [shown, setShown] = useOptimistic(status);
  const [saving, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const keepIssue = useKeepIssue();

  function save(next: IssueStatus | null) {
    setError(null);
    keepIssue?.(issueId);
    startTransition(async () => {
      setShown(next);
      try {
        await setCoverStatus({ issueId, editionId, status: next });
      } catch (cause) {
        setError(
          cause instanceof Error && /details recorded/.test(cause.message) ? "This copy has details. Remove it on the issue page." : "Couldn't save. Try again."
        );
      }
    });
  }

  const owned = shown === "owned";
  const wanted = shown === "wanted";

  return (
    <div className={cn("flex shrink-0 flex-col gap-1.5", main ? "w-[112px]" : "w-[88px]")}>
      <div className="relative">
        <button
          type="button"
          aria-pressed={owned}
          aria-label={`Own ${name}`}
          onClick={() => save(owned ? null : "owned")}
          className={cn(
            "relative block aspect-[2/3] w-full overflow-hidden rounded-cover bg-shelf shadow-cover outline-offset-2 transition",
            owned ? "ring-[3px] ring-owned" : "opacity-55 grayscale-[35%] hover:opacity-100 hover:grayscale-0",
            saving && "opacity-70"
          )}
        >
          {imageUrl ? (
            <Image src={imageUrl} alt="" fill sizes={main ? "112px" : "88px"} className="object-cover" />
          ) : (
            <span className="absolute inset-0 grid place-items-center p-2 text-center text-caption text-muted">{name}</span>
          )}
          {owned && (
            <span aria-hidden className="absolute right-1.5 bottom-1.5 grid size-6 place-items-center rounded-full bg-owned text-on-owned shadow">
              {saving ? <LoaderCircle className="size-3.5 animate-spin" /> : <Check className="size-3.5" strokeWidth={3} />}
            </span>
          )}
        </button>
        {!owned && (
          <button
            type="button"
            aria-pressed={wanted}
            aria-label={`Want ${name}`}
            onClick={() => save(wanted ? null : "wanted")}
            className={cn(
              "absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full shadow",
              wanted ? "bg-wanted text-on-wanted" : "bg-surface/90 text-muted hover:text-text"
            )}
          >
            <Star aria-hidden className="size-3.5" fill={wanted ? "currentColor" : "none"} />
          </button>
        )}
      </div>
      <span className={cn("line-clamp-2 text-caption leading-tight", owned ? "font-semibold text-text" : "text-muted")} title={name}>
        {name.replace(/^Cover /, "")}
      </span>
      {error && (
        <span role="alert" className="text-caption text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
