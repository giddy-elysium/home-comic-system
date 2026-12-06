import { expect, test } from "@playwright/test";

import { pages } from "./pages";

for (const url of pages) {
  test(`${url}: Tab reaches every control, with a visible focus ring`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();

    const expected = await page.evaluate(() => {
      const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((element) => !element.closest("[inert]"))
        .filter((element) => !(element instanceof HTMLInputElement && element.type === "radio" && !element.checked))
        .filter((element) => element.getClientRects().length > 0)
        .map((element, index) => {
          element.dataset.keyboardCheck = String(index);
          return index;
        });
    });

    expect(expected.length).toBeGreaterThan(3);

    const reached = new Set<number>();
    const withoutRing: string[] = [];
    for (let press = 0; press < expected.length + 5 && reached.size < expected.length; press++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (!element?.dataset.keyboardCheck) return null;
        let hasRing = false;
        for (let node: HTMLElement | null = element, depth = 0; node && depth < 3; node = node.parentElement, depth++) {
          const style = getComputedStyle(node);
          if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) hasRing = true;
        }
        return { index: Number(element.dataset.keyboardCheck), hasRing, name: element.outerHTML.slice(0, 120) };
      });
      if (!focused) continue;
      reached.add(focused.index);
      if (!focused.hasRing) withoutRing.push(focused.name);
    }

    expect(expected.filter((index) => !reached.has(index)), "controls Tab never reached").toEqual([]);
    expect(withoutRing, "controls with no visible focus ring").toEqual([]);
  });
}
