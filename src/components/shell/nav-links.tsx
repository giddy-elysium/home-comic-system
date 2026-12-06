"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { sectionFor } from "@/lib/sections";
import { cn } from "@/lib/utils";

export function NavLinks({ wantedCount }: { wantedCount: number }) {
  const current = sectionFor(usePathname());
  const links = [
    { section: "collection", href: "/collection", label: "Collection" },
    { section: "wishlist", href: "/wishlist", label: "Wishlist" },
    { section: "add", href: "/add", label: "Add" }
  ] as const;

  return (
    <nav aria-label="Main" className="flex gap-6 self-stretch text-[15px] font-semibold">
      {links.map(({ section, href, label }) => (
        <Link
          key={section}
          href={href}
          aria-current={current === section ? "page" : undefined}
          className={cn(
            "flex items-center gap-2 border-b-[3px] border-transparent pt-[3px] text-muted",
            current === section && "border-accent text-text"
          )}
        >
          {label}
          {section === "wishlist" && (
            <span aria-label={`${wantedCount} wanted`} className="rounded-full bg-shelf px-[7px] py-1 text-caption leading-none font-bold text-text">
              {wantedCount}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
