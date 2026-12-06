export type Section = "collection" | "wishlist" | "add";

export function sectionFor(pathname: string): Section | null {
  if (pathname === "/wishlist" || pathname.startsWith("/wishlist/")) return "wishlist";
  if (pathname === "/add" || pathname === "/runs/new" || /^\/runs\/[^/]+\/issues\/new$/.test(pathname)) return "add";
  if (pathname === "/" || pathname.startsWith("/collection") || pathname.startsWith("/runs/") || pathname.startsWith("/copies/")) {
    return "collection";
  }
  return null;
}
