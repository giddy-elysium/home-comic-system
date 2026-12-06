"use client";

import { useOptimistic, useTransition } from "react";

import { setTheme } from "@/app/actions";
import type { Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const options: { value: Theme; label: string; hint: string }[] = [
  { value: "system", label: "System", hint: "Follow your computer's setting" },
  { value: "light", label: "Light", hint: "Paper and ink" },
  { value: "dark", label: "Dark", hint: "Near-black with yellow" }
];

export function ThemeChoice({ theme }: { theme: Theme }) {
  const [shown, setShown] = useOptimistic(theme);
  const [, startTransition] = useTransition();

  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="flex gap-3">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex w-52 cursor-pointer flex-col gap-1 rounded-control border border-border-strong bg-surface p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
              shown === option.value && "border-2 border-accent"
            )}
          >
            <input
              type="radio"
              name="theme"
              value={option.value}
              checked={shown === option.value}
              onChange={() =>
                startTransition(async () => {
                  setShown(option.value);
                  await setTheme(option.value);
                })
              }
              className="sr-only"
            />
            <span className="text-small font-semibold">{option.label}</span>
            <span className="text-caption text-muted">{option.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
