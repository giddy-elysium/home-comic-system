import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="max-w-[720px] px-12 py-16">
      <h1 className="font-display text-h1 font-semibold">We can&apos;t find that page</h1>
      <p className="mt-3 text-muted">
        It may have been removed, its link may have changed, or it isn&apos;t built yet. Press <kbd className="font-semibold">/</kbd> to
        search instead.
      </p>
      <div className="mt-5 flex gap-3">
        <Link href="/collection" className={buttonVariants({ variant: "secondary" })}>
          Go to your collection
        </Link>
      </div>
    </main>
  );
}
