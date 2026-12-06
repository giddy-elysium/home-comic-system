"use client";

import { AlertCircle, ShoppingBag } from "lucide-react";
import { useState, useTransition } from "react";

import { setIssueStatus } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function BoughtButton({ seriesId, issueNumber, label }: { seriesId: string; issueNumber: number; label: string }) {
  const [saving, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function save() {
    setFailed(false);
    startTransition(async () => {
      try {
        await setIssueStatus({ seriesId, issueNumber, status: "owned" });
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
