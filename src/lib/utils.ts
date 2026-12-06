import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "h1", "h2", "h3", "body", "small", "label", "caption"],
      color: [
        "bg",
        "surface",
        "shelf",
        "border",
        "border-strong",
        "text",
        "muted",
        "accent",
        "on-accent",
        "owned",
        "on-owned",
        "wanted",
        "on-wanted",
        "missing",
        "new",
        "on-new",
        "danger",
        "focus",
        "track"
      ]
    }
  }
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
