import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { pages } from "./pages";

async function problems(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  return results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => [n.target.join(" "), n.any[0]?.message].filter(Boolean).join(" → ")).join("; ")})`
  );
}

for (const url of pages) {
  test(`${url} has no accessibility problems`, async ({ page }) => {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();
    if (url === "/api-docs") await expect(page.locator(".scalar-app main")).toBeVisible({ timeout: 15000 });
    expect(await problems(page)).toEqual([]);
  });
}

test("the wishlist with wanted issues, and search with quick results open, have no accessibility problems", async ({ page }) => {
  await page.goto("/runs/new-mutants-2019");
  for (const issue of ["#4", "#7"]) {
    const wanted = page.getByRole("group", { name: `${issue} covers` }).getByRole("button", { name: "Want Cover A", exact: true });
    if ((await wanted.getAttribute("aria-pressed")) !== "true") await wanted.click();
    await expect(wanted).toHaveAttribute("aria-pressed", "true");
  }

  await page.goto("/wishlist");
  await expect(page.getByRole("button", { name: "I bought it for New Mutants #4" })).toBeVisible();
  expect(await problems(page)).toEqual([]);

  await page.getByRole("combobox").fill("new mutants");
  await expect(page.getByRole("listbox")).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test("an Image Comics preview, with issues to choose, has no accessibility problems", async ({ page }) => {
  await page.goto("/find/image/m-a-s-k?q=mask");
  await expect(page.getByRole("heading", { name: "2 runs on this Image page" })).toBeVisible();
  await page.getByRole("region", { name: "M.A.S.K.", exact: true }).getByText("Let me choose").click();
  expect(await problems(page)).toEqual([]);
});
