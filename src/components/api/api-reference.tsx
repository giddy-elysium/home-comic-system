"use client";

import { useEffect, useRef } from "react";

type ScalarApp = { destroy?: () => void };

declare global {
  interface Window {
    Scalar?: { createApiReference: (element: Element, configuration: object) => ScalarApp };
  }
}

const customCss = `
.light-mode, .dark-mode {
  --scalar-font: var(--font-inter), "Segoe UI", system-ui, sans-serif;
  --scalar-font-code: ui-monospace, "Cascadia Code", Consolas, monospace;
  --scalar-background-1: var(--bg);
  --scalar-background-2: var(--surface);
  --scalar-background-3: var(--border);
  --scalar-background-accent: transparent;
  --scalar-color-1: var(--text);
  --scalar-color-2: var(--text-muted);
  --scalar-color-3: var(--text-muted);
  --scalar-color-accent: var(--accent);
  --scalar-border-color: var(--border);
  --scalar-radius: 6px;
  --scalar-radius-lg: 6px;
}
.light-mode .scalar-app,
.light-mode .scalar-app .dark-mode {
  --scalar-color-blue: #1d5f8a;
  --scalar-color-purple: #6b3fa0;
  --scalar-color-green: #2f6b45;
  --scalar-color-orange: #8f4a00;
  --scalar-color-red: #a2412b;
  --scalar-color-yellow: #6f5600;
}
.light-mode .scalar-app [class*="hljs-"] { color: var(--text); }
.light-mode .scalar-app :is(.hljs-keyword, .hljs-built_in, .hljs-name) { color: #6b3fa0; }
.light-mode .scalar-app :is(.hljs-string, .hljs-attr, .hljs-symbol) { color: #1d5f8a; }
.light-mode .scalar-app :is(.hljs-number, .hljs-literal) { color: #8f4a00; }
.scalar-app h1, .scalar-app h2, .scalar-app h3 { font-family: var(--font-source-serif), Georgia, serif; }
`;

export function ApiReference({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let app: ScalarApp | undefined;
    let cancelled = false;
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;

    function mount() {
      if (cancelled || !container.current || !window.Scalar) return;
      app = window.Scalar.createApiReference(container.current, {
        url,
        theme: "none",
        customCss,
        darkMode: dark,
        hideDarkModeToggle: true,
        withDefaultFonts: false,
        showSidebar: false,
        defaultOpenAllTags: true,
        documentDownloadType: "json",
        hideClientButton: true,
        showToolbar: "never",
        showDeveloperTools: "never",
        telemetry: false,
        agent: { disabled: true }
      });
    }

    if (window.Scalar) mount();
    else {
      let script = document.querySelector<HTMLScriptElement>("script[data-scalar]");
      if (!script) {
        script = document.createElement("script");
        script.src = "/api/docs/scalar.js";
        script.dataset.scalar = "";
        document.head.append(script);
      }
      script.addEventListener("load", mount, { once: true });
    }

    return () => {
      cancelled = true;
      app?.destroy?.();
    };
  }, [url]);

  return <div ref={container} className="min-h-40" />;
}
