import { JSDOM } from "jsdom";
import axe from "axe-core";

Object.assign(process.env, { NODE_ENV: "test" });

const dom = new JSDOM('<!doctype html><html lang="en"><head><title>Test</title></head><body></body></html>', {
  runScripts: "outside-only",
  pretendToBeVisual: true,
  url: "http://localhost/"
});

const globals = { window: dom.window, self: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true };
for (const name of ["HTMLElement", "Node", "Event", "MouseEvent", "requestAnimationFrame", "cancelAnimationFrame"] as const) {
  Object.assign(globals, { [name]: dom.window[name] });
}
class IntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.assign(globalThis, globals, { IntersectionObserver });
dom.window.eval(axe.source);

const windowAxe = (dom.window as unknown as { axe: typeof axe }).axe;

export async function accessibilityProblems(element: Element) {
  const results = await windowAxe.run(element, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    rules: { "color-contrast": { enabled: false }, region: { enabled: false } }
  });
  return Array.from(results.violations, (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}
