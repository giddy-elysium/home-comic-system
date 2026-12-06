"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export function sectionFor(pathname: string) {
  if (pathname === "/wishlist" || pathname.startsWith("/wishlist/")) return "wishlist";
  if (pathname === "/add" || pathname === "/runs/new" || /^\/runs\/[^/]+\/issues\/new$/.test(pathname)) return "add";
  if (pathname === "/" || pathname.startsWith("/collection") || pathname.startsWith("/runs/") || pathname.startsWith("/copies/")) {
    return "collection";
  }
  return null;
}

export function NavLinks({ wantedCount }: { wantedCount: number }) {
  const current = sectionFor(usePathname());
  const links = [
    { section: "collection", href: "/", label: "Collection" },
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
