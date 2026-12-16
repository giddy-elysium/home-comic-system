import * as cheerio from "cheerio";

export const imageComicsOrigin = "https://imagecomics.com";

export type ListEntry = { url: string; heading: string; releaseDate: string | null; coverUrl: string | null };

export type ReleaseList = { seriesName: string | null; entries: ListEntry[]; nextUrl: string | null };

export type Variant = { key: string; name: string; imageUrl: string };

export type ReleasePage = {
  heading: string;
  seriesName: string | null;
  seriesUrl: string | null;
  releaseDate: string | null;
  coverUrl: string | null;
  variants: Variant[];
};

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function parseDate(text: string): string | null {
  const match = /([A-Za-z]{3,})\.?\s+(\d{1,2}),\s*(\d{4})/.exec(text);
  if (!match) return null;
  const month = months.indexOf(match[1].slice(0, 3).toLowerCase()) + 1;
  if (month === 0) return null;
  const iso = `${match[3]}-${String(month).padStart(2, "0")}-${match[2].padStart(2, "0")}`;
  return new Date(`${iso}T00:00:00Z`).getUTCDate() === Number(match[2]) ? iso : null;
}

export function decodePart(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export const absoluteUrl = (href: string) => new URL(href, imageComicsOrigin).href;

const squash = (text: string) => text.replace(/\s+/g, " ").trim();

/** Image's social-media cards (`_1200x630_fit…`) are landscape crops, not covers. */
export function isPortraitCover(url: string | null | undefined): url is string {
  if (!url) return false;
  const size = /_(\d+)x(\d+)_/.exec(url);
  return !size || Number(size[1]) < Number(size[2]);
}

function seriesNameFromTitle($: cheerio.CheerioAPI) {
  const parts = squash($("title").text())
    .split("|")
    .map((part) => part.trim());
  return (parts.length >= 3 && parts[parts.length - 2]) || null;
}

export function parseReleaseList(html: string): ReleaseList {
  const $ = cheerio.load(html);
  const entries: ListEntry[] = [];

  $("a.cover-image").each((_, element) => {
    const link = $(element);
    const href = link.attr("href");
    const cell = link.parent();
    const heading = squash(cell.find("span.u-mb0_5").first().text());
    if (!href || !heading) return;
    const cover = link.find("img").attr("src") ?? null;
    entries.push({
      url: absoluteUrl(href),
      heading,
      releaseDate: parseDate(cell.find(".date").first().text()),
      coverUrl: cover ? absoluteUrl(cover) : null
    });
  });

  const next = $(".pagination-next a").attr("href");
  return { seriesName: seriesNameFromTitle($), entries, nextUrl: next ? absoluteUrl(next) : null };
}

const assetId = (url: string) => /\/releases\/(\d+)\//.exec(url)?.[1];

/** The credits name each cover's artists: "Cover B" → "IS*A WORKS". */
function coverCredits($: cheerio.CheerioAPI) {
  const credits = new Map<string, string>();
  $(".credits .role").each((_, element) => {
    const role = squash($(element).find("h2").first().text());
    const letter = /^Cover ([A-Z])$/i.exec(role)?.[1];
    const names = $(element)
      .find("aside")
      .map((__, aside) => squash($(aside).text()))
      .get()
      .filter(Boolean);
    if (letter && names.length) credits.set(letter.toUpperCase(), names.join(", "));
  });
  return credits;
}

export function parseReleasePage(html: string): ReleasePage {
  const $ = cheerio.load(html);
  const heading = squash($("h1").first().text());
  const seriesLink = $('strong:contains("Series:") a').first();
  const seriesHref = seriesLink.attr("href");
  const cover = $("#entry-cover-image img").attr("src") ?? null;

  const images = $(".variant-covers li a")
    .map((_, element) => $(element).attr("href") ?? $(element).find("img").attr("src"))
    .get()
    .filter(Boolean);

  // Image's alt text is mostly file names, so variants are lettered in page order. The artist is added only
  // when the credits list exactly one cover per variant, since incentive covers can make them differ.
  const credits = coverCredits($);
  const credited = credits.size === images.length + 1;
  const variants: Variant[] = images.map((imageUrl, index) => {
    const letter = String.fromCharCode(66 + index);
    const id = assetId(imageUrl);
    return {
      key: id ? `v${id}` : `variant-${index + 1}`,
      name: credited && credits.has(letter) ? `Cover ${letter} (${credits.get(letter)})` : `Cover ${letter}`,
      imageUrl: absoluteUrl(imageUrl)
    };
  });

  return {
    heading,
    seriesName: squash(seriesLink.text()) || null,
    seriesUrl: seriesHref ? absoluteUrl(seriesHref) : null,
    releaseDate: parseDate(
      $(".entry-meta")
        .text()
        .match(/Published:\s*([^\n<]+?\d{4})/)?.[1] ?? ""
    ),
    coverUrl: cover ? absoluteUrl(cover) : null,
    variants
  };
}
