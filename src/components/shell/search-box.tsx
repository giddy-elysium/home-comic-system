"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

export function SearchBox() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping(event.target)) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <form
      role="search"
      className="ml-auto"
      onSubmit={(event) => {
        event.preventDefault();
        const query = input.current?.value.trim();
        if (query) router.push(`/search?q=${encodeURIComponent(query)}`);
      }}
    >
      <label className="flex h-10 w-[380px] items-center gap-2 rounded-full border border-border-strong bg-surface pr-2 pl-4 text-small text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
        <Search aria-hidden className="size-4 shrink-0" />
        <span className="sr-only">Search runs and issues</span>
        <input
          ref={input}
          type="search"
          name="q"
          placeholder="Search runs and issues"
          className="min-w-0 flex-1 bg-transparent text-text placeholder:text-muted focus:outline-none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            if (event.currentTarget.value) event.currentTarget.value = "";
            else event.currentTarget.blur();
          }}
        />
        <kbd aria-hidden className="rounded border border-border-strong px-[7px] py-1 font-sans text-caption leading-none font-semibold">
          {focused ? "Esc" : "/"}
        </kbd>
      </label>
    </form>
  );
}
