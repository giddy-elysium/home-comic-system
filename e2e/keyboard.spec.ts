import { expect, test } from "@playwright/test";

import { pages } from "./pages";

for (const url of pages) {
  test(`${url}: Tab reaches every control, with a visible focus ring`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();
    if (url === "/api-docs") await expect(page.locator(".scalar-app main")).toBeVisible({ timeout: 15000 });

    const expected = await page.evaluate(() => {
      const selector =
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((element) => !element.closest("[inert], .scalar-app") && element.getAttribute("tabindex") !== "-1")
        .filter((element) => !(element instanceof HTMLInputElement && element.type === "radio" && !element.checked))
        .filter((element) => element.getClientRects().length > 0)
        .map((element, index) => {
          element.dataset.keyboardCheck = String(index);
          return element.outerHTML.replace(/ data-keyboard-check="\d+"/, "").slice(0, 120);
        });
    });

    expect(expected.length).toBeGreaterThan(3);

    const reached = new Set<number>();
    let enteredScalar = false;
    const withoutRing: string[] = [];
    // Presses inside the API reference don't count, so documenting another route doesn't use up the budget.
    const budget = expected.length * 3 + 20;
    for (let press = 0, ownPresses = 0; ownPresses < budget && press < 1000 && reached.size < expected.length; press++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (element?.closest(".scalar-app")) return { scalar: true } as const;
        if (!element?.dataset.keyboardCheck) return null;
        let hasRing = false;
        for (let node: HTMLElement | null = element, depth = 0; node && depth < 3; node = node.parentElement, depth++) {
          const style = getComputedStyle(node);
          if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) hasRing = true;
        }
        return { index: Number(element.dataset.keyboardCheck), hasRing, name: element.outerHTML.slice(0, 120) };
      });
      if (!focused || !("scalar" in focused)) ownPresses++;
      if (!focused) continue;
      if ("scalar" in focused) {
        enteredScalar = true;
        continue;
      }
      reached.add(focused.index);
      if (!focused.hasRing) withoutRing.push(focused.name);
    }

    expect(
      expected.filter((_, index) => !reached.has(index)),
      "controls Tab never reached"
    ).toEqual([]);
    expect(withoutRing, "controls with no visible focus ring").toEqual([]);
    if (url === "/api-docs") expect(enteredScalar, "Tab moves into the API reference and back out").toBe(true);
  });
}

for (const url of pages) {
  test(`${url}: / moves to the search box`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();
    const search = page.getByRole("banner").getByRole("combobox");
    await expect(async () => {
      await page.keyboard.press("/");
      await expect(search).toBeFocused({ timeout: 500 });
    }).toPass({ timeout: 5000 });
  });
}
