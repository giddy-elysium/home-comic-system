"use client";

import { AlertCircle, Check, ShoppingBag } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { setIssueStatus } from "@/app/actions";
import { Button } from "@/components/ui/button";

const boughtEvent = "comic-collection:bought";

export function BoughtNotice() {
  const [bought, setBought] = useState("");

  useEffect(() => {
    const show = (event: Event) => setBought((event as CustomEvent<string>).detail);
    window.addEventListener(boughtEvent, show);
    return () => window.removeEventListener(boughtEvent, show);
  }, []);

  return (
    <p role="status" className={bought ? "mt-6 flex items-center gap-2 rounded-control bg-owned px-4 py-3 text-small font-semibold text-on-owned" : "sr-only"}>
      {bought && (
        <>
          <Check aria-hidden className="size-4" strokeWidth={3} />
          {bought} is marked as owned, and is now in your collection.
        </>
      )}
    </p>
  );
}

export function BoughtButton({ seriesId, issueNumber, label }: { seriesId: string; issueNumber: number; label: string }) {
  const [saving, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function save() {
    setFailed(false);
    startTransition(async () => {
      try {
        await setIssueStatus({ seriesId, issueNumber, status: "owned" });
        window.dispatchEvent(new CustomEvent(boughtEvent, { detail: label }));
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button variant="primary" onClick={save} disabled={saving}>
        <ShoppingBag aria-hidden className="size-4" />
        {saving ? "Saving…" : "I bought it"}
        <span className="sr-only"> for {label}</span>
      </Button>
      {failed && (
        <p role="alert" className="flex items-center gap-1.5 text-label leading-tight font-semibold text-danger">
          <AlertCircle aria-hidden className="size-3.5" />
          Not saved ·
          <button type="button" onClick={save} className="cursor-pointer underline underline-offset-2">
            Try again
          </button>
        </p>
      )}
    </div>
  );
}
