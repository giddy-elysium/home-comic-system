import { releaseSlug, seriesSlug } from ".";

export type LinkTarget = { href: string } | { message: string };

/** Where a pasted link goes: an Image series or release opens its preview, anything else says why it can't. */
export function imageLinkTarget(text: string): LinkTarget {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return { message: "That isn't a link. Paste a whole address from imagecomics.com, or search by title." };
  }
  if (!/(^|\.)imagecomics\.com$/i.test(url.hostname)) {
    return { message: "Only Image Comics links work for now. Paste a link from imagecomics.com, or search by title." };
  }

  const series = /^\/comics\/(?:list\/)?series\/([^/]+)/i.exec(url.pathname)?.[1];
  const release = /^\/comics\/releases\/([^/]+)\/?$/i.exec(url.pathname)?.[1];
  try {
    if (series) return { href: `/find/image/${encodeURIComponent(seriesSlug(series))}` };
    if (release) return { href: `/find/image/releases/${encodeURIComponent(releaseSlug(release))}` };
  } catch {
    // A malformed name gets the message below.
  }
  return { message: "That Image Comics link isn't a series or a comic. Paste the link from a series page or a comic's page." };
}
