import { Settings } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { NavLinks } from "./nav-links";
import { SearchBox } from "./search-box";

export function TopBar({ wantedCount }: { wantedCount: number }) {
  return (
    <header className="relative flex h-[72px] items-center gap-8 border-b border-border bg-surface px-12">
      <a
        href="#main"
        className="absolute top-4 left-12 z-10 -translate-y-24 rounded-control bg-accent px-4 py-3 text-small font-semibold text-on-accent focus:translate-y-0"
      >
        Skip to content
      </a>
      <Link href="/collection" className="font-display text-[24px] leading-none font-semibold italic">
        Comic Collection
      </Link>
      <NavLinks wantedCount={wantedCount} />
      <Suspense fallback={<div className="ml-auto h-10 w-[380px] rounded-full border border-border-strong bg-surface" />}>
        <SearchBox />
      </Suspense>
      <Link href="/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-control">
        <Settings aria-hidden className="size-5" />
      </Link>
    </header>
  );
}
