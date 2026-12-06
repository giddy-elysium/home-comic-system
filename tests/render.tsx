import "./dom";

import { after } from "node:test";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

const mounted: Root[] = [];

after(() => {
  for (const root of mounted) act(() => root.unmount());
});

export async function render(ui: ReactNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  mounted.push(root);
  await act(async () => root.render(ui));
  return container;
}

export async function click(element: Element | null) {
  if (!(element instanceof HTMLElement)) throw new Error("Nothing to click");
  await act(async () => element.click());
}
