export type Section = "collection" | "wishlist" | "pull-list" | "find";

export function sectionFor(pathname: string): Section | null {
  if (pathname === "/wishlist" || pathname.startsWith("/wishlist/")) return "wishlist";
  if (pathname === "/pull-list" || pathname.startsWith("/pull-list/")) return "pull-list";
  if (pathname === "/find" || pathname === "/runs/new" || /^\/runs\/[^/]+\/issues\/new$/.test(pathname)) return "find";
  if (pathname === "/" || pathname.startsWith("/collection") || pathname.startsWith("/runs/") || pathname.startsWith("/copies/")) {
    return "collection";
  }
  return null;
}
