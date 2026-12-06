"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="max-w-[720px] px-12 py-16">
      <h1 className="font-display text-h1 font-semibold">Couldn&apos;t load this page</h1>
      <p className="mt-3 text-muted">Something went wrong while reading your collection. Nothing was changed.</p>
      <div className="mt-5 flex gap-3">
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
        <Link href="/collection" className={buttonVariants({ variant: "secondary" })}>
          Go to your collection
        </Link>
      </div>
    </main>
  );
}
