"use client";

import { Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { QuickResult } from "@/app/api/search/route";
import { StatusLabel } from "@/components/ui/status-label";
import { cn } from "@/lib/utils";

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

export function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState(pathname === "/search" ? (searchParams.get("q") ?? "") : "");
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [found, setFound] = useState<{ results: QuickResult[]; total: number; for: string }>({ results: [], total: 0, for: "" });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping(event.target)) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (response.ok) setFound({ ...(await response.json()), for: trimmed });
      } catch {
        if (!controller.signal.aborted) setFound({ results: [], total: 0, for: trimmed });
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const trimmed = query.trim();
  const results = found.for === trimmed ? found.results : [];
  const showList = open && trimmed !== "" && found.for === trimmed;
  const fullHref = `/search?q=${encodeURIComponent(trimmed)}`;

  function go(href: string) {
    setOpen(false);
    setActive(-1);
    input.current?.blur();
    router.push(href);
  }

  return (
    <form
      ref={container}
      role="search"
      aria-label="Search runs and issues"
      className="relative ml-auto"
      onSubmit={(event) => {
        event.preventDefault();
        if (active >= 0 && results[active]) go(results[active].href);
        else if (trimmed) go(fullHref);
      }}
    >
      <label className="flex h-10 w-[380px] items-center gap-2 rounded-full border border-border-strong bg-surface pr-2 pl-4 text-small text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        <Search aria-hidden className="size-4 shrink-0" />
        <span className="sr-only">Search runs and issues</span>
        <input
          ref={input}
          type="search"
          name="q"
          role="combobox"
          aria-expanded={showList}
          aria-controls="quick-results"
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `quick-result-${active}` : undefined}
          autoComplete="off"
          placeholder="Search runs and issues"
          value={query}
          className="min-w-0 flex-1 bg-transparent text-text placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => {
            setFocused(true);
            setOpen(true);
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (!results.length) return;
              event.preventDefault();
              setOpen(true);
              const step = event.key === "ArrowDown" ? 1 : -1;
              const slots = results.length + 1;
              setActive((current) => ((current + 1 + step + slots) % slots) - 1);
            } else if (event.key === "Escape") {
              event.preventDefault();
              if (showList) setOpen(false);
              else if (query) setQuery("");
              else input.current?.blur();
            }
          }}
        />
        <kbd aria-hidden className="rounded border border-border-strong px-[7px] py-1 font-sans text-caption leading-none font-semibold">
          {focused ? "Esc" : "/"}
        </kbd>
      </label>

      <p className="sr-only" role="status" aria-live="polite">
        {showList ? (found.total === 0 ? "No results" : `${found.total} results`) : ""}
      </p>

      {showList && (
        <>
          <div aria-hidden className="fixed inset-x-0 top-[72px] bottom-0 z-10 bg-black/20" />
          <div className="absolute top-12 right-0 z-20 w-[520px] overflow-hidden rounded-control border border-border-strong bg-surface shadow-raised">
            {results.length === 0 ? (
              <p className="px-4 py-3 text-small text-muted">Nothing matches “{trimmed}”.</p>
            ) : (
              <ul id="quick-results" role="listbox" aria-label="Quick results" className="py-1">
                {results.map((result, index) => (
                  <li key={result.href} role="presentation">
                    {(index === 0 || results[index - 1].runLabel !== result.runLabel) && (
                      <p className="px-4 pt-3 pb-1 caption" aria-hidden>
                        {result.runLabel}
                      </p>
                    )}
                    <Link
                      id={`quick-result-${index}`}
                      role="option"
                      aria-selected={index === active}
                      href={result.href}
                      onClick={(event) => {
                        event.preventDefault();
                        go(result.href);
                      }}
                      className={cn(
                        "grid grid-cols-[36px_1fr_auto] items-center gap-3 px-4 py-2 text-small",
                        index === active && "bg-shelf shadow-[inset_3px_0_0_var(--accent)]"
                      )}
                    >
                      <Image src={result.imageUrl} alt="" width={72} height={108} sizes="36px" className="h-auto w-9 rounded-cover" />
                      <span>
                        <span className="sr-only">{result.runLabel}, </span>
                        <b className="font-semibold">{result.issueLabel}</b>
                      </span>
                      <StatusLabel kind={result.status ?? "not-owned"} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-between border-t border-border px-4 py-3 text-small text-muted">
              <span>
                <kbd className="font-semibold">↑</kbd> <kbd className="font-semibold">↓</kbd> to move · <kbd className="font-semibold">↵</kbd> to open
              </span>
              <Link
                href={fullHref}
                onClick={(event) => {
                  event.preventDefault();
                  go(fullHref);
                }}
                className="font-semibold text-text"
              >
                See all {found.total} {found.total === 1 ? "result" : "results"} ›
              </Link>
            </div>
          </div>
        </>
      )}
    </form>
  );
}
